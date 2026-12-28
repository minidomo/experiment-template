import { error } from '@sveltejs/kit';
import { beforeEach, expect, test, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import type { Tool, VerdictChange } from '#lib/tool.ts';
import ToolCard from './ToolCard.svelte';

const save = vi.hoisted(() => vi.fn<(change: VerdictChange) => Promise<void>>());

vi.mock('./tools.remote.ts', () => ({
  getTools: () => ({ withOverride: () => undefined }),
  setVerdict: (change: VerdictChange) => ({ updates: () => save(change) }),
}));

const tool: Tool = { id: 'vite', name: 'Vite', note: 'Builds the app.', verdict: 'keep' };

beforeEach(() => {
  save.mockReset().mockResolvedValue();
});

test('checks the current verdict', async () => {
  const card = await render(ToolCard, { tool });

  const verdict = card.getByRole('radiogroup', { name: 'Verdict on Vite' });
  await expect.element(verdict.getByRole('radio', { name: 'keep' })).toBeChecked();
  await expect.element(verdict.getByRole('radio', { name: 'trying' })).not.toBeChecked();
  await expect.element(verdict.getByRole('radio', { name: 'drop' })).not.toBeChecked();
});

test('saves the verdict that the user chooses', async () => {
  const card = await render(ToolCard, { tool });

  await card.getByRole('radio', { name: 'drop' }).click();

  await expect.poll(() => save.mock.calls).toEqual([[{ id: 'vite', verdict: 'drop' }]]);
});

test('shows why a verdict did not change until the next one is saved', async () => {
  save.mockImplementationOnce(async () => error(404, 'This tool is no longer in the log.'));
  const card = await render(ToolCard, { tool });

  await card.getByRole('radio', { name: 'drop' }).click();
  await expect
    .element(card.getByRole('alert'))
    .toHaveTextContent('The verdict did not change. This tool is no longer in the log.');

  await card.getByRole('radio', { name: 'trying' }).click();
  await expect.element(card.getByText('The verdict did not change.')).not.toBeInTheDocument();
});
