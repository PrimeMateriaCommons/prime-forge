use super::*;

/// WASM storage backend for Chromium extension.
///
/// This is a stub implementation. Production code should use
/// `web-sys` to interact with `chrome.storage.local`.
#[derive(Debug, Clone, Default)]
pub struct WasmStorageBackend;

impl StorageBackend for WasmStorageBackend {
    fn store_receipt(&self, _receipt: &ContractivityReceipt) -> Result<(), ExtensionHostError> {
        Ok(())
    }

    fn read_receipts(&self, _since_ms: i64) -> Result<Vec<ContractivityReceipt>, ExtensionHostError> {
        Ok(Vec::new())
    }

    fn store_sync_queue(&self, _entries: &[SyncQueueEntry]) -> Result<(), ExtensionHostError> {
        Ok(())
    }

    fn read_sync_queue(&self) -> Result<Vec<SyncQueueEntry>, ExtensionHostError> {
        Ok(Vec::new())
    }
}
