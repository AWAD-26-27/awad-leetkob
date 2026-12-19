import { createRouter } from '../../lib/router.js';
import { createAuthController } from './auth-controller.js';
import { createRateLimiter } from '../../middleware/rate-limiter.js';

export function createAuthRouter(db, authMiddleware, sessions) {
  const router = createRouter();
  const controller = createAuthController(db, sessions);
  const loginTraffic = createRateLimiter({ max: 100 });
  const loginFailures = createRateLimiter({ max: 10, recordStatus: 401 });

  router.get('/api/me', authMiddleware, controller.me);
  router.post('/api/login', loginTraffic, loginFailures, controller.login);
  router.post('/api/logout', controller.logout);
  router.post('/api/users/change-password', authMiddleware, controller.changePassword);
  router.put('/api/users/profile', authMiddleware, controller.updateProfile);
  router.patch('/api/users/profile', authMiddleware, controller.updateProfile);
  router.get('/api/users', authMiddleware, controller.listUsers);
  router.post('/api/users', authMiddleware, controller.createUser);

  return { router, controller };
}
