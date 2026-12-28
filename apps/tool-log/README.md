# @minidomo/tool-log

A SvelteKit app that keeps a log of tools under trial, with a verdict on each one. It tests three things:

- [Remote functions](https://svelte.dev/docs/kit/remote-functions) for reading and changing data. `src/routes/tools.remote.ts` has a `query`, a `form`, and a `command`.
- Biome as the only formatter and linter for complete `.svelte` files.
- TypeScript 7.1 as the only TypeScript version, with a content mapper for `.svelte` files.

The server keeps the tools in memory. Every visitor shares them, and a restart resets them.

## Run the app

From the root of the repository, install the dependencies and start the development server:

```sh
pnpm install
pnpm --filter @minidomo/tool-log dev
```

To serve the production build instead, run these commands:

```sh
pnpm --filter @minidomo/tool-log build
pnpm --filter @minidomo/tool-log preview
```

The build prints `adapter_missing`, because the app is never deployed. `preview` works without an adapter.

## Findings

These results are from SvelteKit 3.7.0, Svelte 5.63.0, svelte-check 4.8.2, Biome 2.6.12, and TypeScript 7.1.2.

### Remote functions

- A verdict change takes one request. The command refreshes `getTools` on the server, and the response contains the new list.
- The form works without JavaScript, including the error for a duplicate name. The verdict buttons use a command, so they need JavaScript.
- When a `<svelte:boundary>` has a `pending` snippet, the server renders that snippet instead of the data. The page passes `pending` only in the browser, so the tools are in the server-rendered HTML.
- A failed query keeps its error. The retry button calls `getTools().refresh()` before it resets the boundary, because a reset alone shows the error again without a new request.
- Svelte does not server-render the value of a `<textarea>` when the value comes from a spread, as in `{...note.as('text')}`. The page also sets `value`, so that the text survives a rejected submission without JavaScript.

### Biome

- `.svelte` files need `html.experimentalFullSupportEnabled` in `biome.json`. No lint rule needed an override or a suppression.
- In a `.svelte` file, Biome takes the indentation and the line width of the `<script>` block from `html.formatter`, not from `javascript.formatter`. Scripts in `.svelte` files are therefore indented with tabs, and `.ts` files with spaces.

### TypeScript 7.1

- `svelte-check` finds type errors in both the script and the markup without TypeScript 6. It still reports its TypeScript 7 support as experimental.
- `tsc` runs a content mapper only with `--runExternalCode`. Without the flag, it stops with error TS18068.
