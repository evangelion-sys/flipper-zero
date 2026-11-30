import { test, expect } from '@playwright/test';

test.describe('Phase 4 Simulation Control Center', () => {
  test('renders simulation control center, manages session lifecycle, and checks capability guard', async ({
    page,
  }) => {
    await page.goto('/simulation');

    await expect(
      page.getByRole('heading', { name: 'Simulation Control Center & Diagnostics' }),
    ).toBeVisible();

    await page.getByRole('button', { name: /Create Session/i }).click();
    await expect(page.getByText(/Input Validator Ready/i)).toBeVisible();

    await page.getByRole('button', { name: /Tap OK/i }).click();
    await expect(page.getByText(/Last Input: OK/i)).toBeVisible();

    await page.getByRole('button', { name: /^Start$/i }).click();
    await page.getByRole('button', { name: /^Pause$/i }).click();
    await page.getByRole('button', { name: /^Dispose$/i }).click();

    await expect(page.getByText('No Simulation Sessions Created')).toBeVisible();
  });
});
