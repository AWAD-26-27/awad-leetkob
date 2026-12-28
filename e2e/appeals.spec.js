import { test, expect } from '@playwright/test';

async function apiLogin(request, username) {
  const res = await request.post('/api/login', {
    data: { username, password: 'password123' },
  });
  expect(res.status()).toBe(200);
  const body = await res.json();
  return body.token;
}

test('L03: appeal role checks and cross-student isolation per contract', async ({ request }) => {
  const taToken = await apiLogin(request, 'ta_a');
  const student1Token = await apiLogin(request, 'student_1');
  const student2Token = await apiLogin(request, 'student_2');

  // Staff cannot submit student appeals
  const staffAttempt = await request.post('/api/submissions/1/appeals', {
    headers: { Authorization: `Bearer ${taToken}` },
    data: { deductionId: 1, reason: 'Staff should be forbidden' },
  });
  expect(staffAttempt.status()).toBe(403);

  // Cross-student access to another student's submission returns 404 (no enumeration)
  const crossStudent = await request.post('/api/submissions/1/appeals', {
    headers: { Authorization: `Bearer ${student2Token}` },
    data: { deductionId: 1, reason: 'Not my submission' },
  });
  expect(crossStudent.status()).toBe(404);

  // Non-existent submission returns 404 for student_1
  const missingSub = await request.post('/api/submissions/999999/appeals', {
    headers: { Authorization: `Bearer ${student1Token}` },
    data: { deductionId: 1, reason: 'Missing submission' },
  });
  expect(missingSub.status()).toBe(404);
});

test('L03: Chromium appeal form stays single-POST when clicking Send while focused', async ({
  page,
  request,
}) => {
  const taToken = await apiLogin(request, 'ta_a');
  const student1Token = await apiLogin(request, 'student_1');

  // Ensure lab 1 is reviewed and published so student_1 has a published deduction
  const queueRes = await request.get('/api/labs/1/queue', {
    headers: { Authorization: `Bearer ${taToken}` },
  });
  expect(queueRes.status()).toBe(200);
  const queueBody = await queueRes.json();
  for (const item of queueBody.items || []) {
    if (item.status === 'pending' && item.constraintCode) {
      const reviewRes = await request.post(
        `/api/submissions/${item.submissionId}/constraints/${item.constraintCode}/review`,
        {
          headers: { Authorization: `Bearer ${taToken}` },
          data: { decision: 'confirm' },
        },
      );
      expect(reviewRes.status()).toBe(200);
    }
  }
  const publishRes = await request.post('/api/labs/1/publish', {
    headers: { Authorization: `Bearer ${taToken}` },
  });
  expect([200, 409]).toContain(publishRes.status());

  const appealPosts = [];
  const appealStatuses = [];
  page.on('request', (req) => {
    if (req.method() === 'POST' && /\/api\/submissions\/\d+\/appeals$/.test(req.url())) {
      appealPosts.push(req.url());
    }
  });
  page.on('response', (res) => {
    if (
      res.request().method() === 'POST' &&
      /\/api\/submissions\/\d+\/appeals$/.test(res.url())
    ) {
      appealStatuses.push(res.status());
    }
  });

  await page.goto('/#/login');
  await page.locator('#login-username').fill('student_1');
  await page.locator('#login-password').fill('password123');
  await page.locator('#login-submit-btn').click();
  await expect(page.locator('#user-menu-role')).toHaveText('Sinh viên • Lớp 1');

  await page.locator('#student-class-tab-labs').click();
  await page.locator('.student-enter-lab-btn').first().click();
  await page.locator('#student-lab-tab-history').click();

  const appealBtn = page.getByRole('button', { name: 'Phúc khảo' }).first();
  await expect(appealBtn).toBeVisible();
  await appealBtn.click();

  const reasonInput = page.getByPlaceholder('Lý do phúc khảo...');
  await reasonInput.fill('Kiểm tra focus và số POST khi gửi phúc khảo');
  await expect(reasonInput).toBeFocused();
  await page.getByRole('button', { name: 'Gửi' }).click();

  await expect.poll(() => appealPosts.length, { timeout: 5000 }).toBe(1);
  expect(appealPosts).toHaveLength(1);
  expect(appealStatuses).toEqual([201]);

  // Verify status persists after reload
  await page.reload();
  await page.locator('#student-class-tab-labs').click();
  await page.locator('.student-enter-lab-btn').first().click();
  await page.locator('#student-lab-tab-history').click();
  await expect(page.getByText('Phúc khảo: PENDING').first()).toBeVisible();
});
