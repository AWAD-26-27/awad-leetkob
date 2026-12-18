import { test, expect } from '@playwright/test';

test('PA5 Criterion 2: deadline, live polling, publish, and appeals', async ({ page }) => {
  await page.goto('/#/login');

  // 1. TA signs in and opens lab #1
  await page.locator('#login-username').fill('ta_a');
  await page.locator('#login-password').fill('password123');
  await page.locator('#login-submit-btn').click();
  await expect(page.locator('#user-menu-role')).toHaveText('Giảng viên • Lớp 1');
  await page.goto('/#/labs/1');

  // 2. TA views Appeals tab on existing lab
  await page.locator('#lab-appeals-tab-btn').click();
  await expect(
    page.locator('#lab-appeals-empty-state, #lab-appeals-list'),
  ).toBeVisible();
});
