# PA5 on Azure Korea

The VM runs `leetkob-web` and `leetkob-worker` under PM2. Caddy proxies public HTTPS to `127.0.0.1:3007`. Both services open `~/app/data/leetkob.db`. The worker reads its model and sandbox configuration from `~/app/.env` with permissions `600`. The web uses `AUTH_SESSIONS_ONLY=1` and gets `APP_COMMIT_SHA` at release time. Keep credentials and evidence files containing credentials outside `~/app/code`.

PA5 uses `gemini-3.5-flash-lite` on the existing Free-tier project. Set `MAX_MODEL_CALLS_PER_LAB=80` and `GEMINI_MIN_INTERVAL_MS=6000` on both worker processes. The workers share one SQLite dispatch gate, so adding a worker does not double the model request rate. A six-second interval permits about ten starts per minute and reserves headroom against the previously observed 15 RPM allowance. Verify the project's live RPM, TPM and RPD in [Google AI Studio](https://aistudio.google.com/rate-limit) before changing the interval. The application accepts the student burst independently of model dispatch.

## Stage the release

Push `pa5` only after the intended commit is integrated and accepted by the team. Verify the [tag CI run](https://github.com/AWAD-26-27/awad-leetkob/actions/workflows/ci.yml?query=branch%3Apa5+event%3Apush). SSH using `ssh -F ~/.ssh/config leetkob-kr` with the existing host key and private key. Compare the live SHA to the saved rollback revision before restarting anything.

```bash
set -euo pipefail
umask 077
cd "$HOME/app/code"
test -z "$(git status --porcelain)"
git fetch origin tag pa5
release=$(git rev-parse 'refs/tags/pa5^{commit}')
snapshot=$(mktemp -d "$HOME/app/backups/pa5-release.XXXXXXXX")
git rev-parse HEAD > "$snapshot/previous-commit"
docker image inspect leetkob-cpp-sandbox:latest --format '{{.Id}}' > "$snapshot/previous-sandbox"
```

Stop both processes during the maintenance window so the backup represents the rollback point. Create a SQLite backup and verify its integrity before switching code or allowing a schema migration.

```bash
pm2 stop leetkob-web leetkob-worker
node --input-type=module - "$HOME/app/data/leetkob.db" "$snapshot/leetkob.db" <<'NODE'
import { DatabaseSync, backup } from 'node:sqlite';
const [, , source, destination] = process.argv;
const live = new DatabaseSync(source, { readOnly: true });
await backup(live, destination);
live.close();
const copy = new DatabaseSync(destination, { readOnly: true });
const result = copy.prepare('PRAGMA integrity_check').all();
copy.close();
if (result.length !== 1 || result[0].integrity_check !== 'ok') {
  throw new Error('SQLite backup failed integrity_check');
}
NODE
chmod 600 "$snapshot/leetkob.db"
(cd "$snapshot" && sha256sum leetkob.db > leetkob.db.sha256)

git switch --detach "$release"
npm ci
docker build -t leetkob-cpp-sandbox:latest sandbox
AUTH_SESSIONS_ONLY=1 APP_COMMIT_SHA="$release" pm2 restart leetkob-web --update-env
curl --retry 5 --retry-connrefused --fail --silent --show-error http://127.0.0.1:3007/api/health
pm2 restart leetkob-worker
```

Require HTTPS and the expected response `{"commit":"<pa5 SHA>"}` from `/api/version`. Smoke-test each marking role, a queued submission reaching a verdict and read-only dashboard access. Keep the test lab separate from the walkthrough lab. Save PM2's restart configuration with `pm2 save` after the smoke passes. Keep the worker's model file outside PM2's stored environment. When observability is integrated, provision its read-only password via a private environment file loaded by the web process.

## Roll back

Stop both PM2 processes. Use the saved `previous-commit` and the previous sandbox image ID to restore the code and runtime, then run `npm ci`. Preserve the current database and any WAL files before any database recovery. Use the verified snapshot only if the previous version is incompatible with the current schema and the team has reconciled writes since the snapshot. With both services stopped, verify `leetkob.db.sha256` and open a copy of the snapshot for an integrity check before selecting it as the active database. Restart web with `AUTH_SESSIONS_ONLY=1` and `APP_COMMIT_SHA` set to the rollback commit, then restart the worker and repeat health, version, authorization and queue checks. Save PM2 after verification.

## Prepare the synthetic load lab

Run provisioning from a trusted machine with admin access and with `LOAD_ADMIN_USERNAME` and `LOAD_ADMIN_PASSWORD` already in the shell's environment. Select a new private output path outside the web checkout. The script uses the application API to create a class, a TA, 80 synthetic students and a `sort-merge` lab with the dev fixture tests and two constraints. It prints the class and lab IDs while writing the generated access details to the private env file with permissions `600`.

```bash
BASE_URL=https://leetkob-awad-26-kr.koreacentral.cloudapp.azure.com \
  node load/provision.mjs /path/to/private/load.env
```

The [load command](../PA5.md#load-test) runs without mounts. Capture the dashboard during the public burst and record the version, client-observed latency, receive-to-verdict latency, calls and cost from the run. The dashboard snapshot and the evidence identifying the bottleneck belong in [load/RESULT.md](../load/RESULT.md).
