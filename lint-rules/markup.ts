// Runs the custom rules for the markup and styles of Svelte files, which a Biome plugin cannot read.
// The rules for the scripts are in script.ts.
// Checks the files given as arguments, or by default every component in the apps and packages.
import { globSync, readFileSync } from 'node:fs';
import { parse } from 'svelte/compiler';
import { consistentSelectorStyle } from './markup/consistent-selector-style.ts';
import { noDupeElseIfBlocks } from './markup/no-dupe-else-if-blocks.ts';
import { noUnusedClassName } from './markup/no-unused-class-name.ts';
import type { Rule } from './markup/rule.ts';
import { walk } from './markup/walk.ts';

const rules: Record<string, Rule> = { consistentSelectorStyle, noDupeElseIfBlocks, noUnusedClassName };

/** Returns one line of text for each problem in a component. */
export function lint(path: string, source: string): string[] {
  const visits = [...walk(parse(source, { modern: true }))];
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
