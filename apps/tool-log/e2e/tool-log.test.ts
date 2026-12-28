import { randomUUID } from 'node:crypto';
import { expect, type Page } from '@playwright/test';
import type { Verdict } from '#lib/tool.ts';
import { test } from './fixtures.ts';

async function openLog(page: Page) {
  await page.goto('/');
  // Keys do nothing until the page hydrates, which is also when the indicators get a position
  await expect(page.locator('[data-slot="segmented-control-indicator"][data-visible]')).not.toHaveCount(0);
}

function nameField(page: Page) {
  return page.getByRole('textbox', { name: 'Name (required)' });
}

async function submitTool(page: Page, name: string, note = '') {
  await nameField(page).fill(name);
  await page.getByRole('textbox', { name: 'Note' }).fill(note);
  await page.getByRole('button', { name: 'Add tool' }).click();
}

function findCard(page: Page, name: string) {
  const card = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name }) });
  return {
    root: card,
    alert: card.getByRole('alert'),
    verdict: (option: Verdict) => card.getByRole('radio', { name: option }),
  };
}

// The tests share one log on the server, so each test changes only the tool that it adds
async function addTool(page: Page) {
  const name = `Tool ${randomUUID()}`;
  await submitTool(page, name);
  await expect(page.getByRole('status')).toHaveText(`Added ${name}.`);
  return name;
}

test('adds a tool with the verdict trying', async ({ page }) => {
  await openLog(page);
  const name = `Tool ${randomUUID()}`;

  await submitTool(page, name, 'Found in a newsletter.');

  const card = findCard(page, name);
  await expect(card.root).toContainText('Found in a newsletter.');
  await expect(card.verdict('trying')).toBeChecked();
  await expect(nameField(page)).toHaveValue('');
});

test('refuses a name that differs only in case', async ({ page }) => {
  await openLog(page);
  const name = await addTool(page);

  await submitTool(page, name.toUpperCase());

  await expect(nameField(page)).toHaveAccessibleDescription(`${name.toUpperCase()} is already in the log.`);
  await expect(nameField(page)).toBeFocused();
  await expect(findCard(page, name).root).toHaveCount(1);
});

test('keeps a verdict that the keyboard changed', async ({ page }) => {
  await openLog(page);
  const { verdict } = findCard(page, await addTool(page));
  const saved = page.waitForResponse((response) => response.request().method() === 'POST');

  await verdict('trying').press('ArrowRight');

  await expect(verdict('keep')).toBeFocused();
  await saved;
  await page.reload();
  await expect(verdict('keep')).toBeChecked();
});

test('saves the last of several quick choices when the first request is slow', async ({ page, context }) => {
  await openLog(page);
  const name = await addTool(page);
  const { verdict } = findCard(page, name);
  const reader = await context.newPage();
  const { promise: released, resolve: release } = Promise.withResolvers<void>();
  const slowRequest = page.waitForRequest((request) => request.method() === 'POST');
  await page.route(
    '**',
    async (route) => {
      await released;
      await route.continue();
    },
    { times: 1 },
  );

  await verdict('trying').press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(verdict('drop')).toBeChecked();
  // Loading a page gives a request that does not wait for the slow one the time to overtake it
  await reader.goto('/');
  release();
  await (await slowRequest).response();

  await expect(async () => {
    await reader.reload();
    await expect(findCard(reader, name).verdict('drop')).toBeChecked({ timeout: 500 });
  }).toPass({ timeout: 5_000 });
  await expect(verdict('drop')).toBeChecked();
});

test.describe('keeps the layout in place', () => {
  // In one column, every new tool makes the page taller
  test.use({ viewport: { width: 600, height: 720 } });

  test('when the user chooses a verdict', async ({ page }) => {
    await openLog(page);
    const { root, verdict } = findCard(page, await addTool(page));
    // Relative to the group, because a click can scroll the page
    const measure = () =>
      root.getByRole('radiogroup').evaluate((group) => {
        const { x, y } = group.getBoundingClientRect();
        return Array.from(group.querySelectorAll('[role="radio"]'), (radio) => {
          const box = radio.getBoundingClientRect();
          return [box.x - x, box.y - y, box.width, box.height].map(Math.round);
        });
      });
    const before = await measure();

    for (const option of ['keep', 'drop', 'trying'] as const) {
      await verdict(option).click();
      await expect(verdict(option)).toBeChecked();
      expect(await measure()).toEqual(before);
    }
  });

  test('when a field shows an error', async ({ page }) => {
    await openLog(page);
    const button = page.getByRole('button', { name: 'Add tool' });
    const before = await button.boundingBox();

    await submitTool(page, ' ');

    await expect(nameField(page)).toHaveAccessibleDescription('Enter the name of the tool.');
    expect(await button.boundingBox()).toEqual(before);
  });

  test('when the form confirms a new tool', async ({ page }) => {
    await openLog(page);
    const heading = page.getByRole('heading', { name: 'Tools', exact: true });
    const before = await heading.boundingBox();

    await addTool(page);

    expect(await heading.boundingBox()).toEqual(before);
  });

  test('when a new tool makes the page scroll', async ({ page }) => {
    await openLog(page);
    const main = page.getByRole('main');
    const measure = () => main.evaluate((element) => element.getBoundingClientRect().width);
    const height = await main.evaluate((element) => Math.ceil(element.getBoundingClientRect().bottom));
    await page.setViewportSize({ width: 600, height });
    const scrollbarWidth = () => page.evaluate(() => innerWidth - document.documentElement.clientWidth);
    expect(await scrollbarWidth()).toBe(0);
    const before = await measure();

    await addTool(page);

    await expect.poll(scrollbarWidth).toBeGreaterThan(0);
    expect(await measure()).toBe(before);
  });
});

test.describe('when the connection fails', () => {
  test.use({ expectedError: /net::ERR_FAILED/ });

  test('restores the verdict and says why', async ({ page }) => {
    await openLog(page);
    const { alert, verdict } = findCard(page, await addTool(page));
    await page.route('**', (route) => route.abort());

    await verdict('trying').press('ArrowRight');

    await expect(alert).toHaveText('The verdict did not change. Check your connection, then try again.');
    await expect(verdict('trying')).toBeChecked();
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('shows the tools and their verdicts', async ({ page }) => {
    await page.goto('/');

    await expect(findCard(page, 'SvelteKit remote functions').verdict('trying')).toBeChecked();
    await expect(findCard(page, 'TypeScript 7.1').verdict('keep')).toBeChecked();
    await expect(findCard(page, 'TypeScript 6').verdict('drop')).toBeChecked();
  });

  test('adds a tool, then refuses its name in another case and keeps the typed values', async ({ page }) => {
    await page.goto('/');
    const name = await addTool(page);
    await expect(findCard(page, name).root).toBeVisible();

    await submitTool(page, name.toUpperCase(), 'Tried it twice.');

    await expect(nameField(page)).toHaveAccessibleDescription(`${name.toUpperCase()} is already in the log.`);
    await expect(nameField(page)).toHaveValue(name.toUpperCase());
    await expect(page.getByRole('textbox', { name: 'Note' })).toHaveValue('Tried it twice.');
    await expect(findCard(page, name).root).toHaveCount(1);
  });
});
