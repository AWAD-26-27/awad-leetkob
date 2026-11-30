import { createHash, randomBytes } from 'node:crypto';

const LIFETIME_MS = 12 * 60 * 60 * 1000;
const digest = (token) => createHash('sha256').update(token).digest('hex');

export function createSessions(db) {
  const insert = db.prepare(
    'INSERT INTO auth_sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)',
  );
  const valid = db.prepare(
    'SELECT user_id AS userId FROM auth_sessions WHERE token_hash = ? AND expires_at > ?',
  );
  const cleanup = db.prepare('DELETE FROM auth_sessions WHERE expires_at <= ?');
  const remove = db.prepare('DELETE FROM auth_sessions WHERE token_hash = ?');

  return {
    issue(userId) {
      const now = Date.now();
      const token = `lk_${randomBytes(32).toString('base64url')}`;
      cleanup.run(now);
      insert.run(digest(token), userId, now + LIFETIME_MS);
      return token;
    },
    userId(token) {
      return token.startsWith('lk_') ? valid.get(digest(token), Date.now())?.userId : undefined;
    },
    revoke(token) {
      if (token?.startsWith('lk_')) remove.run(digest(token));
    },
  };
}
