import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';

config({ path: '.env.local' });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !key) {
  console.error('Missing Supabase env');
  process.exit(1);
}

const supabase = createClient(url, key, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const { count, error } = await supabase
  .from('organizational_units')
  .select('id', { count: 'exact', head: true });

if (error) {
  console.log(JSON.stringify({ schemaReady: false, error: error.message }, null, 2));
  process.exit(2);
}

console.log(JSON.stringify({ schemaReady: true, unitsCount: count }, null, 2));
