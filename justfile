[windows]
set shell := ["pwsh.exe", "-nol", "-cwa"]
set unstable
set lists
set default-list

export PATH := justfile_directory() / 'node_modules' / '.bin' + PATH_VAR_SEP + env('PATH')

# Run every check
[group('check')]
check: lint typecheck deps

[group('check')]
lint:
    biome check

[group('check')]
lint-fix:
    biome check --write

[group('check')]
typecheck:
    tsc -b

# Check that every dependency version comes from the right pnpm catalog
[group('check')]
deps:
    syncpack lint
    node scripts/lint-catalogs.ts
