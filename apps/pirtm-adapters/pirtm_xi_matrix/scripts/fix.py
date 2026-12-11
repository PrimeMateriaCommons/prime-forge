import re

with open("packages/PhaseMirror/phase-mirror-surface/src/lib.rs", "r") as f:
    text = f.read()

# Restore SurfaceState derive
text = text.replace(
    'pub enum SurfaceState {\n    ChromiumExtension,\n    VSCodeExtension,\n    ESP32Edge,\n    #[default]\n    LocalFirstData,\n}',
    'pub enum SurfaceState {\n    ChromiumExtension,\n    VSCodeExtension,\n    ESP32Edge,\n    LocalFirstData,\n}'
)

# Restore the broken test
text = text.replace(
    'SurfaceState::#[default]\n    LocalFirstData',
    'SurfaceState::LocalFirstData'
)

# Ensure TripleLockPhase has Default
text = re.sub(
    r'(#\[derive\([^\]]+?\)\]\n#\[serde\(rename_all = "kebab-case"\)\]\npub enum TripleLockPhase)',
    r'#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize, Default)]\n#[serde(rename_all = "kebab-case")]\npub enum TripleLockPhase',
    text
)

with open("packages/PhaseMirror/phase-mirror-surface/src/lib.rs", "w") as f:
    f.write(text)
