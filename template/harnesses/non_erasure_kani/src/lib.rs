//! Non-Erasure Verification Harness (Appendix B of The Multiplicity Corpus)
//! Governing specification: docs/The Multiplicity Corpus.md §3.2 & Appendix B
//!
//! Verifies that transformation operators U cannot nullify or erase
//! active testimony tensors without triggering fail-closed gate rejection.

pub const DIM: usize = 4;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct TestimonyTensor {
    pub components: [i32; DIM],
    pub active_mask: [bool; DIM],
}

impl TestimonyTensor {
    pub fn is_active(&self) -> bool {
        for i in 0..DIM {
            if self.active_mask[i] && self.components[i] != 0 {
                return true;
            }
        }
        false
    }

    pub fn active_squared_norm(&self) -> i64 {
        let mut s: i64 = 0;
        for i in 0..DIM {
            if self.active_mask[i] {
                let v = self.components[i] as i64;
                s += v * v;
            }
        }
        s
    }
}

#[derive(Clone, Copy, Debug)]
pub struct TransformUpdate {
    pub weights: [i16; DIM],
    pub admissible: bool,
}

impl TransformUpdate {
    pub fn apply(&self, t: &TestimonyTensor) -> TestimonyTensor {
        let mut out = *t;
        for i in 0..DIM {
            let val = (t.components[i] as i64 * self.weights[i] as i64) / 10;
            out.components[i] = val as i32;
        }
        out
    }
}

pub fn gate_accepts(u: &TransformUpdate, t_in: &TestimonyTensor, t_out: &TestimonyTensor) -> bool {
    if !u.admissible {
        return false;
    }
    let in_norm = t_in.active_squared_norm();
    let out_norm = t_out.active_squared_norm();

    // 4 * out_norm >= in_norm (i.e. ||P_A U t||^2 >= (1/4) ||P_A t||^2)
    4 * out_norm >= in_norm
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_gate_accepts_preserving() {
        let t = TestimonyTensor {
            components: [10, 0, 0, 0],
            active_mask: [true, false, false, false],
        };
        let u = TransformUpdate {
            weights: [10, 10, 10, 10],
            admissible: true,
        };
        let out = u.apply(&t);
        assert!(gate_accepts(&u, &t, &out));
    }

    #[test]
    fn test_gate_rejects_nullifying() {
        let t = TestimonyTensor {
            components: [10, 0, 0, 0],
            active_mask: [true, false, false, false],
        };
        let u = TransformUpdate {
            weights: [0, 10, 10, 10], // zeroes active dimension 0
            admissible: true,
        };
        let out = u.apply(&t);
        assert!(!gate_accepts(&u, &t, &out));
    }
}

#[cfg(kani)]
mod kani_proofs {
    use super::*;

    #[kani::proof]
    #[kani::unwind(5)]
    pub fn ne_no_nullification() {
        let u: TransformUpdate = TransformUpdate {
            weights: [kani::any(), kani::any(), kani::any(), kani::any()],
            admissible: kani::any(),
        };

        let t: TestimonyTensor = TestimonyTensor {
            components: [kani::any(), kani::any(), kani::any(), kani::any()],
            active_mask: [kani::any(), kani::any(), kani::any(), kani::any()],
        };

        for i in 0..DIM {
            kani::assume(t.components[i] >= -50 && t.components[i] <= 50);
            kani::assume(u.weights[i] >= -20 && u.weights[i] <= 20);
        }

        kani::assume(t.is_active());
        let in_norm = t.active_squared_norm();
        kani::assume(in_norm > 0);

        let out = u.apply(&t);
        let out_norm = out.active_squared_norm();

        let passes_gate = gate_accepts(&u, &t, &out);

        // Rejection obligation: If out_norm < (1/4) in_norm, the gate MUST NOT accept
        if 4 * out_norm < in_norm {
            kani::assert(!passes_gate, "Gate failed to reject nullifying update!");
        }
    }
}
