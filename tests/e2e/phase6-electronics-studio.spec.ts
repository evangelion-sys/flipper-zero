import { test, expect } from '@playwright/test';

test.describe('Phase 6 Electronics Studio E2E', () => {
  test('navigates Electronics Studio workbench, GPIO, UART, SPI, I2C, USB, and Logic Analyzer', async ({ page }) => {
    await page.goto('/electronics-lab');
    await expect(page.getByRole('heading', { name: 'Electronics Workbench' })).toBeVisible();

    // Load push button starter & toggle button
    await page.getByRole('button', { name: /2\. Button \+ LED/i }).click();
    await page.getByRole('button', { name: 'PRESS' }).click();
    await expect(page.getByText(/1 active/i)).toBeVisible();

    // GPIO Studio
    await page.goto('/electronics-lab/gpio');
    await expect(page.getByRole('heading', { name: 'GPIO Studio' })).toBeVisible();
    await page.getByRole('button', { name: /Drive HIGH/i }).click();

    // UART Lab
    await page.goto('/electronics-lab/uart');
    await page.getByRole('button', { name: /Demo Baud Mismatch/i }).click();
    await page.getByRole('button', { name: /Transmit UART Frame/i }).click();
    await expect(page.getByText(/Baud mismatch: TX/i)).toBeVisible();

    // SPI Lab
    await page.goto('/electronics-lab/spi');
    await page.getByRole('button', { name: /Mode 3/i }).click();
    await page.getByRole('button', { name: /Execute SPI Burst/i }).click();

    // I2C Lab
    await page.goto('/electronics-lab/i2c');
    await page.getByRole('button', { name: /Scan Virtual I²C Bus/i }).click();
    await page.getByRole('button', { name: /Execute Transaction/i }).click();

    // USB Lab
    await page.goto('/electronics-lab/usb');
    await page.getByRole('button', { name: /Simulate Full Enumeration/i }).first().click();
    await expect(page.getByText(/Zero WebUSB/i)).toBeVisible();

    // Logic Analyzer Lab
    await page.goto('/electronics-lab/logic-analyzer');
    await page.getByRole('button', { name: /Capture Synthetic SPI/i }).click();
    await expect(page.getByText(/Algorithmic Protocol Decoder Output/i)).toBeVisible();
  });
});
