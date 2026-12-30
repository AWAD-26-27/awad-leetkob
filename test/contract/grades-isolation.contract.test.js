import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { startApp } from '../helpers.js';

let app;
beforeEach(async () => {
  app = await startApp(undefined, { reviewSeed: 'pa4-contract-seed' });
});
afterEach(() => app.close());

test('unauthenticated request to class grades returns 401', async () => {
  const res = await app.as(null).get('/api/labs/1/grades');
  assert.equal(res.status, 401);
});

test('other-class TA receives 404 for class grades', async () => {
  const res = await app.as('ta_b').get('/api/labs/1/grades');
  assert.equal(res.status, 404);
});

test('students only see their own row before and after publish while assigned TA sees full class', async () => {
  // Before publish: TA sees full class (> 1 student)
  const taBefore = await app.as('ta_a').get('/api/labs/1/grades');
  assert.equal(taBefore.status, 200);
  assert.ok(taBefore.body.students.length > 1, 'TA must see all students in the class');

  // Before publish: stu1 only sees stu1 with no score/deductions leaked
  const s1Before = await app.as('stu1').get('/api/labs/1/grades');
  assert.equal(s1Before.status, 200);
  assert.equal(s1Before.body.students.length, 1);
  assert.equal(s1Before.body.students[0].username, 'stu1');
  assert.equal(s1Before.body.students[0].score, null);
  assert.equal(s1Before.body.students[0].totalDeductions, 0);
  assert.deepEqual(s1Before.body.students[0].deductions, []);

  // Before publish: stu2 only sees stu2
  const s2Before = await app.as('stu2').get('/api/labs/1/grades');
  assert.equal(s2Before.status, 200);
  assert.equal(s2Before.body.students.length, 1);
  assert.equal(s2Before.body.students[0].username, 'stu2');
  assert.equal(s2Before.body.students[0].score, null);
  assert.equal(s2Before.body.students[0].totalDeductions, 0);
  assert.deepEqual(s2Before.body.students[0].deductions, []);

  // Clear pending review and publish lab 1
  const reviewRes = await app.as('ta_a').post('/api/submissions/1/review', { decision: 'confirm' });
  assert.equal(reviewRes.status, 200);
  const pubRes = await app.as('ta_a').post('/api/labs/1/publish');
  assert.equal(pubRes.status, 200);

  // After publish: stu1 still only sees stu1, now with score visible
  const s1After = await app.as('stu1').get('/api/labs/1/grades');
  assert.equal(s1After.status, 200);
  assert.equal(s1After.body.students.length, 1);
  assert.equal(s1After.body.students[0].username, 'stu1');
  assert.notEqual(s1After.body.students[0].score, null);

  // After publish: stu2 still only sees stu2
  const s2After = await app.as('stu2').get('/api/labs/1/grades');
  assert.equal(s2After.status, 200);
  assert.equal(s2After.body.students.length, 1);
  assert.equal(s2After.body.students[0].username, 'stu2');

  // After publish: TA still sees full class
  const taAfter = await app.as('ta_a').get('/api/labs/1/grades');
  assert.equal(taAfter.status, 200);
  assert.ok(taAfter.body.students.length > 1);
});
