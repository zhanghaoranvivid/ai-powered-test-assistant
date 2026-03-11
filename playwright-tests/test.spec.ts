import { test, expect } from '@playwright/test';

test('Workbench generates scenarios and stores session', async ({ page }) => {
  await page.goto('/');

  await page.getByRole('button', { name: 'Test Scenario Generator' }).click();
  await page.getByLabel('Feature description').fill('User can reset password from profile screen.');
  await page.getByRole('button', { name: 'Generate scenarios' }).click();
  await expect(page.getByText(/Generated/)).toBeVisible();
  await expect(page.getByText(/Generated scenarios/)).toBeVisible();
});

test('Workbench automation + failure analysis tabs', async ({ page }) => {
  await page.goto('/');

  await page.getByRole('button', { name: 'Automation Draft Generator' }).click();
  await page.getByRole('combobox').selectOption('Playwright UI test');
  await page.getByLabel('User story').fill('As a user, I can checkout order with credit card.');
  await page.getByRole('button', { name: 'Generate draft' }).click();
  await expect(page.getByText(/Generated Playwright/)).toBeVisible();

  await page.getByRole('button', { name: 'Failure Analysis' }).click();
  await page.getByLabel('Failed test output / API error / execution log').fill('timeout waiting for selector #submit, status 500 returned');
  await page.getByRole('button', { name: 'Analyze failure' }).click();
  await expect(page.getByText(/Failure analysis result/)).toBeVisible();
});
