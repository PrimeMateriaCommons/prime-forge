//! Post-Trauma Physics Runtime Engine and Verification Harnesses.
//! Implements production-grade operational semantics across ADR-PT-001 through ADR-PT-010.

pub mod core;
pub mod deficit;
pub mod curvature;
pub mod contraction;
pub mod gates;
pub mod telemetry;
pub mod dissonance;
pub mod topology;
pub mod ai;
pub mod treasury;

#[cfg(test)]
mod tests {
    use crate::core::*;
    use crate::deficit::*;
    use crate::curvature::*;
    use crate::contraction::*;
    use crate::gates::*;
    use crate::telemetry::*;
    use crate::dissonance::*;
    use crate::topology::*;
    use crate::ai::*;
    use crate::treasury::*;

    #[test]
    fn test_core_exact_arithmetic_constants() {
        assert_eq!(SCALE, 1_000_000);
        assert_eq!(ONE, 1_000_000);
        assert_eq!(E_MIN, 650_000);
        assert_eq!(E_FLOOR, 1_000);
        assert_eq!(KAPPA_MAX, 50_000);
        assert_eq!(C_MAX, 995_000);
        assert_eq!(SEAT_CAP, 12);
    }

    #[test]
    fn test_healthy_capacity_and_curvature() {
        assert!(healthy_capacity_check(650_000));
        assert!(healthy_capacity_check(1_000_000));
        assert!(!healthy_capacity_check(649_999));

        assert!(healthy_curvature_check(0));
        assert!(healthy_curvature_check(50_000));
        assert!(!healthy_curvature_check(50_001));
    }

    #[test]
    fn test_complex_and_channels() {
        let agents = vec![AgentId(1), AgentId(2), AgentId(3)];
        let complex = Complex::new(agents).expect("valid complex");
        assert!(complex.is_well_formed());
        assert_eq!(complex.channels.len(), 6); // 3 * 2 ordered pairs
        assert_eq!(complex.triads.len(), 1);
        assert_eq!(channel_count(3), 3);
        assert_eq!(channel_count(12), 66);
    }

    #[test]
    fn test_weighted_component_floor() {
        let comp_zero = weighted_component(100_000, 0);
        assert_eq!(comp_zero, 100_000 * 1_000_000 / 1_000);
        let comp_nominal = weighted_component(100_000, 1_000_000);
        assert_eq!(comp_nominal, 100_000);
    }

    #[test]
    fn test_deficit_and_drift() {
        let drift_item = ChannelDrift {
            weight: 1_000_000,
            observed: 1_050_000,
            expected: 1_000_000,
        };
        assert_eq!(drift_item.delta(), 50_000);
        assert_eq!(drift_item.contribution(), 50_000);

        let drift = compute_drift(&[drift_item]);
        assert_eq!(drift, 50_000);

        let agent_deficit = compute_agent_deficit(800_000, 650_000, drift);
        assert_eq!(agent_deficit, 150_000 + 50_000);
    }

    #[test]
    fn test_drift_monotonicity() {
        let a = [ChannelDrift { weight: 1_000_000, observed: 1_020_000, expected: 1_000_000 }];
        let b = [ChannelDrift { weight: 1_000_000, observed: 1_050_000, expected: 1_000_000 }];
        assert!(is_drift_monotone(&a, &b));
    }

    #[test]
    fn test_curvature_kernel() {
        let t1 = Transport::nominal();
        let t2 = Transport::nominal();
        let t3 = Transport::nominal();
        let loop_val = loop_holonomy(t1, t2, t3);
        assert_eq!(loop_val, ONE);
        assert_eq!(kappa_raw(loop_val), 0);
        assert!(is_curvature_zero(loop_val));
        assert!(triad_is_healthy(loop_val));
        assert_eq!(kappa_log(loop_val), Some(0));

        let loop_distorted = 1_040_000;
        assert_eq!(kappa_fin(loop_distorted), 40_000);
        assert!(triad_is_healthy(loop_distorted));
        assert_eq!(kappa_log(loop_distorted), Some(40_000));

        let loop_unhealthy = 1_060_000;
        assert!(!triad_is_healthy(loop_unhealthy));
    }

    #[test]
    fn test_contraction_and_certificate() {
        assert!(contractive_check(995_000));
        assert!(!contractive_check(995_001));
        assert!(recovery_half_life_within_budget());
        assert!(no_collapse(994_999, 650_000, 50_000));
        assert!(!no_collapse(995_000, 650_000, 50_000)); // Rejected by EPSILON_TRUNC safety margin
        assert!(!no_collapse(996_000, 650_000, 50_000));
        assert!(!no_collapse(994_999, 649_999, 50_000));
        assert!(!no_collapse(994_999, 650_000, 50_001));

        let cert = RecoveryCertificate::issue(
            [1u8; 32],
            990_000,
            700_000,
            20_000,
            1_000,
            86400,
        ).expect("certificate issued");
        assert!(cert.is_valid_at(1_050));
        assert!(!cert.is_valid_at(90_000));
    }

    #[test]
    fn test_fail_closed_gate_pipeline() {
        let mut kill_switch = KillSwitch::default();
        let cert = RecoveryCertificate::issue(
            [1u8; 32],
            990_000,
            700_000,
            20_000,
            1_000,
            86400,
        ).unwrap();

        let proposal = TransitionProposal {
            proposal_id: [1u8; 32],
            actor: AgentId(1),
            known_actors: vec![AgentId(1), AgentId(2)],
            capacity: 700_000,
            sensor_missing_ratio: 50_000,
            certificate: Some(cert),
            open_s1_s2_tickets: 0,
            recurrence_index: 1_000_000,
            signatures: vec![AgentId(1)],
            required_signatures: 1,
            consent_valid: true,
            timestamp: 1_050,
            conservative_mode: false,
        };

        let state = evaluate_proposal(&proposal, &kill_switch, 1_050);
        assert_eq!(state, GateState::Accepted);

        // Test Kill Switch Trigger
        kill_switch.trigger(AgentId(2));
        assert_eq!(
            evaluate_proposal(&proposal, &kill_switch, 1_050),
            GateState::Rejected(RejectReason::KillSwitchActive)
        );

        // Test Disarm 2-of-3 Quorum
        assert!(!kill_switch.submit_disarm_override(AgentId(1)));
        assert!(kill_switch.submit_disarm_override(AgentId(2)));
        assert_eq!(
            evaluate_proposal(&proposal, &kill_switch, 1_050),
            GateState::Accepted
        );

        // Negative test: Unknown Actor
        let mut p_bad = proposal.clone();
        p_bad.actor = AgentId(99);
        assert_eq!(
            evaluate_proposal(&p_bad, &kill_switch, 1_050),
            GateState::Rejected(RejectReason::UnknownActor)
        );

        // Negative test: Stale Consent
        let mut p_stale = proposal.clone();
        p_stale.consent_valid = false;
        assert_eq!(
            evaluate_proposal(&p_stale, &kill_switch, 1_050),
            GateState::Rejected(RejectReason::StaleConsent)
        );
    }

    #[test]
    fn test_telemetry_lower_quantile_aggregation() {
        let now = 1000;
        let cards = vec![
            CapacityCard {
                subject: AgentId(1),
                window_start: 900,
                window_end: 1000,
                capacity: 700_000,
                load: 500_000,
                coverage: 800_000,
                consent: ConsentState::Current { expires_at: 2000 },
                zk_attestation_hash: [2u8; 32],
                out_of_range: false,
                total_samples: 10,
                missing_samples: 2,
                clipped_samples: 0,
            },
            CapacityCard {
                subject: AgentId(2),
                window_start: 900,
                window_end: 1000,
                capacity: 600_000,
                load: 500_000,
                coverage: 850_000,
                consent: ConsentState::Current { expires_at: 2000 },
                zk_attestation_hash: [3u8; 32],
                out_of_range: false,
                total_samples: 10,
                missing_samples: 1,
                clipped_samples: 0,
            },
            CapacityCard {
                subject: AgentId(3),
                window_start: 900,
                window_end: 1000,
                capacity: 800_000,
                load: 500_000,
                coverage: 900_000,
                consent: ConsentState::Current { expires_at: 2000 },
                zk_attestation_hash: [4u8; 32],
                out_of_range: false,
                total_samples: 10,
                missing_samples: 1,
                clipped_samples: 0,
            },
            CapacityCard {
                subject: AgentId(4),
                window_start: 900,
                window_end: 1000,
                capacity: 900_000,
                load: 500_000,
                coverage: 950_000,
                consent: ConsentState::Current { expires_at: 2000 },
                zk_attestation_hash: [5u8; 32],
                out_of_range: false,
                total_samples: 10,
                missing_samples: 0,
                clipped_samples: 0,
            },
        ];

        // Sorted: [600_000, 700_000, 800_000, 900_000]
        // idx = (4 - 1) / 4 = 0 -> 600_000
        assert_eq!(compute_lower_quantile_capacity(&cards, now), 600_000);

        // Less than 4 cards returns 0
        assert_eq!(compute_lower_quantile_capacity(&cards[0..3], now), 0);
    }

    #[test]
    fn test_dissonance_ticket_lifecycle_and_recurrence() {
        let mut ticket = DissonanceTicket::new(
            [1u8; 32],
            100,
            AgentId(1),
            Severity::S1,
            42,
            vec![AgentId(1), AgentId(2)],
            [9u8; 32],
            AgentId(2), // Distinct from opener
            10,
            500,
        ).expect("valid ticket");

        assert_eq!(ticket.state, TicketState::Open);
        assert!(ticket.advance_to(TicketState::Triaged, None));
        assert!(ticket.advance_to(TicketState::InProgress, None));
        assert!(ticket.advance_to(TicketState::Resolved, None));
        // Closing without proof must fail
        assert!(!ticket.advance_to(TicketState::Closed, None));
        // Closing with proof succeeds
        assert!(ticket.advance_to(TicketState::Closed, Some([7u8; 32])));
        assert_eq!(ticket.state, TicketState::Closed);

        // Reopening moves to Triaged
        assert!(ticket.advance_to(TicketState::Reopened, None));
        assert_eq!(ticket.state, TicketState::Triaged);

        // Recurrence calculation
        let tickets = vec![ticket];
        assert_eq!(compute_recurrence_index(&tickets, 42), 0); // Reopened, not closed
    }

    #[test]
    fn test_topology_and_mitosis() {
        let parent = BoundedNode::new(
            1,
            vec![AgentId(1), AgentId(2), AgentId(3), AgentId(4)],
            None,
        ).unwrap();
        assert_eq!(parent.total_channels(), 6);
        assert!(!parent.requires_mitosis_review());

        let plan = MitosisPlan {
            parent_id: 1,
            left_id: 2,
            right_id: 3,
            left_seats: vec![AgentId(1), AgentId(2)],
            right_seats: vec![AgentId(3), AgentId(4)],
            external_steward: AgentId(5),
            recovery_days: 14,
        };
        assert!(plan.validate(&parent));

        // Negative test: Steward inside daughter
        let mut invalid_plan = plan.clone();
        invalid_plan.external_steward = AgentId(1);
        assert!(!invalid_plan.validate(&parent));

        // Small-gain federation test
        let link = FederationLink {
            donor_id: 2,
            recipient_id: 3,
            rho_donor: 800_000,
            rho_recipient: 900_000,
        };
        // 0.8 * 0.9 = 0.72 < 1.0
        assert!(link.is_contractive());
    }

    #[test]
    fn test_biosemantic_ai_interlock() {
        let action = AgentAction {
            actor: AgentId(10),
            kind: ActionKind::ExecuteActuation,
            payload_hash: [1u8; 32],
            witness: Some(ProofWitness::Lean {
                receipt_hash: [2u8; 32],
                statement_hash: [3u8; 32],
            }),
            created_at: 1000,
        };

        // Nominal healthy execution
        let res = submit_ai_action(&action, 700_000, 20_000, false, 800_000, 1000);
        assert_eq!(res, ActionSubmissionResult::Executed);

        // Biosemantic pause rejects actuation
        let res_paused = submit_ai_action(&action, 250_000, 20_000, false, 800_000, 1000);
        assert_eq!(res_paused, ActionSubmissionResult::RejectedBiosemanticPause);

        // AI Query queued under pause
        let mut query_action = action.clone();
        query_action.kind = ActionKind::Query;
        let res_query = submit_ai_action(&query_action, 250_000, 20_000, false, 800_000, 1000);
        assert_eq!(res_query, ActionSubmissionResult::QueuedForHuman(1000 + 7200));

        // Missing witness rejected immediately
        let mut no_witness = action.clone();
        no_witness.witness = None;
        assert_eq!(
            submit_ai_action(&no_witness, 700_000, 20_000, false, 800_000, 1000),
            ActionSubmissionResult::RejectedMissingWitness
        );
    }

    #[test]
    fn test_treasury_controls_and_dignity() {
        let wall = LegalWall {
            civic_members: vec![AgentId(1), AgentId(2)],
            operator_shareholders: vec![AgentId(3), AgentId(4)],
        };
        assert!(wall.is_partitioned());

        let envelope = TreasuryEnvelope {
            inflow: 50_000,
            committed: 5_000,
            reserve_floor: 20_000, // 20_000 >= 3 * 5_000 = 15_000 compliant
        };
        assert!(envelope.is_reserve_floor_compliant());
        assert_eq!(envelope.discretionary_budget(), 25_000); // 50_000 - 25_000

        let viability = ThreeWayViability {
            financial: 600_000,
            operational: 600_000,
            dignity: 750_000,
        };
        assert!(viability.is_viable());

        // Under $2,500 requires 1 signature
        assert!(validate_disbursement(1_000, &envelope, &viability, &[AgentId(1)], false));
        // > $2,500 requires 2 signatures
        assert!(!validate_disbursement(5_000, &envelope, &viability, &[AgentId(1)], false));
        assert!(validate_disbursement(5_000, &envelope, &viability, &[AgentId(1), AgentId(2)], false));
    }

    #[test]
    fn test_binding_b1_three_way_sensor_enclosure_and_gate_conservative_mode() {
        // 1. Classification & Clipping behavior
        let s_in = RawSample::new(Some(50), 10, 80);
        assert_eq!(s_in.classify_and_clip(), (SampleStatus::InRange, Some(50)));

        let s_low = RawSample::new(Some(5), 10, 80);
        assert_eq!(s_low.classify_and_clip(), (SampleStatus::OutOfRangeClipped, Some(10)));

        let s_high = RawSample::new(Some(120), 10, 80);
        assert_eq!(s_high.classify_and_clip(), (SampleStatus::OutOfRangeClipped, Some(80)));

        let s_missing = RawSample::new(None, 10, 80);
        assert_eq!(s_missing.classify_and_clip(), (SampleStatus::Missing, None));

        // 2. CapacityCard aggregation with clipped and missing samples
        // 10 samples: 8 in range (700_000), 1 clipped (10), 1 missing
        let mut samples = vec![RawSample::new(Some(700_000), 100_000, 1_000_000); 8];
        samples.push(RawSample::new(Some(50_000), 100_000, 1_000_000)); // clipped to 100_000
        samples.push(RawSample::new(None, 100_000, 1_000_000)); // missing

        let card = build_capacity_card_three_way(
            AgentId(1),
            100,
            200,
            &samples,
            500_000,
            ConsentState::Current { expires_at: 1000 },
            [1u8; 32],
        );

        assert_eq!(card.total_samples, 10);
        assert_eq!(card.missing_samples, 1);
        assert_eq!(card.clipped_samples, 1);
        assert!(card.out_of_range);
        assert_eq!(card.coverage, 900_000); // 9/10 present = 90% >= 70%
        assert!(card.is_usable(150));

        // 3. Gate conservative mode response
        let cert = RecoveryCertificate::issue([1u8; 32], 990_000, 700_000, 20_000, 100, 1000).unwrap();
        let mut proposal = TransitionProposal {
            proposal_id: [1u8; 32],
            actor: AgentId(1),
            known_actors: vec![AgentId(1)],
            capacity: 700_000, // 700_000 is Green in normal mode (< 650_000 is Yellow)
            sensor_missing_ratio: 100_000, // 10% missing <= 30%
            certificate: Some(cert),
            open_s1_s2_tickets: 0,
            recurrence_index: 0,
            signatures: vec![AgentId(1)],
            required_signatures: 1,
            consent_valid: true,
            timestamp: 150,
            conservative_mode: false,
        };

        let ks = KillSwitch::default();
        // In normal mode, capacity 700_000 passes as Accepted
        assert_eq!(evaluate_proposal(&proposal, &ks, 150), GateState::Accepted);

        // Under conservative mode (due to clipped samples), threshold for Green is elevated to 750_000
        proposal.conservative_mode = true;
        assert_eq!(evaluate_proposal(&proposal, &ks, 150), GateState::Paused(GradedLevel::Yellow));
    }

    #[test]
    fn test_binding_b2_three_run_oed_protocol() {
        let r1 = OedRunResult {
            run_id: [1u8; 32],
            environment_hash: [10u8; 32],
            input_hash: [100u8; 32],
            verdict: OedVerdict::Pass,
        };
        let r2 = OedRunResult {
            run_id: [2u8; 32],
            environment_hash: [20u8; 32],
            input_hash: [200u8; 32],
            verdict: OedVerdict::Pass,
        };
        let r3_pass = OedRunResult {
            run_id: [3u8; 32],
            environment_hash: [30u8; 32],
            input_hash: [250u8; 32],
            verdict: OedVerdict::Pass,
        };
        let r3_fail_pred = OedRunResult {
            run_id: [3u8; 32],
            environment_hash: [30u8; 32],
            input_hash: [250u8; 32],
            verdict: OedVerdict::FailPredicate,
        };
        let r2_fail_exec = OedRunResult {
            run_id: [2u8; 32],
            environment_hash: [20u8; 32],
            input_hash: [200u8; 32],
            verdict: OedVerdict::FailExecution,
        };

        // All three agree
        let out_all = aggregate_three_run_oed(&r1, &r2, &r3_pass);
        assert_eq!(out_all, OedAggregationOutcome::AllAgree(OedVerdict::Pass));

        // Two agree, one differs -> majority verdict with diagnostic flag
        let out_maj = aggregate_three_run_oed(&r1, &r2, &r3_fail_pred);
        assert_eq!(
            out_maj,
            OedAggregationOutcome::MajorityWithFlag {
                verdict: OedVerdict::Pass,
                dissenting_verdict: OedVerdict::FailPredicate,
                diagnostic_escalation_flag: true,
            }
        );

        // All three disagree -> general-property failure, predicate rejected
        let out_disagree = aggregate_three_run_oed(&r1, &r2_fail_exec, &r3_fail_pred);
        assert_eq!(
            out_disagree,
            OedAggregationOutcome::AllDisagree {
                predicate_rejected: true,
            }
        );

        // Shared run ID or environment breaches cryptographic independence
        let mut r_dependent = r2.clone();
        r_dependent.run_id = r1.run_id;
        assert_eq!(
            aggregate_three_run_oed(&r1, &r_dependent, &r3_pass),
            OedAggregationOutcome::InvalidIndependence
        );
    }

    #[test]
    fn test_binding_b3_independent_30_day_pilot_ledger() {
        let obs_hash = [5u8; 32];
        let gate_hash = [6u8; 32];
        let lead_sig = [7u8; 32];
        let committee_sig = [8u8; 32];

        let entry = PilotLedgerEntry::new(
            15, // Day 15 of 30
            1_700_000_000,
            obs_hash,
            gate_hash,
            lead_sig,
            committee_sig,
        );

        assert!(entry.verify());

        // Negative test: Tampered observation log hash
        let mut tampered = entry.clone();
        tampered.observation_log_hash = [9u8; 32];
        assert!(!tampered.verify());

        // Negative test: Missing committee attestation
        let mut uncertified = entry.clone();
        uncertified.external_committee_attestation = [0u8; 32];
        assert!(!uncertified.verify());

        // Negative test: Day outside 1..=30
        let mut bad_day = entry.clone();
        bad_day.day = 31;
        assert!(!bad_day.verify());
    }

    #[test]
    fn test_binding_b4_certified_truncation_metric() {
        // Raw check allows 995_000 (C_MAX)
        assert!(contractive_check(995_000));

        // Truncation check requires c_computed + EPSILON_TRUNC <= C_MAX
        // 994_999 + 1 = 995_000 <= 995_000 -> Contractive
        assert!(contractive_check_with_truncation(994_999));
        // 995_000 + 1 = 995_001 > 995_000 -> Non-contractive
        assert!(!contractive_check_with_truncation(995_000));

        let v_safe = evaluate_contraction_verdict(994_999);
        assert_eq!(v_safe.c_computed, 994_999);
        assert_eq!(v_safe.epsilon_trunc, 1);
        assert_eq!(v_safe.c_effective, 995_000);
        assert!(v_safe.is_contractive);

        let v_unsafe = evaluate_contraction_verdict(995_000);
        assert_eq!(v_unsafe.c_computed, 995_000);
        assert_eq!(v_unsafe.epsilon_trunc, 1);
        assert_eq!(v_unsafe.c_effective, 995_001);
        assert!(!v_unsafe.is_contractive);
    }
}
