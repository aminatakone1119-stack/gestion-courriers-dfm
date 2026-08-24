import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { config } from 'dotenv';

config({ path: '.env.local' });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const token = process.env.TOKEN || process.env.SUPABASE_ACCESS_TOKEN;
const ref = url.match(/https?:\/\/([a-z0-9]+)\.supabase\.co/i)?.[1];

if (!token || !ref) {
  console.error('TOKEN (ou SUPABASE_ACCESS_TOKEN) et NEXT_PUBLIC_SUPABASE_URL requis');
  process.exit(1);
}

async function runSql(sql, label) {
  console.log(`→ ${label} (${sql.length} chars)…`);
  const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query: sql }),
  });
  const text = await res.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = text;
  }
  if (!res.ok) {
    console.error(`✗ ${label}`, res.status, body);
    throw new Error(`SQL failed: ${label}`);
  }
  console.log(`✓ ${label}`);
  return body;
}

const migrationsDir = join(process.cwd(), 'supabase', 'migrations');
const requestedMigration = process.argv[2];
const files = readdirSync(migrationsDir)
  .filter((f) => f.endsWith('.sql'))
  .filter((f) => !requestedMigration || f === requestedMigration)
  .sort();

if (requestedMigration && files.length === 0) {
  throw new Error(`Migration introuvable: ${requestedMigration}`);
}

for (const file of files) {
  const sql = readFileSync(join(migrationsDir, file), 'utf8');
  await runSql(sql, file);
}

if (!requestedMigration) {
  await runSql(readFileSync(join(process.cwd(), 'supabase', 'seed.sql'), 'utf8'), 'seed.sql');
}
console.log(requestedMigration ? '✅ Migration appliquée via Management API' : '✅ Migrations + seed appliqués via Management API');
