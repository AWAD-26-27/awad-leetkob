import { createRouter } from '../../lib/router.js';
import { createAppealModel } from './appeal-model.js';
import { createAppealController } from './appeal-controller.js';

export function createAppealRouter(db, labModel, authMiddleware) {
  const router = createRouter();
  const appealModel = createAppealModel(db);
  const controller = createAppealController(appealModel, labModel);

  router.post('/api/submissions/:submissionId/appeals', authMiddleware, controller.create);
  router.get('/api/labs/:labId/appeals', authMiddleware, controller.listByLab);
  router.post('/api/appeals/:appealId/decision', authMiddleware, controller.decide);

  return { router, appealModel, controller };
}
