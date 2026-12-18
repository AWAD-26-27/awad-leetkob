# LeeTKOB Setup Guide (Local & Deployed)

## 1. Prerequisites

- **Node.js** `>= 22.13` and **npm**
- **Docker** (Docker Desktop on Windows/macOS, or Docker Engine on Linux) for C++ sandbox execution

---

## 2. Install Dependencies & Build Sandbox

From `awad-leetkob/`:

```sh
npm ci
docker build -f sandbox/Dockerfile -t leetkob-cpp-sandbox:latest sandbox
```

> [!IMPORTANT]
> Always build `leetkob-cpp-sandbox:latest` from `sandbox/Dockerfile` (not `checker.Dockerfile`).

---

## 3. Environment Configuration (`.env`)

Copy `.env.example` to `.env` and fill in your values:

| Variable                  | Description                                           | Default when unset                              |
| :------------------------ | :---------------------------------------------------- | :---------------------------------------------- |
| `DB_PATH`                 | Shared SQLite database file (required for worker)     | Server: `:memory:`, Worker: `./data/leetkob.db` |
| `PORT`                    | Web server port                                       | `3007` (`PORT=` requests random port `0`)       |
| `HOST`                    | Web server bind address                               | `127.0.0.1`                                     |
| `API_KEY`                 | LLM API key for semantic constraint checking          | Skips LLM calls                                 |
| `BASE_URL`                | OpenAI-compatible base URL (or empty for Gemini)      | Gemini endpoint                                 |
| `API_MODEL`               | Model ID (e.g. `Qwen-27B` or `gemini-3.5-flash-lite`) | None                                            |
| `MAX_MODEL_CALLS_PER_LAB` | Max LLM calls allowed per lab                         | `0` (disabled)                                  |
| `CHROME_PATH`             | Custom Chromium path for Playwright E2E tests         | Playwright's Chromium                           |

Both `npm start` and `npm run worker` automatically load `.env` via `node --env-file=.env`.

---

## 4. Database Setup

LeeTKOB uses **SQLite** (via Node's built-in `node:sqlite`) with WAL mode enabled.

1. Set `DB_PATH=./data/leetkob.db` in `.env` so both `server.js` and `worker.js` share the same database file.
2. On startup, `src/backend/db.js` automatically creates the database file, applies the schema/migrations, and seeds default accounts (`admin`, `ta_a`, `student_1`) if empty.
3. To reset the local database, stop both `server.js` and `worker.js`, delete `data/leetkob.db*`, and restart `npm start`.

---

## 5. Local Setup & Testing

### Run the App Locally

Start the web server and background worker in **two separate terminals**:

1. **Terminal 1 (Web Server — Backend + Frontend):**
   ```sh
   npm start
   ```
2. **Terminal 2 (Background Worker — C++ Sandbox + Checker):**
   ```sh
   npm run worker
   ```

Open [http://localhost:3007](http://localhost:3007):

- **Admin:** `admin` / `password123`
- **Teacher:** `ta_a` / `password123`
- **Student:** `student_1` / `password123`

### Run Automated Tests

```sh
npm test          # Unit tests (83 tests)
npm run contract  # Contract tests
npm run check     # Lint + format + unit + contract
npm run e2e       # Playwright browser E2E tests (run `npx playwright install chromium` once first)
```

---

## 6. Deployed / Production Setup (PA#5)

1. **Public HTTPS Host:** Deploy behind a TLS-terminating reverse proxy (e.g., Nginx, Caddy, or platform TLS) answering over **HTTPS**, configured to tolerate up to 60s cold starts. Keep the deployment running the `pa5` tagged commit throughout the Dec 24–30 marking window.
2. **Version Exposure:** Expose the `pa5` commit hash on a version endpoint (e.g., `GET /api/health` or `GET /api/version`) or in the page footer so the running release is verifiable.
3. **Persistent Database:** Set `DB_PATH` to a persistent volume path (e.g., `/data/leetkob.db`) accessible by both `server.js` and `worker.js`.
4. **Two Managed Processes:** Run `node --env-file=.env src/server.js` and `node --env-file=.env src/worker.js` as separate managed services (e.g., `systemd`, PM2, or separate containers sharing the DB volume).
5. **Docker Access:** Ensure the `worker.js` process has access to the Docker daemon and the `leetkob-cpp-sandbox:latest` image.
6. **Production Auth & Bind Address:** Set `AUTH_SESSIONS_ONLY=1` (disabling demo tokens), `HOST=0.0.0.0`, and `PORT=3007` (or your platform's assigned port).
7. **Rollback Procedure:**
   - Check out the previous release tag/commit (`git checkout <previous-tag>`) or select the previous image/release in your host dashboard.
   - Restart both `server.js` and `worker.js` services and verify the version endpoint reflects the rolled-back commit.
8. **Post-Deploy Verification:**
   - Confirm HTTPS URL and version endpoint return the expected `pa5` commit hash.
   - Verify all accounts in `ACCESS.md` (admin, TA, students, read-only observability) can sign in and perform their roles.

---

## 7. PA#5 Observability, Load Test & Submission Checklist

1. **Observability (`Criterion 3`):**
   - Pipe `server.js` and `worker.js` stdout JSON logs (`level`, `time`, `service`, `id`, `traceId`) to your log viewer.
   - Point your dashboard at `GET /api/metrics` and configure an alert (e.g., `oldestJobAgeSec > 60` or `httpErrorsTotal > 0`); trigger it once to verify.
   - Add read-only observability credentials to `ACCESS.md` (gitignored) and links/SLO to `PA5.md`.
2. **Load Test (`Criterion 4`):**
   ```sh
   docker build -t leetkob-load ./load
   docker run --rm --network host \
     -e BASE_URL="https://<your-public-domain>" \
     -e LAB_ID="1" \
     -e LOAD_USER_PREFIX="student_" \
     -e LOAD_PASSWORD="<password>" \
     leetkob-load
   ```
   Record the output, dashboard screenshot, bottleneck, and fix commit in `load/RESULT.md`.
3. **Post-Mortem & `AI-LOG.md` (`Criteria 5–6`):**
   - Complete `docs/postmortem/2026-12-18-incident-template.md` and link it in `PA5.md`.
   - Record the production model and actual measured cost from `/api/metrics` in `AI-LOG.md`.
4. **Final Packaging:**
   - Record the `<= 10 min` walkthrough on the public URL after tagging `pa5` and link it in `PA5.md`.
   - Complete `SELF_ASSESSMENT_REPORT.md`, tag `pa5`, push, and package `<StudentID1>-<StudentID2>-<StudentID3>_<total>.zip` (including `.git` and `ACCESS.md`).
