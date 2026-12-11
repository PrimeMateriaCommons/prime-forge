//! Shadow Twin Engine implementation

use crate::types::*;
use crate::dual::*;
use crate::divergence::*;
use crate::drift_gate::*;
use pm_core::{moc::Word, invariants::Evaluation};
use std::sync::Arc;

/// In-memory shadow twin engine
pub struct InMemoryShadowTwinEngine {
    config: DualConfig,
    log: Arc<tokio::sync::RwLock<Vec<DualLogEntry>>>,
}

impl InMemoryShadowTwinEngine {
    pub fn new(config: DualConfig) -> Self {
        Self {
            config,
            log: Arc::new(tokio::sync::RwLock::new(Vec::new())),
        }
    }
    
    pub fn with_default_config() -> Self {
        Self::new(DualConfig::default())
    }
    
    /// The config this engine was constructed with
    pub fn config(&self) -> &DualConfig {
        &self.config
    }

    /// Get the log entries
    pub async fn get_log(&self) -> Vec<DualLogEntry> {
        self.log.read().await.clone()
    }
    
    /// Clear the log
    pub async fn clear_log(&self) {
        self.log.write().await.clear();
    }
}

impl ShadowTwinEngine for InMemoryShadowTwinEngine {
    fn evaluate_forward(&self, word: &Word) -> Evaluation {
        pm_core::invariants::enforce_all(word, None)
    }
    
    fn evaluate_inverted(&self, word: &Word) -> Evaluation {
        evaluate_inverted(word)
    }
    
    fn evaluate_dual(&self, word: &Word) -> DualEvaluation {
        let forward = self.evaluate_forward(word);
        let inverted = self.evaluate_inverted(word);
        
        let operator_pair = create_shadow_twin(word);
        
        DualEvaluation {
            forward: SerializableEvaluation::from(&forward),
            inverted: SerializableEvaluation::from(&inverted),
            operator_pair_id: operator_pair.operator_id,
            timestamp: chrono::Utc::now(),
        }
    }
}

/// High-level shadow twin evaluator with logging
pub struct ShadowTwinEvaluator {
    engine: Arc<dyn ShadowTwinEngine>,
}

impl ShadowTwinEvaluator {
    pub fn new(engine: Arc<dyn ShadowTwinEngine>) -> Self {
        Self { engine }
    }
    
    pub fn with_default() -> Self {
        Self::new(Arc::new(InMemoryShadowTwinEngine::with_default_config()))
    }
    
    /// Evaluate a word with full drift gate and logging
    pub async fn evaluate_with_drift_gate(&self, word: &Word) -> DriftGateResult {
        let result = run_drift_gate(word, &DualConfig::default());
        
        // Log the evaluation
        if let Some(engine) = self.engine.as_any().downcast_ref::<InMemoryShadowTwinEngine>() {
            let operator_pair = create_shadow_twin(word);
            let dual_eval = engine.evaluate_dual(word);
            let divergence = compute_divergence(
                &pm_core::invariants::enforce_all(word, None),
                &evaluate_inverted(word)
            );
            
            let log_entry = DualLogEntry {
                id: uuid::Uuid::new_v4().to_string(),
                timestamp: chrono::Utc::now(),
                operator_pair,
                dual_evaluation: dual_eval,
                divergence: divergence.clone(),
                drift_result: result.clone(),
                config_used: DualConfig::default(),
            };
            
            engine.log.write().await.push(log_entry);
        }
        
        result
    }
    
    /// Evaluate with custom config
    pub async fn evaluate_with_config(&self, word: &Word, config: &DualConfig) -> DriftGateResult {
        run_drift_gate(word, config)
    }
    
    /// Batch evaluate with drift gate
    pub async fn evaluate_batch(&self, words: &[Word]) -> BatchDriftSummary {
        let results = run_batch_drift_gate(words, &DualConfig::default());
        BatchDriftSummary::from_results(&results)
    }
    
    /// Get blended evaluation
    pub async fn get_blended(&self, word: &Word) -> BlendedEvaluation {
        run_blended_evaluation(word, &DualConfig::default())
    }
}

/// Trait extension for Any downcasting
trait AsAny {
    fn as_any(&self) -> &dyn std::any::Any;
}

impl<T: 'static> AsAny for T {
    fn as_any(&self) -> &dyn std::any::Any {
        self
    }
}