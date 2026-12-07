//! `#[pirtm::contractive]` — the L3 contractivity claim (ADR-0003, T1).
//!
//! The attribute is a **claim**, not a proof: it records the operator name the
//! programmer asserts is contractive. The backend's Sentinel Gate is what turns
//! the claim into a check (L3.1/L3.2).
//!
//! Forms:
//!   `#[pirtm::contractive(matrix = "xSpec")]`
//!   `#[pirtm::contractive]`
//!
//! The macro is a no-op on the function body: it passes the item through
//! unchanged and records the claim in a `const` the backend can read. A
//! function without the attribute is untouched (L3.3: pass-through, not
//! opt-out).

use proc_macro::TokenStream;
use quote::quote;
use syn::{parse_macro_input, Expr, ExprLit, ItemFn, Lit, Meta};

/// The recorded claim, emitted as a const the backend lowers.
struct Claim {
    operator: String,
}

fn parse_claim(attr: TokenStream) -> Claim {
    if attr.is_empty() {
        return Claim { operator: String::new() };
    }
    let meta: Meta = match syn::parse(attr) {
        Ok(m) => m,
        Err(_) => return Claim { operator: String::new() },
    };
    match meta {
        // #[pirtm::contractive] — no operator named.
        Meta::Path(_) => Claim { operator: String::new() },
        // #[pirtm::contractive(matrix = "xSpec")]
        Meta::NameValue(nv) => {
            if let Expr::Lit(ExprLit { lit: Lit::Str(s), .. }) = nv.value {
                Claim { operator: s.value() }
            } else {
                Claim { operator: String::new() }
            }
        }
        // #[pirtm::contractive("xSpec")]
        Meta::List(list) => {
            let s = list.tokens.to_string();
            Claim { operator: s.trim_matches('"').to_string() }
        }
    }
}

#[proc_macro_attribute]
pub fn contractive(attr: TokenStream, item: TokenStream) -> TokenStream {
    let input_fn = parse_macro_input!(item as ItemFn);
    let claim = parse_claim(attr);
    let operator = claim.operator;

    // The claim travels as a const with a stable, greppable name so the
    // backend can find it without re-parsing the attribute.
    let vis = &input_fn.vis;
    let ident = &input_fn.sig.ident;
    let const_name = syn::Ident::new(
        &format!("__PIRTM_CONTRACTIVE_{}", ident),
        ident.span(),
    );
    let operator_lit = syn::LitStr::new(&operator, ident.span());

    quote! {
        #input_fn

        #[doc(hidden)]
        #[allow(non_upper_case_globals)]
        #vis const #const_name: (&str, &str) = (#operator_lit, stringify!(#ident));
    }
    .into()
}