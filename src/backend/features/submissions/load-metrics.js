import { enforceStaffOrCrossClass } from '../../middleware/isolation.js';
import { problem, sendJson } from '../../middleware/rfc7807.js';

export function createLoadMetricsHandler(db, labModel) {
  const totals = db.prepare(`
    SELECT count(DISTINCT c.submission_id) AS modelSubmissions,
           count(*) AS modelCalls,
           count(*) FILTER (WHERE c.status = 'error') AS modelErrors,
           count(*) FILTER (WHERE c.status = 'timeout') AS modelTimeouts,
           CASE WHEN count(*) = count(c.cost_usd) THEN coalesce(sum(c.cost_usd), 0) END AS modelCostUsd
    FROM llm_call_logs c JOIN submissions s ON s.id = c.submission_id
    WHERE s.lab_id = ? AND s.id IN (SELECT value FROM json_each(?))
  `);

  return (req, res) => {
    const labId = Number(req.params.labId);
    const lab = Number.isSafeInteger(labId) && labModel.getLab(labId);
    if (!lab) return problem(res, 404, 'not-found', 'No such lab');
    if (!enforceStaffOrCrossClass(req, res, lab.classId)) return;

    const ids = (req.query.submissionIds ?? '').split(',').map(Number);
    if (ids.length > 160 || ids.some((id) => !Number.isSafeInteger(id) || id < 1)) {
      return problem(res, 400, 'invalid-body', 'Provide up to 160 positive submission IDs');
    }

    res.setHeader('Cache-Control', 'no-store');
    return sendJson(res, 200, totals.get(labId, JSON.stringify(ids)));
  };
}
