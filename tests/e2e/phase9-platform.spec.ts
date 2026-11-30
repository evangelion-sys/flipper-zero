import { test, expect } from '@playwright/test';

test.describe('Phase 9 — Advanced Scenario Engine, Sandbox & Platform Hardening', () => {
  test('navigates Scenarios (A–F), Isolated Sandbox, Diagnostics, Experiments, and Applications routes cleanly', async ({
    page,
  }) => {
    await page.goto('/scenarios');
    await expect(
      page.getByText('Multi-System Investigation Scenarios (A–F)'),
    ).toBeVisible();
    await page.getByRole('button', { name: /Launch Scenario/i }).click();
    await expect(page.getByText(/STATE: running/i)).toBeVisible();

    await page.goto('/sandbox');
    await expect(
      page.getByText('Sandbox Launcher & Fixture Selector'),
    ).toBeVisible();
    await page.getByRole('button', { name: /Launch Isolated Sandbox/i }).click();
    await expect(page.getByText(/ACTIVE SANDBOX ·/i)).toBeVisible();

    await page.goto('/diagnostics');
    await expect(
      page.getByText(/System Health, Active Sessions & Sanitized Logs/i),
    ).toBeVisible();

    await page.goto('/experiments');
    await expect(
      page.getByText('Saved Experiments & Investigation Artifacts'),
    ).toBeVisible();

    await page.goto('/applications');
    await expect(
      page.getByText('Virtual Applications & Educational Utilities'),
    ).toBeVisible();
  });
});
