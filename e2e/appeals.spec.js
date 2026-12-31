import { once } from 'node:events';
import { test, expect } from '@playwright/test';
import { createApp } from '../src/backend/app.js';
import { open } from '../src/backend/db.js';

async function apiLogin(request, username, baseUrl = '') {
  const res = await request.post(`${baseUrl}/api/login`, {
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

  // Ensure lab 1 submission #1 is confirmed and published so stu1 has a published deduction
  const reviewRes = await request.post('/api/submissions/1/review', {
    headers: { Authorization: `Bearer ${taToken}` },
    data: { decision: 'confirm' },
  });
  expect([200, 409]).toContain(reviewRes.status());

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
    if (res.request().method() === 'POST' && /\/api\/submissions\/\d+\/appeals$/.test(res.url())) {
      appealStatuses.push(res.status());
    }
  });

  await page.goto('/#/login');
  await page.locator('#login-username').fill('stu1');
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
  await expect.poll(() => appealStatuses.length, { timeout: 5000 }).toBe(1);
  expect(appealPosts).toHaveLength(1);
  expect(appealStatuses).toEqual([201]);

  // Verify status persists after reload
  await page.reload();
  await page.locator('#student-class-tab-labs').click();
  await page.locator('.student-enter-lab-btn').first().click();
  await page.locator('#student-lab-tab-history').click();
  await expect(page.getByText('Phúc khảo: PENDING').first()).toBeVisible();
});

test('L03: typing in either pending TA appeal keeps its reason and submits once', async ({
  page,
  request,
}) => {
  const db = open({ path: ':memory:', seedLegacyLabs: false });
  db.exec(`
    INSERT INTO labs (id, class_id, title, statement_md, created_by, published_at)
    VALUES (1, 1, 'Two appeals', 'Synthetic lab',
      (SELECT id FROM users WHERE username = 'ta_a'), datetime('now'));
    INSERT INTO submissions (id, lab_id, student_id, source_code, status, judge_verdict)
    VALUES (1, 1, (SELECT id FROM users WHERE username = 'student_1'),
      'int main() {}', 'judged', 'Accepted');
    INSERT INTO constraints (id, lab_id, code, text, deduction)
    VALUES (1, 1, 'C1', 'First synthetic rule', 2), (2, 1, 'C2', 'Second synthetic rule', 2);
    INSERT INTO constraint_verdicts
      (id, submission_id, constraint_id, verdict, source, review_status)
    VALUES (1, 1, 1, 'violation', 'hard_rule', 'confirmed'),
           (2, 1, 2, 'violation', 'hard_rule', 'confirmed');
    INSERT INTO appeals (id, submission_id, deduction_id, student_id, reason)
    SELECT verdict.id, verdict.submission_id, verdict.id, submission.student_id,
      'Synthetic appeal ' || verdict.id
    FROM constraint_verdicts AS verdict
    JOIN submissions AS submission ON submission.id = verdict.submission_id;
  `);

  const server = createApp(db, { sessionsOnly: true }).listen(0, '127.0.0.1');
  try {
    await once(server, 'listening');
    const baseUrl = `http://127.0.0.1:${server.address().port}`;
    await page.goto(`${baseUrl}/#/login`);
    await page.locator('#login-username').fill('ta_a');
    await page.locator('#login-password').fill('password123');
    await page.locator('#login-submit-btn').click();
    await expect(page.locator('#user-menu-role')).toBeVisible();

    await page.goto(`${baseUrl}/#/labs/1`);
    const appealsTab = page.getByRole('button', { name: 'Phúc khảo (Appeals)' });
    await appealsTab.click();

    const cases = [
      { id: 1, outcome: 'rejected', button: /Từ chối/, reason: 'Keep the deduction', score: 6 },
      { id: 2, outcome: 'accepted', button: /Chấp nhận/, reason: 'Restore two points', score: 8 },
    ].map((decision) => ({
      ...decision,
      card: page.getByText(new RegExp(`^Phúc khảo #${decision.id} ·`)).locator('xpath=../..'),
    }));
    const reasons = cases.map(({ card }) =>
      card.getByPlaceholder('Nhập lý do chấp nhận hoặc từ chối...'),
    );
    for (const reason of reasons) await expect(reason).toBeEmpty();
    for (const [index, decision] of cases.entries()) {
      await reasons[index].click();
      await reasons[index].pressSequentially(decision.reason, { delay: 25 });
      await expect(reasons[index]).toHaveValue(decision.reason);
      await expect(reasons[index]).toBeFocused();
      await expect(reasons[1 - index]).toHaveValue(index === 0 ? '' : cases[0].reason);
    }

    const posted = [];
    page.on('request', (req) => {
      if (req.method() === 'POST' && /\/api\/appeals\/\d+\/decision$/.test(req.url())) {
        posted.push(req.url());
      }
    });
    for (const [index, { id, outcome, button, reason, score, card }] of cases.entries()) {
      await expect(reasons[index]).toHaveValue(reason);
      await reasons[index].click();
      await expect(reasons[index]).toBeFocused();
      const responsePromise = page.waitForResponse(
        (response) =>
          response.request().method() === 'POST' &&
          response.url() === `${baseUrl}/api/appeals/${id}/decision`,
        { timeout: 5000 },
      );
      await card.getByRole('button', { name: button }).click();
      const response = await responsePromise;
      expect(response.status()).toBe(200);
      expect(response.request().postDataJSON()).toEqual({ outcome, reason });
      expect(await response.json()).toMatchObject({
        status: outcome,
        decisionReason: reason,
        oldScore: 6,
        newScore: score,
      });
      await expect(card.getByText(reason, { exact: false })).toBeVisible();
    }
    expect(posted).toEqual(cases.map(({ id }) => `${baseUrl}/api/appeals/${id}/decision`));

    await page.reload();
    await appealsTab.click();
    for (const { card, reason } of cases) {
      await expect(card.getByText(reason, { exact: false })).toBeVisible();
    }
    const studentToken = await apiLogin(request, 'student_1', baseUrl);
    const submission = await request.get(`${baseUrl}/api/submissions/1`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    expect(submission.status()).toBe(200);
    const { publishedGrade } = await submission.json();
    expect(publishedGrade).toMatchObject({
      score: 8,
      deductions: [
        { appeal: { id: 1, status: 'rejected', decisionReason: cases[0].reason } },
        { appeal: { id: 2, status: 'accepted', decisionReason: cases[1].reason } },
      ],
    });
  } finally {
    await new Promise((resolve) => server.close(resolve));
    db.close();
  }
});
