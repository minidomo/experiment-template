import type { AST } from 'svelte/compiler';
import type { Rule } from './rule.ts';
import { walk } from './walk.ts';

/** Returns the class names in `class="a b"` and `class:a`. It skips the expressions, such as in `class={a}`. */
function usedClasses(attribute: AST.RegularElement['attributes'][number]): string[] {
  if (attribute.type === 'ClassDirective') return [attribute.name];
  if (attribute.type !== 'Attribute' || attribute.name !== 'class') return [];
  return [attribute.value].flat().flatMap((part) => {
    if (part === true || part.type !== 'Text') return [];
    return part.data.split(/\s+/).filter((name) => name !== '');
  });
}

/**
 * Port of `svelte/no-unused-class-name` from eslint-plugin-svelte. It reports a class that the <style> block of the
 * same component does not use, so a class from a global stylesheet is also a problem.
 */
export const noUnusedClassName: Rule = (node, _source, parents) => {
  if (node.type !== 'RegularElement') return [];
  const root = parents.at(-1) as AST.Root;
  const styled = new Set([...walk(root.css)].map((visit) => visit.node.type === 'ClassSelector' && visit.node.name));
  return node.attributes
    .flatMap(usedClasses)
    .filter((name) => !styled.has(name))
    .map((name) => ({
      start: node.start,
      message: `The <style> block of this component has no styles for the class "${name}"`,
    }));
};
