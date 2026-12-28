// Opens the release pull request ("pr"), publishes the merged release ("publish"), or prints its notes ("notes").
import { execFileSync } from 'node:child_process';
import { globSync, readFileSync } from 'node:fs';

const releaseBranch = 'chore/release';

interface Refusal {
  applies: () => boolean;
  message: string;
}

function git(...args: string[]): string {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}

// The packages share one version, because .changeset/config.json lists them as "fixed"
function readVersion(): string {
  const [version] = globSync('{apps,packages}/*/package.json').map(
    (path) => JSON.parse(readFileSync(path, 'utf8')).version,
  );
  return version;
}

function readEntries(changelog: string, heading: string): string[] {
  const version = readVersion();
  const release = changelog.split(/^## /m).find((part) => part.startsWith(`${version}\n`));
  const group = release?.split(/^### /m).find((part) => part.startsWith(`${heading}\n`));
  const entries = group?.split(/^(?=- )/m).slice(1) ?? [];
  return entries.map((entry) => entry.trim()).filter((entry) => !entry.startsWith('- Updated dependencies'));
}

function releaseNotes(): string {
  const changelogs = globSync('{apps,packages}/*/CHANGELOG.md').map((path) => readFileSync(path, 'utf8'));
  const listedUnderLargerBump = new Set<string>();
  const groups: string[] = [];
  for (const heading of ['Major Changes', 'Minor Changes', 'Patch Changes']) {
    const entries = new Set(changelogs.flatMap((changelog) => readEntries(changelog, heading))).difference(
      listedUnderLargerBump,
    );
    for (const entry of entries) listedUnderLargerBump.add(entry);
    if (entries.size > 0) groups.push(`## ${heading}\n\n${[...entries].join('\n')}`);
  }
  return groups.join('\n\n');
}

function isLatestMain(): boolean {
  git('fetch', '--quiet', 'origin', 'main');
  return git('rev-parse', 'HEAD') === git('rev-parse', 'origin/main');
}

/** Exits with the message of the first refusal that applies. */
function refuseIf(...refusals: Refusal[]): void {
  const refusal = [
    { applies: () => git('status', '--porcelain') !== '', message: 'Commit or remove your local changes first.' },
    { applies: () => !isLatestMain(), message: 'Check out the latest main first.' },
    ...refusals,
  ].find(({ applies }) => applies());
  if (!refusal) return;
  console.error(refusal.message);
  process.exit(1);
}

function openPullRequest(): void {
  refuseIf(
    { applies: () => globSync('.changeset/*.md').length === 0, message: 'There are no changesets to release.' },
    {
      applies: () => git('ls-remote', 'origin', `refs/heads/${releaseBranch}`) !== '',
      message: `${releaseBranch} already exists on origin. Merge its pull request or delete the branch first.`,
    },
  );
  // -C replaces the branch that a failed run left behind
  git('switch', '--quiet', '--no-track', '-C', releaseBranch, 'origin/main');
  execFileSync('just', ['version'], { stdio: 'inherit' });
  const title = `chore: release ${readVersion()}`;
  git('add', '--all');
  execFileSync('git', ['commit', '--message', title], { stdio: 'inherit' });
  // The pre-push hook runs "just check"
  execFileSync('git', ['push', '--set-upstream', 'origin', releaseBranch], { stdio: 'inherit' });
  const body = `After you merge this pull request, run \`just release\` to publish the release.\n\n${releaseNotes()}`;
  const args = ['pr', 'create', '--base', 'main', '--head', releaseBranch, '--title', title, '--body-file', '-'];
  execFileSync('gh', args, { input: body, stdio: ['pipe', 'inherit', 'inherit'] });
}

function publish(): void {
  const tag = `v${readVersion()}`;
  refuseIf(
    {
      applies: () => globSync('.changeset/*.md').length > 0,
      message: 'Run `just release-pr` and merge the pull request first.',
    },
    // For a tag that exists, gh would ignore --target and release the old commit
    { applies: () => git('ls-remote', 'origin', `refs/tags/${tag}`) !== '', message: `${tag} already exists.` },
  );
  // One request creates both, so a crash between two steps cannot leave a tag without a release
  const args = ['release', 'create', tag, '--target', git('rev-parse', 'HEAD'), '--title', tag, '--notes-file', '-'];
  execFileSync('gh', args, { input: releaseNotes(), stdio: ['pipe', 'inherit', 'inherit'] });
  git('fetch', 'origin', 'tag', tag);
}

const commands = new Map([
  ['notes', () => console.log(releaseNotes())],
  ['pr', openPullRequest],
  ['publish', publish],
]);
const command = commands.get(process.argv.slice(2).join(' '));
if (!command) throw new Error(`Expected one of these commands: ${[...commands.keys()].join(', ')}`);
command();
