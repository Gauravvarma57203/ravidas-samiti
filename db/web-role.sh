#!/bin/sh
# The website logs in to the database as samiti_web, which can use its own tables and nothing else on the server.
# Runs by itself on a new server. Safe to run again.
set -eu
psql -q -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v pw="$WEB_DB_PASSWORD" <<'SQL'
select 'create role samiti_web login nosuperuser nocreatedb nocreaterole' where not exists (select from pg_roles where rolname = 'samiti_web') \gexec
alter role samiti_web password :'pw';
alter schema public owner to samiti_web;
select format('alter table public.%I owner to samiti_web', tablename) from pg_tables where schemaname = 'public' \gexec
SQL
