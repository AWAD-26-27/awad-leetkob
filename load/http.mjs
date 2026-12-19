export function baseUrl(input) {
  const url = new URL(input);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (
    (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) ||
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.search ||
    url.hash
  ) {
    throw new Error('BASE_URL must be an HTTPS origin or a loopback HTTP origin');
  }
  return url.origin;
}

export async function request(base, path, { token, payload, timeoutMs = 5000 } = {}) {
  const headers = token ? { authorization: `Bearer ${token}` } : {};
  if (payload !== undefined) headers['content-type'] = 'application/json';
  const response = await fetch(base + path, {
    method: payload === undefined ? 'GET' : 'POST',
    headers,
    body: payload === undefined ? undefined : JSON.stringify(payload),
    signal: AbortSignal.timeout(Math.max(1, Math.ceil(timeoutMs))),
    redirect: 'error',
  });
  const body = await response.json().catch(() => null);
  return { status: response.status, retryAfter: response.headers.get('retry-after'), body };
}

export async function login(base, account, role) {
  const { status, body } = await request(base, '/api/login', { payload: account });
  if (status !== 200 || body?.user?.role !== role || typeof body.token !== 'string') {
    throw new Error(`${role} login did not return an authorized session (HTTP ${status})`);
  }
  return { token: body.token, userId: body.user.id };
}
