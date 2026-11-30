import { test, expect } from '@playwright/test';

test.describe('Phase 7 Flipper One Virtual OS & Network Laboratory', () => {
  test('opens /network-lab, executes virtual terminal commands, and runs Network Studio ping', async ({ page }) => {
    await page.goto('/network-lab');

    await expect(
      page.getByRole('heading', { name: 'Virtual Linux Desktop & Network Laboratory' }),
    ).toBeVisible();

    await page.getByRole('button', { name: /^Terminal$/i }).first().click();
    const terminalInput = page.getByLabel('Virtual terminal command input').first();
    await terminalInput.fill('cat /etc/os-release');
    await terminalInput.press('Enter');
    await expect(page.getByText(/FlipperLab-SimOS/i).first()).toBeVisible();

    await page.getByRole('button', { name: /Network Studio & Packets/i }).click();
    await page.getByRole('button', { name: /^Ping$/i }).click();
    await expect(page.getByText(/PING 10\.10\.0\.20/i)).toBeVisible();
  });
});
