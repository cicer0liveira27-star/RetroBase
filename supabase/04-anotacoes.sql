-- Anotações do atleta: quantas quiser, com autor e data. O perfil de consulta não vê.
create table if not exists public.anotacoes (
  id bigint generated always as identity primary key,
  atleta uuid not null references public.atletas on delete cascade,
  texto text not null check (trim(texto) <> '' and length(texto) <= 2000),
  por text not null default '', autor text not null default '',
  criado timestamptz not null default now()
);
create index if not exists anotacoes_atleta on public.anotacoes (atleta);

-- Autor e data vêm sempre do servidor
create or replace function public.assina_anotacao() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.texto := trim(new.texto); new.criado := now();
  new.por := coalesce((public.eu()).nome, ''); new.autor := coalesce((public.eu()).email, '');
  return new;
end $$;
revoke execute on function public.assina_anotacao() from public, anon, authenticated;
create trigger assina before insert on public.anotacoes for each row execute function public.assina_anotacao();

alter table public.anotacoes enable row level security;
create policy ver on public.anotacoes for select to authenticated using ((select public.papel()) <> 'pessoa' and exists (select 1 from public.atletas a where a.id = atleta));
create policy criar on public.anotacoes for insert to authenticated with check ((select public.papel()) <> 'pessoa' and exists (select 1 from public.atletas a where a.id = atleta));
create policy tirar on public.anotacoes for delete to authenticated using (
  (select public.papel()) in ('master','admin') or ((select public.papel()) = 'comissao' and autor = (select (public.eu()).email) and exists (select 1 from public.atletas a where a.id = atleta)));
revoke all on public.anotacoes from anon, authenticated;
grant select, delete on public.anotacoes to authenticated;
grant insert (atleta, texto) on public.anotacoes to authenticated;
alter publication supabase_realtime add table public.anotacoes;
