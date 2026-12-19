import { useState, useEffect, useRef } from '../../../lib/react.js';
import { getSubmissionStatus } from '../api/submissionsApi.js';
import { POLL_INTERVAL_MS } from '../../../config/constants.js';

export function useAutoPollSubmission(initialSubmissionId, onStatusChange) {
  const [submissionId, setSubmissionId] = useState(initialSubmissionId);
  const [submission, setSubmission] = useState(null);
  const [isPolling, setIsPolling] = useState(false);
  const [pollError, setPollError] = useState(null);
  const timerRef = useRef(null);

  const startPolling = (subId) => {
    setSubmissionId(subId);
  };

  useEffect(() => {
    if (!submissionId) {
      setSubmission(null);
      setIsPolling(false);
      return;
    }

    let active = true;

    async function poll() {
      try {
        const data = await getSubmissionStatus(submissionId);
        if (!active) return;
        setSubmission(data);
        setPollError(null);
        if (onStatusChange) onStatusChange(data);

        // If judged, terminate polling immediately
        if (data.status === 'judged') {
          setIsPolling(false);
          return;
        }

        // Otherwise keep polling every POLL_INTERVAL_MS
        setIsPolling(true);
        timerRef.current = setTimeout(poll, POLL_INTERVAL_MS);
      } catch (err) {
        if (!active) return;
        setPollError(err.message || 'Polling error');
        setIsPolling(true);
        timerRef.current = setTimeout(poll, POLL_INTERVAL_MS);
      }
    }

    poll();

    return () => {
      active = false;
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [submissionId]);

  return {
    submission,
    isPolling,
    pollError,
    startPolling,
  };
}
