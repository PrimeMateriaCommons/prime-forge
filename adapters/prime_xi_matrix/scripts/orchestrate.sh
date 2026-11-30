#!/usr/bin/env bash
set -e

echo "========================================"
echo " Multiplicity Orchestrator              "
echo "========================================"

# --- NVM & Node.js Setup ---
# Check if nvm is installed, if not, install it. Then use Node 20.
export NVM_DIR="$HOME/.nvm"
if [ ! -s "$NVM_DIR/nvm.sh" ]; then
    echo "=> Installing nvm..."
    curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
fi

# Load nvm
[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"

echo "=> Setting up Node.js v20..."
nvm install 20
nvm use 20

case "$1" in
  install)
    echo "=> Installing Node dependencies..."
    if [ -f "package.json" ]; then
        npm install --legacy-peer-deps
    fi
    ;;
  build)
    echo "=> Building Cargo workspaces..."
    find . -name "Cargo.toml" -not -path "*/target/*" -not -path "*/node_modules/*" -not -path "*/Legacy/*" -not -path "*/archive/*" -not -path "*/ataraxia/*" -exec grep -q "^\[workspace\]" {} \; -print0 | while IFS= read -r -d '' toml_file; do
        dir=$(dirname "$toml_file")
        echo "   -> Building Rust workspace in $dir"
        (cd "$dir" && cargo build --workspace)
    done

    echo "=> Building Lean projects..."
    (cd packages/Foundry && lake build)
    (cd uor-foundry && lake build)

    echo "=> Building Node projects..."
    if [ -f "package.json" ]; then
        npm run build --if-present
    fi
    ;;
  test)
    echo "=> Testing Cargo workspaces..."
    find . -name "Cargo.toml" -not -path "*/target/*" -not -path "*/node_modules/*" -not -path "*/Legacy/*" -not -path "*/archive/*" -not -path "*/ataraxia/*" -exec grep -q "^\[workspace\]" {} \; -print0 | while IFS= read -r -d '' toml_file; do
        dir=$(dirname "$toml_file")
        echo "   -> Testing Rust workspace in $dir"
        (cd "$dir" && cargo test --workspace)
    done

    echo "=> Testing Lean projects..."
    (cd packages/Foundry && lake test)
    (cd uor-foundry && lake test)

    echo "=> Testing Node projects..."
    if [ -f "package.json" ]; then
        npm run test --if-present
    fi
    ;;
  *)
    echo "Usage: ./orchestrate.sh {install|build|test}"
    exit 1
    ;;
esac

echo "========================================"
echo " Done."
echo "========================================"
