import { readFileSync } from 'node:fs';
import { config } from 'dotenv';

config({ path: '.env.local' });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const token = process.env.TOKEN || process.env.SUPABASE_ACCESS_TOKEN;
const ref = url.match(/https?:\/\/([a-z0-9]+)\.supabase\.co/i)?.[1];

if (!token || !ref) {
  console.error('TOKEN + NEXT_PUBLIC_SUPABASE_URL requis');
  process.exit(1);
}

async function runSql(sql, label) {
  console.log(`→ ${label}…`);
  const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query: sql }),
  });
  const text = await res.text();
  if (!res.ok) {
    console.error(`✗ ${label}`, res.status, text.slice(0, 1200));
    throw new Error(`SQL failed: ${label}`);
  }
  console.log(`✓ ${label}`);
  return text;
}

const file = 'supabase/migrations/20260729190000_storage_mime_types.sql';
await runSql(readFileSync(file, 'utf8'), file);

const check = await runSql(
  `select id, public, file_size_limit, allowed_mime_types from storage.buckets order by id;`,
  'verify buckets'
);
console.log(check);
console.log('✅ Storage MIME constraints applied');
