import { execFileSync } from 'node:child_process';
import { lint } from '../markup.ts';

/**
 * Returns the code after the fixes of all script rules. It runs the installed Biome with the biome.json of this
 * repository, because a plugin that no longer loads or matches gives no error.
 */
export function fixScript(source: string, path = 'Test.svelte'): string {
  const args = ['lint', '--only=plugin', '--write', '--unsafe', `--stdin-file-path=${path}`];
  return execFileSync(process.execPath, ['node_modules/@biomejs/biome/bin/biome', ...args], {
    input: source,
    encoding: 'utf8',
  });
}

/** Returns the line and column of each problem that one markup rule reports, such as `1:32`. */
export function markupProblems(rule: string, source: string): string[] {
  return lint('Test.svelte', source)
    .filter((problem) => problem.includes(` ${rule}: `))
    .map((problem) => problem.replace(/^Test\.svelte:(\S+) .*$/, '$1'));
}
