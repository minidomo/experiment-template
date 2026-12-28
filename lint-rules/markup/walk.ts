import type { AST } from 'svelte/compiler';

interface Visit {
  node: AST.SvelteNode;
  parents: AST.SvelteNode[];
}

/** Yields every node of a part of a component, including the nodes of its expressions. The nearest parent comes first. */
export function* walk(value: unknown, parents: AST.SvelteNode[] = []): Generator<Visit> {
  if (!(value instanceof Object)) return;
  if (!('type' in value)) {
    for (const child of Object.values(value)) yield* walk(child, parents);
    return;
  }
  const node = value as AST.SvelteNode;
  yield { node, parents };
  yield* walk(Object.values(node), [node, ...parents]);
}
