import type { AST } from 'svelte/compiler';

interface Problem {
  /** The offset in the file. */
  start: number;
  message: string;
}

/** Runs on every markup node and returns the problems of that node. The nearest parent comes first. */
export type Rule = (node: AST.SvelteNode, source: string, parents: AST.SvelteNode[]) => Problem[];
