import { test, expect } from '@playwright/test';

test.describe('FLIPPER LAB Phase 3 — 3D Hardware Studio', () => {
  test('switches between Flipper Zero and Flipper One models, toggles layers, explodes assembly, and inspects components', async ({
    page,
  }) => {
    await page.goto('/hardware-studio');

    await expect(page.getByRole('heading', { name: '3D Hardware Studio' })).toBeVisible();
    await expect(page.getByText(/100\.3 × 40\.1 × 25\.6 mm/i).first()).toBeVisible();

    // Select a component and verify educational inspection
    await page.getByRole('button', { name: /18-Pin GPIO Expansion Header/i }).click();
    await expect(page.getByRole('heading', { name: '18-Pin GPIO Expansion Header' })).toBeVisible();
    await expect(page.getByText('Educational Inspection')).toBeVisible();

    // Toggle camera preset and Exploded View
    await page.getByRole('button', { name: 'Front', exact: true }).click();
    await page.getByRole('button', { name: /Explode View/i }).click();
    await expect(page.getByRole('button', { name: /Assemble/i })).toBeVisible();

    // Switch to Flipper One and confirm distinct dimensions & M.2 hardware
    await page.getByRole('button', { name: 'Flipper One', exact: true }).click();
    await expect(page.getByText(/155 × 67 × 40 mm/i).first()).toBeVisible();
    await page.getByRole('button', { name: /M\.2 Key-B Expansion Slot & Module/i }).click();
    await expect(page.getByRole('heading', { name: 'M.2 Key-B Expansion Slot & Module' })).toBeVisible();

    // Trigger load failure fallback and recover
    await page.getByRole('button', { name: /Test Load Fallback/i }).click();
    await expect(page.getByText('3D Model Load Failure Fallback')).toBeVisible();
    await page.getByRole('button', { name: /Restore Procedural Hardware Model/i }).click();
    await expect(page.getByText('3D Model Load Failure Fallback')).toBeHidden();

    // Navigate back to Flipper One virtual device simulator
    await page.getByRole('link', { name: /Open Flipper One Simulator/i }).click();
    await expect(page.getByRole('heading', { name: 'Flipper One Virtual Device' })).toBeVisible();
  });
});
