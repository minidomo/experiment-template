[windows]
set shell := ["pwsh.exe", "-nop", "-nol", "-cwa"]
set unstable
set lists
set default-list

export PATH := justfile_directory() / 'node_modules' / '.bin' + PATH_VAR_SEP + env('PATH')

# Turbo does not hash the Node version, and a new version can change the build and test results
export NODE_VERSION := `node --version`

# Run every check
[group('check')]
check: lint typecheck test e2e deps fallow

[group('check')]
lint:
    biome check
    node lint-rules/markup.ts

[group('check')]
lint-fix:
    biome check --write

[group('check')]
typecheck: build
    tsc -b
    turbo run typecheck

[group('check')]
test: browser
    vitest run --dir lint-rules
    turbo run test

# Run the end-to-end tests against the production build
[group('check')]
e2e: browser
    turbo run test:e2e

# Download the browser that the tests need, unless it is there
[private]
browser:
    pnpm --recursive --if-present run browser:install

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

[group('release')]
changeset:
    changeset

# Apply pending changesets to versions and changelogs
[group('release')]
version:
    changeset version
    biome format --write apps packages
    pnpm install

# Apply pending changesets on a new branch and open the release pull request
[group('release')]
release-pr:
    node scripts/release.ts pr

# Print the GitHub release notes for the current version
[group('release')]
release-notes:
    node scripts/release.ts notes

# Tag the latest main and create its GitHub release
[group('release')]
release: check
    node scripts/release.ts publish
