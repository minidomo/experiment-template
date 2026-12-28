import { expect, test } from 'vitest';
import { markupProblems } from '../run.ts';

test.for([
  ['a class in a component without styles', '<p class="a">1</p>', ['1:1']],
  ['each class without styles', '<p class="a b c">1</p>\n<style>.b { color: red; }</style>', ['1:1', '1:1']],
  ['a class directive', '<p>1</p>\n<p class:a={true}>2</p>', ['2:1']],
  ['a class next to an expression', '<p class="a {b}">1</p>', ['1:1']],
  ['a class that is only the name of an ID', '<p class="a">1</p>\n<style>#a { color: red; }</style>', ['1:1']],
  ['a class inside a block', '{#if x}<p class="a">1</p>{/if}', ['1:8']],
] as const)('noUnusedClassName reports %s', ([, source, expected]) => {
  expect(markupProblems('noUnusedClassName', source)).toEqual(expected);
});

test.for([
  ['a class with styles', '<p class="a">1</p>\n<style>.a { color: red; }</style>'],
  ['a class directive with styles', '<p class:a={true}>1</p>\n<style>.a { color: red; }</style>'],
  ['a class in a selector list', '<p class="a">1</p>\n<style>h1, div > .a:hover { color: red; }</style>'],
  ['a class inside a pseudo-class', '<p class="a">1</p>\n<style>:global(.a), p:not(.b) { color: red; }</style>'],
  ['a class inside an at-rule', '<p class="a">1</p>\n<style>@media print { .a { color: red; } }</style>'],
  ['a class in a nested rule', '<p class="a">1</p>\n<style>div { & .a { color: red; } }</style>'],
  ['the class of a component', '<Button class="a" />'],
  ['a class from an expression', '<p class={a}>1</p>'],
] as const)('noUnusedClassName ignores %s', ([, source]) => {
  expect(markupProblems('noUnusedClassName', source)).toEqual([]);
});
