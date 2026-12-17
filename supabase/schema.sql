-- Retrô Base: banco, regras de acesso e fotos.
-- Rode uma vez em Supabase > SQL Editor. Pode rodar de novo sem perder dados.
-- O primeiro Master é explicado no fim do arquivo.

create table if not exists public.acessos (
  email text primary key check (email = lower(trim(email)) and email like '%@%'),
  nome text not null check (trim(nome) <> ''),
  papel text not null check (papel in ('master','admin','comissao','pessoa')),
  tipo text not null default '',
  categorias text[] not null default '{}' check (categorias <@ array['iniciacao','sub-13','sub-15','sub-17','sub-20']),
  entrou timestamptz
);

create table if not exists public.atletas (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (trim(nome) <> '' and length(nome) <= 80),
  categoria text not null check (categoria in ('iniciacao','sub-13','sub-15','sub-17','sub-20')),
  posicoes text[] not null check (cardinality(posicoes) > 0),
  status text not null check (status in ('elenco','avaliacao','dispensado')),
  bid text check (bid in ('ok','pend')),
  alojado boolean,
  foto text,
  entrada date not null default (now() at time zone 'America/Recife')::date,
  constraint bid_no_elenco check (status <> 'elenco' or bid is not null),
  constraint alojamento check (case when categoria in ('iniciacao','sub-13') then alojado is null else status <> 'elenco' or alojado is not null end)
);
create index if not exists atletas_categoria on public.atletas (categoria, status);

create table if not exists public.dispensas (
  id uuid primary key default gen_random_uuid(),
  atleta uuid not null references public.atletas on delete cascade,
  motivo text not null check (trim(motivo) <> ''),
  data date not null default (now() at time zone 'America/Recife')::date,
  por text not null default '',
  criado timestamptz not null default now()
);
create index if not exists dispensas_atleta on public.dispensas (atleta);

create table if not exists public.movimentos (
  id bigint generated always as identity primary key,
  texto text not null, categoria text not null, por text not null default '',
  quando timestamptz not null default now()
);

-- Quem é a pessoa logada. Só vale com o e-mail confirmado.
create or replace function public.eu() returns public.acessos
language sql stable security definer set search_path = '' as $$
  select a from public.acessos a join auth.users u on lower(u.email) = a.email
  where u.id = auth.uid() and u.email_confirmed_at is not null
$$;
create or replace function public.papel() returns text language sql stable security definer set search_path = '' as $$ select (public.eu()).papel $$;
create or replace function public.ve_categoria(c text) returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select e.papel in ('master','admin') or (e.papel is not null and (cardinality(e.categorias) = 0 or c = any(e.categorias))) from public.eu() e), false)
$$;

create or replace function public.registrar_entrada() returns setof public.acessos
language plpgsql security definer set search_path = '' as $$
begin
  return query update public.acessos set entrou = now() where email = (public.eu()).email returning *;
end $$;

create or replace function public.dispensar(p_id uuid, p_motivo text) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  update public.atletas set status = 'dispensado' where id = p_id;
  if not found then raise exception 'permission denied'; end if;
  insert into public.dispensas (atleta, motivo, por) values (p_id, trim(p_motivo), (public.eu()).nome);
end $$;

-- Registro de quem fez o quê
create or replace function public.anota() returns trigger language plpgsql security definer set search_path = '' as $$
declare r public.atletas := coalesce(new, old); c text; t text;
begin
  c := case r.categoria when 'iniciacao' then 'Iniciação' else replace(initcap(r.categoria), '-', ' ') end;
  t := case
    when tg_op = 'DELETE' then r.nome || ' foi excluído'
    when tg_op = 'INSERT' then r.nome || case r.status when 'avaliacao' then ' chegou para avaliação no ' else ' entrou no ' end || c
    when old.status <> new.status then r.nome || case new.status when 'elenco' then ' foi aprovado no ' when 'dispensado' then ' foi dispensado do ' else ' voltou para avaliação no ' end || c
    when old.categoria <> new.categoria then r.nome || ' foi para o ' || c
    when old.foto is distinct from new.foto then null
    when old is distinct from new then r.nome || ' teve o cadastro alterado' end;
  t := replace(t, 'no Iniciação', 'na Iniciação'); t := replace(t, 'do Iniciação', 'da Iniciação'); t := replace(t, 'o Iniciação', 'a Iniciação');
  if t is not null then insert into public.movimentos (texto, categoria, por) values (t, r.categoria, coalesce((public.eu()).nome, '')); end if;
  return null;
end $$;
drop trigger if exists anota on public.atletas;
create trigger anota after insert or update or delete on public.atletas for each row execute function public.anota();

-- Nunca ficar sem Master
create or replace function public.guarda_master() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  lock table public.acessos in share row exclusive mode;
  if not exists (select 1 from public.acessos where papel = 'master') then raise exception 'ultimo_master'; end if;
  return null;
end $$;
drop trigger if exists guarda_master on public.acessos;
create trigger guarda_master after update or delete on public.acessos for each statement execute function public.guarda_master();

alter table public.acessos enable row level security;
alter table public.atletas enable row level security;
alter table public.dispensas enable row level security;
alter table public.movimentos enable row level security;

drop policy if exists ver on public.acessos; drop policy if exists criar on public.acessos; drop policy if exists mudar on public.acessos; drop policy if exists tirar on public.acessos;
create policy ver on public.acessos for select to authenticated using ((select public.papel()) in ('master','admin') or email = (select (public.eu()).email));
create policy criar on public.acessos for insert to authenticated with check ((select public.papel()) = 'master' or ((select public.papel()) = 'admin' and papel in ('comissao','pessoa')));
create policy mudar on public.acessos for update to authenticated
  using ((select public.papel()) = 'master' or ((select public.papel()) = 'admin' and papel in ('comissao','pessoa')))
  with check ((select public.papel()) = 'master' or ((select public.papel()) = 'admin' and papel in ('comissao','pessoa')));
create policy tirar on public.acessos for delete to authenticated using ((select public.papel()) = 'master' or ((select public.papel()) = 'admin' and papel in ('comissao','pessoa')));

drop policy if exists ver on public.atletas; drop policy if exists criar on public.atletas; drop policy if exists mudar on public.atletas; drop policy if exists tirar on public.atletas;
create policy ver on public.atletas for select to authenticated using (public.ve_categoria(categoria) and ((select public.papel()) <> 'pessoa' or status = 'elenco'));
create policy criar on public.atletas for insert to authenticated with check ((select public.papel()) <> 'pessoa' and public.ve_categoria(categoria));
create policy mudar on public.atletas for update to authenticated
  using ((select public.papel()) <> 'pessoa' and public.ve_categoria(categoria)) with check ((select public.papel()) <> 'pessoa' and public.ve_categoria(categoria));
create policy tirar on public.atletas for delete to authenticated using ((select public.papel()) in ('master','admin'));

drop policy if exists ver on public.dispensas; drop policy if exists criar on public.dispensas;
create policy ver on public.dispensas for select to authenticated using ((select public.papel()) <> 'pessoa' and exists (select 1 from public.atletas a where a.id = atleta));
create policy criar on public.dispensas for insert to authenticated with check ((select public.papel()) <> 'pessoa' and exists (select 1 from public.atletas a where a.id = atleta));

drop policy if exists ver on public.movimentos;
create policy ver on public.movimentos for select to authenticated using ((select public.papel()) <> 'pessoa' and public.ve_categoria(categoria));

revoke all on public.acessos, public.atletas, public.dispensas, public.movimentos from anon, authenticated;
grant select, insert, delete on public.acessos to authenticated;
grant update (nome, papel, tipo, categorias) on public.acessos to authenticated;
grant select, insert, update, delete on public.acessos to service_role;
grant select, insert, update, delete on public.atletas to authenticated;
grant select, insert on public.dispensas to authenticated;
grant select on public.movimentos to authenticated;
revoke execute on function public.eu(), public.papel(), public.ve_categoria(text), public.registrar_entrada(), public.dispensar(uuid, text), public.anota(), public.guarda_master() from public, anon;
grant execute on function public.eu(), public.papel(), public.ve_categoria(text), public.registrar_entrada(), public.dispensar(uuid, text) to authenticated;

-- Usada só pela função "acesso", no servidor, para criar login ou trocar senha
create or replace function public.id_do_email(p_email text) returns uuid language sql stable security definer set search_path = '' as $$ select id from auth.users where lower(email) = lower(p_email) $$;
revoke execute on function public.id_do_email(text) from public, anon, authenticated;
grant execute on function public.id_do_email(text) to service_role;

-- Fotos em pasta privada: só abre com link temporário de quem está logado
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 1048576, array['image/jpeg']) on conflict (id) do update set public = false;
drop policy if exists garra_ver on storage.objects; drop policy if exists garra_por on storage.objects; drop policy if exists garra_tirar on storage.objects;
create policy garra_ver on storage.objects for select to authenticated using (bucket_id = 'fotos' and exists (select 1 from public.atletas a where a.id::text = split_part(objects.name, '/', 1)));
create policy garra_por on storage.objects for insert to authenticated with check (bucket_id = 'fotos' and (select public.papel()) <> 'pessoa' and exists (select 1 from public.atletas a where a.id::text = split_part(objects.name, '/', 1)));
create policy garra_tirar on storage.objects for delete to authenticated using (bucket_id = 'fotos' and (select public.papel()) <> 'pessoa' and exists (select 1 from public.atletas a where a.id::text = split_part(objects.name, '/', 1)));

-- Atualização ao vivo entre aparelhos
do $$ declare t text; begin
  foreach t in array array['atletas','dispensas','acessos'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- Primeiro Master: troque o e-mail, tire os traços e rode uma vez. O login é criado em Authentication > Users > Add user.
-- Os outros (inclusive Master) são liberados dentro do app, em Acessos.
-- insert into public.acessos (email, nome, papel) values ('email@exemplo.com', 'Nome', 'master') on conflict (email) do nothing;
