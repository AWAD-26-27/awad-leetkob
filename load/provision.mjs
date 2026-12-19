import { randomBytes } from 'node:crypto';
import { appendFileSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { baseUrl, login, request } from './http.mjs';

const problem = new URL('../eval/dev/problems/sort-merge/', import.meta.url);
const read = (path) => readFileSync(new URL(path, problem), 'utf8');

async function provision() {
  const base = baseUrl(process.env.BASE_URL);
  const output = process.argv[2];
  const admin = {
    username: process.env.LOAD_ADMIN_USERNAME,
    password: process.env.LOAD_ADMIN_PASSWORD,
  };
  if (!output || !admin.username || !admin.password) {
    throw new Error(
      'Set BASE_URL and both LOAD_ADMIN variables, then pass a private env-file path',
    );
  }

  const { token } = await login(base, admin, 'admin');
  const suffix = randomBytes(6).toString('hex');
  const password = () => randomBytes(24).toString('base64url');
  const teacher = { username: `load_ta_${suffix}`, password: password() };
  const students = Array.from({ length: 80 }, (_, i) => ({
    username: `load_${suffix}_${String(i + 1).padStart(2, '0')}`,
    password: password(),
  }));
  writeFileSync(
    output,
    `BASE_URL=${base}\nLOAD_TA_JSON=${JSON.stringify(teacher)}\nLOAD_ACCOUNTS_JSON=${JSON.stringify(students)}\n`,
    { flag: 'wx', mode: 0o600 },
  );

  async function create(path, payload, session = token) {
    const { status, body } = await request(base, path, { token: session, payload });
    if (status !== 201) throw new Error(`Provisioning ${path} stopped at HTTP ${status}`);
    return body;
  }

  const { class: course } = await create('/api/classes', { name: `PA5 synthetic load ${suffix}` });
  await create('/api/users', { ...teacher, classId: course.id, role: 'ta', name: 'PA5 load TA' });
  for (const [index, student] of students.entries()) {
    await create('/api/users', {
      ...student,
      classId: course.id,
      role: 'student',
      name: `PA5 synthetic student ${index + 1}`,
    });
  }

  const tests = readdirSync(new URL('tests/', problem)).filter((filename) =>
    filename.endsWith('.in'),
  );
  const { token: teacherToken } = await login(base, teacher, 'ta');
  const lab = await create(
    '/api/labs',
    {
      classId: course.id,
      title: 'Sort merge (PA5 synthetic load)',
      statement: read('statement.md'),
      testCases: tests.sort().map((filename) => ({
        input: read(`tests/${filename}`),
        expectedOutput: read(`tests/${filename.replace(/\.in$/, '.out')}`),
      })),
      constraints: JSON.parse(read('constraints.json')).map(({ id, text, deduction }) => ({
        code: id,
        text,
        deduction,
      })),
      deadlineAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
    },
    teacherToken,
  );
  appendFileSync(output, `LOAD_LAB_ID=${lab.id}\n`);
  console.log(JSON.stringify({ classId: course.id, labId: lab.id, students: students.length }));
}

try {
  await provision();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
