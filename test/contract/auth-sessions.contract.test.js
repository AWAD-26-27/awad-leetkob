import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../helpers.js';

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
