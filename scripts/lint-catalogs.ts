// Syncpack checks that dependencies use a catalog, not that it is the right one:
// "catalog:runtime" holds runtime dependencies, "catalog:dev" holds development-only ones.
import { globSync, readFileSync } from 'node:fs';
import { parse } from 'yaml';

type Versions = Record<string, string>;

const workspace: { catalog?: { entries?: Versions }; catalogs?: { runtime?: Versions; dev?: Versions } } = parse(
  readFileSync('pnpm-workspace.yaml', 'utf8'),
);
const defaultCatalog = Object.keys(workspace.catalog?.entries ?? {});
const runtimeCatalog = Object.keys(workspace.catalogs?.runtime ?? {});
const devCatalog = Object.keys(workspace.catalogs?.dev ?? {});

const runtime = new Set<string>();
const dev = new Set<string>();
for (const path of ['package.json', ...globSync('{apps,packages}/*/package.json')]) {
  const manifest = JSON.parse(readFileSync(path, 'utf8'));
  for (const type of ['dependencies', 'optionalDependencies', 'peerDependencies']) {
    for (const name of Object.keys(manifest[type] ?? {})) runtime.add(name);
  }
  for (const name of Object.keys(manifest.devDependencies ?? {})) dev.add(name);
}

const errors = [
  ...defaultCatalog.map((name) => `${name}: move it from the default catalog to catalogs.runtime or catalogs.dev`),
  ...runtimeCatalog
    .filter((name) => !runtime.has(name))
    .map((name) => `${name}: ${dev.has(name) ? 'only used for development, move it to catalogs.dev' : 'unused'}`),
  ...devCatalog
    .filter((name) => runtime.has(name) || !dev.has(name))
    .map((name) => `${name}: ${runtime.has(name) ? 'used at runtime, move it to catalogs.runtime' : 'unused'}`),
];

if (errors.length > 0) {
  console.error(`pnpm-workspace.yaml catalog issues:\n- ${errors.join('\n- ')}`);
  process.exitCode = 1;
}
