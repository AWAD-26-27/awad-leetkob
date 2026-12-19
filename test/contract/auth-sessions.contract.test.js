import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../helpers.js';
import { resetRateLimits } from '../../src/backend/middleware/rate-limiter.js';

test('deployed demo accounts can log in with expiring and revocable sessions', async () => {
  const app = await startApp(undefined, { sessionsOnly: true });
  try {
    const guest = app.as(null);
    assert.equal((await app.as('admin').get('/api/me')).status, 401);
    const logIn = async (username) => {
      const res = await guest.post('/api/login', { username, password: 'password123' });
      assert.equal(res.status, 200);
      const { token } = res.body;
      assert.match(token, /^lk_[A-Za-z0-9_-]{43}$/);
      assert.equal((await app.as({ token }).get('/api/me')).body.username, username);
      return token;
    };
    for (const username of ['admin', 'ta_a', 'ta_b', 'student_1', 'student_2']) {
      await logIn(username);
    }

    const first = await logIn('admin');
    const second = await logIn('admin');
    assert.notEqual(first, second);
    assert.equal((await app.as({ token: first }).post('/api/logout')).status, 200);
    assert.equal((await app.as({ token: first }).get('/api/me')).status, 401);
    assert.equal((await app.as({ token: second }).get('/api/me')).status, 200);

    const stored = app.db.prepare('SELECT token_hash FROM auth_sessions').all();
    assert.ok(stored.every(({ token_hash }) => /^[0-9a-f]{64}$/.test(token_hash)));
    app.db.exec('UPDATE auth_sessions SET expires_at = 0');
    assert.equal((await app.as({ token: second }).get('/api/me')).status, 401);
  } finally {
    await app.close();
  }
});

test('one address can create 80 sessions and the 100-request traffic ceiling still applies', async () => {
  resetRateLimits();
  const app = await startApp(undefined, { sessionsOnly: true });
  try {
    const create = app.db.prepare(`
      INSERT INTO users (username, name, password_hash, role, class_id)
      SELECT ?, name, password_hash, 'student', class_id FROM users WHERE username = 'student_1'
    `);
    for (let i = 1; i <= 100; i++) create.run(`fixture_${i}`);
    const login = (i) =>
      fetch(`${app.base}/api/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-test-rate-limit': '1' },
        body: JSON.stringify({ username: `fixture_${i}`, password: 'password123' }),
      });
    for (let offset = 0; offset < 100; offset += 10) {
      const statuses = await Promise.all(
        Array.from({ length: 10 }, async (_, i) => {
          const response = await login(offset + i + 1);
          await response.arrayBuffer();
          return response.status;
        }),
      );
      assert.ok(statuses.every((status) => status === 200));
    }
    const capped = await login(100);
    assert.equal(capped.status, 429);
    assert.ok(Number(capped.headers.get('retry-after')) > 0);
    await capped.arrayBuffer();
  } finally {
    await app.close();
    resetRateLimits();
  }
});

test('the eleventh failed login attempt is rate limited', async () => {
  resetRateLimits();
  const app = await startApp(undefined, { sessionsOnly: true });
  try {
    for (let i = 0; i <= 10; i++) {
      const response = await fetch(`${app.base}/api/login`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-test-rate-limit': '1' },
        body: JSON.stringify({ username: 'student_1', password: 'incorrect' }),
      });
      assert.equal(response.status, i === 10 ? 429 : 401);
      await response.arrayBuffer();
    }
  } finally {
    await app.close();
    resetRateLimits();
  }
});
