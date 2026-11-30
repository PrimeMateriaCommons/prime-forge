use thiserror::Error;

#[derive(Debug, Error, PartialEq, Eq)]
pub enum TokenizerError {
    #[error("Unexpected character '{0}' at position {1}")]
    UnexpectedChar(char, usize),
    #[error("Invalid numeric literal with multiple decimal points at position {0}")]
    InvalidNumber(usize),
    #[error("Unterminated comment or string at position {0}")]
    Unterminated(usize),
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum TokenKind {
    Number(String),
    Ident(String),
    Command(String),
    Plus,
    Minus,
    Star,
    Slash,
    Cdot,
    Equals,
    Lt,
    Gt,
    Underscore,
    Caret,
    LParen,
    RParen,
    LBrace,
    RBrace,
    EscapedLBrace,
    EscapedRBrace,
    Dot,
    Comma,
    Eof,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Token {
    pub kind: TokenKind,
    pub span: (usize, usize),
}

pub struct LatexTokenizer<'a> {
    input: &'a str,
    chars: Vec<(usize, char)>,
    pos: usize,
}

impl<'a> LatexTokenizer<'a> {
    pub fn new(input: &'a str) -> Self {
        let chars: Vec<(usize, char)> = input.char_indices().collect();
        Self {
            input,
            chars,
            pos: 0,
        }
    }

    fn peek(&self) -> Option<char> {
        self.chars.get(self.pos).map(|&(_, c)| c)
    }

    fn peek_next(&self) -> Option<char> {
        self.chars.get(self.pos + 1).map(|&(_, c)| c)
    }

    fn advance(&mut self) -> Option<(usize, char)> {
        if self.pos < self.chars.len() {
            let res = self.chars[self.pos];
            self.pos += 1;
            Some(res)
        } else {
            None
        }
    }

    fn current_offset(&self) -> usize {
        self.chars.get(self.pos).map(|&(idx, _)| idx).unwrap_or(self.input.len())
    }

    /// Tokenizes the full input string into a list of tokens.
    pub fn tokenize(&mut self) -> Result<Vec<Token>, TokenizerError> {
        let mut tokens = Vec::new();
        while let Some(c) = self.peek() {
            match c {
                // Whitespace
                ' ' | '\t' | '\r' | '\n' => {
                    self.advance();
                }
                // Comments (% to end-of-line)
                '%' => {
                    self.advance();
                    while let Some(sc) = self.peek() {
                        self.advance();
                        if sc == '\n' {
                            break;
                        }
                    }
                }
                // Math delimiters ($ or $$)
                '$' => {
                    let _start = self.current_offset();
                    self.advance();
                    if self.peek() == Some('$') {
                        self.advance();
                    }
                    // Delimiters can be ignored as outer framing
                }
                // Digits -> Number scan (Fix B7)
                '0'..='9' => {
                    let token = self.scan_number()?;
                    tokens.push(token);
                }
                // Backslash commands & escaped braces (Fix B8)
                '\\' => {
                    let start = self.current_offset();
                    self.advance();
                    match self.peek() {
                        Some('{') => {
                            self.advance();
                            tokens.push(Token {
                                kind: TokenKind::EscapedLBrace,
                                span: (start, self.current_offset()),
                            });
                        }
                        Some('}') => {
                            self.advance();
                            tokens.push(Token {
                                kind: TokenKind::EscapedRBrace,
                                span: (start, self.current_offset()),
                            });
                        }
                        Some(' ') | Some(',') | Some(';') | Some('!') => {
                            // LaTeX spacing commands: \ , \,, \;, \!
                            self.advance();
                            // Whitespace spacing: skip
                        }
                        Some(alpha) if alpha.is_ascii_alphabetic() => {
                            let mut cmd_name = String::new();
                            while let Some(ch) = self.peek() {
                                if ch.is_ascii_alphabetic() {
                                    cmd_name.push(ch);
                                    self.advance();
                                } else {
                                    break;
                                }
                            }
                            let end = self.current_offset();
                            // Intercept environment tags
                            if cmd_name == "begin" || cmd_name == "end" {
                                self.skip_environment_arg();
                                continue;
                            }
                            // Canonical command replacements
                            let kind = match cmd_name.as_str() {
                                "cdot" => TokenKind::Cdot,
                                "times" => TokenKind::Star,
                                _ => TokenKind::Command(cmd_name),
                            };
                            tokens.push(Token {
                                kind,
                                span: (start, end),
                            });
                        }
                        Some(other) => {
                            return Err(TokenizerError::UnexpectedChar(other, start));
                        }
                        None => {
                            return Err(TokenizerError::UnexpectedChar('\\', start));
                        }
                    }
                }
                // Identifiers
                'a'..='z' | 'A'..='Z' => {
                    let start = self.current_offset();
                    let mut ident = String::new();
                    while let Some(ch) = self.peek() {
                        if ch.is_ascii_alphabetic() {
                            ident.push(ch);
                            self.advance();
                        } else {
                            break;
                        }
                    }
                    let end = self.current_offset();
                    tokens.push(Token {
                        kind: TokenKind::Ident(ident),
                        span: (start, end),
                    });
                }
                // Operators & punctuation
                '+' => {
                    let start = self.current_offset();
                    self.advance();
                    tokens.push(Token {
                        kind: TokenKind::Plus,
                        span: (start, start + 1),
                    });
                }
                '-' => {
                    let start = self.current_offset();
                    self.advance();
                    tokens.push(Token {
                        kind: TokenKind::Minus,
                        span: (start, start + 1),
                    });
                }
                '*' => {
                    let start = self.current_offset();
                    self.advance();
                    tokens.push(Token {
                        kind: TokenKind::Star,
                        span: (start, start + 1),
                    });
                }
                '/' => {
                    let start = self.current_offset();
                    self.advance();
                    tokens.push(Token {
                        kind: TokenKind::Slash,
                        span: (start, start + 1),
                    });
                }
                '=' => {
                    let start = self.current_offset();
                    self.advance();
                    tokens.push(Token {
                        kind: TokenKind::Equals,
                        span: (start, start + 1),
                    });
                }
                '<' => {
                    let start = self.current_offset();
                    self.advance();
                    tokens.push(Token {
                        kind: TokenKind::Lt,
                        span: (start, start + 1),
                    });
                }
                '>' => {
                    let start = self.current_offset();
                    self.advance();
                    tokens.push(Token {
                        kind: TokenKind::Gt,
                        span: (start, start + 1),
                    });
                }
                '_' => {
                    let start = self.current_offset();
                    self.advance();
                    tokens.push(Token {
                        kind: TokenKind::Underscore,
                        span: (start, start + 1),
                    });
                }
                '^' => {
                    let start = self.current_offset();
                    self.advance();
                    tokens.push(Token {
                        kind: TokenKind::Caret,
                        span: (start, start + 1),
                    });
                }
                '(' => {
                    let start = self.current_offset();
                    self.advance();
                    tokens.push(Token {
                        kind: TokenKind::LParen,
                        span: (start, start + 1),
                    });
                }
                ')' => {
                    let start = self.current_offset();
                    self.advance();
                    tokens.push(Token {
                        kind: TokenKind::RParen,
                        span: (start, start + 1),
                    });
                }
                '{' => {
                    let start = self.current_offset();
                    self.advance();
                    tokens.push(Token {
                        kind: TokenKind::LBrace,
                        span: (start, start + 1),
                    });
                }
                '}' => {
                    let start = self.current_offset();
                    self.advance();
                    tokens.push(Token {
                        kind: TokenKind::RBrace,
                        span: (start, start + 1),
                    });
                }
                '.' => {
                    let start = self.current_offset();
                    self.advance();
                    tokens.push(Token {
                        kind: TokenKind::Dot,
                        span: (start, start + 1),
                    });
                }
                ',' => {
                    let start = self.current_offset();
                    self.advance();
                    tokens.push(Token {
                        kind: TokenKind::Comma,
                        span: (start, start + 1),
                    });
                }
                other => {
                    let start = self.current_offset();
                    return Err(TokenizerError::UnexpectedChar(other, start));
                }
            }
        }
        let eof_pos = self.input.len();
        tokens.push(Token {
            kind: TokenKind::Eof,
            span: (eof_pos, eof_pos),
        });
        Ok(tokens)
    }

    /// Scans a numeric literal with at most one decimal point (Fix B7).
    fn scan_number(&mut self) -> Result<Token, TokenizerError> {
        let start = self.current_offset();
        let mut s = String::new();
        let mut dot_seen = false;

        while let Some(c) = self.peek() {
            if c.is_ascii_digit() {
                s.push(c);
                self.advance();
            } else if c == '.' && !dot_seen {
                if let Some(next) = self.peek_next() {
                    if next.is_ascii_digit() {
                        dot_seen = true;
                        s.push(c);
                        self.advance();
                    } else {
                        break;
                    }
                } else {
                    break;
                }
            } else {
                break;
            }
        }
        let end = self.current_offset();
        Ok(Token {
            kind: TokenKind::Number(s),
            span: (start, end),
        })
    }

    fn skip_environment_arg(&mut self) {
        while let Some(c) = self.peek() {
            if c == ' ' || c == '\t' {
                self.advance();
            } else {
                break;
            }
        }
        if self.peek() == Some('{') {
            self.advance();
            while let Some(c) = self.peek() {
                self.advance();
                if c == '}' {
                    break;
                }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_scan_numbers() {
        let mut tok = LatexTokenizer::new("123 45.67 89");
        let tokens = tok.tokenize().unwrap();
        assert_eq!(
            tokens.into_iter().map(|t| t.kind).collect::<Vec<_>>(),
            vec![
                TokenKind::Number("123".into()),
                TokenKind::Number("45.67".into()),
                TokenKind::Number("89".into()),
                TokenKind::Eof,
            ]
        );
    }

    #[test]
    fn test_comments_and_escaped_braces() {
        let mut tok = LatexTokenizer::new("\\{ x \\} % this is a comment\n + 1");
        let tokens = tok.tokenize().unwrap();
        assert_eq!(
            tokens.into_iter().map(|t| t.kind).collect::<Vec<_>>(),
            vec![
                TokenKind::EscapedLBrace,
                TokenKind::Ident("x".into()),
                TokenKind::EscapedRBrace,
                TokenKind::Plus,
                TokenKind::Number("1".into()),
                TokenKind::Eof,
            ]
        );
    }

    #[test]
    fn test_environment_skipping() {
        let mut tok = LatexTokenizer::new("\\begin{equation} \\mu X. X \\end{equation}");
        let tokens = tok.tokenize().unwrap();
        assert_eq!(
            tokens.into_iter().map(|t| t.kind).collect::<Vec<_>>(),
            vec![
                TokenKind::Command("mu".into()),
                TokenKind::Ident("X".into()),
                TokenKind::Dot,
                TokenKind::Ident("X".into()),
                TokenKind::Eof,
            ]
        );
    }
}
