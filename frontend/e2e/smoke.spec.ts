import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';

test('landing -> login -> payroll smoke', async ({ page }) => {
  await page.goto('/');

  // Landing page renders with the main headline and login links.
  await expect(page.getByRole('heading', { level: 1 })).toContainText('payroll');
  await expect(page.getByRole('link', { name: 'Login' }).first()).toBeVisible();

  // Login as admin.
  await page.getByRole('link', { name: 'Login' }).first().click();
  await page.getByLabel(/email/i).fill('admin@hrms.local');
  await page.getByLabel(/password/i).fill('admin123');
  await page.getByRole('button', { name: 'Sign in' }).click();

  // Admin lands on the dashboard and can open Payroll.
  await expect(page).toHaveURL(/\/app\/dashboard/);
  await page.getByRole('link', { name: 'Payroll' }).click();
  await expect(page).toHaveURL(/\/app\/payroll/);
  await expect(page.getByRole('button', { name: 'View payslip' }).first()).toBeVisible();

  // Save a screenshot as visual proof (e2e/screenshots/payroll.png).
  mkdirSync('e2e/screenshots', { recursive: true });
  await page.screenshot({ path: 'e2e/screenshots/payroll.png', fullPage: true });
});

test('landing theme toggle switches to dark mode', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  mkdirSync('e2e/screenshots', { recursive: true });
  await page.screenshot({ path: 'e2e/screenshots/landing-dark.png', fullPage: true });
});
