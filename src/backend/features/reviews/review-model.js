import { createHmac } from 'node:crypto';

export function createReviewModel(db, { seed } = {}) {
  const samplingSeed = db.prepare('SELECT seed FROM review_sampling WHERE id = 1');
  const qQueueVerdicts = db.prepare(`
    SELECT cv.id as verdictId, s.id as submissionId, c.code as constraint_code, cv.verdict,
           cv.evidence_json, cv.source, cv.fallback_reason AS reason, c.deduction,
           cv.review_status as reviewStatus, cv.reviewed_at as reviewedAt,
           u.username as studentUsername, r.username as reviewedBy
    FROM constraint_verdicts cv
    JOIN submissions s ON s.id = cv.submission_id
    JOIN labs l ON l.id = s.lab_id
    JOIN constraints c ON c.id = cv.constraint_id
    LEFT JOIN users u ON u.id = s.student_id
    LEFT JOIN users r ON r.id = cv.reviewed_by
    WHERE s.lab_id = ? AND s.status = 'judged' AND s.judge_verdict = 'Accepted'
      AND (
        l.deadline_at IS NULL
        OR s.id = (
          SELECT s2.id FROM submissions s2
          WHERE s2.lab_id = s.lab_id AND s2.student_id = s.student_id
          ORDER BY s2.created_at DESC, s2.id DESC
          LIMIT 1
        )
      )
    ORDER BY s.id, c.id
  `);

  const qLegacyQueue = db.prepare(`
    SELECT s.id as submissionId, 'C1' as constraint_code, s.verdict, '[]' as evidence_json,
           'hard_rule' as source, 1 as deduction,
           u.username as studentUsername, s.decision,
           CASE WHEN s.decision = 'confirm' THEN 'confirmed'
                WHEN s.decision = 'overturn' THEN 'overturned'
                ELSE 'pending' END as reviewStatus
    FROM submissions s
    LEFT JOIN users u ON u.id = s.student_id
    WHERE s.lab_id = ? AND s.verdict IN ('violation', 'unsure')
    ORDER BY s.id
  `);

  const qFindConstraint = db.prepare(`
    SELECT c.id FROM constraints c
    JOIN submissions s ON s.lab_id = c.lab_id
    WHERE s.id = ? AND c.code = ?
  `);

  const qUpdateVerdict = db.prepare(`
    UPDATE constraint_verdicts
    SET review_status = ?, reviewed_by = ?, reviewed_at = datetime('now')
    WHERE submission_id = ? AND constraint_id = ?
  `);

  const qUpdateLegacySub = db.prepare(`
    UPDATE submissions SET decision = ? WHERE id = ?
  `);

  const qUpdateLegacyVerdicts = db.prepare(`
    UPDATE constraint_verdicts
    SET review_status = ?, reviewed_at = datetime('now')
    WHERE submission_id = ? AND review_status = 'pending'
  `);

  return {
    getQueue(labId) {
      const rows = qQueueVerdicts.all(labId);
      if (rows.length > 0) {
        const key = seed ?? samplingSeed.get().seed;
        const rankedPasses = rows
          .filter((row) => row.verdict === 'pass')
          .map(({ verdictId }) => ({
            verdictId,
            rank: createHmac('sha256', key).update(`${labId}:${verdictId}`).digest(),
          }))
          .sort((a, b) => a.rank.compare(b.rank));
        const sample = new Set(
          rankedPasses.slice(0, Math.ceil(rankedPasses.length / 10)).map((row) => row.verdictId),
        );

        return rows
          .filter((row) => row.verdict !== 'pass' || sample.has(row.verdictId))
          .map((r) => {
            let evidence = [];
            try {
              evidence = JSON.parse(r.evidence_json || '[]');
            } catch {
              evidence = [];
            }
            return {
              id: r.submissionId,
              submissionId: r.submissionId,
              student:
                r.studentUsername || (r.submissionId === 1 ? 'stu1' : `stu${r.submissionId}`),
              constraint: r.constraint_code,
              constraintCode: r.constraint_code,
              verdict: r.verdict,
              decision:
                r.reviewStatus === 'confirmed'
                  ? 'confirm'
                  : r.reviewStatus === 'overturned'
                    ? 'overturn'
                    : null,
              evidence,
              source: r.source,
              ...(r.reason && { reason: r.reason }),
              deduction: r.deduction,
              reviewStatus: r.reviewStatus,
              ...(r.reviewedAt && { reviewedAt: r.reviewedAt }),
              ...(r.reviewedBy && { reviewedBy: r.reviewedBy }),
            };
          });
      }

      // Fallback for legacy queue data
      return qLegacyQueue.all(labId).map((r) => ({
        id: r.submissionId,
        submissionId: r.submissionId,
        student: r.studentUsername || (r.submissionId === 1 ? 'stu1' : `stu${r.submissionId}`),
        constraint: r.constraint_code,
        constraintCode: r.constraint_code,
        verdict: r.verdict,
        decision: r.decision,
        evidence: [],
        source: r.source,
        deduction: r.deduction,
        reviewStatus: r.reviewStatus,
      }));
    },

    findConstraint(submissionId, code) {
      return qFindConstraint.get(submissionId, code);
    },

    reviewConstraint({ submissionId, constraintId, code, decision, reviewerId }) {
      const reviewStatus = decision === 'confirm' ? 'confirmed' : 'overturned';

      if (constraintId) {
        qUpdateVerdict.run(reviewStatus, reviewerId, submissionId, constraintId);
      }
      qUpdateLegacySub.run(decision, submissionId);

      return {
        submissionId,
        constraint: code,
        reviewStatus,
      };
    },

    legacyReview(submissionId, decision) {
      const reviewStatus = decision === 'confirm' ? 'confirmed' : 'overturned';
      qUpdateLegacyVerdicts.run(reviewStatus, submissionId);
      qUpdateLegacySub.run(decision, submissionId);
      return { id: submissionId, decision };
    },
  };
}
