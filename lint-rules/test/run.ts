// The helpers for the script rules run the installed Biome with the biome.json of this repository,
// because a plugin that no longer loads or matches gives no error.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempDisposableSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { lint } from '../markup.ts';

const biome = 'node_modules/@biomejs/biome/bin/biome';

interface Diagnostic {
  message: string;
  location: { start: { line: number; column: number } };
}

/** Returns the line, column, and message of each problem that the script rules report, such as `2:6 Prefer using …`. */
export function scriptProblems(source: string, name = 'Test.svelte'): string[] {
  // Biome does not print the problems of code from stdin
  using folder = mkdtempDisposableSync(join(tmpdir(), 'lint-rules-'));
  const path = join(folder.path, name);
  writeFileSync(path, source);
  const args = ['lint', '--only=plugin', '--reporter=json', '--config-path=.', path];
  const { stdout, stderr } = spawnSync(process.execPath, [biome, ...args], { encoding: 'utf8' });
  // Biome prints no JSON when it cannot load the plugin
  if (!stdout) throw new Error(stderr);
  const { diagnostics }: { diagnostics: Diagnostic[] } = JSON.parse(stdout);
  return diagnostics.map(({ message, location: { start } }) => `${start.line}:${start.column} ${message}`);
}

/** Returns the code after the fixes of all script rules. For a rule without a fix, use `scriptProblems`. */
export function fixScript(source: string, path = 'Test.svelte'): string {
  const args = ['lint', '--only=plugin', '--write', '--unsafe', `--stdin-file-path=${path}`];
  return execFileSync(process.execPath, [biome, ...args], {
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
