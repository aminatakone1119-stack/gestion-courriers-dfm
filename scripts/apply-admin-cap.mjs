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
}

const file = 'supabase/migrations/20260729200000_admin_users_superadmin_cap.sql';
await runSql(readFileSync(file, 'utf8'), file);
console.log('✅ Admin / Super Admin cap migration applied');
