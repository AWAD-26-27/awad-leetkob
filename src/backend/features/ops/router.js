import { createHash, timingSafeEqual } from 'node:crypto';
import { setInterval, clearInterval } from 'node:timers';
import { sample, setupOps, snapshot } from './ops-model.js';
import { dashboard } from './ops-controller.js';
import { observeRequest } from './telemetry.js';

const digest = (value) => createHash('sha256').update(value).digest();

export function createOps(db, server, password) {
  if (!password) return;
  setupOps(db);
  const expected = digest('Basic ' + Buffer.from('grader:' + password).toString('base64'));
  const timer = setInterval(() => {
    try {
      sample(db);
    } catch {
      console.error(
        JSON.stringify({
          time: new Date().toISOString(),
          service: 'web',
          level: 'error',
          name: 'slo-sample-failed',
        }),
      );
    }
  }, 60000);
  timer.unref();
  server.once('close', () => clearInterval(timer));
  return (req, res, url) => {
    if (url.pathname !== '/ops') {
      observeRequest(db, req, res);
      return false;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'none'; style-src 'self' 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'",
    );
    if (!timingSafeEqual(expected, digest(req.headers.authorization ?? ''))) {
      res.writeHead(401, { 'WWW-Authenticate': 'Basic realm="LeeTKOB operations"' });
      res.end();
    } else if (req.method !== 'GET') {
      res.writeHead(405, { Allow: 'GET' });
      res.end();
    } else {
      const id = Number(url.searchParams.get('submissionId'));
      const submissionId = Number.isSafeInteger(id) && id > 0 ? id : null;
      const data = snapshot(db, submissionId);
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(dashboard(data, submissionId));
    }
    return true;
  };
}
