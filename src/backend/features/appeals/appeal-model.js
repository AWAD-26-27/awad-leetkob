import { markFor } from '../../../grades.js';

export function createAppealModel(db) {
  const qSubmissionWithLab = db.prepare(`
    SELECT s.id, s.lab_id as labId, s.student_id as studentId, s.judge_verdict as judgeVerdict,
           l.class_id as classId, l.published_at as publishedAt
    FROM submissions s
    JOIN labs l ON l.id = s.lab_id
    WHERE s.id = ?
  `);

  const qCountedSubId = db.prepare(`
    SELECT id FROM submissions
    WHERE lab_id = ? AND student_id = ?
    ORDER BY created_at DESC, id DESC
    LIMIT 1
  `);

  const qDeductionById = db.prepare(`
    SELECT cv.id, cv.submission_id as submissionId, cv.verdict, cv.review_status as reviewStatus,
           c.code as constraintCode, c.text as constraintText, c.deduction
    FROM constraint_verdicts cv
    JOIN constraints c ON c.id = cv.constraint_id
    WHERE cv.id = ?
  `);

  const qExistingAppeal = db.prepare(`
    SELECT id FROM appeals WHERE deduction_id = ?
  `);

  const qInsertAppeal = db.prepare(`
    INSERT INTO appeals (submission_id, deduction_id, student_id, reason, status)
    VALUES (?, ?, ?, ?, 'pending')
  `);

  const qAppealById = db.prepare(`
    SELECT a.id, a.submission_id as submissionId, a.deduction_id as deductionId,
           a.student_id as studentId, a.reason, a.status,
           a.decision_reason as decisionReason, a.decided_by as decidedBy,
           a.decided_at as decidedAt, a.old_score as oldScore, a.new_score as newScore,
           a.created_at as createdAt, s.lab_id as labId, s.judge_verdict as judgeVerdict,
           l.class_id as classId
    FROM appeals a
    JOIN submissions s ON s.id = a.submission_id
    JOIN labs l ON l.id = s.lab_id
    WHERE a.id = ?
  `);

  const qAppealsByLab = db.prepare(`
    SELECT a.id, a.submission_id as submissionId, a.deduction_id as deductionId,
           a.student_id as studentId, u.username as studentUsername, u.name as studentName,
           c.code as constraintCode, c.text as constraintText, c.deduction,
           a.reason, a.status, a.decision_reason as decisionReason,
           a.decided_by as decidedBy, a.decided_at as decidedAt,
           a.old_score as oldScore, a.new_score as newScore, a.created_at as createdAt
    FROM appeals a
    JOIN submissions s ON s.id = a.submission_id
    JOIN users u ON u.id = a.student_id
    JOIN constraint_verdicts cv ON cv.id = a.deduction_id
    JOIN constraints c ON c.id = cv.constraint_id
    WHERE s.lab_id = ?
    ORDER BY a.id DESC
  `);

  const qVerdictsForSub = db.prepare(`
    SELECT cv.id, cv.verdict, cv.review_status as reviewStatus, c.deduction
    FROM constraint_verdicts cv
    JOIN constraints c ON c.id = cv.constraint_id
    WHERE cv.submission_id = ?
  `);

  const qOverturnDeduction = db.prepare(`
    UPDATE constraint_verdicts
    SET review_status = 'overturned', reviewed_by = ?, reviewed_at = ?
    WHERE id = ?
  `);

  const qUpdateAppealDecision = db.prepare(`
    UPDATE appeals
    SET status = ?, decision_reason = ?, decided_by = ?, decided_at = ?,
        old_score = ?, new_score = ?
    WHERE id = ?
  `);

  function computeScore(submissionId, judgeVerdict) {
    if (judgeVerdict !== 'Accepted') return 0;
    const rows = qVerdictsForSub.all(submissionId);
    return markFor(
      rows.map((r) => ({
        verdict: r.verdict,
        deduction: Number(r.deduction),
        decision: r.reviewStatus === 'overturned' ? 'overturn' : 'confirm',
      })),
    );
  }

  return {
    getSubmissionWithLab(subId) {
      return qSubmissionWithLab.get(subId);
    },

    isCountedSubmission(labId, studentId, subId) {
      const row = qCountedSubId.get(labId, studentId);
      return Boolean(row && row.id === subId);
    },

    getDeduction(deductionId) {
      return qDeductionById.get(deductionId);
    },

    hasAppealForDeduction(deductionId) {
      return Boolean(qExistingAppeal.get(deductionId));
    },

    createAppeal({ submissionId, deductionId, studentId, reason }) {
      const res = qInsertAppeal.run(submissionId, deductionId, studentId, reason);
      return qAppealById.get(Number(res.lastInsertRowid));
    },

    listAppealsByLab(labId) {
      return qAppealsByLab.all(labId);
    },

    getAppeal(appealId) {
      return qAppealById.get(appealId);
    },

    decideAppeal({ appealId, outcome, reason, decidedBy }) {
      const nowIso = new Date().toISOString();
      db.exec('BEGIN IMMEDIATE');
      try {
        const appeal = qAppealById.get(appealId);
        if (!appeal) {
          db.exec('ROLLBACK');
          return { error: 'not-found' };
        }
        if (appeal.status !== 'pending') {
          db.exec('ROLLBACK');
          return { error: 'already-decided' };
        }

        const oldScore = computeScore(appeal.submissionId, appeal.judgeVerdict);
        if (outcome === 'accepted') {
          qOverturnDeduction.run(decidedBy, nowIso, appeal.deductionId);
        }
        const newScore = computeScore(appeal.submissionId, appeal.judgeVerdict);

        qUpdateAppealDecision.run(
          outcome,
          reason,
          decidedBy,
          nowIso,
          oldScore,
          newScore,
          appealId,
        );
        db.exec('COMMIT');
        return { appeal: qAppealById.get(appealId) };
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }
    },
  };
}
