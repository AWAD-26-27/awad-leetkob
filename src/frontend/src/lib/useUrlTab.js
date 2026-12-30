import { useState, useCallback } from './react.js';

function readParamFromHash(paramName) {
  if (typeof window === 'undefined') return null;
  const hash = window.location.hash || '';
  const qIndex = hash.indexOf('?');
  if (qIndex === -1) return null;
  const params = new URLSearchParams(hash.slice(qIndex + 1));
  return params.get(paramName);
}

function writeParamToHash(paramName, value) {
  if (typeof window === 'undefined') return;
  const hash = window.location.hash || '#/';
  const qIndex = hash.indexOf('?');
  const base = qIndex === -1 ? hash : hash.slice(0, qIndex);
  const params = new URLSearchParams(qIndex === -1 ? '' : hash.slice(qIndex + 1));
  params.set(paramName, value);
  window.history.replaceState(null, '', `${base}?${params.toString()}`);
}

export function useUrlTab(paramName, defaultTab, allowedTabs = null) {
  const [tab, setTabState] = useState(() => {
    const raw = readParamFromHash(paramName);
    if (!raw) return defaultTab;
    if (Array.isArray(allowedTabs) && !allowedTabs.includes(raw)) return defaultTab;
    return raw;
  });

  const setTab = useCallback(
    (next) => {
      setTabState((prev) => {
        const value = typeof next === 'function' ? next(prev) : next;
        writeParamToHash(paramName, value);
        return value;
      });
    },
    [paramName],
  );

  return [tab, setTab];
}
