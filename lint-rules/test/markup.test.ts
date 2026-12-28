import { expect, test } from 'vitest';
import { lint } from '../markup.ts';

/** Returns the line and column of each problem. */
function positions(source: string): string[] {
  return lint('Test.svelte', source).map((problem) =>
    problem.replace(/^Test\.svelte:(\S+) noDupeElseIfBlocks: .*$/, '$1'),
  );
}

test.for([
  ['a repeated condition', '{#if a}1{:else if b}2{:else if a}3{/if}', ['1:32']],
  ['a condition with other whitespace', '{#if a + b}1\n{:else if a  +  b}2{/if}', ['2:11']],
  ['a condition that needs more than an earlier one', '{#if a}1{:else if b && a}2{/if}', ['1:24']],
  ['a condition that earlier ones cover together', '{#if a}1{:else if b}2{:else if a || b}3{/if}', ['1:32']],
  ['a block inside {:else}', '{#if a}1{:else}<p>2</p>{#if a}3{/if}{/if}', ['1:29']],
  ['a block inside a snippet', '{#snippet s()}{#if a}1{:else if a}2{/if}{/snippet}', ['1:33']],
] as const)('noDupeElseIfBlocks reports %s', ([, source, expected]) => {
  expect(positions(source)).toEqual(expected);
});

test.for([
  ['different conditions', '{#if a}1{:else if b}2{/if}'],
  ['a condition that needs less than an earlier one', '{#if a && b}1{:else if a}2{/if}'],
  ['a condition that is only partly covered', '{#if a}1{:else if a || b}2{/if}'],
  ['the same condition in a nested block', '{#if a}{#if a}1{/if}{/if}'],
  ['the same condition in two separate blocks', '{#if a}1{/if}{#if a}2{/if}'],
] as const)('noDupeElseIfBlocks ignores %s', ([, source]) => {
  expect(positions(source)).toEqual([]);
});
