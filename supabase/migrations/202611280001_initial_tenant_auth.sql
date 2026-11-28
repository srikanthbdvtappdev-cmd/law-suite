-- NyayaAI Phase 1 foundation: identity, organization tenancy, and starter cases.
-- Apply via Supabase CLI migrations. This migration intentionally uses deny-by-default RLS.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 160),
  owner_user_id uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table if not exists public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('firm_admin','lawyer','staff')),
  created_at timestamptz not null default now(),
  unique(organization_id,user_id)
);

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete restrict,
  display_name text not null,
  email text,
  phone text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cases (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  client_id uuid references public.clients(id) on delete set null,
  created_by uuid not null references auth.users(id) on delete restrict,
  case_title text not null,
  case_number text,
  case_type text,
  jurisdiction text,
  status text not null default 'active' check (status in ('active','pending','closed','archived')),
  summary text,
  confidentiality_level text not null default 'standard' check (confidentiality_level in ('standard','restricted')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.case_members (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.cases(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('lawyer','staff','client','viewer')),
  created_at timestamptz not null default now(),
  unique(case_id,user_id)
);


create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles(id,display_name,email)
  values (new.id, nullif(new.raw_user_meta_data->>'full_name',''), new.email)
  on conflict (id) do update set email=excluded.email, updated_at=now();
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_auth_user();

create or replace function public.is_org_member(org_id uuid)
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.organization_members om where om.organization_id=org_id and om.user_id=auth.uid()); $$;

create or replace function public.is_org_admin(org_id uuid)
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.organization_members om where om.organization_id=org_id and om.user_id=auth.uid() and om.role='firm_admin'); $$;

create or replace function public.is_case_member(target_case_id uuid)
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.case_members cm where cm.case_id=target_case_id and cm.user_id=auth.uid()); $$;

alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.clients enable row level security;
alter table public.cases enable row level security;
alter table public.case_members enable row level security;

-- Profile: users can read and update only their own profile.
drop policy if exists "profile_select_self" on public.profiles;
create policy "profile_select_self" on public.profiles for select to authenticated using (id=auth.uid());
drop policy if exists "profile_update_self" on public.profiles;
create policy "profile_update_self" on public.profiles for update to authenticated using (id=auth.uid()) with check (id=auth.uid());

-- Organization: owner creates the tenant; members can read their tenant.
drop policy if exists "org_insert_owner" on public.organizations;
create policy "org_insert_owner" on public.organizations for insert to authenticated with check (owner_user_id=auth.uid());
drop policy if exists "org_select_members" on public.organizations;
create policy "org_select_members" on public.organizations for select to authenticated using (public.is_org_member(id) or owner_user_id=auth.uid());
drop policy if exists "org_update_admin" on public.organizations;
create policy "org_update_admin" on public.organizations for update to authenticated using (public.is_org_admin(id)) with check (public.is_org_admin(id));

-- Create the owner's first membership atomically with organization creation.
create or replace function public.handle_new_organization_owner()
returns trigger language plpgsql security definer set search_path=public
as $$
begin
  insert into public.organization_members(organization_id,user_id,role)
  values (new.id,new.owner_user_id,'firm_admin')
  on conflict (organization_id,user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_organization_created on public.organizations;
create trigger on_organization_created
after insert on public.organizations
for each row execute procedure public.handle_new_organization_owner();

-- Membership: user can see own membership; members can see coworkers in same tenant.
drop policy if exists "org_members_select_tenant" on public.organization_members;
create policy "org_members_select_tenant" on public.organization_members for select to authenticated using (user_id=auth.uid() or public.is_org_member(organization_id));
drop policy if exists "org_members_insert_creator_admin" on public.organization_members;
create policy "org_members_insert_creator_admin" on public.organization_members for insert to authenticated with check (
  user_id=auth.uid() and role='firm_admin' and exists(select 1 from public.organizations o where o.id=organization_id and o.owner_user_id=auth.uid())
);
drop policy if exists "org_members_admin_update" on public.organization_members;
create policy "org_members_admin_update" on public.organization_members for update to authenticated using (public.is_org_admin(organization_id)) with check (public.is_org_admin(organization_id));
drop policy if exists "org_members_admin_delete" on public.organization_members;
create policy "org_members_admin_delete" on public.organization_members for delete to authenticated using (public.is_org_admin(organization_id) and user_id<>auth.uid());

-- Phase 1 case records: organization members may see firm matters. Case-specific policy refinement is planned.
drop policy if exists "clients_tenant_select" on public.clients;
create policy "clients_tenant_select" on public.clients for select to authenticated using (public.is_org_member(organization_id));
drop policy if exists "clients_tenant_insert" on public.clients;
create policy "clients_tenant_insert" on public.clients for insert to authenticated with check (public.is_org_member(organization_id) and created_by=auth.uid());
drop policy if exists "clients_tenant_update" on public.clients;
create policy "clients_tenant_update" on public.clients for update to authenticated using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id));
drop policy if exists "clients_tenant_delete_admin" on public.clients;
create policy "clients_tenant_delete_admin" on public.clients for delete to authenticated using (public.is_org_admin(organization_id));

drop policy if exists "cases_tenant_select" on public.cases;
create policy "cases_tenant_select" on public.cases for select to authenticated using (public.is_org_member(organization_id));
drop policy if exists "cases_tenant_insert" on public.cases;
create policy "cases_tenant_insert" on public.cases for insert to authenticated with check (public.is_org_member(organization_id) and created_by=auth.uid());
drop policy if exists "cases_tenant_update" on public.cases;
create policy "cases_tenant_update" on public.cases for update to authenticated using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id));
drop policy if exists "cases_tenant_delete_admin" on public.cases;
create policy "cases_tenant_delete_admin" on public.cases for delete to authenticated using (public.is_org_admin(organization_id));

-- Case membership: organization members may see assignments; admins/lawyers may manage assignments.
drop policy if exists "case_members_select_tenant" on public.case_members;
create policy "case_members_select_tenant" on public.case_members for select to authenticated using (public.is_org_member(organization_id));
drop policy if exists "case_members_insert_tenant_admin" on public.case_members;
create policy "case_members_insert_tenant_admin" on public.case_members for insert to authenticated with check (public.is_org_admin(organization_id));
drop policy if exists "case_members_update_tenant_admin" on public.case_members;
create policy "case_members_update_tenant_admin" on public.case_members for update to authenticated using (public.is_org_admin(organization_id)) with check (public.is_org_admin(organization_id));
drop policy if exists "case_members_delete_tenant_admin" on public.case_members;
create policy "case_members_delete_tenant_admin" on public.case_members for delete to authenticated using (public.is_org_admin(organization_id));

create index if not exists organization_members_user_idx on public.organization_members(user_id);
create index if not exists clients_org_idx on public.clients(organization_id);
create index if not exists cases_org_idx on public.cases(organization_id);
create index if not exists cases_client_idx on public.cases(client_id);
create index if not exists case_members_user_idx on public.case_members(user_id);
create index if not exists case_members_case_idx on public.case_members(case_id);
