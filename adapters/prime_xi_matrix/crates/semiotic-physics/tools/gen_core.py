#!/usr/bin/env python3
"""Generate src/SemioticPhysics.lex.tex (a LexLean semantic module).

The .lex.tex file is the authoritative source for LexLean. This script
constructs the typed intermediate representation for the formalization
of Symbolic Cognition Archeology (SCA), the Mirror Yantra operator,
arithmetic audit verification, and Yantra convergence dynamics.
"""
import json
import pathlib

# ---------- term / type helpers ----------
def named(m): return {"arguments": [], "kind": "named", "member": {"name": m}}
NAT = {"kind": "nat"}
BOOL = {"kind": "bool"}

def var(x): return {"kind": "var", "name": x}
def nat(v): return {"kind": "nat", "value": str(v)}
def boolean(v): return {"kind": "bool", "value": v}
def ctor(c, args=None, targs=None):
    return {"arguments": args or [], "constructor": {"name": c},
            "kind": "constructor", "type_arguments": targs or []}
def call(f, *args): return {"kind": "call", "function": {"name": f}, "arguments": list(args)}
def proj(v, f): return {"kind": "project", "field": f, "value": v}
def record(t, **fields):
    return {"kind": "record", "type": {"name": t}, "type_arguments": [],
            "fields": [{"field": k, "value": v} for k, v in fields.items()]}
def match(scrut, *branches):
    return {"kind": "match", "scrutinee": scrut,
            "branches": [{"binders": b, "constructor": {"name": c}, "body": body}
                         for c, b, body in branches]}
def eq(l, r): return {"kind": "eq", "left": l, "right": r}
def band(l, r): return {"kind": "and", "left": l, "right": r}
def bnot(v): return {"kind": "not", "value": v}
def add(l, r): return {"kind": "add", "left": l, "right": r}
def sub(l, r):
    return {"kind": "primitive", "operation": "subtract", "result": {"kind": "nat"}, "arguments": [l, r]}
def mul(l, r):
    return {"kind": "primitive", "operation": "multiply", "result": {"kind": "nat"}, "arguments": [l, r]}
def beq(l, r): return {"kind": "beq", "left": l, "right": r}
def blt(l, r): return {"kind": "blt", "left": l, "right": r}
def pand(l, r): return {"kind": "prop_and", "left": l, "right": r}

# ---------- proof helpers ----------
RFL = {"kind": "reflexivity"}
def cases(x, *branches):
    return {"kind": "cases", "scrutinee": x,
            "branches": [{"binders": b, "constructor": c, "proof": p} for c, b, p in branches]}
def both(*ps): return {"kind": "constructor", "branches": list(ps)}

def p(name, t): return {"name": name, "type": t}

def inductive(name, ctors):
    return {"kind": "inductive", "name": name, "parameters": [], "type_parameters": [],
            "constructors": [{"name": c, "fields": f} for c, f in ctors]}
def structure(name, fields):
    return {"kind": "structure", "name": name, "parameters": [], "type_parameters": [],
            "fields": [{"name": n, "type": t} for n, t in fields]}
def definition(name, params, result, body):
    return {"kind": "definition", "name": name, "axioms": [],
            "parameters": params, "result": result, "body": body}
def theorem(name, params, statement, proof):
    return {"kind": "theorem", "name": name, "axioms": [],
            "parameters": params, "statement": statement, "proof": proof}

D = []

# ================= 1. Types =================
GENRES = ["empiricalHypothesis", "symbolicModel", "philosophicalProvocation", "poeticExegesis"]
D.append(inductive("Genre", [(g, []) for g in GENRES]))

METAPHORS = ["typeA_validMetaphor", "typeB_categoryError"]
D.append(inductive("MetaphorKind", [(m, []) for m in METAPHORS]))

MORPHISMS = ["verifiedHomomorphism", "unmappedTalisman"]
D.append(inductive("MorphismStatus", [(s, []) for s in MORPHISMS]))

TARGETS = ["externalRelic", "observerCognition"]
D.append(inductive("EpistemicTarget", [(t, []) for t in TARGETS]))

MODES = ["speculativeProjection", "mirrorYantraReflection"]
D.append(inductive("AnalysisMode", [(m, []) for m in MODES]))

SITES = ["teotihuacan", "gizaPlateau", "gobekliTepe", "amazonNexus"]
D.append(inductive("SiteId", [(s, []) for s in SITES]))

DECISIONS = ["acceptedAsFormalModel", "acceptedAsHeuristicAnalogy",
             "rejectedAsCategoryError", "flaggedAsUnmappedTalisman", "rejectedAsHistoricalErasure"]
D.append(inductive("AuditDecision", [(d, []) for d in DECISIONS]))

GENRE_T, META_T, MORPH_T, TGT_T, MODE_T, SITE_T, DEC_T = (
    named(x) for x in ["Genre", "MetaphorKind", "MorphismStatus", "EpistemicTarget", "AnalysisMode", "SiteId", "AuditDecision"]
)

D.append(structure("SpeculativeClaim", [
    ("site", SITE_T),
    ("genre", GENRE_T),
    ("metaphor", META_T),
    ("morphism", MORPH_T),
    ("preservesArchaeologicalContext", BOOL)
]))
CLAIM_T = named("SpeculativeClaim")

D.append(structure("ArithmeticWitness", [
    ("decodedValue", NAT),
    ("factorA", NAT),
    ("factorB", NAT)
]))
WITNESS_T = named("ArithmeticWitness")

D.append(structure("YantraState", [
    ("curvature", NAT),
    ("depth", NAT)
]))
YANTRA_T = named("YantraState")

# ================= 2. Functions =================
D.append(definition("isEmpirical", [p("g", GENRE_T)], BOOL,
    match(var("g"),
          ("Genre.empiricalHypothesis", [], boolean(True)),
          ("Genre.symbolicModel", [], boolean(False)),
          ("Genre.philosophicalProvocation", [], boolean(False)),
          ("Genre.poeticExegesis", [], boolean(False)))))

D.append(definition("isFormalModel", [p("g", GENRE_T)], BOOL,
    match(var("g"),
          ("Genre.empiricalHypothesis", [], boolean(False)),
          ("Genre.symbolicModel", [], boolean(True)),
          ("Genre.philosophicalProvocation", [], boolean(False)),
          ("Genre.poeticExegesis", [], boolean(False)))))

D.append(definition("isAdmissibleMetaphor", [p("m", META_T)], BOOL,
    match(var("m"),
          ("MetaphorKind.typeA_validMetaphor", [], boolean(True)),
          ("MetaphorKind.typeB_categoryError", [], boolean(False)))))

D.append(definition("isCategoryError", [p("m", META_T)], BOOL,
    match(var("m"),
          ("MetaphorKind.typeA_validMetaphor", [], boolean(False)),
          ("MetaphorKind.typeB_categoryError", [], boolean(True)))))

D.append(definition("isMorphismGrounded", [p("s", MORPH_T)], BOOL,
    match(var("s"),
          ("MorphismStatus.verifiedHomomorphism", [], boolean(True)),
          ("MorphismStatus.unmappedTalisman", [], boolean(False)))))

D.append(definition("invertGaze", [p("m", MODE_T)], TGT_T,
    match(var("m"),
          ("AnalysisMode.speculativeProjection", [], ctor("EpistemicTarget.externalRelic")),
          ("AnalysisMode.mirrorYantraReflection", [], ctor("EpistemicTarget.observerCognition")))))

D.append(definition("isReflexiveTarget", [p("t", TGT_T)], BOOL,
    match(var("t"),
          ("EpistemicTarget.externalRelic", [], boolean(False)),
          ("EpistemicTarget.observerCognition", [], boolean(True)))))

D.append(definition("verifyComposite", [p("w", WITNESS_T)], BOOL,
    band(band(beq(mul(proj(var("w"), "factorA"), proj(var("w"), "factorB")),
                  proj(var("w"), "decodedValue")),
              blt(nat(1), proj(var("w"), "factorA"))),
         blt(nat(1), proj(var("w"), "factorB")))))

empirical_branch = match(proj(var("c"), "morphism"),
    ("MorphismStatus.unmappedTalisman", [], ctor("AuditDecision.flaggedAsUnmappedTalisman")),
    ("MorphismStatus.verifiedHomomorphism", [],
        match(proj(var("c"), "preservesArchaeologicalContext"),
              ("Bool.false", [], ctor("AuditDecision.rejectedAsHistoricalErasure")),
              ("Bool.true", [], ctor("AuditDecision.acceptedAsFormalModel")))))

symbolic_branch = match(proj(var("c"), "morphism"),
    ("MorphismStatus.verifiedHomomorphism", [], ctor("AuditDecision.acceptedAsFormalModel")),
    ("MorphismStatus.unmappedTalisman", [], ctor("AuditDecision.acceptedAsHeuristicAnalogy")))

valid_meta_branch = match(proj(var("c"), "genre"),
    ("Genre.empiricalHypothesis", [], empirical_branch),
    ("Genre.symbolicModel", [], symbolic_branch),
    ("Genre.philosophicalProvocation", [], ctor("AuditDecision.acceptedAsHeuristicAnalogy")),
    ("Genre.poeticExegesis", [], ctor("AuditDecision.acceptedAsHeuristicAnalogy")))

D.append(definition("auditClaim", [p("c", CLAIM_T)], DEC_T,
    match(proj(var("c"), "metaphor"),
          ("MetaphorKind.typeB_categoryError", [], ctor("AuditDecision.rejectedAsCategoryError")),
          ("MetaphorKind.typeA_validMetaphor", [], valid_meta_branch))))

D.append(definition("isAccepted", [p("d", DEC_T)], BOOL,
    match(var("d"),
          ("AuditDecision.acceptedAsFormalModel", [], boolean(True)),
          ("AuditDecision.acceptedAsHeuristicAnalogy", [], boolean(True)),
          ("AuditDecision.rejectedAsCategoryError", [], boolean(False)),
          ("AuditDecision.flaggedAsUnmappedTalisman", [], boolean(False)),
          ("AuditDecision.rejectedAsHistoricalErasure", [], boolean(False)))))

D.append(definition("isFormalModelAccepted", [p("d", DEC_T)], BOOL,
    match(var("d"),
          ("AuditDecision.acceptedAsFormalModel", [], boolean(True)),
          ("AuditDecision.acceptedAsHeuristicAnalogy", [], boolean(False)),
          ("AuditDecision.rejectedAsCategoryError", [], boolean(False)),
          ("AuditDecision.flaggedAsUnmappedTalisman", [], boolean(False)),
          ("AuditDecision.rejectedAsHistoricalErasure", [], boolean(False)))))

D.append(definition("isBindu", [p("s", YANTRA_T)], BOOL,
    beq(proj(var("s"), "curvature"), nat(0))))

D.append(definition("stepFlow", [p("s", YANTRA_T)], YANTRA_T,
    match(beq(proj(var("s"), "curvature"), nat(0)),
          ("Bool.true", [], var("s")),
          ("Bool.false", [],
           record("YantraState",
                  curvature=sub(proj(var("s"), "curvature"), nat(1)),
                  depth=add(proj(var("s"), "depth"), nat(1)))))))

# ================= 3. Theorems (All Axiom-Free) =================
D.append(theorem("mirror_yantra_inverts_gaze_to_observer", [],
    eq(call("invertGaze", ctor("AnalysisMode.mirrorYantraReflection")),
       ctor("EpistemicTarget.observerCognition")), RFL))

D.append(theorem("mirror_yantra_is_reflexive", [],
    eq(call("isReflexiveTarget", call("invertGaze", ctor("AnalysisMode.mirrorYantraReflection"))),
       boolean(True)), RFL))

D.append(theorem("speculative_projection_targets_relic", [],
    eq(call("invertGaze", ctor("AnalysisMode.speculativeProjection")),
       ctor("EpistemicTarget.externalRelic")), RFL))

D.append(theorem("speculative_projection_not_reflexive", [],
    eq(call("isReflexiveTarget", call("invertGaze", ctor("AnalysisMode.speculativeProjection"))),
       boolean(False)), RFL))

CLAIM_PARAMS = [p("s", SITE_T), p("g", GENRE_T), p("m", MORPH_T), p("a", BOOL)]
def cat_claim():
    return record("SpeculativeClaim", site=var("s"), genre=var("g"),
                  metaphor=ctor("MetaphorKind.typeB_categoryError"),
                  morphism=var("m"), preservesArchaeologicalContext=var("a"))

D.append(theorem("category_error_always_rejected", CLAIM_PARAMS,
    eq(call("auditClaim", cat_claim()), ctor("AuditDecision.rejectedAsCategoryError")), RFL))

D.append(theorem("category_error_never_accepted", CLAIM_PARAMS,
    eq(call("isAccepted", call("auditClaim", cat_claim())), boolean(False)), RFL))

EMP_TALISMAN_PARAMS = [p("s", SITE_T), p("a", BOOL)]
def emp_talisman_claim():
    return record("SpeculativeClaim", site=var("s"),
                  genre=ctor("Genre.empiricalHypothesis"),
                  metaphor=ctor("MetaphorKind.typeA_validMetaphor"),
                  morphism=ctor("MorphismStatus.unmappedTalisman"),
                  preservesArchaeologicalContext=var("a"))

D.append(theorem("empirical_unmapped_talisman_flagged", EMP_TALISMAN_PARAMS,
    eq(call("auditClaim", emp_talisman_claim()), ctor("AuditDecision.flaggedAsUnmappedTalisman")), RFL))

# Giza composite audit witness: 803 = 11 * 73
D.append(theorem("giza_803_composite_witness", [],
    eq(call("verifyComposite",
            record("ArithmeticWitness", decodedValue=nat(803), factorA=nat(11), factorB=nat(73))),
       boolean(True)), RFL))

# Case study theorems from the white paper
D.append(theorem("case_teotihuacan_prime_field_rejected", [],
    eq(call("auditClaim",
            record("SpeculativeClaim", site=ctor("SiteId.teotihuacan"),
                   genre=ctor("Genre.empiricalHypothesis"),
                   metaphor=ctor("MetaphorKind.typeB_categoryError"),
                   morphism=ctor("MorphismStatus.unmappedTalisman"),
                   preservesArchaeologicalContext=boolean(False))),
       ctor("AuditDecision.rejectedAsCategoryError")), RFL))

D.append(theorem("case_teotihuacan_operator_analogy_accepted", [],
    eq(call("auditClaim",
            record("SpeculativeClaim", site=ctor("SiteId.teotihuacan"),
                   genre=ctor("Genre.symbolicModel"),
                   metaphor=ctor("MetaphorKind.typeA_validMetaphor"),
                   morphism=ctor("MorphismStatus.unmappedTalisman"),
                   preservesArchaeologicalContext=boolean(False))),
       ctor("AuditDecision.acceptedAsHeuristicAnalogy")), RFL))

D.append(theorem("case_giza_pyramid_stabilizer_flagged", [],
    eq(call("auditClaim",
            record("SpeculativeClaim", site=ctor("SiteId.gizaPlateau"),
                   genre=ctor("Genre.empiricalHypothesis"),
                   metaphor=ctor("MetaphorKind.typeA_validMetaphor"),
                   morphism=ctor("MorphismStatus.unmappedTalisman"),
                   preservesArchaeologicalContext=boolean(False))),
       ctor("AuditDecision.flaggedAsUnmappedTalisman")), RFL))

D.append(theorem("case_formal_grounded_model_accepted", [],
    eq(call("auditClaim",
            record("SpeculativeClaim", site=ctor("SiteId.gobekliTepe"),
                   genre=ctor("Genre.symbolicModel"),
                   metaphor=ctor("MetaphorKind.typeA_validMetaphor"),
                   morphism=ctor("MorphismStatus.verifiedHomomorphism"),
                   preservesArchaeologicalContext=boolean(True))),
       ctor("AuditDecision.acceptedAsFormalModel")), RFL))

D.append(theorem("case_amazon_nexus_category_error_rejected", [],
    eq(call("auditClaim",
            record("SpeculativeClaim", site=ctor("SiteId.amazonNexus"),
                   genre=ctor("Genre.empiricalHypothesis"),
                   metaphor=ctor("MetaphorKind.typeB_categoryError"),
                   morphism=ctor("MorphismStatus.unmappedTalisman"),
                   preservesArchaeologicalContext=boolean(False))),
       ctor("AuditDecision.rejectedAsCategoryError")), RFL))

D.append(theorem("empirical_preserves_archaeology_accepted", [],
    eq(call("auditClaim",
            record("SpeculativeClaim", site=ctor("SiteId.teotihuacan"),
                   genre=ctor("Genre.empiricalHypothesis"),
                   metaphor=ctor("MetaphorKind.typeA_validMetaphor"),
                   morphism=ctor("MorphismStatus.verifiedHomomorphism"),
                   preservesArchaeologicalContext=boolean(True))),
       ctor("AuditDecision.acceptedAsFormalModel")), RFL))

D.append(theorem("empirical_erases_archaeology_rejected", [],
    eq(call("auditClaim",
            record("SpeculativeClaim", site=ctor("SiteId.teotihuacan"),
                   genre=ctor("Genre.empiricalHypothesis"),
                   metaphor=ctor("MetaphorKind.typeA_validMetaphor"),
                   morphism=ctor("MorphismStatus.verifiedHomomorphism"),
                   preservesArchaeologicalContext=boolean(False))),
       ctor("AuditDecision.rejectedAsHistoricalErasure")), RFL))

# Yantra dynamics theorems
D.append(theorem("bindu_quiescent", [],
    eq(call("stepFlow", record("YantraState", curvature=nat(0), depth=nat(0))),
       record("YantraState", curvature=nat(0), depth=nat(0))), RFL))

D.append(theorem("bindu_curvature_zero", [],
    eq(call("isBindu", record("YantraState", curvature=nat(0), depth=nat(10))),
       boolean(True)), RFL))

D.append(theorem("bindu_positive_not_bindu", [],
    eq(call("isBindu", record("YantraState", curvature=nat(1), depth=nat(0))),
       boolean(False)), RFL))

D.append(theorem("step_reduces_curvature", [],
    eq(call("stepFlow", record("YantraState", curvature=nat(3), depth=nat(0))),
       record("YantraState", curvature=nat(2), depth=nat(1))), RFL))

D.append(theorem("convergence_step_sequence", [],
    eq(call("stepFlow", call("stepFlow", call("stepFlow", record("YantraState", curvature=nat(3), depth=nat(0))))),
       record("YantraState", curvature=nat(0), depth=nat(3))), RFL))

D.append(theorem("convergence_reaches_bindu", [],
    eq(call("isBindu", call("stepFlow", call("stepFlow", call("stepFlow", record("YantraState", curvature=nat(3), depth=nat(0)))))),
       boolean(True)), RFL))

module = {"declarations": D, "spec": "lexlean/semantic-module/1"}
body = json.dumps(module, separators=(",", ":"), sort_keys=True, ensure_ascii=False)
src = ("\\begin{lexlean}{SemioticPhysics}\n"
       "\\useglossary{lexlean.std.bool@1.1.0}\n"
       "\\useglossary{lexlean.std.nat@1.1.0}\n"
       "\\title{Boolean}\n"
       "\\begin{semanticmodule}\n"
       "\\semanticdata{" + body + "}\n"
       "\\end{semanticmodule}\n"
       "\\end{lexlean}\n")

out = pathlib.Path(__file__).resolve().parent.parent / "src" / "SemioticPhysics.lex.tex"
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(src)
print(f"wrote {out} ({len(D)} declarations)")
