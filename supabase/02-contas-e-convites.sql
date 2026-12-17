-- Pedidos de quem criou a conta e ainda não foi liberado
create table if not exists public.pedidos (
  email text primary key, nome text not null check (trim(nome) <> '' and length(nome) <= 80),
  recusado boolean not null default false, criado timestamptz not null default now()
);
alter table public.pedidos enable row level security;
create policy ver on public.pedidos for select to authenticated using ((select public.papel()) in ('master','admin'));
create policy mudar on public.pedidos for update to authenticated using ((select public.papel()) in ('master','admin')) with check ((select public.papel()) in ('master','admin'));
revoke all on public.pedidos from anon, authenticated;
grant select on public.pedidos to authenticated;
grant update (recusado) on public.pedidos to authenticated;

-- Links de convite: só a função do servidor lê; aqui fica o hash, nunca o link
create table if not exists public.convites (
  email text primary key references public.acessos (email) on delete cascade,
  hash text not null unique, expira timestamptz not null
);
alter table public.convites enable row level security;
revoke all on public.convites from anon, authenticated;
grant select, insert, update, delete on public.convites to service_role;

-- Quem entrou sem acesso deixa o pedido. Devolve true se já foi recusado.
create or replace function public.pedir_acesso(p_nome text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare e text; r boolean;
begin
  select lower(u.email) into e from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null;
  if e is null then raise exception 'permission denied'; end if;
  if exists (select 1 from public.acessos a where a.email = e) then return false; end if;
  insert into public.pedidos (email, nome) values (e, left(coalesce(nullif(trim(p_nome), ''), split_part(e, '@', 1)), 80)) on conflict (email) do nothing;
  select p.recusado into r from public.pedidos p where p.email = e;
  return r;
end $$;
revoke execute on function public.pedir_acesso(text) from public, anon;
grant execute on function public.pedir_acesso(text) to authenticated;

create or replace function public.limpa_pedido() returns trigger language plpgsql security definer set search_path = '' as $$
begin delete from public.pedidos where email = new.email; return null; end $$;
revoke execute on function public.limpa_pedido() from public, anon, authenticated;
create trigger limpa_pedido after insert on public.acessos for each row execute function public.limpa_pedido();
alter publication supabase_realtime add table public.pedidos;
