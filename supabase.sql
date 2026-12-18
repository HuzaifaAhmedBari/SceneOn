-- Provision a dedicated LOGIN role named sceneon_app with a generated password first.
begin;
create schema sceneon;
create table sceneon.outings (id text primary key, rev integer not null, payload text not null, expires bigint not null);
create index expiry on sceneon.outings(expires);
create unique index invites on sceneon.outings ((payload::jsonb->>'invite'));
create table sceneon.limits (k text primary key, count integer not null, expires bigint not null);
revoke all on schema sceneon from public, anon, authenticated;
grant usage on schema sceneon to sceneon_app;
grant select, insert, update, delete on sceneon.outings,sceneon.limits to sceneon_app;
alter table sceneon.outings enable row level security;
alter table sceneon.limits enable row level security;
create policy server_access on sceneon.outings for all to sceneon_app using (true) with check (true);
create policy server_access on sceneon.limits for all to sceneon_app using (true) with check (true);
commit;
