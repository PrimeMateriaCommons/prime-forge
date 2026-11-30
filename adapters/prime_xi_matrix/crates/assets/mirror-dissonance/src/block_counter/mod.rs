use async_trait::async_trait;

#[async_trait]
pub trait BlockCounter: Send + Sync {
    async fn increment(&self, key: &str, ttl_seconds: u64) -> Result<u64, BlockCounterError>;
    async fn get(&self, key: &str) -> Result<u64, BlockCounterError>;
}

#[derive(Debug, thiserror::Error)]
pub enum BlockCounterError {
    #[error("Counter unavailable: {0}")]
    Unavailable(String),
}

/// A block counter that counts nothing.
///
/// **This disables a safety mechanism, and in the dangerous direction.**
/// `increment` always returns 0, so `circuit_breaker_tripped` is always false,
/// the `machine_decision.degraded` flag is never set, and the report never
/// carries `"degraded": "ssm_unreachable"`. An oracle in a failure loop will
/// keep emitting `Block` decisions forever, with nothing in the output
/// indicating that the breaker was supposed to stop it.
///
/// The report looks completely healthy while the protection is off. That is the
/// same shape as the `NoOpRedactor` defect, where a MAC attested nothing: here
/// an absent counter attests nothing.
///
/// Use it only where a counter is structurally irrelevant. Never wire it into
/// a deployed oracle.
pub struct NoOpBlockCounter;

#[async_trait]
impl BlockCounter for NoOpBlockCounter {
    async fn increment(&self, _key: &str, _ttl_seconds: u64) -> Result<u64, BlockCounterError> {
        Ok(0)
    }
    async fn get(&self, _key: &str) -> Result<u64, BlockCounterError> {
        Ok(0)
    }
}

pub struct InMemoryBlockCounter {
    counts: tokio::sync::RwLock<std::collections::HashMap<String, (u64, std::time::Instant)>>,
}

impl Default for InMemoryBlockCounter {
    fn default() -> Self {
        Self::new()
    }
}

impl InMemoryBlockCounter {
    pub fn new() -> Self {
        Self {
            counts: tokio::sync::RwLock::new(std::collections::HashMap::new()),
        }
    }
}

#[async_trait]
impl BlockCounter for InMemoryBlockCounter {
    async fn increment(&self, key: &str, ttl_seconds: u64) -> Result<u64, BlockCounterError> {
        let mut counts = self.counts.write().await;
        let now = std::time::Instant::now();
        let entry = counts.entry(key.to_string()).or_insert((0, now + std::time::Duration::from_secs(ttl_seconds)));
        if now > entry.1 {
            entry.0 = 1;
            entry.1 = now + std::time::Duration::from_secs(ttl_seconds);
        } else {
            entry.0 += 1;
        }
        Ok(entry.0)
    }
    async fn get(&self, key: &str) -> Result<u64, BlockCounterError> {
        let counts = self.counts.read().await;
        Ok(counts.get(key).map(|(c, _)| *c).unwrap_or(0))
    }
}