import type { AST } from 'svelte/compiler';

interface Problem {
  /** The offset in the file. */
  start: number;
  message: string;
}

/**
 * Runs on every node of a component, including its scripts and styles, and returns the problems of that node. The
 * nearest parent comes first, and the last parent is the `AST.Root` of the component.
 */
export type Rule = (node: AST.SvelteNode, source: string, parents: AST.SvelteNode[]) => Problem[];
