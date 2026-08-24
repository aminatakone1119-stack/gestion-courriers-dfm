-- Editeur de documents imprimables : permissions, modèles versionnés et
-- personnalisations propres à un courrier.
insert into public.permissions (code, domain, action, description) values
  ('document.imprimer', 'document', 'imprimer', 'Imprimer un document administratif'),
  ('document.personnaliser', 'document', 'personnaliser', 'Personnaliser le document d’un courrier'),
  ('document.modele.lire', 'document', 'modele.lire', 'Consulter les modèles d’impression'),
  ('document.modele.gerer', 'document', 'modele.gerer', 'Créer et modifier les modèles d’impression'),
  ('document.modele.restaurer', 'document', 'modele.restaurer', 'Restaurer un modèle d’impression')
on conflict (code) do update set description = excluded.description;

insert into public.role_permissions (role_id, permission_code, default_scope)
select role_id, permission_code, 'ORGANIZATION'::public.scope_type
from (values
  ('role-directrice', 'document.imprimer'),
  ('role-directrice', 'document.personnaliser'),
  ('role-directrice', 'document.modele.lire'),
  ('role-secretaire', 'document.imprimer'),
  ('role-secretaire', 'document.personnaliser'),
  ('role-secretaire', 'document.modele.lire'),
  ('role-super-admin', 'document.imprimer'),
  ('role-super-admin', 'document.personnaliser'),
  ('role-super-admin', 'document.modele.lire'),
  ('role-super-admin', 'document.modele.gerer'),
  ('role-super-admin', 'document.modele.restaurer'),
  ('role-admin-securite', 'document.modele.lire'),
  ('role-admin-securite', 'document.modele.gerer'),
  ('role-admin-securite', 'document.modele.restaurer')
) as grants(role_id, permission_code)
on conflict do nothing;

create table if not exists public.document_templates (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  name text not null,
  document_type text not null default 'COURRIER_SORTANT',
  version integer not null default 1 check (version > 0),
  content jsonb not null,
  layout jsonb not null,
  is_default boolean not null default false,
  is_active boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (code, version)
);

create unique index if not exists document_templates_one_default
  on public.document_templates(document_type) where is_default and is_active;

create table if not exists public.document_customizations (
  id uuid primary key default gen_random_uuid(),
  courier_id uuid not null unique references public.couriers(id) on delete cascade,
  template_id uuid not null references public.document_templates(id) on delete restrict,
  template_version integer not null,
  content_overrides jsonb not null default '{}'::jsonb,
  layout_overrides jsonb not null default '{}'::jsonb,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_document_templates_updated on public.document_templates;
create trigger trg_document_templates_updated before update on public.document_templates
for each row execute function public.set_updated_at();
drop trigger if exists trg_document_customizations_updated on public.document_customizations;
create trigger trg_document_customizations_updated before update on public.document_customizations
for each row execute function public.set_updated_at();

insert into public.document_templates (code, name, document_type, version, content, layout, is_default, is_active)
values (
  'LETTRE_ADMIN_DFM', 'Lettre administrative DFM', 'COURRIER_SORTANT', 1,
  '{"ministry":"MINISTÈRE DU TRAVAIL, DE LA FONCTION PUBLIQUE ET DU DIALOGUE SOCIAL","secretariat":"SECRÉTARIAT GÉNÉRAL","direction":"DIRECTION DES FINANCES ET DU MATÉRIEL","republic":"RÉPUBLIQUE DU MALI","motto":"UN PEUPLE — UN BUT — UNE FOI","place":"Bamako","signerTitle":"La Directrice des Finances et du Matériel","salutation":"Madame, Monsieur,","closing":"Je vous prie d’agréer, Madame, Monsieur, l’expression de mes salutations distinguées.","ampliations":"Secrétariat Général — Dossier — Archives — Intéressé(e)","bodyState":null}'::jsonb,
  '{"marginTop":15,"marginRight":18,"marginBottom":15,"marginLeft":18,"lineHeight":1.7,"blockSpacing":7,"bodyFontSize":11,"headerFontSize":9.5,"recipientWidth":54,"signatureWidth":48,"showInstitutionalHeader":true,"showSubject":true,"showSignature":true,"showAmpliations":true}'::jsonb,
  true, true
)
on conflict (code, version) do nothing;

alter table public.document_templates enable row level security;
alter table public.document_customizations enable row level security;

create policy document_templates_select on public.document_templates for select
using (public.has_permission('document.modele.lire') or public.has_permission('document.imprimer'));
create policy document_templates_write on public.document_templates for all
using (public.has_permission('document.modele.gerer'))
with check (public.has_permission('document.modele.gerer'));
create policy document_customizations_select on public.document_customizations for select
using (public.has_permission('document.imprimer') or public.has_permission('document.personnaliser'));
create policy document_customizations_write on public.document_customizations for all
using (public.has_permission('document.personnaliser'))
with check (public.has_permission('document.personnaliser'));
