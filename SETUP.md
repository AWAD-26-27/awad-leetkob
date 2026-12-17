# LeeTKOB Setup Guide (Local & Deployed)

## 1. Prerequisites
* **Node.js** `>= 22.13` and **npm**
* **Docker** (Docker Desktop on Windows/macOS, or Docker Engine on Linux) for C++ sandbox execution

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

| Variable | Description | Default when unset |
| :--- | :--- | :--- |
| `DB_PATH` | Shared SQLite database file (required for worker) | Server: `:memory:`, Worker: `./data/leetkob.db` |
| `PORT` | Web server port | `3007` (`PORT=` requests random port `0`) |
| `HOST` | Web server bind address | `127.0.0.1` |
| `API_KEY` | LLM API key for semantic constraint checking | Skips LLM calls |
| `BASE_URL` | OpenAI-compatible base URL (or empty for Gemini) | Gemini endpoint |
| `API_MODEL` | Model ID (e.g. `Qwen-27B` or `gemini-3.5-flash-lite`) | None |
| `MAX_MODEL_CALLS_PER_LAB` | Max LLM calls allowed per lab | `0` (disabled) |
| `CHROME_PATH` | Custom Chromium path for Playwright E2E tests | Playwright's Chromium |

Both `npm start` and `npm run worker` automatically load `.env` via `node --env-file=.env`.

---

## 4. Local Setup & Testing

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
* **Admin:** `admin` / `password123`
* **Teacher:** `ta_a` / `password123`
* **Student:** `student_1` / `password123`

### Run Automated Tests
```sh
npm test          # Unit tests (83 tests)
npm run contract  # Contract tests
npm run check     # Lint + format + unit + contract
npm run e2e       # Playwright browser E2E tests (run `npx playwright install chromium` once first)
```

---

## 5. Deployed / Production Setup
1. **Persistent Database:** Set `DB_PATH` to a persistent volume path (e.g., `/data/leetkob.db`) accessible by both `server.js` and `worker.js`.
2. **Two Processes:** Run `node --env-file=.env src/server.js` and `node --env-file=.env src/worker.js` as separate managed services (e.g., `systemd`, PM2, or separate containers sharing the DB volume).
3. **Docker Access:** Ensure the `worker.js` process has access to the Docker daemon and the `leetkob-cpp-sandbox:latest` image.
4. **Production Auth:** Set `AUTH_SESSIONS_ONLY=1` so demo tokens are disabled and only authenticated sessions are accepted.
5. **Bind Address:** Set `HOST=0.0.0.0` (behind a reverse proxy/TLS) and `PORT=3007` (or your platform's assigned port).
