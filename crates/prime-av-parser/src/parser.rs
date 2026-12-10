use crate::ast::{AvFile, AvHeader, AvMetadata, TensorResult, TensorValue};
use crate::error::AvError;

/// A token produced by the `.av` tokenizer.
#[derive(Debug, Clone, PartialEq)]
enum Token {
    Keyword(String),   // av, tensors, meta, end
    Ident(String),
    StringLiteral(String),
    Number(f64),
    Colon,
    LBracket,   // [
    RBracket,   // ]
    LBrace,     // {
    RBrace,     // }
    Comma,
    Newline,
    Eof,
}

#[derive(Debug, Clone, PartialEq, Eq)]
struct Tokenizer {
    chars: Vec<char>,
    pos: usize,
}

impl Tokenizer {
    fn new(input: &str) -> Self {
        Self {
            chars: input.chars().collect(),
            pos: 0,
        }
    }

    fn peek(&self) -> Option<char> {
        self.chars.get(self.pos).copied()
    }

    fn next(&mut self) -> Option<char> {
        let c = self.chars.get(self.pos).copied();
        self.pos += 1;
        c
    }

    fn skip_whitespace(&mut self) {
        while let Some(c) = self.peek() {
            match c {
                ' ' | '\t' | '\r' => {
                    self.next();
                }
                _ => break,
            }
        }
    }

    fn tokenize(&mut self) -> Result<Vec<Token>, AvError> {
        let mut tokens = Vec::new();
        loop {
            self.skip_whitespace();
            let c = match self.peek() {
                Some(c) => c,
                None => break,
            };
            match c {
                '\n' => {
                    self.next();
                    tokens.push(Token::Newline);
                }
                ':' => {
                    self.next();
                    tokens.push(Token::Colon);
                }
                '[' => {
                    self.next();
                    tokens.push(Token::LBracket);
                }
                ']' => {
                    self.next();
                    tokens.push(Token::RBracket);
                }
                '{' => {
                    self.next();
                    tokens.push(Token::LBrace);
                }
                '}' => {
                    self.next();
                    tokens.push(Token::RBrace);
                }
                ',' => {
                    self.next();
                    tokens.push(Token::Comma);
                }
                '"' => {
                    tokens.push(self.read_string()?);
                }
                c if c.is_ascii_alphabetic() || c == '_' => {
                    tokens.push(self.read_ident_or_keyword()?);
                }
                c if c.is_ascii_digit() || c == '-' || c == '+' => {
                    tokens.push(self.read_number()?);
                }
                _ => {
                    return Err(AvError::Tokenizer(format!(
                        "unexpected character {c:?} at offset {}",
                        self.pos
                    )));
                }
            }
        }
        tokens.push(Token::Eof);
        Ok(tokens)
    }

    fn read_string(&mut self) -> Result<Token, AvError> {
        self.next(); // consume opening quote
        let mut s = String::new();
        loop {
            match self.peek() {
                Some('"') => {
                    self.next();
                    return Ok(Token::StringLiteral(s));
                }
                Some(c) => {
                    s.push(c);
                    self.next();
                }
                None => {
                    return Err(AvError::Tokenizer(
                        "unterminated string literal".to_string(),
                    ));
                }
            }
        }
    }

    fn read_ident_or_keyword(&mut self) -> Result<Token, AvError> {
        let mut s = String::new();
        while let Some(c) = self.peek() {
            if c.is_ascii_alphanumeric() || c == '_' || c == '-' {
                s.push(c);
                self.next();
            } else {
                break;
            }
        }
        let keyword = match s.as_str() {
            "av" | "tensors" | "meta" | "end" => Token::Keyword(s.clone()),
            _ => Token::Ident(s),
        };
        Ok(keyword)
    }

    fn read_number(&mut self) -> Result<Token, AvError> {
        let mut s = String::new();
        while let Some(c) = self.peek() {
            if c.is_ascii_alphanumeric() || c == '.' || c == '-' || c == '+' {
                s.push(c);
                self.next();
            } else {
                break;
            }
        }
        // A 64-hex-digit run is a content hash, not a number; preserve leading zeros.
        if s.len() == 64 && s.chars().all(|c| c.is_ascii_hexdigit()) {
            return Ok(Token::Ident(s));
        }
        let n: f64 = s
            .parse()
            .map_err(|_| AvError::Tokenizer(format!("invalid number {s:?}")))?;
        Ok(Token::Number(n))
    }
}

struct Parser {
    tokens: Vec<Token>,
    pos: usize,
}

impl Parser {
    fn new(tokens: Vec<Token>) -> Self {
        Self { tokens, pos: 0 }
    }

    fn peek(&self) -> &Token {
        self.tokens.get(self.pos).unwrap_or(&Token::Eof)
    }

    fn next(&mut self) -> Token {
        let t = self.tokens.get(self.pos).cloned().unwrap_or(Token::Eof);
        if !matches!(t, Token::Eof) {
            self.pos += 1;
        }
        t
    }

    fn offset(&self) -> usize {
        self.pos
    }

    fn expect_keyword(&mut self, kw: &'static str) -> Result<(), AvError> {
        match self.peek() {
            Token::Keyword(k) if *k == kw => {
                self.next();
                Ok(())
            }
            Token::Keyword(k) => Err(AvError::UnexpectedToken {
                expected: kw.to_string(),
                found: format!("keyword `{k}`"),
                offset: self.offset(),
            }),
            other => Err(AvError::UnexpectedToken {
                expected: kw.to_string(),
                found: format!("{other:?}"),
                offset: self.offset(),
            }),
        }
    }

    fn expect_colon(&mut self) -> Result<(), AvError> {
        match self.peek() {
            Token::Colon => {
                self.next();
                Ok(())
            }
            other => Err(AvError::UnexpectedToken {
                expected: "':'".to_string(),
                found: format!("{other:?}"),
                offset: self.offset(),
            }),
        }
    }

    fn expect_newline(&mut self) -> Result<(), AvError> {
        match self.peek() {
            Token::Newline => {
                self.next();
                Ok(())
            }
            other => Err(AvError::UnexpectedToken {
                expected: "newline".to_string(),
                found: format!("{other:?}"),
                offset: self.offset(),
            }),
        }
    }

    fn parse_hash(&mut self) -> Result<String, AvError> {
        match self.peek() {
            Token::Ident(algo) if algo == "sha256" => {
                // κ-label form: `sha256:<64hex>` (ADR-0069 / ADR-0071)
                self.next();
                self.expect_colon()?;
                match self.peek() {
                    Token::Ident(hash) => {
                        let hash = hash.clone();
                        self.next();
                        if hash.len() != 64 || !hash.chars().all(|c| c.is_ascii_hexdigit()) {
                            return Err(AvError::InvalidHash {
                                offset: self.offset(),
                                got: hash,
                            });
                        }
                        Ok(format!("sha256:{hash}"))
                    }
                    other => Err(AvError::UnexpectedToken {
                        expected: "64-hex-digit hash".to_string(),
                        found: format!("{other:?}"),
                        offset: self.offset(),
                    }),
                }
            }
            Token::Ident(s) => {
                // Legacy raw-hex form (pre-ADR-0071), accepted leniently on input.
                let hash = s.clone();
                self.next();
                if hash.len() != 64 || !hash.chars().all(|c| c.is_ascii_hexdigit()) {
                    return Err(AvError::InvalidHash {
                        offset: self.offset(),
                        got: hash,
                    });
                }
                Ok(hash)
            }
            other => Err(AvError::UnexpectedToken {
                expected: "κ-label `sha256:<64hex>` or 64-hex-digit hash".to_string(),
                found: format!("{other:?}"),
                offset: self.offset(),
            }),
        }
    }

    fn parse_version(&mut self) -> Result<String, AvError> {
        match self.peek() {
            Token::Ident(s) => {
                let v = s.clone();
                self.next();
                Ok(v)
            }
            Token::Number(n) => {
                let v = n.to_string();
                self.next();
                Ok(v)
            }
            other => Err(AvError::UnexpectedToken {
                expected: "version".to_string(),
                found: format!("{other:?}"),
                offset: self.offset(),
            }),
        }
    }

    fn parse_header(&mut self) -> Result<AvHeader, AvError> {
        self.expect_keyword("av")?;
        self.expect_colon()?;
        let magic = match self.peek() {
            Token::Ident(s) => {
                let m = s.clone();
                if m != "PIRTM-AV" {
                    return Err(AvError::UnexpectedToken {
                        expected: "PIRTM-AV".to_string(),
                        found: format!("magic `{m}`"),
                        offset: self.offset(),
                    });
                }
                self.next();
                Ok(m)
            }
            other => Err(AvError::UnexpectedToken {
                expected: "PIRTM-AV".to_string(),
                found: format!("{other:?}"),
                offset: self.offset(),
            }),
        }?;
        self.skip_newlines();
        let version = self.parse_version()?;
        self.skip_newlines();
        let content_hash = self.parse_hash()?;
        self.skip_newlines();
        let holo_hash = self.parse_hash()?;
        self.skip_newlines();
        let source_hash = self.parse_hash()?;
        self.expect_newline()?;
        Ok(AvHeader {
            magic,
            version,
            content_hash,
            holo_hash,
            source_hash,
        })
    }

    fn skip_newlines(&mut self) {
        while matches!(self.peek(), Token::Newline) {
            self.next();
        }
    }

    fn parse_tensor_value(&mut self) -> Result<TensorValue, AvError> {
        match self.peek() {
            Token::StringLiteral(s) => {
                let v = s.clone();
                self.next();
                Ok(TensorValue::String(v))
            }
            Token::Number(n) => {
                let v = *n;
                self.next();
                Ok(TensorValue::Number(v))
            }
            Token::LBracket => self.parse_array(),
            Token::LBrace => self.parse_object(),
            other => Err(AvError::UnexpectedToken {
                expected: "tensor value".to_string(),
                found: format!("{other:?}"),
                offset: self.offset(),
            }),
        }
    }

    fn parse_array(&mut self) -> Result<TensorValue, AvError> {
        self.next(); // consume '['
        let mut items = Vec::new();
        loop {
            self.skip_newlines();
            match self.peek() {
                Token::RBracket => {
                    self.next();
                    break;
                }
                Token::Comma => {
                    self.next();
                    continue;
                }
                _ => {
                    items.push(self.parse_tensor_value()?);
                }
            }
        }
        Ok(TensorValue::Array(items))
    }

    fn parse_object(&mut self) -> Result<TensorValue, AvError> {
        self.next(); // consume '{'
        let mut fields = Vec::new();
        loop {
            self.skip_newlines();
            match self.peek() {
                Token::RBrace => {
                    self.next();
                    break;
                }
                Token::Comma => {
                    self.next();
                    continue;
                }
                _ => {
                    let name = match self.peek() {
                        Token::Ident(s) => {
                            let n = s.clone();
                            self.next();
                            n
                        }
                        other => {
                            return Err(AvError::UnexpectedToken {
                                expected: "identifier".to_string(),
                                found: format!("{other:?}"),
                                offset: self.offset(),
                            })
                        }
                    };
                    self.expect_colon()?;
                    self.skip_newlines();
                    let value = self.parse_tensor_value()?;
                    fields.push((name, value));
                }
            }
        }
        Ok(TensorValue::Object(fields))
    }

    fn parse_tensor_result(&mut self) -> Result<TensorResult, AvError> {
        let name = match self.peek() {
            Token::Ident(s) => {
                let n = s.clone();
                self.next();
                n
            }
            other => {
                return Err(AvError::UnexpectedToken {
                    expected: "tensor name".to_string(),
                    found: format!("{other:?}"),
                    offset: self.offset(),
                })
            }
        };
        self.expect_colon()?;
        self.skip_newlines();
        let value = self.parse_tensor_value()?;
        let annotation = match self.peek() {
            Token::StringLiteral(s) => {
                let a = s.clone();
                self.next();
                Some(a)
            }
            _ => None,
        };
        self.expect_newline()?;
        Ok(TensorResult {
            name,
            value,
            annotation,
        })
    }

    fn parse_tensor_block(&mut self) -> Result<Vec<TensorResult>, AvError> {
        self.expect_keyword("tensors")?;
        self.expect_colon()?;
        self.expect_newline()?;

        let mut results = Vec::new();
        loop {
            match self.peek() {
                Token::Keyword(k) if *k == "meta" => break,
                Token::Keyword(k) if *k == "end" => break,
                Token::Eof => break,
                _ => results.push(self.parse_tensor_result()?),
            }
        }

        if results.is_empty() {
            return Err(AvError::EmptyTensorBlock {
                offset: self.offset(),
            });
        }

        Ok(results)
    }

    fn parse_metadata(&mut self) -> Result<AvMetadata, AvError> {
        self.expect_keyword("meta")?;
        self.expect_colon()?;
        self.expect_newline()?;

        let mut fields = Vec::new();
        loop {
            match self.peek() {
                Token::Keyword(k) if *k == "end" => break,
                Token::Eof => break,
                _ => {
                    let name = match self.peek() {
                        Token::Ident(s) => {
                            let n = s.clone();
                            self.next();
                            n
                        }
                        other => {
                            return Err(AvError::UnexpectedToken {
                                expected: "metadata field name".to_string(),
                                found: format!("{other:?}"),
                                offset: self.offset(),
                            })
                        }
                    };
                    self.expect_colon()?;
                    self.skip_newlines();
                    let value = match self.peek() {
                        Token::StringLiteral(s) => {
                            let v = s.clone();
                            self.next();
                            v
                        }
                        other => {
                            return Err(AvError::UnexpectedToken {
                                expected: "string literal".to_string(),
                                found: format!("{other:?}"),
                                offset: self.offset(),
                            })
                        }
                    };
                    fields.push((name, value));
                    self.expect_newline()?;
                }
            }
        }

        Ok(AvMetadata { fields })
    }

    fn parse_trailer(&mut self) -> Result<(), AvError> {
        self.expect_keyword("end")?;
        self.expect_colon()?;
        self.expect_newline()?;
        match self.peek() {
            Token::Eof => Ok(()),
            _other => Err(AvError::TrailingTokens {
                offset: self.offset(),
            }),
        }
    }

    fn parse(mut self) -> Result<AvFile, AvError> {
        let header = self.parse_header()?;
        let tensors = self.parse_tensor_block()?;
        let metadata = self.parse_metadata()?;
        self.parse_trailer()?;
        Ok(AvFile {
            header,
            tensors,
            metadata,
        })
    }
}

/// Parse a `.av` transport record from its source text.
pub fn parse(input: &str) -> Result<AvFile, AvError> {
    let mut tokenizer = Tokenizer::new(input);
    let tokens = tokenizer.tokenize()?;
    let parser = Parser::new(tokens);
    parser.parse()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_reference_av() {
        let input = include_str!("../../../docs/adr/artifact-family/corpus/av/positive/reference.av");
        let result = parse(input);
        assert!(result.is_ok(), "reference.av should parse: {:?}", result.err());
        let av = result.unwrap();
        assert_eq!(av.header.magic, "PIRTM-AV");
        assert_eq!(av.header.version, "1");
        assert_eq!(av.tensors.len(), 3);
        assert_eq!(av.metadata.fields.len(), 3);
    }

    #[test]
    fn parses_minimal_av() {
        let input = include_str!("../../../docs/adr/artifact-family/corpus/av/positive/minimal.av");
        let result = parse(input);
        assert!(result.is_ok(), "minimal.av should parse: {:?}", result.err());
        let av = result.unwrap();
        assert_eq!(av.tensors.len(), 1);
        assert_eq!(av.tensors[0].name, "x");
    }

    #[test]
    fn rejects_missing_content_hash() {
        let input = include_str!("../../../docs/adr/artifact-family/corpus/av/negative/missing-content-hash.av");
        let err = parse(input).unwrap_err();
        assert!(err.is_malformed());
    }

    #[test]
    fn rejects_missing_holo_hash() {
        let input = include_str!("../../../docs/adr/artifact-family/corpus/av/negative/missing-holo-hash.av");
        let err = parse(input).unwrap_err();
        assert!(err.is_malformed());
    }

    #[test]
    fn rejects_missing_source_hash() {
        let input = include_str!("../../../docs/adr/artifact-family/corpus/av/negative/missing-source-pirtm-hash.av");
        let err = parse(input).unwrap_err();
        assert!(err.is_malformed());
    }

    #[test]
    fn rejects_invalid_hash_length() {
        let input = include_str!("../../../docs/adr/artifact-family/corpus/av/negative/invalid-hash-length.av");
        let err = parse(input).unwrap_err();
        assert!(err.is_malformed());
    }

    #[test]
    fn rejects_empty_tensor_block() {
        let input = include_str!("../../../docs/adr/artifact-family/corpus/av/negative/empty-tensor-block.av");
        let err = parse(input).unwrap_err();
        assert!(err.is_malformed());
    }

    #[test]
    fn rejects_unknown_field() {
        let input = include_str!("../../../docs/adr/artifact-family/corpus/av/negative/unknown-field.av");
        let err = parse(input).unwrap_err();
        assert!(err.is_malformed());
    }

    #[test]
    fn rejects_trailing_bytes() {
        let input = include_str!("../../../docs/adr/artifact-family/corpus/av/negative/trailing-bytes.av");
        let err = parse(input).unwrap_err();
        assert!(err.is_malformed());
    }
    #[test]
    fn schema_validates_positive_corpus() {
        // Schema validator must accept all positive corpus files
        let schema = crate::av_schema_validator().expect("schema loads");
        
        let input = include_str!("../../../docs/adr/artifact-family/corpus/av/positive/reference.av");
        let json = crate::av_to_json_for_schema(input).expect("converts to JSON");
        assert!(schema.is_valid(&json), "schema must accept reference.av");
        
        let input = include_str!("../../../docs/adr/artifact-family/corpus/av/positive/minimal.av");
        let json = crate::av_to_json_for_schema(input).expect("converts to JSON");
        assert!(schema.is_valid(&json), "schema must accept minimal.av");
    }

    #[test]
    fn schema_rejects_negative_corpus() {
        // Schema validator must reject all negative corpus files
        let schema = crate::av_schema_validator().expect("schema loads");
        
        let input = include_str!("../../../docs/adr/artifact-family/corpus/av/negative/missing-content-hash.av");
        let json = crate::av_to_json_for_schema(input).expect("converts to JSON");
        assert!(!schema.is_valid(&json), "schema must reject missing-content-hash.av");
        
        let input = include_str!("../../../docs/adr/artifact-family/corpus/av/negative/missing-holo-hash.av");
        let json = crate::av_to_json_for_schema(input).expect("converts to JSON");
        assert!(!schema.is_valid(&json), "schema must reject missing-holo-hash.av");
        
        let input = include_str!("../../../docs/adr/artifact-family/corpus/av/negative/missing-source-pirtm-hash.av");
        let json = crate::av_to_json_for_schema(input).expect("converts to JSON");
        assert!(!schema.is_valid(&json), "schema must reject missing-source-pirtm-hash.av");
        
        let input = include_str!("../../../docs/adr/artifact-family/corpus/av/negative/invalid-hash-length.av");
        let json = crate::av_to_json_for_schema(input).expect("converts to JSON");
        assert!(!schema.is_valid(&json), "schema must reject invalid-hash-length.av");
        
        let input = include_str!("../../../docs/adr/artifact-family/corpus/av/negative/empty-tensor-block.av");
        let json = crate::av_to_json_for_schema(input).expect("converts to JSON");
        assert!(!schema.is_valid(&json), "schema must reject empty-tensor-block.av");
        
        let input = include_str!("../../../docs/adr/artifact-family/corpus/av/negative/trailing-bytes.av");
        let json = crate::av_to_json_for_schema(input).expect("converts to JSON");
        assert!(!schema.is_valid(&json), "schema must reject trailing-bytes.av");
        
        let input = include_str!("../../../docs/adr/artifact-family/corpus/av/negative/unknown-field.av");
        let json = crate::av_to_json_for_schema(input).expect("converts to JSON");
        assert!(!schema.is_valid(&json), "schema must reject unknown-field.av");
    }
}
