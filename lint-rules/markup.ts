// Custom lint rules for the markup of Svelte files, which a Biome plugin cannot read.
// The rules for the scripts are in script.ts.
// Checks the files given as arguments, or by default every component in the apps and packages.
import { globSync, readFileSync } from 'node:fs';
import { type AST, parse } from 'svelte/compiler';

type Expression = AST.IfBlock['test'];
// The parser adds the offsets, but the types of the expressions come from ESTree and lack them
type Located = Expression & { start: number; end: number };

interface Problem {
  /** The offset in the file. */
  start: number;
  message: string;
}
/** Runs on every markup node and returns the problems of that node. The nearest parent comes first. */
type Rule = (node: AST.SvelteNode, source: string, parents: AST.SvelteNode[]) => Problem[];

function split(operator: '||' | '&&', node: Expression): Expression[] {
  if (node.type !== 'LogicalExpression' || node.operator !== operator) return [node];
  return [...split(operator, node.left), ...split(operator, node.right)];
}

/** Turns `a || b && c` into the texts [{a}, {b, c}]. The condition holds when every operand of one set holds. */
function operandSets(condition: Expression, source: string): Set<string>[] {
  return split('||', condition).map((part) => {
    const operands = split('&&', part) as Located[];
    return new Set(operands.map(({ start, end }) => source.slice(start, end).replace(/\s+/g, ' ')));
  });
}

/** Yields the blocks whose {:else} or {:else if} contains the node, so their conditions are all false in the node. */
function* failedBlocks([fragment, block, ...parents]: AST.SvelteNode[]): Generator<AST.IfBlock> {
  if (block?.type !== 'IfBlock' || block.alternate !== fragment) return;
  yield block;
  yield* failedBlocks(parents);
}

/** Port of `svelte/no-dupe-else-if-blocks` from eslint-plugin-svelte. It compares operands by their text. */
const noDupeElseIfBlocks: Rule = (node, source, parents) => {
  if (node.type !== 'IfBlock') return [];
  const earlier = [...failedBlocks(parents)].flatMap(({ test }) => operandSets(test, source));
  // When an earlier branch covers one operand of `a && b`, it also covers the complete condition
  const covered = [...split('&&', node.test), node.test].find((condition) =>
    operandSets(condition, source).every((set) => earlier.some((previous) => previous.isSubsetOf(set))),
  );
  if (!covered) return [];
  const message = 'This branch can never run, because the earlier conditions of the {#if} block cover this one';
  return [{ start: (covered as Located).start, message }];
};

const rules: Record<string, Rule> = { noDupeElseIfBlocks };

interface Visit {
  node: AST.SvelteNode;
  parents: AST.SvelteNode[];
}

/** Yields every node of the markup, including the nodes of the expressions in it. */
function* walk(value: unknown, parents: AST.SvelteNode[] = []): Generator<Visit> {
  if (!(value instanceof Object)) return;
  if (!('type' in value)) {
    for (const child of Object.values(value)) yield* walk(child, parents);
    return;
  }
  const node = value as AST.SvelteNode;
  yield { node, parents };
  yield* walk(Object.values(node), [node, ...parents]);
}

/** Returns one line of text for each problem in a component. */
export function lint(path: string, source: string): string[] {
  const visits = [...walk(parse(source, { modern: true }).fragment)];
  return Object.entries(rules).flatMap(([name, rule]) =>
    visits
      .flatMap(({ node, parents }) => rule(node, source, parents))
      .map(({ start, message }) => {
        const line = source.slice(0, start).split('\n').length;
        const column = start - source.lastIndexOf('\n', start - 1);
        return `${path}:${line}:${column} ${name}: ${message}`;
      }),
  );
}

if (import.meta.main) {
  const paths = process.argv.length > 2 ? process.argv.slice(2) : globSync('{apps,packages}/*/src/**/*.svelte');
  const problems = paths.flatMap((path) => lint(path, readFileSync(path, 'utf8')));
  if (problems.length > 0) {
    console.error(problems.join('\n'));
    process.exitCode = 1;
  }
}
