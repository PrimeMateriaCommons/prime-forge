//! # prime-cite-attr
//!
//! Procedural macro `#[lean_certified]` for the PRIME L1 citation surface.
//!
//! ## Usage
//!
//! ```rust,ignore
//! use prime_cite_attr::lean_certified;
//!
//! #[lean_certified(
//!     path       = "PRIME/kernel/lean/TextRequest.lex.tex",
//!     theorem    = "TextRequest.dispatch",
//!     attestation = "blake3:d3d4958c…",
//!     cone       = ["propext", "Quot.sound", "Classical.choice"],
//!     citation_status = "provisional"
//! )]
//! pub fn dispatch(input: &[u8]) -> Vec<u8> { todo!() }
//! ```
//!
//! The macro:
//! 1. Validates all required fields at compile time.
//! 2. Emits a `#[link_section = ".prism-citations"]` static containing the
//!    citation record as a length-prefixed JSON blob.
//! 3. Is otherwise **inert** — it does not alter the function body.

use proc_macro::TokenStream;
use proc_macro2::TokenStream as TokenStream2;
use quote::quote;
use syn::{
    parse::{Parse, ParseStream},
    parse_macro_input,
    punctuated::Punctuated,
    Expr, ExprArray, ExprLit, ItemFn, Lit, Meta, MetaNameValue, Token,
};

// ---------------------------------------------------------------------------
// Attribute argument parser
// ---------------------------------------------------------------------------

struct CitationArgs {
    path: String,
    theorem: String,
    attestation: String,
    cone: Vec<String>,
    citation_status: String,
}

impl Parse for CitationArgs {
    fn parse(input: ParseStream) -> syn::Result<Self> {
        let metas = Punctuated::<Meta, Token![,]>::parse_terminated(input)?;

        let mut path = None;
        let mut theorem = None;
        let mut attestation = None;
        let mut cone: Vec<String> = Vec::new();
        let mut citation_status = Some("provisional".to_string());

        for meta in metas {
            match &meta {
                Meta::NameValue(MetaNameValue { path: p, value, .. }) => {
                    let key = p.get_ident().map(|i| i.to_string()).unwrap_or_default();
                    match key.as_str() {
                        "path" => {
                            if let Expr::Lit(ExprLit { lit: Lit::Str(s), .. }) = value {
                                path = Some(s.value());
                            }
                        }
                        "theorem" => {
                            if let Expr::Lit(ExprLit { lit: Lit::Str(s), .. }) = value {
                                theorem = Some(s.value());
                            }
                        }
                        "attestation" => {
                            if let Expr::Lit(ExprLit { lit: Lit::Str(s), .. }) = value {
                                attestation = Some(s.value());
                            }
                        }
                        "citation_status" => {
                            if let Expr::Lit(ExprLit { lit: Lit::Str(s), .. }) = value {
                                let v = s.value();
                                if v != "provisional" && v != "established" {
                                    return Err(syn::Error::new_spanned(
                                        value,
                                        "citation_status must be \"provisional\" or \"established\"",
                                    ));
                                }
                                citation_status = Some(v);
                            }
                        }
                        "cone" => {
                            if let Expr::Array(ExprArray { elems, .. }) = value {
                                for elem in elems {
                                    if let Expr::Lit(ExprLit { lit: Lit::Str(s), .. }) = elem {
                                        cone.push(s.value());
                                    }
                                }
                            }
                        }
                        other => {
                            return Err(syn::Error::new_spanned(
                                p,
                                format!("unknown lean_certified key: `{other}`"),
                            ));
                        }
                    }
                }
                _ => {
                    return Err(syn::Error::new_spanned(
                        &meta,
                        "lean_certified expects key = value pairs",
                    ));
                }
            }
        }

        Ok(CitationArgs {
            path: path.ok_or_else(|| input.error("missing `path`"))?,
            theorem: theorem.ok_or_else(|| input.error("missing `theorem`"))?,
            attestation: attestation.ok_or_else(|| input.error("missing `attestation`"))?,
            cone,
            citation_status: citation_status.unwrap(),
        })
    }
}

// ---------------------------------------------------------------------------
// Macro entry point
// ---------------------------------------------------------------------------

/// Attach a Lean theorem citation to a Rust function.
///
/// Embeds a `.prism-citations` static record in the compiled binary.
/// The record is **inert at runtime** — enforcement is performed by the
/// external `prime-cite-verify` tool.
#[proc_macro_attribute]
pub fn lean_certified(attr: TokenStream, item: TokenStream) -> TokenStream {
    let args = parse_macro_input!(attr as CitationArgs);
    let func = parse_macro_input!(item as ItemFn);

    let symbol_name = func.sig.ident.to_string();
    let crate_name = std::env::var("CARGO_PKG_NAME").unwrap_or_else(|_| "unknown".into());

    let cone_json: String = {
        let items: Vec<String> = args.cone.iter().map(|s| format!("\"{}\"", s)).collect();
        format!("[{}]", items.join(","))
    };

    // Build the JSON record
    let json = format!(
        r#"{{"format":"prism/citations/1","symbol":"{symbol}","crate":"{krate}","path":"{path}","theorem":"{theorem}","attestation":"{att}","cone":{cone},"citation_status":"{status}"}}"#,
        symbol = symbol_name,
        krate = crate_name,
        path = args.path,
        theorem = args.theorem,
        att = args.attestation,
        cone = cone_json,
        status = args.citation_status,
    );

    // Static section name: .prism-citations (ELF) / __DATA,__prism_cit (Mach-O)
    // We use a unique symbol per annotated function to allow linker deduplication.
    let static_ident = quote::format_ident!(
        "__PRIME_CITATION_{}",
        symbol_name.to_uppercase().replace(|c: char| !c.is_alphanumeric(), "_")
    );
    let json_bytes = json.as_bytes().to_vec();
    let len = json_bytes.len();

    let section_attr = if cfg!(target_os = "macos") {
        quote! { #[link_section = "__DATA,__prism_cit"] }
    } else {
        quote! { #[link_section = ".prism-citations"] }
    };

    let expanded: TokenStream2 = quote! {
        #section_attr
        #[used]
        #[allow(non_upper_case_globals)]
        static #static_ident: [u8; #len] = [#(#json_bytes),*];

        #func
    };

    expanded.into()
}
