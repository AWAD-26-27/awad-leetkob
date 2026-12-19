import { api } from '../../../lib/apiClient.js';

export function submitAppeal(submissionId, { deductionId, reason }) {
  return api.post(`/api/submissions/${submissionId}/appeals`, { deductionId, reason });
}

export function getLabAppeals(labId) {
  return api.get(`/api/labs/${labId}/appeals`);
}

export function decideAppeal(appealId, { outcome, reason }) {
  return api.post(`/api/appeals/${appealId}/decision`, { outcome, reason });
}
