[windows]
set shell := ["pwsh.exe", "-nol", "-cwa"]
set unstable
set lists
set default-list

export PATH := justfile_directory() / 'node_modules' / '.bin' + PATH_VAR_SEP + env('PATH')

# Turbo does not hash the Node version, and a new version can change the build and test results
export NODE_VERSION := `node --version`

# Run every check
[group('check')]
check: lint typecheck test deps fallow

[group('check')]
lint:
    biome check

[group('check')]
lint-fix:
    biome check --write

[group('check')]
typecheck: build
    tsc -b

[group('check')]
test:
    turbo run test

# Check that every dependency version comes from the right pnpm catalog
[group('check')]
deps:
    syncpack lint
    node scripts/lint-catalogs.ts

# Find dead code, duplication and complexity
[group('check')]
fallow:
    fallow

[group('dev')]
build:
    turbo run build
