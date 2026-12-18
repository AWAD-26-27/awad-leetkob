import { sendJson, problem } from '../../middleware/rfc7807.js';
import { isStaff } from '../../middleware/isolation.js';

export function createSubmissionController(submissionModel, labModel) {
  return {
    submit(req, res) {
      const labId = Number(req.params.labId);
      if (!Number.isInteger(labId)) {
        return problem(res, 404, 'not-found', 'No such lab');
      }

      const lab = labModel.getLab(labId);
      if (!lab) {
        return problem(res, 404, 'not-found', 'No such lab');
      }

      const isEnrolled =
        Number(req.user.classId) === Number(lab.classId) ||
        (submissionModel.isStudentEnrolled &&
          submissionModel.isStudentEnrolled(lab.classId, req.user.id));
      if (req.user.role !== 'admin' && !isEnrolled) {
        return problem(res, 404, 'not-found', 'No such lab');
      }

      const nowIso = new Date().toISOString();
      if (lab.deadlineAt && Date.parse(nowIso) >= Date.parse(lab.deadlineAt)) {
        return problem(res, 409, 'deadline-passed', 'Lab deadline has passed', {
          deadlineAt: lab.deadlineAt,
        });
      }

      const code = req.body?.code || req.body?.sourceCode;
      if (!code || typeof code !== 'string' || !code.trim()) {
        return problem(res, 400, 'invalid-body', 'code is required and cannot be empty');
      }

      try {
        const submissionId = submissionModel.createQueuedSubmission({
          labId,
          studentId: req.user.id,
          code,
        });
        if (submissionId === null)
          return problem(res, 409, 'lab-published', 'Lab already published');

        return sendJson(res, 202, {
          id: submissionId,
          status: 'queued',
        });
      } catch (err) {
        console.error(err);
        return problem(res, 500, 'internal', 'Failed to record submission');
      }
    },

    get(req, res) {
      const subId = Number(req.params.submissionId);
      if (!Number.isInteger(subId)) {
        return problem(res, 404, 'not-found', 'No such submission');
      }

      const sub = submissionModel.getSubmission(subId);
      if (!sub) {
        return problem(res, 404, 'not-found', 'No such submission');
      }

      // Cross-class isolation
      const isStudentAllowed =
        req.user.role === 'student' &&
        (Number(req.user.classId) === Number(sub.classId) ||
          (submissionModel.isStudentEnrolled &&
            submissionModel.isStudentEnrolled(sub.classId, req.user.id)));
      if (req.user.role !== 'admin' && !isStaff(req.user, sub.classId) && !isStudentAllowed) {
        return problem(res, 404, 'not-found', 'No such submission');
      }

      // Student privacy: student can only view their own submission
      if (req.user.role === 'student') {
        if (req.user.id !== sub.studentId) {
          return problem(res, 404, 'not-found', 'No such submission');
        }

        // Student sees id, labId, status, judgeVerdict, timestamps, per-test verdicts (no I/O),
        // and publishedGrade only after Publish for the counted submission.
        const payload = {
          id: sub.id,
          labId: sub.labId,
          status: sub.status,
          judgeVerdict: sub.status === 'judged' ? sub.judgeVerdict : null,
          judgeDetail: sub.status === 'judged' ? (sub.judgeDetail ?? null) : null,
          sourceCode: sub.sourceCode ?? null,
          createdAt: sub.createdAt,
          judgedAt: sub.judgedAt ?? null,
          testVerdicts: sub.testVerdicts ?? [],
        };
        if (sub.publishedGrade) {
          payload.publishedGrade = sub.publishedGrade;
        }
        return sendJson(res, 200, payload);
      }

      // Staff of the class or admin gets full operational metadata
      if (isStaff(req.user, sub.classId)) {
        return sendJson(res, 200, {
          id: sub.id,
          labId: sub.labId,
          studentId: sub.studentId,
          status: sub.status,
          judgeVerdict: sub.judgeVerdict,
          judgeDetail: sub.judgeDetail,
          createdAt: sub.createdAt,
          judgedAt: sub.judgedAt,
        });
      }

      return problem(res, 404, 'not-found', 'No such submission');
    },

    list(req, res) {
      const labId = Number(req.params.labId);
      if (!Number.isInteger(labId)) {
        return problem(res, 404, 'not-found', 'No such lab');
      }

      const lab = labModel.getLab(labId);
      const isStudentAllowed =
        req.user.role === 'student' &&
        (Number(req.user.classId) === Number(lab.classId) ||
          (submissionModel.isStudentEnrolled &&
            submissionModel.isStudentEnrolled(lab.classId, req.user.id)));
      if (
        !lab ||
        (req.user.role !== 'admin' && !isStaff(req.user, lab.classId) && !isStudentAllowed)
      ) {
        return problem(res, 404, 'not-found', 'No such lab');
      }

      const items = submissionModel.listSubmissions(labId, req.user);
      return sendJson(res, 200, { items });
    },
  };
}
