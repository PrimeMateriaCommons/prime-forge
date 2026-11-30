default: test-fast

# Fast test run with template enforcement gate (HG-09)
test-fast:
    python3 run_tests.py --profile fast

# Full local test run
test-full:
    python3 run_tests.py --profile full

# Template compiler tasks (ADR-0010, ADR-0011)
generate-template:
    cargo run -q --manifest-path compliance/Cargo.toml --package xtask -- generate-template

verify-template:
    cargo run -q --manifest-path compliance/Cargo.toml --package xtask -- verify-template

pack-template:
    cargo run -q --manifest-path compliance/Cargo.toml --package xtask -- pack-template

# Formal audit of template cone-carrier
audit-template:
    cd template && python3 run_audit.py

# App factory tasks (Phase 2)
new-app name:
    cargo run -q --manifest-path compliance/Cargo.toml --package xtask -- new-app {{name}}

sync-apps:
    cargo run -q --manifest-path compliance/Cargo.toml --package xtask -- sync-apps

audit-apps:
    cargo run -q --manifest-path compliance/Cargo.toml --package xtask -- audit-apps

# Hermetic app packaging & release (Phase 4)
build-app name:
    cargo run -q --manifest-path compliance/Cargo.toml --package xtask -- build-app {{name}}

release-apps:
    cargo run -q --manifest-path compliance/Cargo.toml --package xtask -- release-apps

# Continuous compliance verification (HG-10 / ADR-0039)
test-compliance:
    cd compliance && python3 run_tests.py --profile fast

test-compliance-full:
    cd compliance && python3 run_tests.py --profile full
