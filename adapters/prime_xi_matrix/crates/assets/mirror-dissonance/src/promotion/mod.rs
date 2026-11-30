use crate::types::{RuleDefinition, RuleStatus, Tier};
use crate::fp_store::FpWindow;

pub fn can_promote(rule: &RuleDefinition, fp_window: &FpWindow) -> bool {
    if rule.tier != Tier::A {
        return false;
    }
    if rule.status != RuleStatus::Warn {
        return false;
    }
    let Some(criteria) = &rule.promotion_criteria else {
        return false;
    };
    
    fp_window.window_n >= criteria.min_window_n
        && fp_window.observed_fpr <= criteria.max_observed_fpr
        && fp_window.window_n >= criteria.min_redteam_cases
}

pub fn demote_if_breached(rule: &RuleDefinition, fp_window: &FpWindow) -> RuleDefinition {
    let mut rule = rule.clone();
    if rule.status == RuleStatus::Blocking 
        && fp_window.observed_fpr > rule.fp_tolerance.ceiling {
        rule.status = RuleStatus::Warn;
    }
    rule
}