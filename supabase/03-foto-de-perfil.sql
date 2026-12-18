-- Foto de perfil de quem usa o app, na mesma pasta privada: perfil/<id da pessoa>/<arquivo>.jpg
alter table public.acessos add column if not exists foto text;

-- A pessoa só troca a própria foto, e só para um arquivo que ela mesma enviou.
create or replace function public.salvar_foto(p_foto text) returns void
language plpgsql security definer set search_path = '' as $$
declare e text := (public.eu()).email;
begin
  if e is null or p_foto is null or p_foto not like 'perfil/' || auth.uid()::text || '/%'
    or not exists (select 1 from storage.objects o where o.bucket_id = 'fotos' and o.name = p_foto) then
    raise exception 'permission denied';
  end if;
  update public.acessos set foto = p_foto where email = e;
end $$;
revoke execute on function public.salvar_foto(text) from public, anon;
grant execute on function public.salvar_foto(text) to authenticated;

drop policy if exists perfil_ver on storage.objects; drop policy if exists perfil_por on storage.objects; drop policy if exists perfil_tirar on storage.objects;
create policy perfil_ver on storage.objects for select to authenticated using (bucket_id = 'fotos' and split_part(name, '/', 1) = 'perfil'
  and (split_part(name, '/', 2) = (select auth.uid())::text or (select public.papel()) in ('master','admin')));
create policy perfil_por on storage.objects for insert to authenticated with check (bucket_id = 'fotos' and split_part(name, '/', 1) = 'perfil'
  and split_part(name, '/', 2) = (select auth.uid())::text and (select public.papel()) is not null);
create policy perfil_tirar on storage.objects for delete to authenticated using (bucket_id = 'fotos' and split_part(name, '/', 1) = 'perfil'
  and (split_part(name, '/', 2) = (select auth.uid())::text or (select public.papel()) = 'master'
    or ((select public.papel()) = 'admin' and exists (select 1 from public.acessos a where a.foto = objects.name and a.papel in ('comissao','pessoa')))));
