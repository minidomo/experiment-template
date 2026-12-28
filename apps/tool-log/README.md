# @minidomo/tool-log

A SvelteKit app that keeps a log of tools under trial, with a verdict on each one. It tests four things:

- [Remote functions](https://svelte.dev/docs/kit/remote-functions) for reading and changing data. `src/routes/tools.remote.ts` has a `query`, a `form`, and a `command`.
- [UI SDK](https://ui-sdk.dev) components for the form and the verdict, styled with plain CSS in `src/app.css`.
- Biome as the formatter and linter for complete `.svelte` files, with custom rules for what it does not cover.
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

These results are from SvelteKit 3.7.0, Svelte 5.63.0, UI SDK 0.1.0-beta.26, svelte-check 4.8.2, Biome 2.6.12, and TypeScript 7.1.2.

### Remote functions

- A verdict change takes one request. The command refreshes `getTools` on the server, and the response contains the new list.
- `withOverride` shows a new verdict before the server answers and returns to the server's verdict when the command fails, so the card keeps no copy of the verdict. An earlier version cleared its own copy after the command. It showed the old verdict for a moment, because the command resolves before the new list reaches the page.
- The form works without JavaScript, including the error for a duplicate name. The verdict control uses a command, so it needs JavaScript.
- When a `<svelte:boundary>` has a `pending` snippet, the server renders that snippet instead of the data. The page passes `pending` only in the browser, so the tools are in the server-rendered HTML.
- A failed query keeps its error. The retry button calls `getTools().refresh()` before it resets the boundary, because a reset alone shows the error again without a new request.

### UI SDK

- `Input` and `Textarea` accept the attributes from `.as('text')`. `Textarea` also server-renders the value, so the text survives a rejected submission without JavaScript. Svelte does not server-render the value of a native `<textarea>` when it comes from a spread.
- `Field` moves the focus to a field that fails a browser check, such as `required`. It does not move the focus for an issue from the remote form, so the page does that itself.
- With `focusableWhenDisabled`, the submit button keeps the focus while the form is pending, and pressing Enter again does not submit twice.
- The documentation shows `invalid={error ? true : undefined}` on `Field`. With `exactOptionalPropertyTypes`, that is a type error, so the page spreads `invalid` only when there is an issue.
- `SegmentedControlIndicator` has no position until the page hydrates. Until then, `src/app.css` fills the selected item instead.
- The server-rendered `aria-describedby` of each control names a description that does not exist. The reference is gone after the page hydrates.

### Biome

- `.svelte` files need `html.experimentalFullSupportEnabled` in `biome.json`. No lint rule needed an override or a suppression.
- A JavaScript plugin can lint the scripts and the expressions of a `.svelte` file, but not its elements or blocks. `scripts/biome-plugin.ts` therefore holds only rules for scripts, and `scripts/lint-svelte.ts` checks the markup with `parse` from `svelte/compiler`.
- Plugins are a developer preview, and a patch release can break them. A plugin can create tokens for a fix but not nodes, so the fix of `preferWritableDerived` puts the new call in one token.
- In a `.svelte` file, Biome takes the indentation and the line width of the `<script>` block from `html.formatter`, not from `javascript.formatter`. Scripts in `.svelte` files are therefore indented with tabs, and `.ts` files with spaces.

### TypeScript 7.1

- `svelte-check` finds type errors in both the script and the markup without TypeScript 6. It still reports its TypeScript 7 support as experimental.
- `tsc` runs a content mapper only with `--runExternalCode`. Without the flag, it stops with error TS18068.
