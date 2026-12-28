# experiment-template

A pnpm workspace for trying out tools, npm packages, and architectures. It can also be the starting point of a new repository. Nothing here is published to npm, so every package stays `private`.

- Before writing or editing READMEs, help text, JSDoc or changesets, read [`.agents/skills/technical-writer/SKILL.md`](.agents/skills/technical-writer/SKILL.md).

Work is done when `just check` passes.

## Running from source

Node runs the `.ts` files directly in development, and `tsc -b` writes its output to `dist`. Import with `.ts` extensions, and use only TypeScript syntax that can be erased.

## Adding a package

`packages/example` is a placeholder. Copy its layout, then register the new folder in these places:

- `references` in `tsconfig.json` and `tsconfig.tools.json`
- `scope-enum` in `commitlint.config.ts`

A package that depends on another one in this repository uses `workspace:*` and lists that package under `references` in its own `tsconfig.json`.

## Adding an app

Apps live in `apps`, and each one has its own `AGENTS.md`. Read it before you change the app.

Give a new app its own `AGENTS.md` with the rules of its framework, and register its name under `scope-enum` in `commitlint.config.ts`. Leave it out of `references` in `tsconfig.json`: `tsc -b` checks the packages, and Turborepo runs the `typecheck`, `test`, and `test:e2e` scripts of each app. An app therefore needs no `just` recipes of its own. If the app has browser tests, copy the `browser:install` script of `apps/tool-log`, and give its Playwright server an unused port.

## Adding a Svelte lint rule

`just lint` runs the custom rules after the built-in rules of Biome. Check first that Biome has no built-in rule. Each rule has its own file, and its place depends on the code it reads:

- For the script, add the rule to `lint-rules/script` and export it from `lint-rules/script.ts`. A Biome plugin sees the scripts and the expressions of a component, but not its elements or blocks.
- For the markup or the styles, add the rule to `lint-rules/markup` and to `rules` in `lint-rules/markup.ts`. It gets every node of the component from `parse` of `svelte/compiler`. These rules have no fixes, no ignore comments, and no editor support.

Add a test file to the matching folder in `lint-rules/test`, with code that breaks the rule and code that does not. A GritQL query with a mistake can match nothing without an error, so a passing `just lint` does not show that a rule works. Use the helpers in `lint-rules/test/run.ts`. For a script rule, `scriptProblems` returns what the rule reports and `fixScript` returns the fixed code. Both run the installed Biome, so they notice a rule that matches nothing. For a markup rule, use `markupProblems`.

## Dependencies

Declare the version in `pnpm-workspace.yaml`, then reference it from `package.json` and run `pnpm install`:

- `catalog:runtime` when any package or app needs it at runtime
- `catalog:dev` when it is only used for development. This includes the frameworks and tools that build an app.

TypeScript 7.1 is the only TypeScript version here. When a tool asks for TypeScript 6, find a version or a plugin that supports 7.1.

## Agent tools

When you add a dependency, also add its official skills and MCP server. Official means that the maintainers of the tool publish it or that their docs link to it. Every server in `.mcp.json` runs locally, from a package in `devDependencies`. If a tool only has a remote server, use its skill or its docs instead.

`pnpm install` links the agent skills that the dependencies contain. To add a skill from GitHub, add it to `skills` in `package.json`, then run the `skills sync` command of the `prepare` script without `--no-remote`.

## Conventions

- Work on a branch and open a pull request, because GitHub rejects direct pushes to `main`. Pull requests are squashed, and GitHub deletes the branch after the merge.
- When fallow reports complexity, restructure the function and keep the threshold.
- For a change users of a package will notice, write `.changeset/<name>.md` by hand, because `just changeset` is interactive:

  ```md
  ---
  "@minidomo/example": minor
  ---

  What changed, for the user.
  ```

## Releasing

`just release` publishes a public GitHub release. Run it only when the user explicitly asks for a release.

1. On an up-to-date `main`, run `just release-pr`.
2. Merge the pull request as a squash commit.
3. On an up-to-date `main`, run `just release`.

---

<!-- fallow:setup-hooks:start -->
## Fallow checks

Use fallow for code-quality, cleanup, and setup tasks in this repository. Fallow checks the changed code before each `git commit` and `git push`. `fallow setup agent install` adds a `PreToolUse` hook for Claude Code and Codex and a `beforeShellExecution` hook for Grok Build (formerly Cursor). Each hook blocks the command when the verdict is `fail`. When no hook runs the gate, run `fallow audit --format json --quiet --explain --gate-marker agent` before each commit and push. If the verdict is `fail`, fix the reported findings before you try again. A JSON runtime error such as `{ "error": true, ... }` does not block, unless `FALLOW_GATE_STRICT=1` is set.

Audit defaults to `gate=new-only`: only findings introduced by the current changeset affect the verdict. Inherited findings on touched files are reported under `attribution` and annotated with `introduced: false`, but do not block the commit. Set `"audit": { "gate": "all" }` in `.fallowrc.json` to gate every finding in changed files.

The `fallow` skill has the task map and the rules for edits, cleanup, and complexity findings. `fallow setup agent install` writes that skill. Without skills, read the same task map from `fallow schema` (`task_matrix`).
<!-- fallow:setup-hooks:end -->
