/**
 * Applique les migrations SQL si DATABASE_URL (Postgres) est disponible.
 * Usage: yarn db:apply
 *
 * Sans DATABASE_URL: ouvrir le SQL Editor Supabase et coller dans l'ordre :
 * 1) supabase/migrations/20260728100000_init_schema.sql
 * 2) supabase/migrations/20260728100001_rls_policies.sql
 * 3) supabase/seed.sql
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { config } from 'dotenv';

config({ path: '.env.local' });
config();

const databaseUrl = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL;

async function main() {
  if (!databaseUrl) {
    console.error('❌ DATABASE_URL (ou SUPABASE_DB_URL) absent.');
    console.error('Ajoutez la connection string Postgres (Settings → Database) dans .env.local');
    console.error('Puis relancez: yarn db:apply');
    console.error('');
    console.error('Alternative: SQL Editor Supabase → exécuter les fichiers migrations/ puis seed.sql');
    process.exit(1);
  }

  const { default: pg } = await import('pg');
  const client = new pg.Client({ connectionString: databaseUrl, ssl: { rejectUnauthorized: false } });
  await client.connect();

  const migrationsDir = join(process.cwd(), 'supabase', 'migrations');
  const files = readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  for (const file of files) {
    const sql = readFileSync(join(migrationsDir, file), 'utf8');
    console.log(`→ Applying ${file}…`);
    await client.query(sql);
    console.log(`✓ ${file}`);
  }

  const seedPath = join(process.cwd(), 'supabase', 'seed.sql');
  console.log('→ Applying seed.sql…');
  await client.query(readFileSync(seedPath, 'utf8'));
  console.log('✓ seed.sql');

  await client.end();
  console.log('✅ Migrations + seed appliqués.');
}

main().catch((err) => {
  console.error('Échec migration:', err.message || err);
  process.exit(1);
});
