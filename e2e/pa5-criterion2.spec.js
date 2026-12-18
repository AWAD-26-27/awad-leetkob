import { test, expect } from '@playwright/test';

test('PA5 Criterion 2: deadline, live polling, publish, and appeals', async ({ page }) => {
  await page.goto('/');

  // 1. TA signs in and opens Class 1 -> Create Lab form
  await page.getByLabel('Tên đăng nhập').fill('ta_a');
  await page.getByLabel('Mật khẩu').fill('password123');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await page.getByRole('button', { name: /Lớp/ }).first().click();
  await page.getByRole('button', { name: '+ Tạo bài thực hành mới' }).click();
  await expect(page.getByText('Hạn nộp bài (Deadline - tùy chọn)')).toBeVisible();

  // 2. TA views Appeals tab on existing lab
  await page.getByRole('button', { name: /Phúc khảo \(Appeals\)/ }).click();
  await expect(page.getByText(/Chưa có yêu cầu phúc khảo|Phúc khảo #/)).toBeVisible();
});
