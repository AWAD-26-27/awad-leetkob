# Load Test Results (80 Concurrent Submissions)

- **Date & Time:** `<YYYY-MM-DD HH:MM UTC+7>`
- **Target URL:** `https://<your-public-domain>`
- **Commit:** `<pa5-commit-hash>`

## Script Output

```json
{
  "acceptedCount": 80,
  "finalJudgeResultCount": 80,
  "failedCount": 0,
  "duplicateCount": 0,
  "p50Ms": 0,
  "p95Ms": 0,
  "queueDrainMs": 0
}
```

## Dashboard Screenshot

_(Attach screenshot taken during the run)_

## Bottleneck Analysis

- **What saturated first:** `<e.g., judge workers / CPU / memory / model rate limit>`
- **What changed because of it:** `<link to commit>`
