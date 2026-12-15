-- Draft for the first persistence stage. Not an applied migration.
-- Target only the existing YouCon People schema. No seeds, no shared settings,
-- no changes to authentication, no deletion of existing data.
begin;
set local lock_timeout = '3s';
set local statement_timeout = '30s';

create table youcon_people.person_records (
  organization_id uuid not null references youcon_people.organizations(id) on delete restrict,
  id text not null check (char_length(id) between 1 and 160),
  code text not null check (char_length(code) between 1 and 160),
  full_name text not null check (char_length(btrim(full_name)) between 3 and 300),
  display_name text not null default '',
  email text not null default '',
  phone text not null default '',
  personal jsonb not null default '{}'::jsonb check (jsonb_typeof(personal) = 'object'),
  contact jsonb not null default '{}'::jsonb check (jsonb_typeof(contact) = 'object'),
  bank jsonb not null default '{}'::jsonb check (jsonb_typeof(bank) = 'object'),
  custom_fields jsonb not null default '{}'::jsonb check (jsonb_typeof(custom_fields) = 'object'),
  created_at timestamptz not null default now(),
  primary key (organization_id,id),
  unique (organization_id,code)
);

create unique index person_records_cpf_unique
  on youcon_people.person_records (organization_id, (regexp_replace(personal->>'cpf','[^0-9]','','g')))
  where nullif(regexp_replace(personal->>'cpf','[^0-9]','','g'),'') is not null;

create table youcon_people.person_contracts (
  organization_id uuid not null,
  id text not null check (char_length(id) between 1 and 160),
  person_id text not null,
  contract_type text not null check (contract_type in ('clt','intern','pj')),
  start_date date not null,
  end_date date check (end_date >= start_date),
  department text not null check (char_length(btrim(department)) > 0),
  position text not null default '',
  unit_name text not null default '',
  leader_id text,
  detail text not null default '',
  terms jsonb not null default '{}'::jsonb check (jsonb_typeof(terms) = 'object'),
  created_at timestamptz not null default now(),
  primary key (organization_id,id),
  foreign key (organization_id,person_id) references youcon_people.person_records(organization_id,id) on delete restrict,
  foreign key (organization_id,leader_id) references youcon_people.person_records(organization_id,id) on delete restrict,
  check (leader_id is distinct from person_id),
  check (contract_type <> 'clt' or char_length(btrim(position)) > 0)
);
create index person_contracts_person_idx on youcon_people.person_contracts(organization_id,person_id,start_date);

-- Serialize overlap checks by locking the parent person. The application must
-- still validate supervisor hierarchies and business-specific contract terms.
create function youcon_people_private.check_person_contract_dates()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  perform 1 from youcon_people.person_records p
    where p.organization_id = new.organization_id and p.id = new.person_id
    for update;
  if not found then raise exception 'Cadastro indisponível'; end if;
  if exists (
    select 1 from youcon_people.person_contracts c
    where c.organization_id = new.organization_id and c.person_id = new.person_id
      and c.id <> new.id
      and daterange(c.start_date,c.end_date,'[]') && daterange(new.start_date,new.end_date,'[]')
  ) then raise exception 'Os contratos não podem ter períodos sobrepostos.' using errcode = '23514'; end if;
  return new;
end;
$$;
revoke all on function youcon_people_private.check_person_contract_dates() from public,anon,authenticated,service_role;
grant execute on function youcon_people_private.check_person_contract_dates() to authenticated;
create trigger person_contracts_dates_check before insert or update of start_date,end_date
on youcon_people.person_contracts for each row execute function youcon_people_private.check_person_contract_dates();

create table youcon_people.registry_settings (
  organization_id uuid not null references youcon_people.organizations(id) on delete restrict,
  category text not null check (category in ('sectors','positions','units','fields','documents','categories')),
  id text not null check (char_length(id) between 1 and 240),
  name text not null check (char_length(btrim(name)) between 1 and 300),
  active boolean not null default true,
  options jsonb not null default '{}'::jsonb check (jsonb_typeof(options) = 'object'),
  primary key (organization_id,category,id)
);

-- Only RH/Diretoria via existing real membership permission. No self-service,
-- simulated role, anonymous access, DELETE, or service-role browser access.
do $$
declare t text;
begin
  foreach t in array array['person_records','person_contracts','registry_settings'] loop
    execute format('alter table youcon_people.%I enable row level security',t);
    execute format('revoke all on youcon_people.%I from public,anon,authenticated,service_role',t);
    execute format('grant select,insert on youcon_people.%I to authenticated',t);
    execute format('create policy management_read on youcon_people.%I for select to authenticated using (youcon_people_private.has_permission(organization_id,''people.management.view''))',t);
    execute format('create policy management_insert on youcon_people.%I for insert to authenticated with check (youcon_people_private.has_permission(organization_id,''people.management.view''))',t);
    execute format('create policy management_update on youcon_people.%I for update to authenticated using (youcon_people_private.has_permission(organization_id,''people.management.view'')) with check (youcon_people_private.has_permission(organization_id,''people.management.view''))',t);
  end loop;
end;
$$;
grant update (code,full_name,display_name,email,phone,personal,contact,bank,custom_fields) on youcon_people.person_records to authenticated;
grant update (contract_type,start_date,end_date,department,position,unit_name,leader_id,detail,terms) on youcon_people.person_contracts to authenticated;
grant update (name,active,options) on youcon_people.registry_settings to authenticated;

-- Fail closed if the shared project's default grants give any other role
-- access to these newly created objects. Do not alter global defaults.
do $$
begin
  if exists (
    select 1 from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace
    cross join lateral pg_catalog.aclexplode(c.relacl) a
    where n.nspname='youcon_people' and c.relname in ('person_records','person_contracts','registry_settings')
    and a.grantee not in (c.relowner,'authenticated'::regrole::oid)
  ) or exists (
    select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace
    cross join lateral pg_catalog.aclexplode(p.proacl) a
    where n.nspname='youcon_people_private' and p.proname='check_person_contract_dates'
    and a.grantee not in (p.proowner,'authenticated'::regrole::oid)
  ) then raise exception 'Privilégios inesperados nos novos objetos; interromper sem alterar defaults.'; end if;
end;
$$;
commit;
