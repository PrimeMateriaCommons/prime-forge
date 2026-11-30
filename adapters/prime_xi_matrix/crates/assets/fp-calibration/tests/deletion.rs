//! Tests for the deletion path.
//!
//! These exist because the previous sweep was a delete-all wearing a
//! selective name. Every test here is written to fail against that
//! implementation.

use chrono::{Duration, Utc};
use fp_calibration::*;
use std::sync::Arc;

const SALT: &str = "test-salt-must-be-at-least-32-characters-long";

fn event(org: &str, rule: &str, finding: &str) -> FpEvent {
    FpEvent {
        org_id: org.to_string(),
        repo: format!("{org}/repo"),
        rule_id: rule.to_string(),
        rule_version: "1.0.0".to_string(),
        finding_id: finding.to_string(),
        outcome: FpOutcome::FalsePositive,
        timestamp: Utc::now(),
        file_path: None,
    }
}

struct Harness {
    aggregator: Aggregator,
    store: Arc<InMemoryCalibrationStore>,
    consent: Arc<InMemoryConsentStore>,
}

async fn harness() -> Harness {
    let consent = Arc::new(InMemoryConsentStore::new());
    let store = Arc::new(InMemoryCalibrationStore::new());
    let anonymizer = Arc::new(Anonymizer::new(SALT).unwrap());
    let audit = Arc::new(AuditTrail::new());
    let aggregator = Aggregator::new(consent.clone(), store.clone(), anonymizer, audit);
    Harness { aggregator, store, consent }
}

async fn seed(h: &Harness, orgs: &[(&str, usize)]) {
    for (org, n) in orgs {
        h.consent.put(consent_all_repos(*org, true)).await.unwrap();
        for i in 0..*n {
            let r = h
                .aggregator
                .ingest(event(org, "MD-001", &format!("{org}-{i}")))
                .await
                .unwrap();
            assert!(
                matches!(r, IngestResult::Ingested { .. }),
                "seed ingest was not accepted: {r:?}"
            );
        }
    }
}

#[tokio::test]
async fn sweep_removes_only_the_due_org() {
    // The core regression. Three orgs, one churned. The old implementation
    // removed all three and called it correct.
    let h = harness().await;
    seed(&h, &[("alpha", 2), ("beta", 3), ("gamma", 1)]).await;

    let churn = h.aggregator.on_churn("beta").await.unwrap();
    assert_eq!(churn.events_stamped, 3, "expected beta's 3 events to be stamped");

    // Not yet due: the window is 30 days.
    let early = Utc::now();
    let r = h
        .aggregator
        .deletion_sweep(SweepMode::Live, Destructive::Confirmed, early)
        .await
        .unwrap();
    assert_eq!(r.removed, 0, "nothing is due before the window closes");
    assert_eq!(r.outcome, SweepOutcome::Swept);

    // Past the window.
    let later = churn.deletion_scheduled_at + Duration::seconds(1);
    let r = h
        .aggregator
        .deletion_sweep(SweepMode::Live, Destructive::Confirmed, later)
        .await
        .unwrap();
    assert_eq!(r.removed, 3, "only beta's three events should go");
    assert_eq!(r.orgs_due.len(), 1);

    let left = h.store.all_events().await.unwrap();
    assert_eq!(left.len(), 3, "alpha's 2 and gamma's 1 must survive");
    let orgs: std::collections::HashSet<&str> = left.iter().map(|e| e.org_hash.as_str()).collect();
    assert_eq!(orgs.len(), 2, "exactly two distinct orgs remain");
    assert!(left.iter().all(|e| e.deletion_scheduled_at.is_none()));
}

#[tokio::test]
async fn sweep_with_no_due_orgs_removes_nothing() {
    let h = harness().await;
    seed(&h, &[("alpha", 4), ("beta", 4)]).await;

    let r = h
        .aggregator
        .deletion_sweep(SweepMode::Live, Destructive::Confirmed, Utc::now())
        .await
        .unwrap();
    assert_eq!(r.removed, 0);
    assert_eq!(r.would_remove, 0);
    assert_eq!(h.store.all_events().await.unwrap().len(), 8);
}

#[tokio::test]
async fn dry_run_reports_and_removes_nothing() {
    let h = harness().await;
    seed(&h, &[("alpha", 2), ("beta", 2)]).await;
    let churn = h.aggregator.on_churn("beta").await.unwrap();

    let r = h
        .aggregator
        .deletion_sweep(
            SweepMode::DryRun,
            Destructive::Confirmed,
            churn.deletion_scheduled_at + Duration::seconds(1),
        )
        .await
        .unwrap();

    assert_eq!(r.outcome, SweepOutcome::DryRun);
    assert_eq!(r.would_remove, 2, "the dry run must still report the true count");
    assert_eq!(r.removed, 0, "a dry run that removes data is not a dry run");
    assert_eq!(h.store.all_events().await.unwrap().len(), 4, "nothing was removed");
}

#[tokio::test]
async fn unconfirmed_sweep_is_armed_but_does_not_delete() {
    // A call site that forgets the confirmation loses no data and is told why.
    let h = harness().await;
    seed(&h, &[("alpha", 3)]).await;
    let churn = h.aggregator.on_churn("alpha").await.unwrap();

    let r = h
        .aggregator
        .deletion_sweep(
            SweepMode::Live,
            Destructive::Refused,
            churn.deletion_scheduled_at + Duration::seconds(1),
        )
        .await
        .unwrap();

    assert_eq!(r.outcome, SweepOutcome::Armed);
    assert_eq!(r.removed, 0);
    assert_eq!(r.would_remove, 3);
    assert_eq!(h.store.all_events().await.unwrap().len(), 3, "data must survive");
}

#[tokio::test]
async fn repeated_sweeps_are_idempotent() {
    let h = harness().await;
    seed(&h, &[("alpha", 2), ("beta", 2)]).await;
    let churn = h.aggregator.on_churn("alpha").await.unwrap();
    let later = churn.deletion_scheduled_at + Duration::seconds(1);

    let first = h
        .aggregator
        .deletion_sweep(SweepMode::Live, Destructive::Confirmed, later)
        .await
        .unwrap();
    let second = h
        .aggregator
        .deletion_sweep(SweepMode::Live, Destructive::Confirmed, later)
        .await
        .unwrap();

    assert_eq!(first.removed, 2);
    assert_eq!(second.removed, 0, "a second sweep must find nothing left to do");
    assert_eq!(h.store.all_events().await.unwrap().len(), 2);
}

#[tokio::test]
async fn churn_stamps_events_without_duplicating_them() {
    // The update must not be an append. Appending would double the corpus
    // while leaving the original rows undated.
    let h = harness().await;
    seed(&h, &[("alpha", 3)]).await;
    let before = h.store.all_events().await.unwrap().len();

    h.aggregator.on_churn("alpha").await.unwrap();
    let after = h.store.all_events().await.unwrap();

    assert_eq!(after.len(), before, "churn must not add rows");
    assert!(after.iter().all(|e| e.deletion_scheduled_at.is_some()));
}

#[tokio::test]
async fn churn_of_one_org_does_not_date_anothers() {
    let h = harness().await;
    seed(&h, &[("alpha", 2), ("beta", 2)]).await;
    h.aggregator.on_churn("alpha").await.unwrap();

    let events = h.store.all_events().await.unwrap();
    let alpha_hash = h.aggregator.anonymizer_hash("alpha");
    for e in &events {
        let expected_dated = e.org_hash == alpha_hash;
        assert_eq!(
            e.deletion_scheduled_at.is_some(),
            expected_dated,
            "dated-state wrong for org_hash {}",
            e.org_hash
        );
    }
}

#[tokio::test]
async fn sweeping_an_empty_store_is_not_an_error() {
    let h = harness().await;
    let r = h
        .aggregator
        .deletion_sweep(SweepMode::Live, Destructive::Confirmed, Utc::now())
        .await
        .unwrap();
    assert_eq!(r.removed, 0);
    assert_eq!(r.orgs_due.len(), 0);
}

#[tokio::test]
async fn the_audit_trail_records_a_live_sweep_but_not_a_dry_run() {
    let h = harness().await;
    seed(&h, &[("alpha", 1)]).await;
    let churn = h.aggregator.on_churn("alpha").await.unwrap();
    let later = churn.deletion_scheduled_at + Duration::seconds(1);

    h.aggregator
        .deletion_sweep(SweepMode::DryRun, Destructive::Confirmed, later)
        .await
        .unwrap();
    h.aggregator
        .deletion_sweep(SweepMode::Live, Destructive::Confirmed, later)
        .await
        .unwrap();

    let entries = h.aggregator.audit_entries().await;
    let sweeps = entries.iter().filter(|e| e.action == AuditAction::DeletionSweep).count();
    assert_eq!(sweeps, 1, "only the live sweep is a compliance event");
    assert!(
        entries.iter().any(|e| e.action == AuditAction::DeletionScheduled),
        "the schedule itself must be auditable"
    );
}
