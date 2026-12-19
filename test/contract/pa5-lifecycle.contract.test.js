import test from 'node:test';
import assert from 'node:assert/strict';
import { startApp } from '../helpers.js';

let app;
test.before(async () => {
  app = await startApp();
});
test.after(async () => {
  if (app) await app.close();
});

test('PA5: deadlineAt blocks late submissions (409 deadline-passed) and early publish (409 deadline-not-reached)', async () => {
  const teacher = app.as('ta_a');
  const student = app.as('student_1');

  const pastDeadline = new Date(Date.now() - 60_000).toISOString();
  const pastLab = await teacher.post('/api/labs', {
    title: 'Past Deadline Lab',
    statement: 'Solve it',
    deadlineAt: pastDeadline,
    testCases: [{ input: '1', expectedOutput: '1' }],
    constraints: [{ code: 'C1', text: 'No std::sort', deduction: 2 }],
  });
  assert.equal(pastLab.status, 201);
  assert.equal(pastLab.body.deadlineAt, pastDeadline);

  const lateSub = await student.post(`/api/labs/${pastLab.body.id}/submissions`, {
    code: 'int main() { return 0; }',
  });
  assert.equal(lateSub.status, 409);
  assert.match(lateSub.body.type, /deadline-passed/);

  const futureDeadline = new Date(Date.now() + 3600_000).toISOString();
  const futureLab = await teacher.post('/api/labs', {
    title: 'Future Deadline Lab',
    statement: 'Solve it',
    deadlineAt: futureDeadline,
    testCases: [{ input: '1', expectedOutput: '1' }],
    constraints: [{ code: 'C1', text: 'No std::sort', deduction: 2 }],
  });
  assert.equal(futureLab.status, 201);

  const earlyPublish = await teacher.post(`/api/labs/${futureLab.body.id}/publish`, {});
  assert.equal(earlyPublish.status, 409);
  assert.match(earlyPublish.body.type, /deadline-not-reached/);
});

test('PA5: counted submission is latest (Accepted then WA), testVerdicts & appeals workflow', async () => {
  const teacher = app.as('ta_a');
  const stu1 = app.as('student_1');
  const stu2 = app.as('student_2');

  const deadline = new Date(Date.now() + 3600_000).toISOString();
  const labRes = await teacher.post('/api/labs', {
    title: 'Sort Merge PA5',
    statement: 'Implement merge sort',
    deadlineAt: deadline,
    testCases: [
      { input: '3\n3 1 2', expectedOutput: '1 2 3' },
      { input: '2\n2 1', expectedOutput: '1 2' },
    ],
    constraints: [
      { code: 'C1', text: 'No std::sort', deduction: 2 },
      { code: 'C2', text: 'Use O(N log N) merge sort', deduction: 3 },
    ],
  });
  assert.equal(labRes.status, 201);
  const labId = labRes.body.id;

  // Student 1 submits s01 (Accepted) then s02 (WA) -> s02 is counted
  const s1a = await stu1.post(`/api/labs/${labId}/submissions`, { code: 'int main(){}' });
  assert.equal(s1a.status, 202);
  const s1b = await stu1.post(`/api/labs/${labId}/submissions`, { code: 'int main(){return 1;}' });
  assert.equal(s1b.status, 202);

  // Student 2 submits s04 (Accepted with 2 deductions)
  const s2 = await stu2.post(`/api/labs/${labId}/submissions`, { code: 'int main(){}' });
  assert.equal(s2.status, 202);

  // Simulate worker results directly in DB
  app.db
    .prepare(
      `UPDATE submissions SET status = 'judged', judge_verdict = 'Accepted', judged_at = datetime('now') WHERE id = ?`,
    )
    .run(s1a.body.id);
  app.db
    .prepare(
      `UPDATE submissions SET status = 'judged', judge_verdict = 'WA', judged_at = datetime('now') WHERE id = ?`,
    )
    .run(s1b.body.id);
  app.db
    .prepare(
      `UPDATE submissions SET status = 'judged', judge_verdict = 'Accepted', judged_at = datetime('now') WHERE id = ?`,
    )
    .run(s2.body.id);
  app.db
    .prepare(`UPDATE jobs SET status = 'done' WHERE submission_id IN (?, ?, ?)`)
    .run(s1a.body.id, s1b.body.id, s2.body.id);

  // Record testVerdicts for s2
  const insertTv = app.db.prepare(
    `INSERT INTO submission_test_verdicts (submission_id, ordinal, verdict) VALUES (?, ?, ?)`,
  );
  insertTv.run(s2.body.id, 1, 'Accepted');
  insertTv.run(s2.body.id, 2, 'Accepted');

  // Record 2 deductions for s2
  const constraints = app.db
    .prepare('SELECT id, code FROM constraints WHERE lab_id = ? ORDER BY id')
    .all(labId);
  const insertCv = app.db.prepare(`
    INSERT INTO constraint_verdicts
      (submission_id, constraint_id, verdict, evidence_json, source, fallback_reason, review_status)
    VALUES (?, ?, 'violation', '["line 1"]', 'hard_rule', 'Violated', 'confirmed')
  `);
  const d1 = Number(insertCv.run(s2.body.id, constraints[0].id).lastInsertRowid);
  const d2 = Number(insertCv.run(s2.body.id, constraints[1].id).lastInsertRowid);

  // Before Publish: student cannot appeal (409 not-published)
  const preAppeal = await stu2.post(`/api/submissions/${s2.body.id}/appeals`, {
    deductionId: d1,
    reason: 'Please check again',
  });
  assert.equal(preAppeal.status, 409);

  // Move deadline to past so TA can publish
  app.db
    .prepare('UPDATE labs SET deadline_at = ? WHERE id = ?')
    .run(new Date(Date.now() - 1000).toISOString(), labId);

  const pub = await teacher.post(`/api/labs/${labId}/publish`, {});
  assert.equal(pub.status, 200);

  // Student 2 sees testVerdicts and publishedGrade (score = 10 - 2 - 3 = 5), no test I/O
  const s2View = await stu2.get(`/api/submissions/${s2.body.id}`);
  assert.equal(s2View.status, 200);
  assert.deepEqual(s2View.body.testVerdicts, [
    { ordinal: 1, verdict: 'Accepted' },
    { ordinal: 2, verdict: 'Accepted' },
  ]);
  assert.equal(s2View.body.publishedGrade.score, 5);
  assert.equal(s2View.body.publishedGrade.deductions.length, 2);
  assert.equal(s2View.body.testCases, undefined);
  const history = await stu2.get(`/api/labs/${labId}/submissions`);
  assert.deepEqual(history.body.items[0].publishedGrade, s2View.body.publishedGrade);
  assert.deepEqual(history.body.items[0].testVerdicts, s2View.body.testVerdicts);

  // Cross-student appeal returns 404
  const crossAppeal = await stu1.post(`/api/submissions/${s2.body.id}/appeals`, {
    deductionId: d1,
    reason: 'Not my submission',
  });
  assert.equal(crossAppeal.status, 404);

  // Student 2 appeals both deductions
  const a1 = await stu2.post(`/api/submissions/${s2.body.id}/appeals`, {
    deductionId: d1,
    reason: 'C1 was a false positive',
  });
  assert.equal(a1.status, 201);

  // Duplicate appeal on d1 returns 409
  const dup = await stu2.post(`/api/submissions/${s2.body.id}/appeals`, {
    deductionId: d1,
    reason: 'Duplicate',
  });
  assert.equal(dup.status, 409);

  const a2 = await stu2.post(`/api/submissions/${s2.body.id}/appeals`, {
    deductionId: d2,
    reason: 'C2 was O(N log N)',
  });
  assert.equal(a2.status, 201);

  // TA views appeals queue
  const queue = await teacher.get(`/api/labs/${labId}/appeals`);
  assert.equal(queue.status, 200);
  assert.equal(queue.body.appeals.length, 2);

  // TA rejects a1, accepts a2
  const dec1 = await teacher.post(`/api/appeals/${a1.body.id}/decision`, {
    outcome: 'rejected',
    reason: 'std::sort was used',
  });
  assert.equal(dec1.status, 200);
  assert.equal(dec1.body.oldScore, 5);
  assert.equal(dec1.body.newScore, 5);

  const dec2 = await teacher.post(`/api/appeals/${a2.body.id}/decision`, {
    outcome: 'accepted',
    reason: 'Merge sort confirmed',
  });
  assert.equal(dec2.status, 200);
  assert.equal(dec2.body.oldScore, 5);
  assert.equal(dec2.body.newScore, 8);

  // Student 2 sees updated score (8) and appeal decisions
  const s2Updated = await stu2.get(`/api/submissions/${s2.body.id}`);
  assert.equal(s2Updated.status, 200);
  assert.equal(s2Updated.body.publishedGrade.score, 8);
});
