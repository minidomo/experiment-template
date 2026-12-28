import type { NewTool, Tool, VerdictChange } from '#lib/tool.ts';

const seed: Tool[] = [
  {
    id: 'remote-functions',
    name: 'SvelteKit remote functions',
    note: 'Replaces load functions and form actions on this page.',
    verdict: 'trying',
  },
  {
    id: 'typescript-7',
    name: 'TypeScript 7.1',
    note: 'Checks the types of .svelte files through a content mapper.',
    verdict: 'keep',
  },
  {
    id: 'typescript-6',
    name: 'TypeScript 6',
    note: 'svelte-check no longer needs it next to TypeScript 7.1.',
    verdict: 'drop',
  },
];

const tools = new Map(seed.map((tool) => [tool.id, tool]));

export function listTools(): Tool[] {
  return [...tools.values()];
}

/** Returns false when a tool with the same name exists. The comparison ignores case. */
export function insertTool({ name, note }: NewTool): boolean {
  const key = name.toLowerCase();
  if (listTools().some((tool) => tool.name.toLowerCase() === key)) return false;
  const id = crypto.randomUUID();
  tools.set(id, { id, name, note, verdict: 'trying' });
  return true;
}

/** Returns false when no tool has this id. */
export function updateVerdict({ id, verdict }: VerdictChange): boolean {
  const tool = tools.get(id);
  if (!tool) return false;
  tools.set(id, { ...tool, verdict });
  return true;
}
