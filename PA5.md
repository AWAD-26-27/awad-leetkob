# PA#5 — Final Build, Running and Observed

## 1. Public Deployment & Version

- **Public URL:** `https://<your-public-domain>`
- **Version Endpoint:** `https://<your-public-domain>/api/health` (exposes `pa5` commit hash)
- **Deploy Steps:** See [SETUP.md](SETUP.md#5-deployed--production-setup-pa5)
- **Environment Config:** `.env` on the host (never committed; see `.env.example` for keys)
- **Rollback Steps:** Check out previous tag/release, restart `server.js` and `worker.js`, and verify `/api/health`.

## 2. Walkthrough & FAQ Citations

- **Walkthrough Recording (<= 10 min, recorded on `pa5`):** `<link-to-recording>`
- **FAQ Entries Relied Upon:**
  - `FAQ-02` (deadline & late submission handling)
  - `FAQ-08` (latest valid submission counted)
  - `FAQ-12`, `FAQ-13`, `FAQ-14` (appeals per deduction, 7-day window, TA decision history)

## 3. Observability (Logs, Metrics, Traces)

- **Dashboard / Logs / Traces Link:** `<link-to-observability-dashboard>` (read-only credentials in `ACCESS.md`)
- **SLO:** 95% of submissions receive a final judge result within 60 seconds.
- **Alert:** `<alert-name>` (configured and verified fired at least once).

## 4. Load Test (80 Submissions at Once)

- **Container Run Command:**
  ```sh
  docker build -t leetkob-load ./load
  docker run --rm --network host \
    -e BASE_URL="https://<your-public-domain>" \
    -e LAB_ID="1" \
    -e LOAD_USER_PREFIX="student_" \
    -e LOAD_PASSWORD="<password>" \
    leetkob-load
  ```
- **Results:** See [load/RESULT.md](load/RESULT.md)

## 5. Incident Post-Mortem

- [2026-12-18 Incident Post-Mortem](docs/postmortem/2026-12-18-incident-template.md)
