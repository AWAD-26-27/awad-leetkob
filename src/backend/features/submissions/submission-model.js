import { createSubmissionTransaction } from '../../db.js';
import { markFor } from '../../../grades.js';

export function createSubmissionModel(db) {
  const qSubById = db.prepare(`
    SELECT s.id, s.lab_id as labId, s.student_id as studentId, s.source_code as sourceCode,
           s.status, s.judge_verdict as judgeVerdict, s.judge_detail as judgeDetail,
           s.created_at as createdAt, s.judged_at as judgedAt,
           l.class_id as classId, l.published_at as publishedAt
    FROM submissions s
    JOIN labs l ON l.id = s.lab_id
    WHERE s.id = ?
  `);

  const qTestVerdicts = db.prepare(`
    SELECT ordinal, verdict
    FROM submission_test_verdicts
    WHERE submission_id = ?
    ORDER BY ordinal ASC
  `);

  const qCountedSubId = db.prepare(`
    SELECT id FROM submissions
    WHERE lab_id = ? AND student_id = ?
    ORDER BY created_at DESC, id DESC
    LIMIT 1
  `);

  const qDeductions = db.prepare(`
    SELECT cv.id as deductionId, c.code as constraintCode, c.text as constraintText,
           c.deduction, cv.verdict, cv.evidence_json as evidenceJson,
           cv.source, cv.fallback_reason as fallbackReason, cv.review_status as reviewStatus,
           a.id as appealId, a.status as appealStatus, a.reason as appealReason,
           a.decision_reason as appealDecisionReason, a.decided_at as appealDecidedAt,
           a.old_score as appealOldScore, a.new_score as appealNewScore
    FROM constraint_verdicts cv
    JOIN constraints c ON c.id = cv.constraint_id
    LEFT JOIN appeals a ON a.deduction_id = cv.id
    WHERE cv.submission_id = ?
    ORDER BY cv.id ASC
  `);

  const qListForStaff = db.prepare(`
    SELECT s.id, s.lab_id as labId, s.student_id as studentId, u.name as studentName,
           u.username as studentUsername, s.status, s.judge_verdict as judgeVerdict,
           s.source_code as sourceCode,
           s.created_at as createdAt, s.judged_at as judgedAt
    FROM submissions s
    LEFT JOIN users u ON u.id = s.student_id
    WHERE s.lab_id = ?
    ORDER BY s.id DESC
  `);

  const qListForStudent = db.prepare(`
    SELECT s.id, s.lab_id as labId, s.status, s.judge_verdict as judgeVerdict,
           s.judge_detail as judgeDetail, s.source_code as sourceCode,
           s.created_at as createdAt, s.judged_at as judgedAt
    FROM submissions s
    WHERE s.lab_id = ? AND s.student_id = ?
    ORDER BY s.id DESC
  `);

  return {
    isStudentEnrolled(classId, studentId) {
      const row = db
        .prepare(
          `
        SELECT 1 FROM enrollments WHERE class_id = ? AND user_id = ?
        UNION
        SELECT 1 FROM users WHERE id = ? AND class_id = ? AND role = 'student'
      `,
        )
        .get(classId, studentId, studentId, classId);
      return Boolean(row);
    },

    createQueuedSubmission({ labId, studentId, code, trace, receivedAt }) {
      return createSubmissionTransaction(db, { labId, studentId, code, trace, receivedAt });
    },

    getSubmission(subId) {
      const sub = qSubById.get(subId);
      if (!sub) return null;
      const testVerdicts = qTestVerdicts.all(subId);
      let publishedGrade = null;
      if (sub.publishedAt) {
        const counted = qCountedSubId.get(sub.labId, sub.studentId);
        if (counted && counted.id === sub.id) {
          const rows = qDeductions.all(sub.id);
          const score =
            sub.judgeVerdict === 'Accepted'
              ? markFor(
                  rows.map((r) => ({
                    verdict: r.verdict,
                    deduction: Number(r.deduction),
                    decision: r.reviewStatus === 'overturned' ? 'overturn' : 'confirm',
                  })),
                )
              : 0;
          const deductions = rows
            .filter(
              (r) => r.verdict === 'violation' && (r.reviewStatus !== 'overturned' || r.appealId),
            )
            .map((r) => ({
              deductionId: r.deductionId,
              constraintCode: r.constraintCode,
              constraintText: r.constraintText,
              deduction: Number(r.deduction),
              overturned: r.reviewStatus === 'overturned',
              evidence: JSON.parse(r.evidenceJson || '[]'),
              reason: r.fallbackReason || r.constraintText,
              appeal: r.appealId
                ? {
                    id: r.appealId,
                    status: r.appealStatus,
                    reason: r.appealReason,
                    decisionReason: r.appealDecisionReason,
                    decidedAt: r.appealDecidedAt,
                    oldScore: r.appealOldScore,
                    newScore: r.appealNewScore,
                  }
                : null,
            }));
          publishedGrade = { score, deductions };
        }
      }
      return { ...sub, testVerdicts, publishedGrade };
    },

    listSubmissions(labId, user) {
      if (user.role === 'admin' || user.role === 'ta') {
        return qListForStaff.all(labId);
      }
      return qListForStudent.all(labId, user.id).map((sub) => {
        const { testVerdicts, publishedGrade } = this.getSubmission(sub.id);
        return { ...sub, testVerdicts, ...(publishedGrade && { publishedGrade }) };
      });
    },
  };
}
