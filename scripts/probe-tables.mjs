import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

config({ path: '.env.local' });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error('Need NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(url, key, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function probe(table) {
  const { count, error } = await supabase.from(table).select('*', { count: 'exact', head: true });
  return { table, count, error: error?.message ?? null };
}

const tables = [
  'organizational_units',
  'profiles',
  'roles',
  'permissions',
  'role_permissions',
  'couriers',
  'audit_logs',
  'instruction_definitions',
  'courier_types',
  'numbering_sequences',
];

const results = [];
for (const t of tables) {
  results.push(await probe(t));
}
console.log(JSON.stringify(results, null, 2));
