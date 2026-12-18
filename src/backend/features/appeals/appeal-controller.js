import { sendJson, problem } from '../../middleware/rfc7807.js';
import { isStaff } from '../../middleware/isolation.js';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export function createAppealController(appealModel, labModel) {
  return {
    create(req, res) {
      if (req.user.role !== 'student') {
        return problem(res, 403, 'forbidden', 'Only students may submit appeals');
      }

      const subId = Number(req.params.submissionId);
      if (!Number.isInteger(subId)) {
        return problem(res, 404, 'not-found', 'No such submission');
      }

      const sub = appealModel.getSubmissionWithLab(subId);
      if (!sub || sub.studentId !== req.user.id) {
        return problem(res, 404, 'not-found', 'No such submission');
      }

      if (!sub.publishedAt) {
        return problem(res, 409, 'not-published', 'Cannot appeal before grades are published');
      }

      const publishedMs = Date.parse(sub.publishedAt);
      if (Date.now() - publishedMs > SEVEN_DAYS_MS) {
        return problem(res, 409, 'appeal-window-closed', 'Appeal window (7 days) has closed');
      }

      if (!appealModel.isCountedSubmission(sub.labId, req.user.id, sub.id)) {
        return problem(
          res,
          409,
          'not-counted-submission',
          'Only the counted submission may be appealed',
        );
      }

      const { deductionId, reason } = req.body || {};
      const parsedDeductionId = Number(deductionId);
      if (!Number.isInteger(parsedDeductionId)) {
        return problem(res, 400, 'invalid-body', 'deductionId must be an integer');
      }
      if (!reason || typeof reason !== 'string' || !reason.trim()) {
        return problem(res, 400, 'invalid-body', 'reason is required and cannot be empty');
      }

      const deduction = appealModel.getDeduction(parsedDeductionId);
      if (!deduction || deduction.submissionId !== sub.id) {
        return problem(res, 404, 'not-found', 'No such deduction for this submission');
      }
      if (deduction.verdict !== 'violation' && deduction.verdict !== 'unsure') {
        return problem(res, 409, 'not-a-deduction', 'Only deductions can be appealed');
      }
      if (deduction.reviewStatus === 'overturned') {
        return problem(res, 409, 'already-overturned', 'Deduction is already overturned');
      }
      if (appealModel.hasAppealForDeduction(parsedDeductionId)) {
        return problem(res, 409, 'duplicate-appeal', 'An appeal already exists for this deduction');
      }

      const created = appealModel.createAppeal({
        submissionId: sub.id,
        deductionId: parsedDeductionId,
        studentId: req.user.id,
        reason: reason.trim(),
      });
      return sendJson(res, 201, created);
    },

    listByLab(req, res) {
      const labId = Number(req.params.labId);
      if (!Number.isInteger(labId)) {
        return problem(res, 404, 'not-found', 'No such lab');
      }

      const lab = labModel.getLab(labId);
      if (!lab) {
        return problem(res, 404, 'not-found', 'No such lab');
      }

      if (!isStaff(req.user, lab.classId)) {
        if (req.user.role === 'student' && Number(req.user.classId) === Number(lab.classId)) {
          return problem(res, 403, 'forbidden', 'Only staff may view lab appeals');
        }
        return problem(res, 404, 'not-found', 'No such lab');
      }

      return sendJson(res, 200, { appeals: appealModel.listAppealsByLab(labId) });
    },

    decide(req, res) {
      const appealId = Number(req.params.appealId);
      if (!Number.isInteger(appealId)) {
        return problem(res, 404, 'not-found', 'No such appeal');
      }

      const existing = appealModel.getAppeal(appealId);
      if (!existing) {
        return problem(res, 404, 'not-found', 'No such appeal');
      }

      if (!isStaff(req.user, existing.classId)) {
        if (req.user.role === 'student' && Number(req.user.classId) === Number(existing.classId)) {
          return problem(res, 403, 'forbidden', 'Only staff may decide appeals');
        }
        return problem(res, 404, 'not-found', 'No such appeal');
      }

      const { outcome, reason } = req.body || {};
      if (outcome !== 'accepted' && outcome !== 'rejected') {
        return problem(res, 400, 'invalid-body', "outcome must be 'accepted' or 'rejected'");
      }
      if (!reason || typeof reason !== 'string' || !reason.trim()) {
        return problem(res, 400, 'invalid-body', 'reason is required and cannot be empty');
      }

      const result = appealModel.decideAppeal({
        appealId,
        outcome,
        reason: reason.trim(),
        decidedBy: req.user.id,
      });

      if (result.error === 'not-found') {
        return problem(res, 404, 'not-found', 'No such appeal');
      }
      if (result.error === 'already-decided') {
        return problem(res, 409, 'already-decided', 'Appeal has already been decided');
      }

      return sendJson(res, 200, result.appeal);
    },
  };
}
