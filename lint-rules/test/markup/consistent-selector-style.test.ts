import { expect, test } from 'vitest';
import { markupProblems } from '../run.ts';

const problems = (markup: string, selector: string) =>
  markupProblems('consistentSelectorStyle', `${markup}\n<style>\n${selector} { color: red; }\n</style>`);

test.for([
  ['a class on the only element of its type', '<p class="a">1</p>', '.a', ['3:1']],
  ['a class on every element of its type', '<p class="a">1</p><p class="b a">2</p><b>3</b>', '.a', ['3:1']],
  ['an ID on the only element of its type', '<p id="a">1</p>', '#a', ['3:1']],
  ['an ID on one of the elements of its type', '<p id="a">1</p><p>2</p>', '#a', ['3:1']],
  ['each selector of a list', '<p class="a">1</p><b class="b">2</b>', 'h1, .a, div > .b:hover', ['3:5', '3:15']],
  ['a class inside a pseudo-class', '<p class="a">1</p>', 'p:not(.a)', ['3:7']],
  ['a class in a nested rule', '<p class="a">1</p>', 'div { .a { color: red; } } b', ['3:7']],
  ['a class inside an at-rule', '<p class="a">1</p>', '@media print { .a { color: red; } } b', ['3:16']],
  ['a class before a global selector', '<p class="a">1</p>', '.a :global(.b)', ['3:1']],
  ['a class before a global block', '<p class="a">1</p>', '.a :global', ['3:1']],
  ['a class on an element inside a block', '{#each x as y}<p class="a">{y}</p>{/each}', '.a', ['3:1']],
] as const)('consistentSelectorStyle reports %s', ([, markup, selector, expected]) => {
  expect(problems(markup, selector)).toEqual(expected);
});

test.for([
  ['an element type', '<p class="a">1</p>', 'p'],
  ['a class on one of the elements of its type', '<p class="a">1</p><p>2</p>', '.a'],
  ['a class on elements of two types', '<p class="a">1</p><b class="a">2</b>', '.a'],
  ['a class that a directive sets', '<p class:a={x}>1</p>', '.a'],
  ['a class that an expression can set', '<p class="a">1</p><p class="b-{x}">2</p>', '.a'],
  ['a class that a spread can set', '<p class="a">1</p><p {...x}>2</p>', '.a'],
  ['an ID that an expression can set', '<p id={x}>1</p>', '#a'],
  ['a class on an element with a dynamic type', '<svelte:element this={x} class="a" />', '.a'],
  ['a class without an element', '<p>1</p>', '.a'],
  ['a global selector', '<p class="a" id="b">1</p>', ':global(.a), :global(#b)'],
  ['a global block', '<p class="a">1</p>', ':global { .a { color: red; } } b'],
  ['a global block inside a selector', '<p class="a">1</p>', 'div :global { .a { color: red; } } b'],
] as const)('consistentSelectorStyle ignores %s', ([, markup, selector]) => {
  expect(problems(markup, selector)).toEqual([]);
});
