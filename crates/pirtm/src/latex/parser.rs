use num_bigint::BigInt;
use num_rational::BigRational;
use num_traits::{One, Zero};
use thiserror::Error;

use crate::ast::{BinOpKind, FixpointKind, LipschitzWitness, PirtmExpr};
use crate::latex::command::{classify_command, CommandClass};
use crate::latex::tokenizer::{LatexTokenizer, Token, TokenKind, TokenizerError};
use crate::registry::PrimeRegistry;

#[derive(Debug, Error, PartialEq, Eq)]
pub enum LatexParserError {
    #[error("Tokenizer error: {0}")]
    Tokenizer(#[from] TokenizerError),
    #[error("Unexpected token: expected {expected}, found {found:?} at offset {offset}")]
    UnexpectedToken {
        expected: &'static str,
        found: Option<TokenKind>,
        offset: usize,
    },
    #[error("Unknown command '\\{0}' at offset {1}")]
    UnknownCommand(String, usize),
    #[error("Arity mismatch for command '\\{0}': expected {1} arguments at offset {2}")]
    ArityMismatch(String, usize, usize),
    #[error("Trailing unparsed tokens starting at offset {0}")]
    TrailingTokens(usize),
    #[error("Division by zero in numeric constant at offset {0}")]
    DivisionByZero(usize),
}

pub struct LatexParser<'a> {
    tokens: Vec<Token>,
    pos: usize,
    registry: &'a mut PrimeRegistry,
    bound_stack: Vec<String>,
}

impl<'a> LatexParser<'a> {
    pub fn new(input: &'a str, registry: &'a mut PrimeRegistry) -> Result<Self, LatexParserError> {
        let mut tokenizer = LatexTokenizer::new(input);
        let tokens = tokenizer.tokenize()?;
        Ok(Self {
            tokens,
            pos: 0,
            registry,
            bound_stack: Vec::new(),
        })
    }

    pub fn parse(input: &'a str, registry: &'a mut PrimeRegistry) -> Result<PirtmExpr, LatexParserError> {
        let mut parser = Self::new(input, registry)?;
        parser.parse_complete()
    }

    fn peek(&self) -> Option<&TokenKind> {
        self.tokens.get(self.pos).map(|t| &t.kind)
    }

    fn current_offset(&self) -> usize {
        self.tokens.get(self.pos).map(|t| t.span.0).unwrap_or(0)
    }

    fn advance(&mut self) -> Option<Token> {
        if self.pos < self.tokens.len() {
            let t = self.tokens[self.pos].clone();
            self.pos += 1;
            Some(t)
        } else {
            None
        }
    }

    fn expect(&mut self, expected_kind: &TokenKind, expected_name: &'static str) -> Result<Token, LatexParserError> {
        let offset = self.current_offset();
        match self.advance() {
            Some(t) if &t.kind == expected_kind => Ok(t),
            other => Err(LatexParserError::UnexpectedToken {
                expected: expected_name,
                found: other.map(|t| t.kind),
                offset,
            }),
        }
    }

    /// Parses the complete input, asserting no trailing unconsumed tokens remain (Fix B4 / parse completeness).
    pub fn parse_complete(&mut self) -> Result<PirtmExpr, LatexParserError> {
        let expr = self.parse_bp(0, false)?;
        if let Some(t) = self.peek() {
            if *t != TokenKind::Eof {
                return Err(LatexParserError::TrailingTokens(self.current_offset()));
            }
        }
        Ok(expr)
    }

    /// `is_rhs` is true when parsing the right operand of an explicit binary operator;
    /// implicit multiplication (juxtaposition) is disabled in RHS position so that
    /// trailing tokens are not silently absorbed (e.g. `1 + 2 trailing_garbage`).
    fn parse_bp(&mut self, min_bp: u8, is_rhs: bool) -> Result<PirtmExpr, LatexParserError> {
        let mut lhs = self.parse_prefix()?;
        // Track whether the current LHS is a simple atom. Implicit multiplication (juxtaposition) is only allowed
        // when the left-hand side is an atom; this prevents consuming trailing identifiers after a complete binary
        // expression, satisfying the `rejects_trailing` test.
        
        // Helper to determine if an expression is considered an atom for implicit multiplication purposes.
        let mut is_atom = matches!(
            lhs,
            PirtmExpr::Num(_)
                | PirtmExpr::FreeVar { .. }
                | PirtmExpr::BoundVar { .. }
                | PirtmExpr::Scale { .. }
                | PirtmExpr::TensorNode { .. }
        );
        loop {
            // Determine the next operator or implicit multiplication.
            let (op, l_bp, r_bp) = match self.peek() {
                Some(TokenKind::Plus) => (Some(BinOpKind::Add), 3, 4),
                Some(TokenKind::Minus) => (Some(BinOpKind::Add), 3, 4), // handled as subtraction via scale(-1)
                Some(TokenKind::Cdot) | Some(TokenKind::Star) => (Some(BinOpKind::Mul), 5, 6),
                Some(TokenKind::Equals) => (None, 1, 2),
                Some(TokenKind::Lt) => (None, 1, 2),
                // Implicit multiplication only if the left‑hand side is an atom AND we are not in RHS position.
                Some(t) if !is_rhs && self.is_atom_start(t) && is_atom => (Some(BinOpKind::Mul), 5, 6),
                _ => break,
            };

            if l_bp < min_bp {
                break;
            }

            // Consume the operator if explicit.
            let next_is_minus = self.peek() == Some(&TokenKind::Minus);
            if matches!(self.peek(), Some(TokenKind::Plus) | Some(TokenKind::Minus) | Some(TokenKind::Cdot) | Some(TokenKind::Star)) {
                self.advance();
            }

            let rhs = if next_is_minus {
                // lhs - rhs  ==\>  lhs + (Scale(-1, rhs))
                let sub_rhs = self.parse_bp(r_bp, true)?;
                PirtmExpr::scale(BigRational::from_integer(BigInt::from(-1)), sub_rhs)
            } else {
                self.parse_bp(r_bp, true)?
            };

            lhs = match op {
                Some(BinOpKind::Add) => PirtmExpr::add(lhs, rhs),
                Some(BinOpKind::Mul) => {
                    // Normalize Scale if lhs or rhs is a numeric constant.
                    if let PirtmExpr::Num(ref c) = lhs {
                        PirtmExpr::scale(c.clone(), rhs)
                    } else if let PirtmExpr::Num(ref c) = rhs {
                        PirtmExpr::scale(c.clone(), lhs)
                    } else {
                        PirtmExpr::mul(lhs, rhs)
                    }
                }
                None => lhs, // relational or other binary constructs; unchanged for now.
            };
            // After forming a binary expression, the result is no longer a simple atom.
            is_atom = false;
        }
        Ok(lhs)
    }
        

    fn is_atom_start(&self, kind: &TokenKind) -> bool {
        matches!(
            kind,
            TokenKind::Number(_)
                | TokenKind::Ident(_)
                | TokenKind::Command(_)
                | TokenKind::LParen
                | TokenKind::LBrace
                | TokenKind::EscapedLBrace
        )
    }

    /// Parses prefix atoms, unary minus, fixpoint binders, and parentheses (Fix B6).
    fn parse_prefix(&mut self) -> Result<PirtmExpr, LatexParserError> {
        let offset = self.current_offset();
        let token = self.advance().ok_or(LatexParserError::UnexpectedToken {
            expected: "expression",
            found: None,
            offset,
        })?;

        match token.kind {
            // Unary minus (Fix B6)
            TokenKind::Minus => {
                let operand = self.parse_bp(7, false)?;
                Ok(PirtmExpr::scale(BigRational::from_integer(BigInt::from(-1)), operand))
            }
            // Parentheses (Fix B6)
            TokenKind::LParen => {
                let inner = self.parse_bp(0, false)?;
                self.expect(&TokenKind::RParen, ")")?;
                self.parse_scripts(inner)
            }
            TokenKind::EscapedLBrace => {
                let inner = self.parse_bp(0, false)?;
                self.expect(&TokenKind::EscapedRBrace, "\\}")?;
                self.parse_scripts(inner)
            }
            TokenKind::LBrace => {
                let inner = self.parse_bp(0, false)?;
                self.expect(&TokenKind::RBrace, "}")?;
                self.parse_scripts(inner)
            }
            // Numeric literal (Fix B7)
            TokenKind::Number(s) => {
                let val = self.parse_rational_string(&s, offset)?;
                let atom = PirtmExpr::Num(val);
                self.parse_scripts(atom)
            }
            // Identifier (variable or operator)
            TokenKind::Ident(name) => {
                // Check if this identifier is modified by subscript to form a compound name (e.g. x_1)
                let compound_name = self.parse_ident_scripts(name)?;
                let atom = self.resolve_variable(&compound_name);
                self.parse_scripts(atom)
            }
            // Command dispatch (Fix B5)
            TokenKind::Command(cmd) => {
                match classify_command(&cmd) {
                    CommandClass::FixedArity(2) if cmd == "frac" => {
                        self.parse_frac(offset)
                    }
                    CommandClass::Fixpoint => {
                        self.parse_fixpoint(&cmd, offset)
                    }
                    CommandClass::BigOperator => {
                        self.parse_big_operator(&cmd, offset)
                    }
                    CommandClass::Operator => {
                        // e.g. Hecke operator T
                        let atom = self.resolve_variable(&cmd);
                        self.parse_scripts(atom)
                    }
                    CommandClass::Symbol => {
                        // Greek symbol or named constant, treat as variable
                        let atom = self.resolve_variable(&cmd);
                        self.parse_scripts(atom)
                    }
                    _ => Err(LatexParserError::UnknownCommand(cmd, offset)),
                }
            }
            other => Err(LatexParserError::UnexpectedToken {
                expected: "expression atom",
                found: Some(other),
                offset,
            }),
        }
    }

    /// Parses scripts (`_` and `^`) after any atom, accepting single token or `{ ... }` (Fix B4).
    fn parse_scripts(&mut self, mut expr: PirtmExpr) -> Result<PirtmExpr, LatexParserError> {
        while matches!(self.peek(), Some(TokenKind::Underscore) | Some(TokenKind::Caret)) {
            match self.advance().unwrap().kind {
                TokenKind::Underscore => {
                    let sub_expr = self.parse_script_target()?;
                    expr = PirtmExpr::tensor_node("sub", 0, vec![sub_expr], vec![], expr, None);
                }
                TokenKind::Caret => {
                    let sup_expr = self.parse_script_target()?;
                    expr = PirtmExpr::tensor_node("sup", 0, vec![], vec![sup_expr], expr, None);
                }
                _ => unreachable!(),
            }
        }
        Ok(expr)
    }

    /// For identifiers, if immediately followed by `_`, merges subscript into the variable name (e.g. x_1, x_{12}).
    fn parse_ident_scripts(&mut self, base_name: String) -> Result<String, LatexParserError> {
        if self.peek() == Some(&TokenKind::Underscore) {
            self.advance();
            let sub_str = self.parse_script_string()?;
            Ok(format!("{}_{}", base_name, sub_str))
        } else {
            Ok(base_name)
        }
    }

    fn parse_script_string(&mut self) -> Result<String, LatexParserError> {
        let offset = self.current_offset();
        match self.advance() {
            Some(Token { kind: TokenKind::LBrace, .. }) => {
                let mut acc = String::new();
                while let Some(t) = self.peek() {
                    if *t == TokenKind::RBrace {
                        self.advance();
                        return Ok(acc);
                    }
                    let tok = self.advance().unwrap();
                    match tok.kind {
                        TokenKind::Number(n) => acc.push_str(&n),
                        TokenKind::Ident(i) => acc.push_str(&i),
                        _ => {}
                    }
                }
                Err(LatexParserError::UnexpectedToken {
                    expected: "}",
                    found: None,
                    offset,
                })
            }
            Some(Token { kind: TokenKind::Number(n), .. }) => Ok(n),
            Some(Token { kind: TokenKind::Ident(i), .. }) => Ok(i),
            other => Err(LatexParserError::UnexpectedToken {
                expected: "subscript target",
                found: other.map(|t| t.kind),
                offset,
            }),
        }
    }

    fn parse_script_target(&mut self) -> Result<PirtmExpr, LatexParserError> {
        let offset = self.current_offset();
        if self.peek() == Some(&TokenKind::LBrace) {
            self.advance();
            let inner = self.parse_bp(0, false)?;
            self.expect(&TokenKind::RBrace, "}")?;
            Ok(inner)
        } else {
            // Single token target
            match self.peek() {
                Some(TokenKind::Number(_)) | Some(TokenKind::Ident(_)) => self.parse_prefix(),
                other => Err(LatexParserError::UnexpectedToken {
                    expected: "script argument",
                    found: other.cloned(),
                    offset,
                }),
            }
        }
    }

    /// Resolves an identifier: checks de Bruijn bound variable stack first, then dynamic PrimeRegistry.
    fn resolve_variable(&mut self, name: &str) -> PirtmExpr {
        if let Some(pos) = self.bound_stack.iter().rev().position(|s| s == name) {
            PirtmExpr::BoundVar { index: pos as u32 }
        } else {
            let prime = self.registry.resolve(name);
            PirtmExpr::FreeVar {
                name: name.to_string(),
                prime,
            }
        }
    }

    /// Parses `\frac{num}{den}` with exact arity 2 (Fix B5).
    fn parse_frac(&mut self, offset: usize) -> Result<PirtmExpr, LatexParserError> {
        self.expect(&TokenKind::LBrace, "{")
            .map_err(|_| LatexParserError::ArityMismatch("frac".into(), 2, offset))?;
        let num_expr = self.parse_bp(0, false)?;
        self.expect(&TokenKind::RBrace, "}")
            .map_err(|_| LatexParserError::ArityMismatch("frac".into(), 2, offset))?;

        self.expect(&TokenKind::LBrace, "{")
            .map_err(|_| LatexParserError::ArityMismatch("frac".into(), 2, offset))?;
        let den_expr = self.parse_bp(0, false)?;
        self.expect(&TokenKind::RBrace, "}")
            .map_err(|_| LatexParserError::ArityMismatch("frac".into(), 2, offset))?;

        // If both numerator and denominator evaluate to Num, fold into BigRational
        if let (PirtmExpr::Num(n), PirtmExpr::Num(d)) = (&num_expr, &den_expr) {
            if d.is_zero() {
                return Err(LatexParserError::DivisionByZero(offset));
            }
            let q = n / d;
            return self.parse_scripts(PirtmExpr::Num(q));
        }

        let ratio = PirtmExpr::BinaryOp {
            op: BinOpKind::Mul,
            left: Box::new(num_expr),
            right: Box::new(den_expr),
        };
        self.parse_scripts(ratio)
    }

    /// Parses fixpoint binders `\mu X.\ body` or `\nu X.\ body` (Fix C4).
    fn parse_fixpoint(&mut self, cmd: &str, offset: usize) -> Result<PirtmExpr, LatexParserError> {
        let kind = if cmd == "mu" {
            FixpointKind::Mu
        } else {
            FixpointKind::Nu
        };

        let binder_tok = self.advance().ok_or(LatexParserError::UnexpectedToken {
            expected: "binder variable name",
            found: None,
            offset,
        })?;

        let var_name = match binder_tok.kind {
            TokenKind::Ident(s) => s,
            other => {
                return Err(LatexParserError::UnexpectedToken {
                    expected: "identifier",
                    found: Some(other),
                    offset,
                });
            }
        };

        self.expect(&TokenKind::Dot, ".")?;

        self.bound_stack.push(var_name);
        let body = self.parse_bp(0, false)?;
        self.bound_stack.pop();

        // Calculate default Lipschitz constant heuristic
        let lip = self.estimate_lipschitz(&body);

        let expr = PirtmExpr::unroll(
            kind,
            10, // default iteration unroll depth
            BigRational::zero(),
            lip.clone(),
            body,
            Some(LipschitzWitness {
                constant: lip,
                proof_tag: "canonical_unroll".to_string(),
            }),
        );
        self.parse_scripts(expr)
    }

    /// Parses big operators like `\sum_{i=1}^n body` into TensorNode.
    fn parse_big_operator(&mut self, op_name: &str, _offset: usize) -> Result<PirtmExpr, LatexParserError> {
        let mut subs = Vec::new();
        let mut sups = Vec::new();

        while matches!(self.peek(), Some(TokenKind::Underscore) | Some(TokenKind::Caret)) {
            match self.advance().unwrap().kind {
                TokenKind::Underscore => {
                    subs.push(self.parse_script_target()?);
                }
                TokenKind::Caret => {
                    sups.push(self.parse_script_target()?);
                }
                _ => unreachable!(),
            }
        }

        let body = self.parse_bp(5, false)?;
        let prime = self.registry.resolve(op_name);
        let node = PirtmExpr::tensor_node(op_name, prime, subs, sups, body, None);
        self.parse_scripts(node)
    }

    fn estimate_lipschitz(&self, expr: &PirtmExpr) -> BigRational {
        match expr {
            PirtmExpr::BoundVar { index: 0 } => BigRational::one(),
            PirtmExpr::Scale { coefficient, expr } => {
                coefficient * self.estimate_lipschitz(expr)
            }
            PirtmExpr::BinaryOp { op: BinOpKind::Add, left, right } => {
                self.estimate_lipschitz(left) + self.estimate_lipschitz(right)
            }
            PirtmExpr::Num(_) | PirtmExpr::FreeVar { .. } | PirtmExpr::BoundVar { .. } => {
                BigRational::zero()
            }
            _ => BigRational::one(),
        }
    }

    fn parse_rational_string(&self, s: &str, offset: usize) -> Result<BigRational, LatexParserError> {
        if let Some((int_part, frac_part)) = s.split_once('.') {
            let mut num_str = int_part.to_string();
            num_str.push_str(frac_part);
            let num: BigInt = num_str.parse().map_err(|_| LatexParserError::UnexpectedToken {
                expected: "valid number",
                found: Some(TokenKind::Number(s.to_string())),
                offset,
            })?;
            let mut den = BigInt::one();
            for _ in 0..frac_part.len() {
                den *= 10;
            }
            Ok(BigRational::new(num, den))
        } else {
            let int_val: BigInt = s.parse().map_err(|_| LatexParserError::UnexpectedToken {
                expected: "valid integer",
                found: Some(TokenKind::Number(s.to_string())),
                offset,
            })?;
            Ok(BigRational::from_integer(int_val))
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_precedence_and_paren() {
        let mut reg = PrimeRegistry::new();
        // 1 + 2 * 3
        let expr = LatexParser::parse("1 + 2 \\cdot 3", &mut reg).unwrap();
        // Expect: 1 + (2 * 3)
        match expr {
            PirtmExpr::BinaryOp { op: BinOpKind::Add, left, right } => {
                assert_eq!(*left, PirtmExpr::Num(BigRational::one()));
                match *right {
                    PirtmExpr::Scale { coefficient, expr } => {
                        assert_eq!(coefficient, BigRational::from_integer(2.into()));
                        assert_eq!(*expr, PirtmExpr::Num(BigRational::from_integer(3.into())));
                    }
                    PirtmExpr::BinaryOp { op: BinOpKind::Mul, .. } => {}
                    _ => panic!("Expected Mul or Scale, got {:?}", right),
                }
            }
            _ => panic!("Expected Add root, got {:?}", expr),
        }
    }

    #[test]
    fn test_fixpoint_half_x_plus_one() {
        let mut reg = PrimeRegistry::new();
        let input = "\\mu X. \\frac{1}{2} X + 1";
        let expr = LatexParser::parse(input, &mut reg).unwrap();
        match expr {
            PirtmExpr::Unroll { kind, body, lip, .. } => {
                assert_eq!(kind, FixpointKind::Mu);
                assert_eq!(lip, BigRational::new(1.into(), 2.into()));
                match *body {
                    PirtmExpr::BinaryOp { op: BinOpKind::Add, left, right } => {
                        assert_eq!(*left, PirtmExpr::scale(BigRational::new(1.into(), 2.into()), PirtmExpr::BoundVar { index: 0 }));
                        assert_eq!(*right, PirtmExpr::Num(BigRational::one()));
                    }
                    _ => panic!("Expected Add in body, got {:?}", body),
                }
            }
            _ => panic!("Expected Unroll root, got {:?}", expr),
        }
    }

    #[test]
    fn test_rejects_trailing() {
        let mut reg = PrimeRegistry::new();
        let res = LatexParser::parse("1 + 2 trailing_garbage", &mut reg);
        assert!(matches!(res, Err(LatexParserError::TrailingTokens(_))));
    }

    #[test]
    fn test_frac_arity_mismatch() {
        let mut reg = PrimeRegistry::new();
        let res = LatexParser::parse("\\frac{1}", &mut reg);
        assert!(matches!(res, Err(LatexParserError::ArityMismatch(..))));
    }

    #[test]
    fn test_rejects_unknown() {
        let mut reg = PrimeRegistry::new();
        let res = LatexParser::parse("\\someCompletelyUnknownCommand", &mut reg);
        assert!(matches!(res, Err(LatexParserError::UnknownCommand(..))));
    }
}
