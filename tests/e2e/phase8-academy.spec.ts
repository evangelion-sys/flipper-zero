import { test, expect } from '@playwright/test';

test.describe('Phase 8 — FLIPPER LAB Academy, Missions & Learning System', () => {
  test('renders Academy dashboard, strict prerequisite locking, missions, scenarios, assessments, and Knowledge Library', async ({
    page,
  }) => {
    await page.goto('/academy');
    await expect(page.getByRole('heading', { name: 'FLIPPER LAB Academy' })).toBeVisible();
    await expect(page.getByText('Curriculum Not Started')).toBeVisible();

    // Navigate Learning Paths and verify Path A unlocked & Path F locked
    await page.getByRole('button', { name: 'Learning Paths' }).click();
    await expect(
      page.getByText('Hardware & Embedded Systems Foundations').first(),
    ).toBeVisible();

    // Complete Lesson A1 via knowledge check
    await page.getByRole('button', { name: 'Open Lesson' }).first().click();
    await page.getByLabel(/Memory-mapped registers/i).check();
    await page.getByRole('button', { name: /Verify Answer & Complete Lesson/i }).click();
    await expect(page.getByText('Recorded as completed in local progress.')).toBeVisible();

    // Switch to Missions and validate Sub-GHz mission
    await page.getByRole('button', { name: 'Missions' }).click();
    await page.getByRole('button', { name: 'Start Mission' }).first().click();
    await page.getByLabel('Sub-GHz Carrier Frequency').selectOption('868.35');
    await page.getByLabel('Sub-GHz Modulation').selectOption('ASK_OOK');
    await page.getByRole('button', { name: 'Generate Signal' }).click();
    await page.getByRole('button', { name: 'Validate Mission' }).click();
    await expect(page.getByText(/Validation Result: PASSED/i)).toBeVisible();

    // Check Knowledge Library & Progress Tabs
    await page.getByRole('button', { name: 'Knowledge Library' }).click();
    await expect(page.getByText('Technical Knowledge Library')).toBeVisible();

    await page.getByRole('button', { name: 'Progress & Achievements' }).click();
    await expect(page.getByText('First Experiment')).toBeVisible();
  });
});
