-- NyayaAI Phase 2.1: clients and case-management fields.
-- Apply after 202611280001_initial_tenant_auth.sql.

alter table public.clients
  add column if not exists status text not null default 'active';

alter table public.clients
  drop constraint if exists clients_status_check;
alter table public.clients
  add constraint clients_status_check check (status in ('active','archived'));

alter table public.cases
  add column if not exists filing_date date,
  add column if not exists next_hearing_date date,
  add column if not exists assigned_lawyer text;


-- Grant authenticated SQL access; row-level policies still enforce organization scope.
grant select, insert, update, delete on public.clients, public.cases to authenticated;

-- Ensure a case cannot link a client from a different organization.
create or replace function public.validate_case_client_tenant()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.client_id is not null and not exists (
    select 1 from public.clients c
    where c.id = new.client_id and c.organization_id = new.organization_id
  ) then
    raise exception 'Client must belong to the same organization as the case';
  end if;
  return new;
end;
$$;

drop trigger if exists cases_validate_client_tenant on public.cases;
create trigger cases_validate_client_tenant
before insert or update of client_id, organization_id on public.cases
for each row execute function public.validate_case_client_tenant();

create index if not exists clients_org_status_idx on public.clients(organization_id, status);
create index if not exists cases_org_status_idx on public.cases(organization_id, status);
create index if not exists cases_next_hearing_idx on public.cases(organization_id, next_hearing_date);

-- Keep update timestamps current on edits.
create or replace function public.set_record_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists clients_set_updated_at on public.clients;
create trigger clients_set_updated_at
before update on public.clients
for each row execute function public.set_record_updated_at();

drop trigger if exists cases_set_updated_at on public.cases;
create trigger cases_set_updated_at
before update on public.cases
for each row execute function public.set_record_updated_at();
