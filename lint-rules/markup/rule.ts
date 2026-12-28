import type { AST } from 'svelte/compiler';

interface Problem {
  /** The offset in the file. */
  start: number;
  message: string;
}

/**
 * Runs on every markup node and returns the problems of that node. The nearest parent comes first, and the last
 * parent is always the `AST.Root` of the component, which also has its scripts and styles.
 */
export type Rule = (node: AST.SvelteNode, source: string, parents: AST.SvelteNode[]) => Problem[];
