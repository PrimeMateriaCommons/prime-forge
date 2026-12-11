//! Bounded Model Checking harnesses for Post-Trauma Physics using Kani (ADR-PT-009).

#[cfg(kani)]
mod kani_tests {
    use post_trauma_runtime::core::*;
    use post_trauma_runtime::contraction::*;
    use post_trauma_runtime::curvature::*;
    use post_trauma_runtime::gates::*;
    use post_trauma_runtime::ai::*;
    use post_trauma_runtime::topology::*;
    use post_trauma_runtime::treasury::*;
    use post_trauma_runtime::telemetry::*;
    use post_trauma_runtime::dissonance::*;

    #[kani::proof]
    fn verify_contractive_check_soundness() {
        let c: u64 = kani::any();
        let is_contractive = contractive_check(c);
        if c <= C_MAX {
            assert!(is_contractive);
        } else {
            assert!(!is_contractive);
        }
    }

    #[kani::proof]
    fn verify_weighted_component_floor_protects_zero() {
        let x: u16 = kani::any();
        let e: u16 = kani::any();
        let comp = weighted_component(x as u64, e as u64);
        if (e as u64) <= E_FLOOR {
            let comp_floor = weighted_component(x as u64, E_FLOOR);
            assert_eq!(comp, comp_floor);
        }
    }

    #[kani::proof]
    fn verify_curvature_nominal_holonomy() {
        let t1 = Transport::nominal();
        let t2 = Transport::nominal();
        let t3 = Transport::nominal();
        let loop_val = loop_holonomy(t1, t2, t3);
        assert_eq!(loop_val, ONE);
        assert_eq!(kappa_raw(loop_val), 0);
        assert!(triad_is_healthy(loop_val));
    }

    #[kani::proof]
    fn verify_kill_switch_quorum_soundness() {
        let a: u32 = kani::any();
        let b: u32 = kani::any();
        kani::assume(a != b);

        let mut ks = KillSwitch::default();
        ks.trigger(AgentId(a));
        assert!(ks.is_triggered);

        // Single actor cannot disarm
        let disarmed_single = ks.submit_disarm_override(AgentId(a));
        assert!(!disarmed_single);
        assert!(ks.is_triggered);

        // Second distinct actor disarms
        let disarmed_pair = ks.submit_disarm_override(AgentId(b));
        assert!(disarmed_pair);
        assert!(!ks.is_triggered);
    }

    #[kani::proof]
    fn verify_ai_witness_mandatory() {
        let actor_id: u32 = kani::any();
        let action = AgentAction {
            actor: AgentId(actor_id),
            kind: ActionKind::ExecuteActuation,
            payload_hash: [1u8; 32],
            witness: None, // No witness
            created_at: 100,
        };
        let res = submit_ai_action(&action, 700_000, 20_000, false, 500_000, 100);
        assert_eq!(res, ActionSubmissionResult::RejectedMissingWitness);
    }

    #[kani::proof]
    #[kani::unwind(10)]
    fn verify_mitosis_disjoint_partition() {
        let s1: u32 = kani::any();
        let s2: u32 = kani::any();
        let s3: u32 = kani::any();
        let s4: u32 = kani::any();
        let stew: u32 = kani::any();
        kani::assume(s1 != s2 && s1 != s3 && s1 != s4 && s2 != s3 && s2 != s4 && s3 != s4);
        kani::assume(stew != s1 && stew != s2 && stew != s3 && stew != s4);

        let parent = BoundedNode::new(
            1,
            vec![AgentId(s1), AgentId(s2), AgentId(s3), AgentId(s4)],
            None,
        ).unwrap();

        let plan = MitosisPlan {
            parent_id: 1,
            left_id: 2,
            right_id: 3,
            left_seats: vec![AgentId(s1), AgentId(s2)],
            right_seats: vec![AgentId(s3), AgentId(s4)],
            external_steward: AgentId(stew),
            recovery_days: 14,
        };

        assert!(plan.validate(&parent));
    }

    #[kani::proof]
    fn verify_treasury_envelope_budget_constraint() {
        let inflow: u32 = kani::any();
        let committed: u32 = kani::any();
        let reserve_floor: u32 = kani::any();

        let env = TreasuryEnvelope {
            inflow: inflow as u64,
            committed: committed as u64,
            reserve_floor: reserve_floor as u64,
        };

        let budget = env.discretionary_budget();
        let total_reserved = (committed as u64).saturating_add(reserve_floor as u64);
        if (inflow as u64) > total_reserved {
            assert_eq!(budget, (inflow as u64) - total_reserved);
        } else {
            assert_eq!(budget, 0);
        }
    }

    #[kani::proof]
    fn verify_three_way_sensor_enclosure() {
        let val_present: bool = kani::any();
        let val: u32 = kani::any();
        let min_bound: u32 = kani::any();
        let max_bound: u32 = kani::any();
        kani::assume(min_bound <= max_bound);

        let opt_val = if val_present { Some(val as u64) } else { None };
        let sample = RawSample::new(opt_val, min_bound as u64, max_bound as u64);
        let (status, effective) = sample.classify_and_clip();

        match status {
            SampleStatus::Missing => {
                assert!(effective.is_none());
            }
            SampleStatus::OutOfRangeClipped => {
                assert!(effective.is_some());
                let v = effective.unwrap();
                assert!(v == (min_bound as u64) || v == (max_bound as u64));
                assert!(v >= (min_bound as u64) && v <= (max_bound as u64));
            }
            SampleStatus::InRange => {
                assert!(effective.is_some());
                let v = effective.unwrap();
                assert_eq!(v, val as u64);
                assert!(v >= (min_bound as u64) && v <= (max_bound as u64));
            }
        }
    }

    #[kani::proof]
    fn verify_contraction_truncation_safety() {
        let c: u64 = kani::any();
        let safe = contractive_check_with_truncation(c);
        let raw = contractive_check(c);
        if safe {
            assert!(raw);
            assert!(c <= C_MAX - EPSILON_TRUNC);
        }
        if c >= C_MAX {
            assert!(!safe);
        }
    }

    #[kani::proof]
    fn verify_three_run_oed_aggregation() {
        let v1_code: u8 = kani::any();
        let v2_code: u8 = kani::any();
        let v3_code: u8 = kani::any();
        kani::assume(v1_code < 3 && v2_code < 3 && v3_code < 3);

        let to_verdict = |c: u8| match c {
            0 => OedVerdict::Pass,
            1 => OedVerdict::FailPredicate,
            _ => OedVerdict::FailExecution,
        };

        let r1 = OedRunResult {
            run_id: [1u8; 32],
            environment_hash: [10u8; 32],
            input_hash: [100u8; 32],
            verdict: to_verdict(v1_code),
        };
        let r2 = OedRunResult {
            run_id: [2u8; 32],
            environment_hash: [20u8; 32],
            input_hash: [200u8; 32],
            verdict: to_verdict(v2_code),
        };
        let r3 = OedRunResult {
            run_id: [3u8; 32],
            environment_hash: [30u8; 32],
            input_hash: [250u8; 32],
            verdict: to_verdict(v3_code),
        };

        let outcome = aggregate_three_run_oed(&r1, &r2, &r3);
        if r1.verdict == r2.verdict && r2.verdict == r3.verdict {
            assert_eq!(outcome, OedAggregationOutcome::AllAgree(r1.verdict));
        } else if r1.verdict == r2.verdict || r1.verdict == r3.verdict || r2.verdict == r3.verdict {
            match outcome {
                OedAggregationOutcome::MajorityWithFlag { diagnostic_escalation_flag, .. } => {
                    assert!(diagnostic_escalation_flag);
                }
                _ => panic!("Expected MajorityWithFlag"),
            }
        } else {
            assert_eq!(outcome, OedAggregationOutcome::AllDisagree { predicate_rejected: true });
        }
    }

    #[kani::proof]
    fn verify_ledger_joint_reconciliation() {
        let day: u32 = kani::any();
        let sig_nonzero: bool = kani::any();
        let att_nonzero: bool = kani::any();
        let hash_matches: bool = kani::any();

        let lead_sig = if sig_nonzero { [1u8; 32] } else { [0u8; 32] };
        let att_sig = if att_nonzero { [2u8; 32] } else { [0u8; 32] };
        let expected_joint = [3u8; 32];
        let actual_joint = if hash_matches { expected_joint } else { [4u8; 32] };

        let entry = PilotLedgerEntry {
            day,
            timestamp: 1_000,
            observation_log_hash: [10u8; 32],
            gate_receipt_hash: [20u8; 32],
            joint_reconciliation_hash: actual_joint,
            empirical_lead_signature: lead_sig,
            external_committee_attestation: att_sig,
        };

        let valid = entry.verify_with_expected(expected_joint);
        if day >= 1 && day <= 30 && sig_nonzero && att_nonzero && hash_matches {
            assert!(valid);
        } else {
            assert!(!valid);
        }
    }
}
