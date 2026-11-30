use crate::schemas::Summary;

pub struct Thresholds {
    pub critical: usize,
    pub high: usize,
    pub medium: usize,
}

pub fn get_thresholds(strict: bool) -> Thresholds {
    if strict {
        Thresholds { critical: 0, high: 0, medium: 1 }
    } else {
        Thresholds { critical: 0, high: 1, medium: 3 }
    }
}

pub fn should_block(counts: &Summary, thresholds: &Thresholds) -> bool {
    counts.critical > thresholds.critical ||
    counts.high > thresholds.high ||
    counts.medium > thresholds.medium
}