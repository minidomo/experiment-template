import type { AST } from 'svelte/compiler';
import type { Rule } from './rule.ts';
import { walk } from './walk.ts';

type Element = AST.RegularElement | AST.SvelteElement;

/** Returns whether the element has this class or ID, or `undefined` when an expression decides it. */
function has(element: Element, kind: 'class' | 'id', name: string): boolean | undefined {
  const matches = element.attributes.flatMap((attribute) => {
    if (attribute.type === 'SpreadAttribute') return [undefined];
    if (attribute.type === 'ClassDirective') return kind === 'class' && attribute.name === name ? [undefined] : [];
    if (attribute.type !== 'Attribute' || attribute.name !== kind) return [];
    return [attribute.value]
      .flat()
      .map((part) => (part === true || part.type !== 'Text' ? undefined : part.data.split(/\s+/).includes(name)));
  });
  return matches.includes(undefined) ? undefined : matches.includes(true);
}

/** Returns whether a selector with these parents is inside `:global(…)` or a `:global { … }` block. */
function isGlobal(parents: AST.SvelteNode[]): boolean {
  return parents.some((parent, index) => {
    if (parent.type === 'PseudoClassSelector') return parent.name === 'global';
    if (parent.type !== 'Rule' || parents[index - 1] !== parent.block) return false;
    return [...walk(parent.prelude)].some(
      ({ node }) => node.type === 'PseudoClassSelector' && node.name === 'global' && node.args === null,
    );
  });
}

/**
 * Port of `svelte/consistent-selector-style` from eslint-plugin-svelte with the order `type`, `class`, `id`. It never
 * asks for an ID, because a component that renders twice would repeat it on the page.
 */
export const consistentSelectorStyle: Rule = (node, _source, parents) => {
  if ((node.type !== 'ClassSelector' && node.type !== 'IdSelector') || isGlobal(parents)) return [];
  const kind = node.type === 'ClassSelector' ? 'class' : 'id';
  const elements = [...walk((parents.at(-1) as AST.Root).fragment)]
    .map((visit) => visit.node)
    .filter((element) => element.type === 'RegularElement' || element.type === 'SvelteElement')
    .map((element) => ({ element, selected: has(element, kind, node.name) }));
  if (elements.some(({ selected }) => selected === undefined)) return [];

  const first = elements.find(({ selected }) => selected)?.element;
  // The type of a <svelte:element> is only known when it renders
  const sameAsType =
    first?.type === 'RegularElement' &&
    elements.every(({ element, selected }) => selected === (element.name === first.name));
  if (sameAsType) {
    const message = `Select by the element type "${first.name}" instead of the ${kind} "${node.name}"`;
    return [{ start: node.start, message }];
  }
  return kind === 'id' ? [{ start: node.start, message: `Select by a class instead of the ID "${node.name}"` }] : [];
};
