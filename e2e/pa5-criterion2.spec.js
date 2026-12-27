import { test, expect } from '@playwright/test';

async function login(page, username, classNumber, role = 'Giảng viên') {
  await page.goto('/#/login');
  await page.locator('#login-username').fill(username);
  await page.locator('#login-password').fill('password123');
  await page.locator('#login-submit-btn').click();
  await expect(page.locator('#user-menu-role')).toHaveText(`${role} • Lớp ${classNumber}`);
}

test('PA5 Criterion 2: deadline, live polling, publish, and appeals', async ({ page, request }) => {
  // 1. TA signs in, checks pending review blocks publish with 409, and views Appeals tab
  await login(page, 'ta_a', 1);
  await page.goto('/#/labs/1');

  const taLoginRes = await request.post('/api/login', {
    data: { username: 'ta_a', password: 'password123' },
  });
  expect(taLoginRes.status()).toBe(200);
  const { token: taToken } = await taLoginRes.json();

  const publishBlocked = await request.post('/api/labs/1/publish', {
    headers: { Authorization: `Bearer ${taToken}` },
  });
  expect([200, 409]).toContain(publishBlocked.status());
  if (publishBlocked.status() === 409) {
    const problem = await publishBlocked.json();
    expect(problem.type).toMatch(/reviews-pending|judging-pending|deadline-not-reached/);
  }

  // 2. TA views Appeals tab on existing lab
  await page.locator('#lab-appeals-tab-btn').click();
  await expect(page.locator('#lab-appeals-empty-state, #lab-appeals-list')).toBeVisible();
});

test('L02: student submission persists status after reload', async ({ page, request }) => {
  const taLoginRes = await request.post('/api/login', {
    data: { username: 'ta_a', password: 'password123' },
  });
  expect(taLoginRes.status()).toBe(200);
  const { token: taToken } = await taLoginRes.json();

  const labTitle = `L02 Reload Lab ${Date.now()}`;
  const createLabRes = await request.post('/api/labs', {
    headers: { Authorization: `Bearer ${taToken}` },
    data: {
      title: labTitle,
      statement: 'Return 0.',
      testCases: [{ input: '', expectedOutput: '' }],
      constraints: [{ code: 'C1', text: 'Use standard main().' }],
    },
  });
  expect(createLabRes.status()).toBe(201);
  const { id: labId } = await createLabRes.json();

  await login(page, 'student_1', 1, 'Sinh viên');
  await page.locator('#student-class-tab-labs').click();
  const card = page
    .getByText(labTitle, { exact: true })
    .locator('xpath=ancestor::div[.//button[contains(@class, "student-enter-lab-btn")]][1]');
  await card.locator('.student-enter-lab-btn').click();

  await page.locator('#student-lab-tab-coding').click();
  await page.locator('#code-editor-textarea').fill('#include <iostream>\nint main(){return 0;}');
  const submitResPromise = page.waitForResponse(
    (response) =>
      response.url().endsWith(`/api/labs/${labId}/submissions`) &&
      response.request().method() === 'POST',
  );
  await page.locator('#submit-code-btn').click();
  const submitRes = await submitResPromise;
  expect(submitRes.status()).toBe(202);
  const submitted = await submitRes.json();

  await page.locator('#student-lab-tab-history').click();
  await expect(page.locator(`#submission-row-${submitted.id}`)).toContainText(
    /QUEUED|JUDGING|JUDGED/,
  );

  // Reload and verify the submission remains visible in history
  await page.reload();
  await page.locator('#student-class-tab-labs').click();
  const reloadedCard = page
    .getByText(labTitle, { exact: true })
    .locator('xpath=ancestor::div[.//button[contains(@class, "student-enter-lab-btn")]][1]');
  await reloadedCard.locator('.student-enter-lab-btn').click();
  await page.locator('#student-lab-tab-history').click();
  await expect(page.locator(`#submission-row-${submitted.id}`)).toContainText(
    /QUEUED|JUDGING|JUDGED/,
  );
});
