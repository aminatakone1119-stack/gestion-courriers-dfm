/**
 * Crée un Super Administrateur (max 2).
 * Usage :
 *   node scripts/create-super-admin.mjs --email=admin2@mtfpds.gov.ml --password="MotDePasseFort!" --name="Nom Complet"
 *
 * Ne pas utiliser l’UI Administration pour ce rôle.
 */
import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';

config({ path: '.env.local' });

const SUPER_ADMIN_ROLE_ID = 'role-super-admin';
const SUPER_ADMIN_MAX = 2;

function arg(name, fallback = '') {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : fallback;
}

async function main() {
  const email = arg('email').trim().toLowerCase();
  const password = arg('password');
  const fullName = arg('name', 'Super Administrateur DFM').trim();
  const unitId = arg('unit', 'DFM');
  const phone = arg('phone', '');

  if (!email || !password) {
    console.error(
      'Usage: node scripts/create-super-admin.mjs --email=... --password=... [--name=...] [--unit=DFM]'
    );
    process.exit(1);
  }
  if (password.length < 8) {
    console.error('Mot de passe : 8 caractères minimum.');
    process.exit(1);
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    console.error('NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY requis');
    process.exit(1);
  }

  const admin = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: role } = await admin
    .from('roles')
    .select('id')
    .eq('code', 'SUPER_ADMIN')
    .maybeSingle();
  const roleId = role?.id || SUPER_ADMIN_ROLE_ID;

  const { count } = await admin
    .from('user_roles')
    .select('*', { count: 'exact', head: true })
    .eq('role_id', roleId);

  const existingCount = count ?? 0;

  const listed = await admin.auth.admin.listUsers({ perPage: 200 });
  const existingAuth = listed.data.users.find((x) => x.email?.toLowerCase() === email);
  let existingIsSuper = false;
  if (existingAuth) {
    const { data: ur } = await admin
      .from('user_roles')
      .select('role_id')
      .eq('user_id', existingAuth.id)
      .eq('role_id', roleId)
      .maybeSingle();
    existingIsSuper = Boolean(ur);
  }

  if (!existingIsSuper && existingCount >= SUPER_ADMIN_MAX) {
    console.error(
      `✗ Limite atteinte : ${existingCount}/${SUPER_ADMIN_MAX} Super Admin déjà présents.`
    );
    process.exit(1);
  }

  let userId = existingAuth?.id;
  if (!userId) {
    const created = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });
    if (created.error || !created.data.user) {
      console.error('✗ createUser', created.error?.message);
      process.exit(1);
    }
    userId = created.data.user.id;
    console.log('✓ Auth user créé');
  } else {
    await admin.auth.admin.updateUserById(userId, {
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });
    console.log('✓ Auth user existant mis à jour (mdp inclus)');
  }

  const { error: profileError } = await admin.from('profiles').upsert({
    id: userId,
    email,
    full_name: fullName,
    phone: phone || null,
    unit_id: unitId,
    active: true,
    has_active_signature: false,
  });
  if (profileError) {
    console.error('✗ profile', profileError.message);
    process.exit(1);
  }
  console.log('✓ profile');

  await admin.from('user_roles').delete().eq('user_id', userId);
  const { error: roleError } = await admin.from('user_roles').insert({
    user_id: userId,
    role_id: roleId,
  });
  if (roleError) {
    console.error('✗ user_roles', roleError.message);
    process.exit(1);
  }

  const { count: after } = await admin
    .from('user_roles')
    .select('*', { count: 'exact', head: true })
    .eq('role_id', roleId);

  console.log('');
  console.log('✅ Super Administrateur prêt.');
  console.log(`   email : ${email}`);
  console.log(`   quota : ${after ?? '?'}/${SUPER_ADMIN_MAX}`);
  console.log('   Connexion : /login');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
