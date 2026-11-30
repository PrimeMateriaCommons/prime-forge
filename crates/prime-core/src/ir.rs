//! PRIME Core IR AST (Abstract Syntax Tree), Formal Semantics, and Stratum Boundaries.
//!
//! Complies with ADR-0040 (Phase 0 Foundations, Threat Model & TCB Boundary Declaration).
//! Defines the fixed-point arithmetic invariants (`SCALE_GOLDILOCKS = 2^40`), hermetic linear
//! memory bounds, privilege strata, and validated instruction sequences.

use serde::{Deserialize, Serialize};

/// Canonical fixed-point scale factor specified by ADR-0040: $2^{40}$.
/// Used for deterministic contractive arithmetic without floating-point drift.
pub const SCALE_GOLDILOCKS_EXPONENT: u32 = 40;
pub const SCALE_GOLDILOCKS: i128 = 1i128 << SCALE_GOLDILOCKS_EXPONENT; // 1,099,511,627,776

/// Minimum and maximum valid fixed-point scalar representations under SCALE_GOLDILOCKS.
pub const MIN_FIXED_POINT: i128 = i128::MIN;
pub const MAX_FIXED_POINT: i128 = i128::MAX;

/// Privilege strata for execution, governing capability distribution and trust containment.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Stratum {
    /// Pure, verified, contractive computations; complete mathematical determinism.
    Prime = 0,
    /// Sandboxed capability-governed domain operations subject to WardMonitor spectral surveillance.
    Ward = 1,
    /// External host calls, foreign function interfaces, and unverified I/O subject to monotonic quotas.
    Bot = 2,
}

impl Stratum {
    /// Returns human-readable label for stratum.
    pub const fn as_str(&self) -> &'static str {
        match self {
            Self::Prime => "prime",
            Self::Ward => "ward",
            Self::Bot => "bot",
        }
    }

    /// Checks if a call from `self` to `target` is allowed without crossing capability gates.
    /// Calls to lower-trust strata require capability tokens; calls to higher-trust strata require contractivity verification.
    pub const fn can_invoke_without_gate(&self, target: Stratum) -> bool {
        matches!(
            (*self, target),
            (Stratum::Prime, Stratum::Prime)
                | (Stratum::Ward, Stratum::Ward)
                | (Stratum::Bot, Stratum::Bot)
        )
    }
}

/// Representation of a fixed-point numerical scalar scaled by `2^40`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash, Serialize, Deserialize)]
pub struct FixedPointScalar(pub i128);

impl FixedPointScalar {
    /// Represents fixed-point 0.0.
    pub const ZERO: Self = Self(0);
    /// Represents fixed-point 1.0 ($1.0 \times 2^{40}$).
    pub const ONE: Self = Self(SCALE_GOLDILOCKS);

    /// Construct a scalar from raw `i128` integer.
    pub const fn from_raw(raw: i128) -> Self {
        Self(raw)
    }

    /// Construct a scalar from an integer representing whole units.
    pub const fn from_integer(n: i64) -> Option<Self> {
        let val = (n as i128).checked_mul(SCALE_GOLDILOCKS);
        match val {
            Some(v) => Some(Self(v)),
            None => None,
        }
    }

    /// Deterministic fixed-point addition with overflow detection.
    pub fn checked_add(self, other: Self) -> Option<Self> {
        self.0.checked_add(other.0).map(Self)
    }

    /// Deterministic fixed-point subtraction with underflow detection.
    pub fn checked_sub(self, other: Self) -> Option<Self> {
        self.0.checked_sub(other.0).map(Self)
    }

    /// Deterministic fixed-point multiplication preserving $2^{40}$ scale factor.
    /// $(a \cdot b) / 2^{40}$ with rounding toward zero.
    pub fn checked_mul(self, other: Self) -> Option<Self> {
        let full = self.0.checked_mul(other.0)?;
        Some(Self(full >> SCALE_GOLDILOCKS_EXPONENT))
    }

    /// Deterministic fixed-point division preserving $2^{40}$ scale factor.
    /// $(a \cdot 2^{40}) / b$ with error on divide-by-zero or overflow.
    pub fn checked_div(self, other: Self) -> Option<Self> {
        if other.0 == 0 {
            return None;
        }
        let scaled_num = self.0.checked_shl(SCALE_GOLDILOCKS_EXPONENT)?;
        Some(Self(scaled_num / other.0))
    }

    /// Contractivity check: $|x| \le 1.0$.
    pub fn is_contractive(&self) -> bool {
        self.0.abs() <= SCALE_GOLDILOCKS
    }
}

/// Linear memory allocation limit and bounds.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct MemoryDescriptor {
    /// Initial allocated pages (64 KiB each).
    pub initial_pages: u32,
    /// Maximum allowed pages (64 KiB each).
    pub maximum_pages: u32,
    /// Enforce $W \oplus X$ (no simultaneous write + execute permissions).
    pub enforce_wx: bool,
}

impl Default for MemoryDescriptor {
    fn default() -> Self {
        Self {
            initial_pages: 1,
            maximum_pages: 16, // Default 1 MiB linear memory cap
            enforce_wx: true,
        }
    }
}

/// Binary operation opcode kinds in PRIME IR.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum BinaryOp {
    Add,
    Sub,
    Mul,
    Div,
    Min,
    Max,
    Eq,
    Lt,
    Lte,
    Gt,
    Gte,
}

/// Unary operation opcode kinds in PRIME IR.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum UnaryOp {
    Neg,
    Abs,
    Recip,
    ContractivityClip,
}

/// PRIME IR abstract syntax tree expression.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "kind", content = "data", rename_all = "snake_case")]
pub enum IrExpr {
    /// Fixed-point constant scaled at $2^{40}$.
    Constant(FixedPointScalar),
    /// Variable reference by local register index.
    Variable(u32),
    /// Unary operation on expression.
    Unary {
        op: UnaryOp,
        operand: Box<IrExpr>,
    },
    /// Binary operation on two expressions.
    Binary {
        op: BinaryOp,
        left: Box<IrExpr>,
        right: Box<IrExpr>,
    },
    /// Conditional branch evaluation (if cond then t_branch else f_branch).
    Conditional {
        cond: Box<IrExpr>,
        then_branch: Box<IrExpr>,
        else_branch: Box<IrExpr>,
    },
    /// Contractive fixed-point transformation application.
    ApplyContractiveMap {
        map_id: String,
        arg: Box<IrExpr>,
    },
}

/// PRIME IR Instruction step within a basic block.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
pub enum IrInstruction {
    /// Assignment: `reg = expr`.
    Assign { target_reg: u32, expr: IrExpr },
    /// Memory Store: `mem[offset] = reg`.
    StoreMemory { offset: u32, source_reg: u32 },
    /// Memory Load: `reg = mem[offset]`.
    LoadMemory { target_reg: u32, offset: u32 },
    /// Capability-gated host invocation across stratum boundary.
    InvokeHost {
        call_symbol: String,
        target_stratum: Stratum,
        arg_regs: Vec<u32>,
        return_reg: u32,
    },
    /// Monitored contractivity assertion check: guarantees $|\text{reg}| \le 1.0$.
    AssertContractive { reg: u32 },
    /// Return execution from current function.
    Return { return_reg: Option<u32> },
}

/// PRIME IR Function definition.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct IrFunction {
    /// Function name symbol.
    pub name: String,
    /// Declared execution stratum of this function.
    pub stratum: Stratum,
    /// Number of local registers allocated.
    pub register_count: u32,
    /// Argument register assignments.
    pub arg_registers: Vec<u32>,
    /// Ordered sequence of IR instructions.
    pub instructions: Vec<IrInstruction>,
}

/// PRIME IR Module (Unit of Compilation and Verification).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct IrModule {
    /// Module identifier.
    pub id: String,
    /// Module version string.
    pub version: String,
    /// Execution stratum of the module container.
    pub stratum: Stratum,
    /// Memory descriptor rules.
    pub memory: MemoryDescriptor,
    /// Functions declared in the module.
    pub functions: Vec<IrFunction>,
}

impl IrModule {
    /// Calculate deterministic SHA-256 digest of the canonical JSON serialization of the IR module.
    pub fn compute_ir_hash(&self) -> Result<String, serde_json::Error> {
        use sha2::{Digest, Sha256};
        let canonical_bytes = serde_json::to_vec(self)?;
        let mut hasher = Sha256::new();
        hasher.update(&canonical_bytes);
        Ok(format!("{:x}", hasher.finalize()))
    }
}
