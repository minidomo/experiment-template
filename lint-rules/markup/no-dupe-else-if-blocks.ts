import type { AST } from 'svelte/compiler';
import type { Rule } from './rule.ts';

type Expression = AST.IfBlock['test'];
// The parser adds the offsets, but the types of the expressions come from ESTree and lack them
type Located = Expression & { start: number; end: number };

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
export const noDupeElseIfBlocks: Rule = (node, source, parents) => {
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
