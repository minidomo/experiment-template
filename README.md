# experiment-template

A pnpm workspace for trying out tools, npm packages, and architectures. You can also start a new repository from it. The packages are private, and nothing is published to npm.

`packages/example` is a placeholder with one function and one test, so that every script has something to run on.

## Run the checks

You need Node.js 26.15.1 or later, pnpm 12.30.1 or later, and [just](https://just.systems). On Windows, the recipes also need PowerShell 7 (`pwsh`).

```sh
pnpm install
just check
```

`pnpm install` also installs the Git hooks and links the agent skills. The hooks check staged files and the commit message on each commit, and run `just check` on each push.

Run `just` to list the other recipes.

## Tools

| Tool                                                   | Purpose                                                | Configuration                         |
| ------------------------------------------------------ | ------------------------------------------------------ | ------------------------------------- |
| [pnpm](https://pnpm.io)                                | Installs dependencies, with every version in a catalog | `pnpm-workspace.yaml`                 |
| [Turborepo](https://turborepo.dev)                     | Runs and caches package builds and tests               | `turbo.json`                          |
| [TypeScript](https://www.typescriptlang.org)           | Checks types and builds packages                       | `tsconfig.json`, `tsconfig.base.json` |
| [Vitest](https://vitest.dev)                           | Runs the tests                                         | None                                  |
| [Biome](https://biomejs.dev)                           | Formats and lints                                      | `biome.json`                          |
| [Syncpack](https://syncpack.dev)                       | Checks that dependencies use a catalog                 | `.syncpackrc.ts`                      |
| [fallow](https://fallow.tools)                         | Finds dead code, duplication, and complexity           | `.fallowrc.json`                      |
| [Lefthook](https://lefthook.dev)                       | Runs the Git hooks                                     | `lefthook.yaml`                       |
| [commitlint](https://commitlint.js.org)                | Requires conventional commit messages                  | `commitlint.config.ts`                |
| [Changesets](https://github.com/changesets/changesets) | Versions the packages and writes changelogs            | `.changeset/config.json`              |

## Add an experiment

Copy `packages/example` to a new folder in `packages`, then follow [Adding a package](AGENTS.md#adding-a-package). [`AGENTS.md`](AGENTS.md) also describes the dependency, commit, and release conventions.

## Start a new repository

1. On GitHub, select **Use this template**, then **Create a new repository**.
2. Clone the new repository.
3. Replace `experiment-template` in `package.json`, `README.md`, `AGENTS.md`, and `.agents/skills/technical-writer/SKILL.md`.
4. If you use a different npm scope, replace `@minidomo` in `.syncpackrc.ts`, `.changeset/config.json`, `AGENTS.md`, and `packages/example/package.json`.
5. Run `pnpm install`, then `just check`.

GitHub does not copy the repository settings. Run these commands from the root of the new repository. The first one allows only squash merges and deletes branches after a merge. The second one protects `main`, so that changes need a pull request:

```sh
gh repo edit --enable-squash-merge --enable-merge-commit=false --enable-rebase-merge=false --delete-branch-on-merge
gh api --method POST "repos/{owner}/{repo}/rulesets" --input .github/rulesets/main.json
```
