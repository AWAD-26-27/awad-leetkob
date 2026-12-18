const REDACT_KEYS = ['apiKey', 'api_key', 'authorization', 'password', 'token', 'secret'];

function redactValue(key, val) {
  if (typeof val === 'string') {
    const apiKey = process.env.API_KEY;
    if (apiKey && val.includes(apiKey)) {
      return val.replaceAll(apiKey, '[REDACTED]');
    }
    if (REDACT_KEYS.some((k) => key.toLowerCase().includes(k.toLowerCase()))) {
      return '[REDACTED]';
    }
  }
  return val;
}

export function sanitizeMeta(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  const out = Array.isArray(obj) ? [] : {};
  for (const [k, v] of Object.entries(obj)) {
    if (v && typeof v === 'object') {
      out[k] = sanitizeMeta(v);
    } else {
      out[k] = redactValue(k, v);
    }
  }
  return out;
}

export function createLogger(service) {
  function emit(level, msg, meta = {}) {
    const entry = {
      level,
      time: new Date().toISOString(),
      service,
      id: meta.id ?? meta.submissionId ?? null,
      traceId: meta.traceId ?? null,
      msg,
      ...sanitizeMeta(meta),
    };
    console.log(JSON.stringify(entry));
  }

  return {
    info: (msg, meta) => emit('info', msg, meta),
    warn: (msg, meta) => emit('warn', msg, meta),
    error: (msg, meta) => emit('error', msg, meta),
  };
}
