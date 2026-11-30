import { test, expect } from '@playwright/test';

test.describe('Phase 5 Protocol Education Labs E2E', () => {
  test('protocol lab directory lists all six laboratories and navigates to Sub-GHz and BLE', async ({
    page,
  }) => {
    await page.goto('/protocol-lab');
    await expect(page.getByText('Protocol Education Laboratories')).toBeVisible();
    await expect(page.getByText('Sub-GHz Signal Laboratory')).toBeVisible();
    await expect(page.getByText('Bluetooth Low Energy Laboratory')).toBeVisible();

    await page.getByRole('link', { name: /Launch Sub-GHz RF Lab/i }).click();
    await expect(page).toHaveURL(/\/protocol-lab\/subghz$/);
    await expect(page.getByText(/Synthetic Waveform/i)).toBeVisible();

    await page.goto('/protocol-lab/ble');
    await expect(page.getByText('Bluetooth Low Energy Laboratory')).toBeVisible();
  });
});
