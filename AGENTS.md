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

Web apps live in `apps`. Copy `apps/tool-log`, give the app its own name in `package.json`, and add that name to `scope-enum` in `commitlint.config.ts`.

Do not add an app to `references` in `tsconfig.json`. `just typecheck` runs `tsc -b` for the packages and the `typecheck` script of each app:

- `svelte-kit sync` generates `$app/tsconfig`, which the `tsconfig.json` of the app extends together with `tsconfig.base.json`.
- `svelte-check` checks the `.ts` and `.svelte` files with TypeScript 7.1. `contentMappers` in `tsconfig.json` names the package that turns `.svelte` files into TypeScript.

TypeScript 6 is not installed. Do not add it, or an alias for it, to make a tool work.

## Web pages

`pnpm install` installs the skills for web work, and `.mcp.json` configures the `chrome-devtools`, `svelte`, and `valibot` servers.

- Build components from UI SDK, and read the `ui-sdk` skill first.
- Before you write a `.svelte` file, read the `svelte-core-bestpractices` skill. When you finish one, run `pnpm exec svelte-mcp svelte-autofixer <file> --async --svelte-version <version>` with the version of `svelte` in `pnpm-lock.yaml`. The `svelte-code-writer` skill describes the other commands. Run them as `pnpm exec svelte-mcp` instead of `npx @sveltejs/mcp`.
- To look up Svelte or SvelteKit, use the `svelte` server.
- Before you write a schema, read the `valibot` skill. To look up its API, use the `valibot` server.
- Before you write HTML, CSS, or client-side JavaScript, read the `modern-web-guidance` skill. Run its commands as `pnpm exec modern-web-guidance` instead of `npx -y modern-web-guidance@latest`, so that you use the installed version.
- After you change a page, open it with the `chrome-devtools` server and check the console, the keyboard order, and a narrow viewport. The server needs Chrome and starts it with a temporary profile. The `chrome-devtools` and `a11y-debugging` skills describe its tools.

## Dependencies

Declare the version in `pnpm-workspace.yaml`, then reference it from `package.json` and run `pnpm install`:

- `catalog:runtime` when any package or app needs it at runtime
- `catalog:dev` when it is only used for development. This includes the tools that build an app, such as `svelte` and `vite`.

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
