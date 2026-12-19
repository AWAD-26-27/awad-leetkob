export function setupOps(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS job_traces (
      submission_id INTEGER PRIMARY KEY REFERENCES jobs(submission_id) ON DELETE CASCADE,
      trace_id TEXT NOT NULL, root_id TEXT NOT NULL, queued_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS ops_events (
      time INTEGER NOT NULL, submission_id INTEGER REFERENCES jobs(submission_id) ON DELETE CASCADE,
      event TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS ops_time ON ops_events(time);
    CREATE INDEX IF NOT EXISTS ops_submission ON ops_events(submission_id);
    CREATE TABLE IF NOT EXISTS slo_samples (
      minute INTEGER PRIMARY KEY, total INTEGER, good INTEGER, state TEXT, firing INTEGER
    );
  `);
}

export function sample(db, now = Date.now()) {
  const minute = Math.floor(now / 60000);
  const { total, good } = db
    .prepare(
      `
    WITH cohort AS (
      SELECT unixepoch(created_at,'subsec') AS received,
             unixepoch(judged_at,'subsec') AS judged, judge_verdict
      FROM submissions JOIN jobs ON jobs.submission_id = submissions.id
      WHERE received > ? AND received <= ?
    )
    SELECT count(*) total, count(*) FILTER (
      WHERE judge_verdict <> 'SystemError' AND judged BETWEEN received AND received + 60
    ) good FROM cohort
  `,
    )
    .get(now / 1000 - 900, now / 1000 - 60);
  const last = db.prepare('SELECT * FROM slo_samples ORDER BY minute DESC LIMIT 1').get();
  if (last && last.minute >= minute) return;
  let firing = last?.firing ?? 0;
  let state = 'no-data';
  if (total && good >= total * 0.95) {
    state = firing ? 'recovered' : 'healthy';
    firing = 0;
  } else if (total) {
    if (last?.minute === minute - 1 && last.state === 'pending') firing = 1;
    state = firing ? 'firing' : 'pending';
  }
  const result = db
    .prepare('INSERT OR IGNORE INTO slo_samples VALUES (?,?,?,?,?)')
    .run(minute, total, good, state, firing);
  if (result.changes) {
    console.log(
      JSON.stringify({
        time: new Date(now).toISOString(),
        service: 'web',
        level: firing ? 'error' : 'info',
        name: 'slo',
        minute,
        total,
        good,
        state,
      }),
    );
  }
  db.prepare('DELETE FROM ops_events WHERE time < ?').run(now - 7 * 86400000);
}

export function snapshot(db, submissionId, now = Date.now()) {
  const http = db
    .prepare(
      `
    SELECT count(*) requests, count(*) FILTER (WHERE json_extract(event,'$.status') >= 400) errors
    FROM ops_events WHERE time >= ? AND json_extract(event,'$.name') = 'http'
  `,
    )
    .get(now - 60000);
  const queue = db
    .prepare(
      `
    SELECT count(*) depth, round(? - min(unixepoch(created_at,'subsec')),1) oldest
    FROM jobs j JOIN submissions s ON s.id=j.submission_id WHERE j.status='queued'
  `,
    )
    .get(now / 1000);
  const labs = db
    .prepare(
      `
    WITH calls AS (
      SELECT lab_id, count(*) calls, round(avg(latency_ms)) latency,
        count(*) FILTER (WHERE c.status='error') errors,
        count(*) FILTER (WHERE c.status='timeout') timeouts,
        sum(prompt_tokens) input, sum(completion_tokens) output,
        CASE WHEN count(cost_usd)=count(*) THEN sum(cost_usd) END usd
      FROM llm_call_logs c JOIN submissions s ON s.id=c.submission_id GROUP BY lab_id
    ), decisions AS (
      SELECT lab_id, round(100*avg(verdicts.verdict='unsure'),2) unsure
      FROM constraint_verdicts verdicts JOIN submissions s ON s.id=verdicts.submission_id
      JOIN jobs j ON j.submission_id=s.id GROUP BY lab_id
    ), times AS (
      SELECT lab_id, count(*) received,
        round(avg(unixepoch(judged_at,'subsec')-unixepoch(created_at,'subsec')),3) seconds
      FROM submissions s JOIN jobs j ON j.submission_id=s.id GROUP BY lab_id
    )
    SELECT t.*, l.model_calls_reserved reserved, c.calls,c.latency,c.errors,c.timeouts,c.input,c.output,c.usd,d.unsure
    FROM times t JOIN labs l ON l.id=t.lab_id LEFT JOIN calls c USING(lab_id)
    LEFT JOIN decisions d USING(lab_id) ORDER BY t.lab_id DESC
  `,
    )
    .all();
  const history = db.prepare('SELECT * FROM slo_samples ORDER BY minute DESC LIMIT 15').all();
  const events = db
    .prepare('SELECT event FROM ops_events WHERE submission_id=? ORDER BY time,rowid')
    .all(submissionId)
    .map(({ event }) => JSON.parse(event));
  return { http, queue, labs, history, events };
}
