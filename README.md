# experiment-template

A pnpm workspace for trying out tools, npm packages, and architectures. You can also start a new repository from it. The packages are private, and nothing is published to npm.

`packages/example` is a placeholder with one function and one test, so that every script has something to run on. [`apps/tool-log`](apps/tool-log/README.md) is a SvelteKit app that tests remote functions, UI SDK components, and `.svelte` files with Biome and TypeScript 7.1.

## Run the checks

You need Node.js 26.15.1 or later, pnpm 12.30.1 or later, and [just](https://just.systems). On Windows, the recipes also need PowerShell 7 (`pwsh`).

```sh
pnpm install
just check
```

`pnpm install` also installs the Git hooks and the agent skills. The Svelte and Valibot skills come from GitHub, at the commits in `skills-lock.json`. If you are offline, the installation continues without them. The hooks check staged files and the commit message on each commit, and run `just check` on each push.

Run `just` to list the other recipes.

## Tools

| Tool                                                                         | Purpose                                                    | Configuration                         |
| ---------------------------------------------------------------------------- | ---------------------------------------------------------- | ------------------------------------- |
| [pnpm](https://pnpm.io)                                                      | Installs dependencies, with every version in a catalog     | `pnpm-workspace.yaml`                 |
| [Turborepo](https://turborepo.dev)                                           | Runs and caches builds, tests, and the type checks of apps | `turbo.json`                          |
| [TypeScript](https://www.typescriptlang.org)                                 | Checks types and builds packages                           | `tsconfig.json`, `tsconfig.base.json` |
| [SvelteKit](https://svelte.dev/docs/kit)                                     | Builds and serves the app                                  | `apps/tool-log/vite.config.ts`        |
| [svelte-check](https://svelte.dev/docs/cli/sv-check)                         | Checks types in `.svelte` files with TypeScript 7.1        | `apps/tool-log/tsconfig.json`         |
| [UI SDK](https://ui-sdk.dev)                                                 | Provides the unstyled, accessible components of the app    | `apps/tool-log/src/app.css`           |
| [Vitest](https://vitest.dev)                                                 | Runs the unit tests, and the component tests in Chromium   | `apps/tool-log/vitest.config.ts`      |
| [Playwright](https://playwright.dev)                                         | Runs the end-to-end tests of the app                       | `apps/tool-log/playwright.config.ts`  |
| [Biome](https://biomejs.dev)                                                 | Formats and lints, including `.svelte` files               | `biome.json`                          |
| [Svelte compiler](https://svelte.dev/docs/svelte/svelte-compiler)            | Parses the markup for the custom lint rules                | `lint-rules/markup.ts`                |
| [Syncpack](https://syncpack.dev)                                             | Checks that dependencies use a catalog                     | `.syncpackrc.ts`                      |
| [fallow](https://fallow.tools)                                               | Finds dead code, duplication, and complexity               | `.fallowrc.json`                      |
| [Lefthook](https://lefthook.dev)                                             | Runs the Git hooks                                         | `lefthook.yaml`                       |
| [commitlint](https://commitlint.js.org)                                      | Requires conventional commit messages                      | `commitlint.config.ts`                |
| [Changesets](https://github.com/changesets/changesets)                       | Versions the packages and writes changelogs                | `.changeset/config.json`              |
| [Modern Web Guidance](https://developer.chrome.com/docs/modern-web-guidance) | Gives coding agents current HTML and CSS practices         | None                                  |
| [Chrome DevTools MCP](https://github.com/ChromeDevTools/chrome-devtools-mcp) | Lets coding agents inspect a page in Chrome                | `.mcp.json`                           |
| [Svelte MCP](https://svelte.dev/docs/ai/overview)                            | Gives coding agents the Svelte docs and a code checker     | `.mcp.json`                           |
| [Playwright CLI](https://playwright.dev/docs/getting-started-cli)            | Lets coding agents control a browser from the shell        | None                                  |
| [skills](https://github.com/vercel-labs/skills)                              | Installs the agent skills of the tools above               | `package.json`, `skills-lock.json`    |

## Add an experiment

For a library or a script, copy `packages/example` to a new folder in `packages`, then follow [Adding a package](AGENTS.md#adding-a-package). For a web app, copy `apps/tool-log` to a new folder in `apps`, then follow [Adding an app](AGENTS.md#adding-an-app). [`AGENTS.md`](AGENTS.md) also describes the dependency, commit, and release conventions.

## Start a new repository

1. On GitHub, select **Use this template**, then **Create a new repository**.
2. Clone the new repository.
3. Replace `experiment-template` in `package.json`, `README.md`, `AGENTS.md`, and `.agents/skills/technical-writer/SKILL.md`.
4. If you use a different npm scope, replace `@minidomo` in `.syncpackrc.ts`, `.changeset/config.json`, `AGENTS.md`, `packages/example/package.json`, and the `package.json` and `README.md` of `apps/tool-log`.
5. Run `pnpm install`, then `just check`.

GitHub does not copy the repository settings. Run these commands from the root of the new repository. The first one allows only squash merges and deletes branches after a merge. The second one protects `main`, so that changes need a pull request:

```sh
gh repo edit --enable-squash-merge --enable-merge-commit=false --enable-rebase-merge=false --delete-branch-on-merge
gh api --method POST "repos/{owner}/{repo}/rulesets" --input .github/rulesets/main.json
```
