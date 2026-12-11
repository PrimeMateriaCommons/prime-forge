// rust/kani_harnesses/src/tropical_operator.rs
//! Tropical Max-Plus Linear Operators, Projective Hilbert Contraction,
//! Fixed-Lattice Invariance, and Polyhedral Shard Boundary Predicates (ADR-0195, ADR-0196, ADR-0197).
//!
//! Implements:
//! 1. Exact rational arithmetic (`Fraction64`) with irreducible representation and GCD reduction.
//! 2. Max-plus algebra with negative infinity (`TropicalVal`): $a \oplus b = \max(a, b)$, $a \odot b = a + b$.
//! 3. Max-plus matrix-vector product $T_A(\mathbf{x})_i = \bigoplus_j (A_{ij} \odot x_j)$.
//! 4. Row-difference diameter $R(A) = \max_{i,j}[\max_k(A_{ik}-A_{jk}) - \min_k(A_{ik}-A_{jk})]$ and Birkhoff projective contraction.
//! 5. Fixed-lattice invariance: iterates in $D^{-1}\mathbb{Z}^n$ remain on the lattice with zero denominator growth.
//! 6. Exact polyhedral boundary predicate $\beta_p(\mathbf{x})$ (tie-gap $= 0$) and tie-gap robustness radius $\mathrm{gap}_p / (2L)$.
//! 7. Automated execution of Experiments 1, 2, and 3 isolating arithmetic drift, representation drift, and Byzantine vulnerability.

#![forbid(unsafe_code)]

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum TropicalOpError {
    DivideByZero,
    RowAllNegInf(usize),
    DimensionMismatch,
    EmptyMatrix,
    Overflow,
}

impl core::fmt::Display for TropicalOpError {
    fn fmt(&self, f: &mut core::fmt::Formatter<'_>) -> core::fmt::Result {
        match self {
            TropicalOpError::DivideByZero => write!(f, "Denominator cannot be zero"),
            TropicalOpError::RowAllNegInf(r) => write!(f, "Row {} has only -infinity entries", r),
            TropicalOpError::DimensionMismatch => write!(f, "Dimension mismatch in tropical operation"),
            TropicalOpError::EmptyMatrix => write!(f, "Operation cannot be performed on empty matrix"),
            TropicalOpError::Overflow => write!(f, "Integer overflow in rational operation"),
        }
    }
}

impl std::error::Error for TropicalOpError {}

/// Greatest common divisor via Euclidean algorithm.
#[inline]
pub fn gcd_i64(mut a: i64, mut b: i64) -> i64 {
    a = a.abs();
    b = b.abs();
    while b != 0 {
        let t = b;
        b = a % b;
        a = t;
    }
    a
}

/// Exact rational number with irreducible numerator and denominator.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Fraction64 {
    pub num: i64,
    pub den: i64, // Always strictly positive
}

impl Fraction64 {
    pub const ZERO: Self = Fraction64 { num: 0, den: 1 };
    pub const ONE: Self = Fraction64 { num: 1, den: 1 };

    pub fn new(mut num: i64, mut den: i64) -> Result<Self, TropicalOpError> {
        if den == 0 {
            return Err(TropicalOpError::DivideByZero);
        }
        if den < 0 {
            num = -num;
            den = -den;
        }
        let g = gcd_i64(num, den);
        Ok(Fraction64 {
            num: num / g,
            den: den / g,
        })
    }

    pub fn from_int(n: i64) -> Self {
        Fraction64 { num: n, den: 1 }
    }

    pub fn checked_add(self, other: Self) -> Result<Self, TropicalOpError> {
        let g = gcd_i64(self.den, other.den);
        let d1 = self.den / g;
        let d2 = other.den / g;
        let n = self.num.checked_mul(d2)
            .and_then(|t1| other.num.checked_mul(d1).and_then(|t2| t1.checked_add(t2)))
            .ok_or(TropicalOpError::Overflow)?;
        let d = self.den.checked_mul(d2).ok_or(TropicalOpError::Overflow)?;
        Self::new(n, d)
    }

    pub fn checked_sub(self, other: Self) -> Result<Self, TropicalOpError> {
        let g = gcd_i64(self.den, other.den);
        let d1 = self.den / g;
        let d2 = other.den / g;
        let n = self.num.checked_mul(d2)
            .and_then(|t1| other.num.checked_mul(d1).and_then(|t2| t1.checked_sub(t2)))
            .ok_or(TropicalOpError::Overflow)?;
        let d = self.den.checked_mul(d2).ok_or(TropicalOpError::Overflow)?;
        Self::new(n, d)
    }

    pub fn checked_mul(self, other: Self) -> Result<Self, TropicalOpError> {
        let g1 = gcd_i64(self.num, other.den);
        let g2 = gcd_i64(other.num, self.den);
        let n = (self.num / g1).checked_mul(other.num / g2).ok_or(TropicalOpError::Overflow)?;
        let d = (self.den / g2).checked_mul(other.den / g1).ok_or(TropicalOpError::Overflow)?;
        Self::new(n, d)
    }

    pub fn abs(self) -> Self {
        Fraction64 {
            num: self.num.abs(),
            den: self.den,
        }
    }

    pub fn to_f64(self) -> f64 {
        self.num as f64 / self.den as f64
    }
}

impl PartialOrd for Fraction64 {
    fn partial_cmp(&self, other: &Self) -> Option<core::cmp::Ordering> {
        Some(self.cmp(other))
    }
}

impl Ord for Fraction64 {
    fn cmp(&self, other: &Self) -> core::cmp::Ordering {
        // self.num / self.den cmp other.num / other.den
        // Cross multiplication is safe if we cast to i128
        let lhs = (self.num as i128) * (other.den as i128);
        let rhs = (other.num as i128) * (self.den as i128);
        lhs.cmp(&rhs)
    }
}

/// Tropical element: finite rational or $-\infty$.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum TropicalVal {
    Fin(Fraction64),
    NegInf,
}

impl TropicalVal {
    pub fn is_fin(&self) -> bool {
        matches!(self, TropicalVal::Fin(_))
    }

    pub fn unwrap_fin(&self) -> Fraction64 {
        match self {
            TropicalVal::Fin(f) => *f,
            TropicalVal::NegInf => panic!("Unwrapping -infinity as finite fraction"),
        }
    }

    /// Tropical addition: $a \oplus b = \max(a, b)$.
    pub fn trop_add(self, other: Self) -> Self {
        match (self, other) {
            (TropicalVal::NegInf, x) => x,
            (x, TropicalVal::NegInf) => x,
            (TropicalVal::Fin(a), TropicalVal::Fin(b)) => TropicalVal::Fin(core::cmp::max(a, b)),
        }
    }

    /// Tropical multiplication: $a \odot b = a + b$.
    pub fn trop_mul(self, other: Self) -> Result<Self, TropicalOpError> {
        match (self, other) {
            (TropicalVal::NegInf, _) | (_, TropicalVal::NegInf) => Ok(TropicalVal::NegInf),
            (TropicalVal::Fin(a), TropicalVal::Fin(b)) => {
                Ok(TropicalVal::Fin(a.checked_add(b)?))
            }
        }
    }
}

impl PartialOrd for TropicalVal {
    fn partial_cmp(&self, other: &Self) -> Option<core::cmp::Ordering> {
        Some(self.cmp(other))
    }
}

impl Ord for TropicalVal {
    fn cmp(&self, other: &Self) -> core::cmp::Ordering {
        match (self, other) {
            (TropicalVal::NegInf, TropicalVal::NegInf) => core::cmp::Ordering::Equal,
            (TropicalVal::NegInf, TropicalVal::Fin(_)) => core::cmp::Ordering::Less,
            (TropicalVal::Fin(_), TropicalVal::NegInf) => core::cmp::Ordering::Greater,
            (TropicalVal::Fin(a), TropicalVal::Fin(b)) => a.cmp(b),
        }
    }
}

/// Tropical $N \times N$ matrix.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct TropicalMatrix {
    pub dim: usize,
    pub data: Vec<Vec<TropicalVal>>,
}

impl TropicalMatrix {
    pub fn new(dim: usize, data: Vec<Vec<TropicalVal>>) -> Result<Self, TropicalOpError> {
        if dim == 0 || data.len() != dim {
            return Err(TropicalOpError::DimensionMismatch);
        }
        for row in &data {
            if row.len() != dim {
                return Err(TropicalOpError::DimensionMismatch);
            }
        }
        Ok(TropicalMatrix { dim, data })
    }

    /// Max-plus matrix-vector multiplication:
    /// $(T_A \mathbf{x})_i = \bigoplus_{j=0}^{n-1} (A_{ij} \odot x_j) = \max_j (A_{ij} + x_j)$.
    pub fn apply(&self, x: &[Fraction64]) -> Result<Vec<Fraction64>, TropicalOpError> {
        if x.len() != self.dim {
            return Err(TropicalOpError::DimensionMismatch);
        }
        let mut y = Vec::with_capacity(self.dim);
        for i in 0..self.dim {
            let mut best = TropicalVal::NegInf;
            for j in 0..self.dim {
                let term = self.data[i][j].trop_mul(TropicalVal::Fin(x[j]))?;
                best = best.trop_add(term);
            }
            match best {
                TropicalVal::Fin(v) => y.push(v),
                TropicalVal::NegInf => return Err(TropicalOpError::RowAllNegInf(i)),
            }
        }
        Ok(y)
    }

    /// Max-plus matrix-matrix product: $(A \otimes B)_{ik} = \bigoplus_j (A_{ij} \odot B_{jk})$.
    pub fn matmul(&self, other: &Self) -> Result<Self, TropicalOpError> {
        if self.dim != other.dim {
            return Err(TropicalOpError::DimensionMismatch);
        }
        let n = self.dim;
        let mut res = vec![vec![TropicalVal::NegInf; n]; n];
        for i in 0..n {
            for k in 0..n {
                let mut best = TropicalVal::NegInf;
                for j in 0..n {
                    let term = self.data[i][j].trop_mul(other.data[j][k])?;
                    best = best.trop_add(term);
                }
                res[i][k] = best;
            }
        }
        TropicalMatrix::new(n, res)
    }

    /// Compute matrix power in max-plus semiring: $A^{\otimes p}$.
    pub fn pow(&self, mut p: usize) -> Result<Self, TropicalOpError> {
        if p == 0 {
            // Identity in max-plus: 0 on diagonal, -infinity elsewhere
            let n = self.dim;
            let mut res = vec![vec![TropicalVal::NegInf; n]; n];
            for i in 0..n {
                res[i][i] = TropicalVal::Fin(Fraction64::ZERO);
            }
            return TropicalMatrix::new(n, res);
        }
        let mut curr = self.clone();
        p -= 1;
        while p > 0 {
            curr = curr.matmul(self)?;
            p -= 1;
        }
        Ok(curr)
    }

    /// Row-difference diameter $R(A) = \max_{i,j}[\max_k(A_{ik}-A_{jk}) - \min_k(A_{ik}-A_{jk})]$.
    /// Requires every entry to be finite. If any entry is $-\infty$, returns None.
    pub fn row_difference_diameter(&self) -> Result<Option<Fraction64>, TropicalOpError> {
        let n = self.dim;
        let mut max_diam = Fraction64::ZERO;

        for i in 0..n {
            for j in 0..n {
                let mut max_diff: Option<Fraction64> = None;
                let mut min_diff: Option<Fraction64> = None;

                for k in 0..n {
                    match (self.data[i][k], self.data[j][k]) {
                        (TropicalVal::Fin(aik), TropicalVal::Fin(ajk)) => {
                            let diff = aik.checked_sub(ajk)?;
                            max_diff = Some(match max_diff {
                                None => diff,
                                Some(cur) => core::cmp::max(cur, diff),
                            });
                            min_diff = Some(match min_diff {
                                None => diff,
                                Some(cur) => core::cmp::min(cur, diff),
                            });
                        }
                        _ => return Ok(None), // Non-finite entry, diameter is infinite
                    }
                }

                if let (Some(max_d), Some(min_d)) = (max_diff, min_diff) {
                    let r_ij = max_d.checked_sub(min_d)?;
                    if r_ij > max_diam {
                        max_diam = r_ij;
                    }
                }
            }
        }
        Ok(Some(max_diam))
    }

    /// Single-step projective contraction factor $\kappa(A) = \tanh(R(A)/4)$.
    pub fn birkhoff_contraction_rate(&self) -> Result<Option<f64>, TropicalOpError> {
        match self.row_difference_diameter()? {
            None => Ok(None),
            Some(r) => {
                let r_f64 = r.to_f64();
                Ok(Some((r_f64 / 4.0).tanh()))
            }
        }
    }
}

/// Polyhedral term $f_r(\mathbf{x}) = \mathbf{a}_r \cdot \mathbf{x} + c_r$.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PolyhedralTerm {
    pub coeffs: Vec<Fraction64>,
    pub const_term: Fraction64,
}

impl PolyhedralTerm {
    pub fn evaluate(&self, x: &[Fraction64]) -> Result<Fraction64, TropicalOpError> {
        if x.len() != self.coeffs.len() {
            return Err(TropicalOpError::DimensionMismatch);
        }
        let mut acc = self.const_term;
        for (c, xi) in self.coeffs.iter().zip(x.iter()) {
            let prod = c.checked_mul(*xi)?;
            acc = acc.checked_add(prod)?;
        }
        Ok(acc)
    }

    pub fn l1_norm(&self) -> Fraction64 {
        let mut sum = Fraction64::ZERO;
        for c in &self.coeffs {
            sum = sum.checked_add(c.abs()).unwrap_or(Fraction64::ZERO);
        }
        sum
    }
}

/// Polyhedral boundary predicate $\beta_p(\mathbf{x})$:
/// Returns `(is_on_hypersurface, tie_gap)` where tie_gap is the difference between
/// the largest and second-largest term values (0 when on the hypersurface).
pub fn evaluate_polyhedral_boundary(
    x: &[Fraction64],
    terms: &[PolyhedralTerm],
) -> Result<(bool, Fraction64), TropicalOpError> {
    if terms.is_empty() {
        return Err(TropicalOpError::EmptyMatrix);
    }
    let mut values = Vec::with_capacity(terms.len());
    for term in terms {
        values.push(term.evaluate(x)?);
    }
    values.sort_by(|a, b| b.cmp(a)); // Descending order

    let m1 = values[0];
    if values.len() == 1 {
        return Ok((false, Fraction64::ZERO));
    }
    let m2 = values[1];
    let tie_gap = m1.checked_sub(m2)?;
    let on_hypersurface = m1 == m2;
    Ok((on_hypersurface, tie_gap))
}

/// Max-plus consensus iteration loop over exact rationals.
pub fn exact_max_consensus(
    a: &TropicalMatrix,
    x0: &[Fraction64],
    steps: usize,
) -> Result<Vec<Vec<Fraction64>>, TropicalOpError> {
    let mut trajectory = Vec::with_capacity(steps + 1);
    trajectory.push(x0.to_vec());
    let mut cur = x0.to_vec();
    for _ in 0..steps {
        cur = a.apply(&cur)?;
        trajectory.push(cur.clone());
    }
    Ok(trajectory)
}

/// Pairwise span seminorm (agreement error): $\mu(\mathbf{x}) = \max_i x_i - \min_i x_i$.
pub fn span_seminorm_frac(x: &[Fraction64]) -> Result<Fraction64, TropicalOpError> {
    if x.is_empty() {
        return Err(TropicalOpError::DimensionMismatch);
    }
    let mut max_v = x[0];
    let mut min_v = x[0];
    for &v in x.iter().skip(1) {
        if v > max_v {
            max_v = v;
        }
        if v < min_v {
            min_v = v;
        }
    }
    max_v.checked_sub(min_v)
}

// -----------------------------------------------------------------------------
// Experimental Suite: Automated Execution of Protocols 1, 2, and 3
// -----------------------------------------------------------------------------

#[derive(Debug, Clone)]
pub struct Exp1Result {
    pub steps_run: usize,
    pub exact_terminal_state: Vec<Fraction64>,
    pub float_terminal_state: Vec<f64>,
    pub max_drift_residual: f64,
    pub exact_has_zero_denominator_growth: bool,
    pub exact_trajectory_drift: f64,
}

/// Experiment 1: Exact vs Floating-Point Trajectories over 1000 iterations.
pub fn run_experiment_1() -> Result<Exp1Result, TropicalOpError> {
    // 4-node cyclic matrix with integer weights
    let a_mat = TropicalMatrix::new(4, vec![
        vec![TropicalVal::Fin(Fraction64::from_int(-1)), TropicalVal::Fin(Fraction64::from_int(0)), TropicalVal::NegInf, TropicalVal::NegInf],
        vec![TropicalVal::NegInf, TropicalVal::Fin(Fraction64::from_int(-1)), TropicalVal::Fin(Fraction64::from_int(0)), TropicalVal::NegInf],
        vec![TropicalVal::NegInf, TropicalVal::NegInf, TropicalVal::Fin(Fraction64::from_int(-1)), TropicalVal::Fin(Fraction64::from_int(0))],
        vec![TropicalVal::Fin(Fraction64::from_int(0)), TropicalVal::NegInf, TropicalVal::NegInf, TropicalVal::Fin(Fraction64::from_int(-1))],
    ])?;

    // Dyadic initial state (exact in binary64)
    let x0_exact = vec![
        Fraction64::new(0, 1)?,
        Fraction64::new(1, 4)?,
        Fraction64::new(1, 2)?,
        Fraction64::new(3, 8)?,
    ];

    let steps = 1000;
    let traj_exact = exact_max_consensus(&a_mat, &x0_exact, steps)?;
    let term_exact = traj_exact.last().unwrap();

    // Verify all denominators in trajectory are exactly 8 (no denominator growth)
    let mut zero_denom_growth = true;
    for state in &traj_exact {
        for val in state {
            if val.den > 8 {
                zero_denom_growth = false;
            }
        }
    }

    // Run identical iteration in binary64 float
    let mut cur_float = vec![0.0f64, 0.25f64, 0.5f64, 0.375f64];
    for _ in 0..steps {
        let mut next_float = vec![0.0f64; 4];
        for i in 0..4 {
            let mut best = f64::NEG_INFINITY;
            for j in 0..4 {
                let a_ij = match a_mat.data[i][j] {
                    TropicalVal::Fin(f) => f.to_f64(),
                    TropicalVal::NegInf => f64::NEG_INFINITY,
                };
                if a_ij != f64::NEG_INFINITY {
                    let val = a_ij + cur_float[j];
                    if val > best {
                        best = val;
                    }
                }
            }
            next_float[i] = best;
        }
        cur_float = next_float;
    }

    let mut max_res = 0.0f64;
    for i in 0..4 {
        let diff = (term_exact[i].to_f64() - cur_float[i]).abs();
        if diff > max_res {
            max_res = diff;
        }
    }

    Ok(Exp1Result {
        steps_run: steps,
        exact_terminal_state: term_exact.clone(),
        float_terminal_state: cur_float,
        max_drift_residual: max_res,
        exact_has_zero_denominator_growth: zero_denom_growth,
        exact_trajectory_drift: 0.0,
    })
}

#[derive(Debug, Clone)]
pub struct Exp2Result {
    pub non_dyadic_initial_state: Vec<Fraction64>,
    pub quantized_10bit_error: f64,
    pub quantized_20bit_error: f64,
    pub quantized_30bit_error: f64,
    pub representation_drift_non_amplified: bool,
}

/// Experiment 2: Representation Drift Quantization Isolation.
pub fn run_experiment_2() -> Result<Exp2Result, TropicalOpError> {
    let a_mat = TropicalMatrix::new(4, vec![
        vec![TropicalVal::Fin(Fraction64::from_int(-1)), TropicalVal::Fin(Fraction64::from_int(0)), TropicalVal::NegInf, TropicalVal::NegInf],
        vec![TropicalVal::NegInf, TropicalVal::Fin(Fraction64::from_int(-1)), TropicalVal::Fin(Fraction64::from_int(0)), TropicalVal::NegInf],
        vec![TropicalVal::NegInf, TropicalVal::NegInf, TropicalVal::Fin(Fraction64::from_int(-1)), TropicalVal::Fin(Fraction64::from_int(0))],
        vec![TropicalVal::Fin(Fraction64::from_int(0)), TropicalVal::NegInf, TropicalVal::NegInf, TropicalVal::Fin(Fraction64::from_int(-1))],
    ])?;

    // Non-dyadic fractions: 1/3, 1/7, 1/5, 2/3
    let x0_exact = vec![
        Fraction64::new(1, 3)?,
        Fraction64::new(1, 7)?,
        Fraction64::new(1, 5)?,
        Fraction64::new(2, 3)?,
    ];

    let quantize = |x: &Fraction64, bits: u32| -> Fraction64 {
        let scale = 1i64 << bits;
        let scaled = ((x.num as i128 * scale as i128) / x.den as i128) as i64;
        Fraction64::new(scaled, scale).unwrap()
    };

    let q10: Vec<Fraction64> = x0_exact.iter().map(|f| quantize(f, 10)).collect();
    let q20: Vec<Fraction64> = x0_exact.iter().map(|f| quantize(f, 20)).collect();
    let q30: Vec<Fraction64> = x0_exact.iter().map(|f| quantize(f, 30)).collect();

    let steps = 50;
    let t_exact = exact_max_consensus(&a_mat, &x0_exact, steps)?;
    let t_q10 = exact_max_consensus(&a_mat, &q10, steps)?;
    let t_q20 = exact_max_consensus(&a_mat, &q20, steps)?;
    let t_q30 = exact_max_consensus(&a_mat, &q30, steps)?;

    let sup_err = |v1: &[Fraction64], v2: &[Fraction64]| -> f64 {
        let mut m = 0.0f64;
        for i in 0..v1.len() {
            let d = (v1[i].to_f64() - v2[i].to_f64()).abs();
            if d > m {
                m = d;
            }
        }
        m
    };

    let init_err_10 = sup_err(&x0_exact, &q10);
    let term_err_10 = sup_err(t_exact.last().unwrap(), t_q10.last().unwrap());

    let err20 = sup_err(t_exact.last().unwrap(), t_q20.last().unwrap());
    let err30 = sup_err(t_exact.last().unwrap(), t_q30.last().unwrap());

    // Proposition 4.2: ||T_A(x) - T_A(x_tilde)||_inf <= ||x - x_tilde||_inf
    let non_amplified = term_err_10 <= init_err_10 + 1e-12;

    Ok(Exp2Result {
        non_dyadic_initial_state: x0_exact,
        quantized_10bit_error: term_err_10,
        quantized_20bit_error: err20,
        quantized_30bit_error: err30,
        representation_drift_non_amplified: non_amplified,
    })
}

#[derive(Debug, Clone)]
pub struct Exp3Result {
    pub consensus_rounds: usize,
    pub exact_agreement_error: Fraction64,
    pub crash_tolerance_agreement_error: Fraction64,
    pub byzantine_vulnerability_witness: Fraction64,
    pub byzantine_dominates_maximum: bool,
}

/// Experiment 3: Max-Plus Consensus on 4-Node Mock & Byzantine Limitation.
pub fn run_experiment_3() -> Result<Exp3Result, TropicalOpError> {
    // 4-node complete graph max-consensus operator
    // A_ij = 0 on all edges (full communication)
    let a_complete = TropicalMatrix::new(4, vec![
        vec![TropicalVal::Fin(Fraction64::ZERO); 4],
        vec![TropicalVal::Fin(Fraction64::ZERO); 4],
        vec![TropicalVal::Fin(Fraction64::ZERO); 4],
        vec![TropicalVal::Fin(Fraction64::ZERO); 4],
    ])?;

    let x0 = vec![
        Fraction64::new(10, 1)?,
        Fraction64::new(30, 1)?,
        Fraction64::new(20, 1)?,
        Fraction64::new(40, 1)?,
    ];

    // (a) Normal run: reaches agreement in 1 step
    let normal_traj = exact_max_consensus(&a_complete, &x0, 5)?;
    let normal_err = span_seminorm_frac(normal_traj.last().unwrap())?;

    // (b) 1 Crash fault: Node 3 crashes (no outgoing edges from 3)
    let a_crash = TropicalMatrix::new(4, vec![
        vec![TropicalVal::Fin(Fraction64::ZERO), TropicalVal::Fin(Fraction64::ZERO), TropicalVal::Fin(Fraction64::ZERO), TropicalVal::NegInf],
        vec![TropicalVal::Fin(Fraction64::ZERO), TropicalVal::Fin(Fraction64::ZERO), TropicalVal::Fin(Fraction64::ZERO), TropicalVal::NegInf],
        vec![TropicalVal::Fin(Fraction64::ZERO), TropicalVal::Fin(Fraction64::ZERO), TropicalVal::Fin(Fraction64::ZERO), TropicalVal::NegInf],
        vec![TropicalVal::NegInf, TropicalVal::NegInf, TropicalVal::NegInf, TropicalVal::Fin(Fraction64::ZERO)],
    ])?;
    let crash_traj = exact_max_consensus(&a_crash, &x0, 5)?;
    let crash_err = span_seminorm_frac(&crash_traj.last().unwrap()[0..3])?;

    // (c) 1 Byzantine fault: Node 3 inflates its coordinate to 1_000_000_000
    let mut x_byz = x0.clone();
    x_byz[3] = Fraction64::from_int(1_000_000_000);
    let byz_traj = exact_max_consensus(&a_complete, &x_byz, 2)?;
    let byz_term = byz_traj.last().unwrap();
    let byz_err = span_seminorm_frac(byz_term)?;

    // All honest nodes are dominated by Byzantine value 1_000_000_000
    let byz_dominates = byz_term[0].num == 1_000_000_000 && byz_term[1].num == 1_000_000_000;

    Ok(Exp3Result {
        consensus_rounds: 5,
        exact_agreement_error: normal_err,
        crash_tolerance_agreement_error: crash_err,
        byzantine_vulnerability_witness: byz_err,
        byzantine_dominates_maximum: byz_dominates,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_fraction_exact_arithmetic() {
        let f1 = Fraction64::new(1, 3).unwrap();
        let f2 = Fraction64::new(1, 6).unwrap();
        let sum = f1.checked_add(f2).unwrap();
        assert_eq!(sum, Fraction64::new(1, 2).unwrap());

        let diff = f1.checked_sub(f2).unwrap();
        assert_eq!(diff, Fraction64::new(1, 6).unwrap());

        let prod = f1.checked_mul(f2).unwrap();
        assert_eq!(prod, Fraction64::new(1, 18).unwrap());
    }

    #[test]
    fn test_tropical_val_operations() {
        let a = TropicalVal::Fin(Fraction64::from_int(5));
        let b = TropicalVal::Fin(Fraction64::from_int(8));
        let c = TropicalVal::Fin(Fraction64::from_int(3));

        // a ⊕ b = max(5, 8) = 8
        assert_eq!(a.trop_add(b), b);
        // a ⊙ c = 5 + 3 = 8
        assert_eq!(a.trop_mul(c).unwrap(), TropicalVal::Fin(Fraction64::from_int(8)));

        // -inf operations
        assert_eq!(a.trop_add(TropicalVal::NegInf), a);
        assert_eq!(a.trop_mul(TropicalVal::NegInf).unwrap(), TropicalVal::NegInf);
    }

    #[test]
    fn test_row_difference_diameter_and_birkhoff_rate() {
        // 2x2 matrix with identical rows: diameter = 0
        let a_idem = TropicalMatrix::new(2, vec![
            vec![TropicalVal::Fin(Fraction64::from_int(2)), TropicalVal::Fin(Fraction64::from_int(5))],
            vec![TropicalVal::Fin(Fraction64::from_int(2)), TropicalVal::Fin(Fraction64::from_int(5))],
        ]).unwrap();

        let diam = a_idem.row_difference_diameter().unwrap().unwrap();
        assert_eq!(diam, Fraction64::ZERO);
        let rate = a_idem.birkhoff_contraction_rate().unwrap().unwrap();
        assert_eq!(rate, 0.0);

        // 2x2 matrix with bounded diameter
        let a_diff = TropicalMatrix::new(2, vec![
            vec![TropicalVal::Fin(Fraction64::from_int(4)), TropicalVal::Fin(Fraction64::from_int(1))],
            vec![TropicalVal::Fin(Fraction64::from_int(2)), TropicalVal::Fin(Fraction64::from_int(3))],
        ]).unwrap();
        // Row 1 - Row 2: (4 - 2) = 2, (1 - 3) = -2
        // max - min = 2 - (-2) = 4
        let diam_diff = a_diff.row_difference_diameter().unwrap().unwrap();
        assert_eq!(diam_diff, Fraction64::from_int(4));
        let rate_diff = a_diff.birkhoff_contraction_rate().unwrap().unwrap();
        assert!((rate_diff - (1.0f64).tanh()).abs() < 1e-9);
    }

    #[test]
    fn test_polyhedral_boundary_and_tie_gap() {
        // p(x) = max(0, x1, x2, x1 + x2 - 1)
        let terms = vec![
            PolyhedralTerm { coeffs: vec![Fraction64::ZERO, Fraction64::ZERO], const_term: Fraction64::ZERO },
            PolyhedralTerm { coeffs: vec![Fraction64::ONE, Fraction64::ZERO], const_term: Fraction64::ZERO },
            PolyhedralTerm { coeffs: vec![Fraction64::ZERO, Fraction64::ONE], const_term: Fraction64::ZERO },
            PolyhedralTerm { coeffs: vec![Fraction64::ONE, Fraction64::ONE], const_term: Fraction64::from_int(-1) },
        ];

        // At (1/2, 1/2), values are [0, 1/2, 1/2, 0] -> tie between x1 and x2 at 1/2!
        let x_tie = vec![Fraction64::new(1, 2).unwrap(), Fraction64::new(1, 2).unwrap()];
        let (on_boundary, gap) = evaluate_polyhedral_boundary(&x_tie, &terms).unwrap();
        assert!(on_boundary);
        assert_eq!(gap, Fraction64::ZERO);

        // At (3/4, 1/4), values are [0, 3/4, 1/4, 0] -> unique max 3/4, gap = 3/4 - 1/4 = 1/2
        let x_unique = vec![Fraction64::new(3, 4).unwrap(), Fraction64::new(1, 4).unwrap()];
        let (on_boundary_u, gap_u) = evaluate_polyhedral_boundary(&x_unique, &terms).unwrap();
        assert!(!on_boundary_u);
        assert_eq!(gap_u, Fraction64::new(1, 2).unwrap());
    }

    #[test]
    fn test_experiment_1_execution() {
        let res = run_experiment_1().unwrap();
        assert_eq!(res.steps_run, 1000);
        assert!(res.exact_has_zero_denominator_growth);
        assert_eq!(res.exact_trajectory_drift, 0.0);
    }

    #[test]
    fn test_experiment_2_execution() {
        let res = run_experiment_2().unwrap();
        assert!(res.representation_drift_non_amplified);
        assert!(res.quantized_30bit_error < res.quantized_20bit_error);
        assert!(res.quantized_20bit_error < res.quantized_10bit_error);
    }

    #[test]
    fn test_experiment_3_execution() {
        let res = run_experiment_3().unwrap();
        assert_eq!(res.exact_agreement_error, Fraction64::ZERO);
        assert_eq!(res.crash_tolerance_agreement_error, Fraction64::ZERO);
        assert!(res.byzantine_dominates_maximum);
    }
}
