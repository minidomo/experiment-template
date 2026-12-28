# tool-log

A SvelteKit app for testing remote functions, UI SDK, and the web tools of this repository. The rules in the root [`AGENTS.md`](../../AGENTS.md) also apply. [`README.md`](README.md) lists what the experiment found. Add new findings there, with the versions you tested.

## Before you write code

- For a `.svelte` file, read the `svelte-core-bestpractices` skill. Look up Svelte and SvelteKit with the `svelte` MCP server.
- For a component, read the `ui-sdk` skill, and build it from UI SDK parts. They have no styles, so `src/app.css` styles them through `data-slot`.
- For HTML, CSS, or client-side JavaScript, read the `modern-web-guidance` skill.
- For a schema, read the `valibot` skill.

The skills show `npx` commands. Run the installed versions instead: `pnpm exec svelte-mcp` and `pnpm exec modern-web-guidance`.

## Data

The server owns the log. Pages read and change it only through the remote functions in `src/routes/tools.remote.ts`, and the schemas in `src/lib/tool.ts` validate every input. To show a change before the server answers, use `withOverride` instead of a copy in the component.

## Types

The `tsconfig.json` extends `$app/tsconfig`, which `svelte-kit sync` generates. The `typecheck` script runs it, then `svelte-check`, which reads `.svelte` files through the package in `contentMappers`.

## Tests

- `src/**/*.test.ts` holds component tests, which Vitest runs in Chromium with the remote functions mocked. Use them for what one component shows and sends.
- `e2e` holds Playwright tests, which run against the production build. Use them for anything that needs the server, hydration, or a page without JavaScript.

The end-to-end tests run in parallel against one server and share its log. Each test adds a tool with a unique name and leaves the seed tools unchanged. `e2e/fixtures.ts` fails a test on any console or page error.

Run one test from this folder:

```sh
pnpm run test -t "<test name>"
pnpm run build && pnpm run test:e2e -g "<test name>"
```

A failed end-to-end test prints the command that opens its trace. To explore a page while you write a test, read the `playwright-cli` skill, and run its commands as `pnpm exec playwright-cli`.

## After you change a page

1. Run `pnpm exec svelte-mcp svelte-autofixer <file> --async --svelte-version <version>` on each changed `.svelte` file, with the version of `svelte` in `pnpm-lock.yaml`.
2. Open the page with the `chrome-devtools` MCP server. Check the console, the keyboard order, and a viewport 320 pixels wide. The server needs Chrome.
3. Run `just check`.
