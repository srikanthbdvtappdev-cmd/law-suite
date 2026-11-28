-- NyayaAI Phase 3: persistent case progression, hearing history and tasks.
-- Apply after migrations 001 and 002.

create table if not exists public.case_progression_profiles (
  case_id uuid primary key references public.cases(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  title text not null default '',
  category text not null default 'Criminal',
  jurisdiction text not null default 'Karnataka',
  initial_summary text not null default '',
  questionnaire jsonb not null default '{}'::jsonb,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.case_hearing_updates (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.cases(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  hearing_notes text not null,
  ai_summary text not null default '',
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table if not exists public.case_progression_tasks (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.cases(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  hearing_update_id uuid references public.case_hearing_updates(id) on delete set null,
  task_text text not null,
  completed boolean not null default false,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.case_progression_profiles enable row level security;
alter table public.case_hearing_updates enable row level security;
alter table public.case_progression_tasks enable row level security;

grant select, insert, update on public.case_progression_profiles, public.case_progression_tasks to authenticated;
grant select, insert on public.case_hearing_updates to authenticated;

-- Tenant membership policies. RLS is the security boundary; frontend organization filters are supplemental.
drop policy if exists case_progression_profiles_tenant_all on public.case_progression_profiles;
create policy case_progression_profiles_tenant_all on public.case_progression_profiles
for all to authenticated
using (public.is_org_member(organization_id))
with check (public.is_org_member(organization_id) and updated_by=auth.uid() and exists (
  select 1 from public.cases c where c.id=case_id and c.organization_id=organization_id
));

drop policy if exists case_hearing_updates_tenant_all on public.case_hearing_updates;
drop policy if exists case_hearing_updates_tenant_select on public.case_hearing_updates;
drop policy if exists case_hearing_updates_tenant_insert on public.case_hearing_updates;
create policy case_hearing_updates_tenant_select on public.case_hearing_updates
for select to authenticated using (public.is_org_member(organization_id));
create policy case_hearing_updates_tenant_insert on public.case_hearing_updates
for insert to authenticated with check (public.is_org_member(organization_id) and created_by=auth.uid() and exists (
  select 1 from public.cases c where c.id=case_id and c.organization_id=organization_id
));

drop policy if exists case_progression_tasks_tenant_all on public.case_progression_tasks;
drop policy if exists case_progression_tasks_tenant_select on public.case_progression_tasks;
drop policy if exists case_progression_tasks_tenant_insert on public.case_progression_tasks;
drop policy if exists case_progression_tasks_tenant_update on public.case_progression_tasks;
drop policy if exists case_progression_tasks_tenant_delete on public.case_progression_tasks;
create policy case_progression_tasks_tenant_select on public.case_progression_tasks
for select to authenticated using (public.is_org_member(organization_id));
create policy case_progression_tasks_tenant_insert on public.case_progression_tasks
for insert to authenticated with check (public.is_org_member(organization_id) and created_by=auth.uid() and exists (
  select 1 from public.cases c where c.id=case_id and c.organization_id=organization_id
));
create policy case_progression_tasks_tenant_update on public.case_progression_tasks
for update to authenticated using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id) and exists (
  select 1 from public.cases c where c.id=case_id and c.organization_id=organization_id
));
create policy case_progression_tasks_tenant_delete on public.case_progression_tasks
for delete to authenticated using (public.is_org_member(organization_id));

create index if not exists case_hearing_updates_case_created_idx on public.case_hearing_updates(case_id, created_at desc);
create index if not exists case_progression_tasks_case_idx on public.case_progression_tasks(case_id, created_at desc);

-- Keep updated_at fresh for profile and task edits. The shared trigger function
-- was created by Phase 2 migration.
drop trigger if exists case_progression_profiles_set_updated_at on public.case_progression_profiles;
create trigger case_progression_profiles_set_updated_at
before update on public.case_progression_profiles
for each row execute function public.set_record_updated_at();

drop trigger if exists case_progression_tasks_set_updated_at on public.case_progression_tasks;
create trigger case_progression_tasks_set_updated_at
before update on public.case_progression_tasks
for each row execute function public.set_record_updated_at();
