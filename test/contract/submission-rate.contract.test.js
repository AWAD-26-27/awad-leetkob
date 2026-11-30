import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../helpers.js';

test('ordinary submissions enter the queue and both routes share only the caller’s bound', async () => {
  const app = await startApp();
  try {
    async function submit(user, alias) {
      const response = await fetch(
        `${app.base}${alias ? '/api/submissions' : '/api/labs/1/submissions'}`,
        {
          method: 'POST',
          headers: {
            authorization: `Bearer tok-student-${user}`,
            'content-type': 'application/json',
            'x-test-rate-limit': '1',
          },
          body: JSON.stringify({ labId: 1, code: 'int main() {}' }),
        },
      );
      return { status: response.status, retry: response.headers.get('retry-after') };
    }
    for (let index = 0; index < 60; index++) {
      assert.equal((await submit(1, index % 2)).status, 202);
    }
    for (const alias of [false, true]) {
      const result = await submit(1, alias);
      assert.equal(result.status, 429);
      assert.ok(Number(result.retry) > 0);
    }
    assert.equal((await submit(2, true)).status, 202);
  } finally {
    await app.close();
  }
});
