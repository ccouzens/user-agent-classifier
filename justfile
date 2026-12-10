[parallel]
format: format-biome format-just format-toml format-rust

format-biome:
    biome check --write

format-just:
    just --fmt

format-toml:
    tombi format .

format-rust:
    cargo fmt --all

[parallel]
format-check: format-check-biome format-check-just format-check-toml format-check-rust

format-check-biome:
    biome format

format-check-just:
    just --fmt --check

format-check-toml:
    tombi format --check .

format-check-rust:
    cargo fmt --all --check

[parallel]
test: test-default test-no-default-features test-ts

test-default:
    cargo test --workspace

test-no-default-features:
    cargo test -p user-agent-classifier --no-default-features

test-ts: build-wasm-pkg
    node --test typescript/user-agent-classifier/tests/*.test.mts typescript/user-agent-classifier-wasm/tests/*.test.mts typescript/user-agent-classifier-wasm-ascii/tests/*.test.mts

build-ts: build-wasm-pkg
    tsc -p typescript/user-agent-classifier/tsconfig.json
    tsc -p typescript/user-agent-classifier-wasm/tsconfig.json
    cp typescript/user-agent-classifier-wasm/src/wasm_pkg.wasm typescript/user-agent-classifier-wasm/dist/wasm_pkg.wasm
    tsc -p typescript/user-agent-classifier-wasm-ascii/tsconfig.json
    cp typescript/user-agent-classifier-wasm-ascii/src/wasm_pkg.wasm typescript/user-agent-classifier-wasm-ascii/dist/wasm_pkg.wasm

build-wasm-pkg:
    cargo build -p wasm-pkg --target wasm32-unknown-unknown --release
    cp target/wasm32-unknown-unknown/release/wasm_pkg.wasm typescript/user-agent-classifier-wasm/src/wasm_pkg.wasm
    cargo build -p wasm-pkg --target wasm32-unknown-unknown --release --features ascii
    cp target/wasm32-unknown-unknown/release/wasm_pkg.wasm typescript/user-agent-classifier-wasm-ascii/src/wasm_pkg.wasm

build-wasm:
    cargo build -p wasm-site --target wasm32-unknown-unknown --release
    cp target/wasm32-unknown-unknown/release/wasm_site.wasm site/src/rust_site.wasm

[working-directory('site')]
dev-site: build-ts build-wasm
    pnpm exec vite

[working-directory('site')]
build-site: build-ts build-wasm
    pnpm exec vite build

[working-directory('site')]
preview-site: build-site
    pnpm exec vite preview

[parallel]
tunnel-dev: dev-site _cloudflared-dev

[parallel]
tunnel-preview: preview-site _cloudflared-preview

_cloudflared-dev:
    cloudflared tunnel --url http://localhost:5173

_cloudflared-preview:
    cloudflared tunnel --url http://localhost:4173

[parallel]
check: format-check test check-biome check-toml check-clippy check-no-std check-ts

bench-rust:
    mkdir -p crates/benchmarks/data
    test -f crates/benchmarks/data/regexes.yaml || curl -fsSL https://raw.githubusercontent.com/ua-parser/uap-core/73e7340c3ed8055051607b296bf46ead7aa5f19e/regexes.yaml -o crates/benchmarks/data/regexes.yaml
    cargo bench -p benchmarks

bench-ts: build-ts
    node typescript/benchmarks/compare.mts

check-biome:
    biome check

check-toml:
    tombi lint .

check-clippy:
    cargo clippy --workspace --all-targets -- -D warnings

check-no-std:
    cargo check -p user-agent-classifier

[parallel]
check-ts: check-ts-src check-ts-tests check-ts-wasm-src check-ts-wasm-tests check-ts-wasm-ascii-src check-ts-wasm-ascii-tests check-ts-benchmarks check-ts-site check-ts-site-worker

[working-directory('typescript/user-agent-classifier')]
check-ts-src:
    tsc --noEmit

[working-directory('typescript/user-agent-classifier')]
check-ts-tests:
    tsc -p tsconfig.test.json

[working-directory('typescript/user-agent-classifier-wasm')]
check-ts-wasm-src:
    tsc --noEmit

[working-directory('typescript/user-agent-classifier-wasm')]
check-ts-wasm-tests:
    tsc -p tsconfig.test.json

[working-directory('typescript/user-agent-classifier-wasm-ascii')]
check-ts-wasm-ascii-src:
    tsc --noEmit

[working-directory('typescript/user-agent-classifier-wasm-ascii')]
check-ts-wasm-ascii-tests:
    tsc -p tsconfig.test.json

[working-directory('typescript/benchmarks')]
check-ts-benchmarks: build-ts
    tsc --noEmit

[working-directory('site')]
check-ts-site: build-ts
    tsc --noEmit

[working-directory('site')]
check-ts-site-worker: build-ts
    tsc -p tsconfig.worker.json --noEmit
