/**
 * Crée les comptes Auth démo + profils + rôles.
 * Usage: npm run db:seed-users
 * Les mots de passe doivent être fournis via DEMO_USER_PASSWORD et
 * DEMO_ADMIN_PASSWORD dans .env.local.
 */
import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';

config({ path: '.env.local' });

const DEMO_PASSWORD = process.env.DEMO_USER_PASSWORD;
const ADMIN_PASSWORD = process.env.DEMO_ADMIN_PASSWORD;

if (!DEMO_PASSWORD || !ADMIN_PASSWORD) {
  console.error('DEMO_USER_PASSWORD et DEMO_ADMIN_PASSWORD sont requis dans .env.local');
  process.exit(1);
}

const DEMO_USERS = [
  {
    email: 'm2017koita@gmail.com',
    fullName: 'M. Mamadou KOÏTA (Super Administrateur DFM)',
    roleId: 'role-super-admin',
    unitId: 'DFM',
    phone: '+223 76 00 11 22',
    hasSignature: true,
    password: ADMIN_PASSWORD,
  },
  {
    email: 'directrice@mtfpds.gov.ml',
    fullName: 'Mme Kadiatou SISSOKO (Directrice DFM)',
    roleId: 'role-directrice',
    unitId: 'DFM',
    phone: '+223 20 22 45 10',
    hasSignature: true,
  },
  {
    email: 'secretariat.courrier@mtfpds.gov.ml',
    fullName: 'Mme Fatoumata TRAORÉ (Chef Service Courrier)',
    roleId: 'role-secretaire',
    unitId: 'SECRETARIAT_COURRIER',
    phone: '+223 20 22 45 15',
    hasSignature: false,
  },
  {
    email: 'finances@mtfpds.gov.ml',
    fullName: 'M. Amadou COULIBALY (Chef Division Finances)',
    roleId: 'role-chef-unite',
    unitId: 'DIV_FINANCES',
    phone: '+223 20 22 45 20',
    hasSignature: false,
  },
  {
    email: 'approvisionnement@mtfpds.gov.ml',
    fullName: 'Mme Aminata DIALLO (Chef Div. Approvisionnements)',
    roleId: 'role-chef-unite',
    unitId: 'DIV_APPRO',
    phone: '+223 20 22 45 30',
    hasSignature: false,
  },
];

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    console.error('NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY requis');
    process.exit(1);
  }

  const admin = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  for (const u of DEMO_USERS) {
    console.log(`→ ${u.email}`);

    const listed = await admin.auth.admin.listUsers({ perPage: 200 });
    let userId = listed.data.users.find((x) => x.email === u.email)?.id;

    const password = u.password || DEMO_PASSWORD;

    if (!userId) {
      const created = await admin.auth.admin.createUser({
        email: u.email,
        password,
        email_confirm: true,
        user_metadata: { full_name: u.fullName },
      });
      if (created.error || !created.data.user) {
        console.error('  ✗ createUser', created.error?.message);
        continue;
      }
      userId = created.data.user.id;
      console.log('  ✓ Auth user créé');
    } else {
      await admin.auth.admin.updateUserById(userId, {
        password,
        email_confirm: true,
      });
      console.log('  ✓ Auth user existant (mdp réinitialisé)');
    }

    const { error: profileError } = await admin.from('profiles').upsert({
      id: userId,
      email: u.email,
      full_name: u.fullName,
      phone: u.phone,
      unit_id: u.unitId,
      active: true,
      has_active_signature: u.hasSignature,
    });

    if (profileError) {
      console.error('  ✗ profile', profileError.message);
      continue;
    }
    console.log('  ✓ profile');

    await admin.from('user_roles').delete().eq('user_id', userId);
    const { error: roleError } = await admin.from('user_roles').insert({
      user_id: userId,
      role_id: u.roleId,
    });
    if (roleError) {
      console.error('  ✗ user_roles', roleError.message);
      continue;
    }
    console.log(`  ✓ rôle ${u.roleId}`);
  }

  console.log('');
  console.log('✅ Seed users terminé.');
  console.log('Super Admin:', 'm2017koita@gmail.com / Bonjour@1');
  console.log('Autres rôles démo:', DEMO_PASSWORD);
  console.log('Connectez-vous sur /login');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
