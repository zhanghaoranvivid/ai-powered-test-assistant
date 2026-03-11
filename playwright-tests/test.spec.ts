import { test, expect } from '@playwright/test';

test('Generate feature test cases from input', async ({ page }) => {
  await page.goto('/');

  await page.getByLabel('Feature description').fill('User should be able to reset forgotten password from login screen.');
  await page.getByLabel('User story').fill('As a customer, I want to request password reset so that I can recover access.');
  await page.getByRole('button', { name: 'Generate test cases' }).click();

  await expect(page.getByText(/Generated/)).toBeVisible();
  await expect(page.locator('table tbody tr')).toHaveCountGreaterThan(0);
});
