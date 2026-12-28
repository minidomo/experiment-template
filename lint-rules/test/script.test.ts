// Runs the installed Biome with the biome.json of this repository, because a plugin that no longer loads
// or matches gives no error. The fix changes the code only when the rule reports it.
import { execFileSync } from 'node:child_process';
import { expect, test } from 'vitest';

function fix(source: string, path = 'Test.svelte'): string {
  const args = ['lint', '--only=plugin', '--write', '--unsafe', `--stdin-file-path=${path}`];
  return execFileSync(process.execPath, ['node_modules/@biomejs/biome/bin/biome', ...args], {
    input: source,
    encoding: 'utf8',
  });
}

function component(...lines: string[]): string {
  return ['<script lang="ts">', '\tconst { a } = $props();', ...lines, '</script>', '', '<p>{x}</p>', ''].join('\n');
}

const state = '\tlet x = $state(a);';

test.for([
  ['$effect', state, '\t$effect(() => { x = a; });'],
  ['$effect.pre', state, '\t$effect.pre(() => { x = a; });'],
  ['a function expression', state, '\t$effect(function () { x = a; });'],
  ['$state without a value', '\tlet x = $state<string>();', '\t$effect(() => { x = a; });'],
] as const)('preferWritableDerived rewrites %s', ([, declaration, effect]) => {
  expect(fix(component(declaration, effect))).toBe(component('\tlet x = $derived(a);'));
});

test('preferWritableDerived checks .svelte.ts modules', () => {
  expect(fix('let x = $state(1);\n$effect(() => { x = 2; });\n', 'test.svelte.ts')).toBe('let x = $derived(2);\n');
});

test.for([
  ['an effect with more statements', state, '\t$effect(() => { x = a; console.log(x); });'],
  ['a compound assignment', state, '\t$effect(() => { x += a; });'],
  ['an assignment to a property', state, '\t$effect(() => { x.b = a; });'],
  ['a variable without $state', '\tlet x = a;', '\t$effect(() => { x = a; });'],
  ['a variable with $state.raw', '\tlet x = $state.raw(a);', '\t$effect(() => { x = a; });'],
] as const)('preferWritableDerived ignores %s', ([, declaration, effect]) => {
  const source = component(declaration, effect);
  expect(fix(source)).toBe(source);
});
