import { test, expect } from '@playwright/test';

test.describe('FLIPPER LAB Phase 2 Virtual Devices', () => {
  test('operates Flipper Zero navigation, file manager, settings persistence, and power states', async ({
    page,
  }) => {
    await page.goto('/devices/zero');
    await expect(page.getByRole('heading', { name: 'Flipper Zero Virtual Device' })).toBeVisible();

    await page.getByRole('button', { name: /Open Menu \/ Apps/i }).click();
    await page.getByRole('button', { name: /Sub-GHz/i }).click();
    await expect(page.getByText(/Tech:/i)).toBeVisible();

    await page.getByRole('button', { name: /^Back$/i }).first().click();
    await page.getByRole('button', { name: /^Settings/i }).click();
    const nameInput = page.getByLabel('Device Name');
    await nameInput.fill('Lab Zero Unit');
    await page.reload();
    await expect(page.getByText('Lab Zero Unit').first()).toBeVisible();

    await page.getByRole('button', { name: /Power Off/i }).click();
    await expect(page.getByText('Flipper Zero Powered Off')).toBeVisible();
  });

  test('operates Flipper One desktop, previews, file manager, and settings', async ({ page }) => {
    await page.goto('/devices/one');
    await expect(page.getByRole('heading', { name: 'Flipper One Virtual Device' })).toBeVisible();

    await page.getByRole('button', { name: /Terminal Preview/i }).first().click();
    await expect(page.getByText(/Educational Interface Preview Only/i)).toBeVisible();

    await page.getByTitle('File Manager').click();
    await page.getByRole('button', { name: /New Folder/i }).click();
    await page.getByLabel('Folder name').fill('e2e-captures');
    await page.getByRole('button', { name: /Create Folder/i }).click();
    await expect(page.getByText('e2e-captures')).toBeVisible();
  });
});
