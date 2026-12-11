//! # PIRTM DCGF Taxonomy & Gate S Importer (D7 / ADR-0171)
//!
//! The Distributed Constraint Governance Framework assigns each constraint a
//! severity in the five-element total order
//! `Info < Notice < Warning < Error < Critical`. Profile imports combine
//! severities by the lattice join `max(s₁,s₂)`, so an import can only *raise*
//! severity — never lower it. This is the Gate S lax-functor guarantee.
//!
//! The Lean core (`lean/Core/DCGF.lean`) proves the matching theorems
//! (`status_join_least`, `import_never_lowers_severity`, `import_chain_monotone`,
//! `import_idempotent`); the Kani harnesses below discharge the same obligations
//! over the compiled binary.

#![forbid(unsafe_code)]

/// The five DCGF severity levels, in ascending severity order.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
#[cfg_attr(kani, derive(kani::Arbitrary))]
pub enum Status {
    Info,
    Notice,
    Warning,
    Error,
    Critical,
}

impl Status {
    /// The ordinal rank that linearises the severity order.
    pub const fn rank(self) -> u8 {
        match self {
            Status::Info => 0,
            Status::Notice => 1,
            Status::Warning => 2,
            Status::Error => 3,
            Status::Critical => 4,
        }
    }

    /// The inverse of [`Status::rank`] on its image.
    pub const fn from_rank(r: u8) -> Option<Status> {
        match r {
            0 => Some(Status::Info),
            1 => Some(Status::Notice),
            2 => Some(Status::Warning),
            3 => Some(Status::Error),
            4 => Some(Status::Critical),
            _ => None,
        }
    }

    /// The severity order.
    pub const fn le(self, other: Status) -> bool {
        self.rank() <= other.rank()
    }
}

/// The lattice join `max(s₁,s₂)`; ties resolve to the first operand.
pub const fn status_join(a: Status, b: Status) -> Status {
    if a.rank() <= b.rank() {
        b
    } else {
        a
    }
}

/// The eleven DCGF constraint codes C01–C11.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
#[cfg_attr(kani, derive(kani::Arbitrary))]
pub enum ConstraintCode {
    C01,
    C02,
    C03,
    C04,
    C05,
    C06,
    C07,
    C08,
    C09,
    C10,
    C11,
}

impl ConstraintCode {
    /// The complete code enumeration.
    pub const ALL: [ConstraintCode; 11] = [
        ConstraintCode::C01,
        ConstraintCode::C02,
        ConstraintCode::C03,
        ConstraintCode::C04,
        ConstraintCode::C05,
        ConstraintCode::C06,
        ConstraintCode::C07,
        ConstraintCode::C08,
        ConstraintCode::C09,
        ConstraintCode::C10,
        ConstraintCode::C11,
    ];
}

/// A constraint pairs a DCGF code with a severity.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Constraint {
    pub code: ConstraintCode,
    pub status: Status,
}

impl Constraint {
    pub const fn new(code: ConstraintCode, status: Status) -> Self {
        Constraint { code, status }
    }
}

/// Gate S import: merge an imported constraint into a base constraint, joining
/// severities. The base code is retained; only severity can move — upward.
pub const fn merge(base: Constraint, imported: Constraint) -> Constraint {
    Constraint::new(base.code, status_join(base.status, imported.status))
}

/// Merge two profiles (same-length slices indexed by position): each base
/// constraint joins with the imported constraint in the corresponding slot.
pub fn merge_profile(base: &[Constraint], imported: &[Constraint]) -> Vec<Constraint> {
    base.iter()
        .enumerate()
        .map(|(i, b)| match imported.get(i) {
            Some(imp) => merge(*b, *imp),
            None => *b,
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rank_order_is_severity_order() {
        assert!(Status::Info.rank() < Status::Notice.rank());
        assert!(Status::Notice.rank() < Status::Warning.rank());
        assert!(Status::Warning.rank() < Status::Error.rank());
        assert!(Status::Error.rank() < Status::Critical.rank());
    }

    #[test]
    fn join_takes_the_more_severe() {
        assert_eq!(status_join(Status::Info, Status::Critical), Status::Critical);
        assert_eq!(status_join(Status::Error, Status::Notice), Status::Error);
        assert_eq!(status_join(Status::Warning, Status::Warning), Status::Warning);
    }

    #[test]
    fn import_never_lowers_severity() {
        let base = Constraint::new(ConstraintCode::C03, Status::Warning);
        let imported = Constraint::new(ConstraintCode::C03, Status::Info);
        assert!(merge(base, imported).status.rank() >= base.status.rank());
        assert_eq!(merge(base, imported).status, Status::Warning);
    }

    #[test]
    fn profile_merge_preserves_codes_and_raises() {
        let base = [
            Constraint::new(ConstraintCode::C01, Status::Info),
            Constraint::new(ConstraintCode::C02, Status::Warning),
        ];
        let imported = [
            Constraint::new(ConstraintCode::C01, Status::Error),
            Constraint::new(ConstraintCode::C02, Status::Notice),
        ];
        let merged = merge_profile(&base, &imported);
        assert_eq!(merged[0].code, ConstraintCode::C01);
        assert_eq!(merged[0].status, Status::Error);
        assert_eq!(merged[1].status, Status::Warning);
    }

    #[test]
    fn eleven_codes_are_enumerated() {
        assert_eq!(ConstraintCode::ALL.len(), 11);
    }
}

#[cfg(kani)]
mod verification {
    use super::*;

    /// D7: the join is an upper bound of both operands.
    #[kani::proof]
    fn join_is_upper_bound() {
        let a: Status = kani::any();
        let b: Status = kani::any();
        let j = status_join(a, b);
        assert!(a.rank() <= j.rank(), "D7: join below first operand");
        assert!(b.rank() <= j.rank(), "D7: join below second operand");
    }

    /// D7: the join is the least upper bound.
    #[kani::proof]
    fn join_is_least() {
        let a: Status = kani::any();
        let b: Status = kani::any();
        let c: Status = kani::any();
        kani::assume(a.rank() <= c.rank());
        kani::assume(b.rank() <= c.rank());
        assert!(status_join(a, b).rank() <= c.rank(), "D7: join exceeds an upper bound");
    }

    /// D7: the join is idempotent.
    #[kani::proof]
    fn join_idempotent() {
        let a: Status = kani::any();
        assert_eq!(status_join(a, a), a);
    }

    /// D7: the join is monotone in each argument.
    #[kani::proof]
    fn join_monotone() {
        let a: Status = kani::any();
        let a2: Status = kani::any();
        let b: Status = kani::any();
        let b2: Status = kani::any();
        kani::assume(a.rank() <= a2.rank());
        kani::assume(b.rank() <= b2.rank());
        assert!(
            status_join(a, b).rank() <= status_join(a2, b2).rank(),
            "D7: join not monotone"
        );
    }

    /// D7: **Gate S monotonicity** — an import never lowers base severity.
    #[kani::proof]
    fn merge_never_lowers_severity() {
        let code: ConstraintCode = kani::any();
        let base = Constraint::new(code, kani::any());
        let imported = Constraint::new(code, kani::any());
        assert!(
            merge(base, imported).status.rank() >= base.status.rank(),
            "D7: import lowered severity"
        );
    }

    /// D7: an import is at least as severe as the imported constraint, and keeps
    /// the base code.
    #[kani::proof]
    fn merge_is_join_and_keeps_code() {
        let code: ConstraintCode = kani::any();
        let base = Constraint::new(code, kani::any());
        let imported = Constraint::new(code, kani::any());
        let m = merge(base, imported);
        assert_eq!(m.code, base.code);
        assert!(imported.status.rank() <= m.status.rank(), "D7: import below imported");
    }

    /// D7: profile import never lowers severity elementwise.
    #[kani::proof]
    fn profile_import_never_lowers_severity() {
        let base = [
            Constraint::new(ConstraintCode::C01, kani::any()),
            Constraint::new(ConstraintCode::C02, kani::any()),
        ];
        let imported = [
            Constraint::new(ConstraintCode::C01, kani::any()),
            Constraint::new(ConstraintCode::C02, kani::any()),
        ];
        let merged = merge_profile(&base, &imported);
        assert!(merged[0].status.rank() >= base[0].status.rank(), "D7: profile import lowered");
        assert!(merged[1].status.rank() >= base[1].status.rank(), "D7: profile import lowered");
    }
}
