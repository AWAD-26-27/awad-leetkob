import { test, expect } from '@playwright/test';

async function login(page, username, classNumber, role = 'Giảng viên') {
  await page.goto('/#/login');
  await page.locator('#login-username').fill(username);
  await page.locator('#login-password').fill('password123');
  await page.locator('#login-submit-btn').click();
  await expect(page.locator('#user-menu-role')).toHaveText(`${role} • Lớp ${classNumber}`);
  await expect(page).toHaveURL(new RegExp(`#/labs/${classNumber}$`));
}

test('the lab form preserves multiline tests and another class sees the server 404', async ({
  page,
  browser,
}) => {
  await login(page, 'ta_a', 1);
  await page.locator('#teacher-lab-back-btn').click();
  await page.locator('.teacher-enter-class-btn').first().click();
  await page.locator('#teacher-class-tab-labs').click();
  await page.locator('#teacher-create-lab-btn').click();
  await page.locator('#create-lab-title-input').fill('Multiline lab');
  await page.locator('#create-lab-statement-input').fill('Sort the input.');
  await page.locator('#test-case-input-0').fill('3\n3 1 2\n');
  await page.locator('#test-case-output-0').fill('1 2 3\n');
  await page.locator('#add-test-case-btn').click();
  await page.locator('#test-case-input-1').fill('1\n42\n');
  await page.locator('#test-case-output-1').fill('42\n');
  await page.locator('#constraint-text-0').fill('Do not call `std::sort`.');
  await page.locator('#add-constraint-btn').click();
  await page.locator('#constraint-text-1').fill('Use merge sort.');
  const creation = page.waitForResponse(
    (response) => response.url().endsWith('/api/labs') && response.request().method() === 'POST',
  );
  await page.locator('#create-lab-submit-btn').click();
  const created = await creation;
  expect(created.status()).toBe(201);
  const { id } = await created.json();
  const payload = created.request().postDataJSON();
  expect(payload.testCases.map(({ input, expectedOutput }) => [input, expectedOutput])).toEqual([
    ['3\n3 1 2\n', '1 2 3\n'],
    ['1\n42\n', '42\n'],
  ]);
  expect(payload.constraints).toHaveLength(2);
  await page.goto(`/#/labs/${id}`);
  await expect(page.getByText(new RegExp(`Mã bài: #${id}(?:\\D|$)`))).toBeVisible();

  const student = await browser.newPage({ baseURL: new URL(page.url()).origin });
  try {
    await login(student, 'student_1', 1, 'Sinh viên');
    await student.locator('#student-class-tab-labs').click();
    const backBtn = student.locator('#student-lab-back-btn');
    if (await backBtn.isVisible().catch(() => false)) {
      await backBtn.click();
    }
    const card = student
      .getByText('Multiline lab', { exact: true })
      .locator('xpath=ancestor::div[.//button[contains(@class, "student-enter-lab-btn")]][1]');
    await card.locator('.student-enter-lab-btn').click();
    await expect(student).toHaveURL(new RegExp(`#/labs/${id}$`));
    await expect(student.locator('#lab-tests-tab-btn')).toHaveCount(0);
    await student.locator('#student-lab-tab-coding').click();
    await student.locator('#code-editor-textarea').fill('int main() {return 0;}');
    await expect(student.locator('#code-editor-draft-status')).toContainText('Tự động lưu nháp');
    const queued = student.waitForResponse(
      (response) =>
        response.url().endsWith(`/api/labs/${id}/submissions`) &&
        response.request().method() === 'POST',
    );
    await student.locator('#submit-code-btn').click();
    const submission = await queued;
    expect(submission.status()).toBe(202);
    const submitted = await submission.json();
    await student.locator('#student-lab-tab-history').click();
    await expect(student.locator(`#submission-row-${submitted.id}`)).toContainText(
      /QUEUED|JUDGING|JUDGED/,
    );
    await student.locator('#student-lab-tab-summaries').click();
    await expect(student.locator('#lab-tests-tab-btn')).toHaveCount(0);
  } finally {
    await student.close();
  }

  const otherClass = await browser.newPage({ baseURL: new URL(page.url()).origin });
  try {
    await login(otherClass, 'ta_b', 2);
    const denied = otherClass.waitForResponse(
      (response) => response.url().endsWith(`/api/labs/${id}`) && response.status() === 404,
    );
    await otherClass.evaluate((labId) => {
      window.location.hash = `#/labs/${labId}`;
    }, id);
    await denied;
    await expect(otherClass.locator('#lab-access-error-callout')).toContainText('404');
    await expect(otherClass.getByRole('button', { name: 'Publish grades' })).toHaveCount(0);
  } finally {
    await otherClass.close();
  }
});
