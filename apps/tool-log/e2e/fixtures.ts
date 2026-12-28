import { test as base, expect } from '@playwright/test';

export const test = base.extend<{ expectedError: RegExp | undefined }>({
  expectedError: [undefined, { option: true }],
  context: async ({ context, expectedError }, use) => {
    const errors: string[] = [];
    context.on('weberror', (webError) => errors.push(webError.error().message));
    context.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await use(context);
    expect(errors.filter((error) => !expectedError?.test(error))).toEqual([]);
  },
});
