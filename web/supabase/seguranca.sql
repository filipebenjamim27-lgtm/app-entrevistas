-- =====================================================================
-- Caminhos do Recôncavo — SEGURANÇA DO BANCO (Supabase)
--
-- O que este script faz:
--   1. Cria a tabela "administradores": só quem está nela acessa os dados.
--   2. Liga o RLS (Row Level Security) nas tabelas do aplicativo de campo
--      e APAGA qualquer regra antiga (inclusive regras abertas ao público).
--   3. Tira TODO acesso do papel "anon" (visitante sem login).
--   4. Cria uma única regra: ler, incluir, alterar e apagar só para
--      administradores logados.
--   5. Fecha qualquer outra tabela/view/função do esquema public e o que
--      for criado no futuro; tira o acesso público de arquivos (Storage).
--
-- Como rodar: Supabase → SQL Editor → New query → cole tudo → Run.
-- Pode rodar mais de uma vez: o resultado é sempre o mesmo.
--
-- ATENÇÃO: depois disto, o aplicativo de celular só sincroniza com login
-- (versão com a tela de login: entregas/app-entrevistas-login.patch).
-- =====================================================================

begin;

-- 1. Administradores ---------------------------------------------------
create table if not exists public.administradores (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  email      text not null,
  criado_em  timestamptz not null default now()
);

alter table public.administradores enable row level security;
-- (sem FORCE aqui: a função e_admin, que pertence ao dono da tabela, precisa conseguir ler)
alter table public.administradores no force row level security;
revoke all on public.administradores from anon, authenticated;
grant select on public.administradores to authenticated;

drop policy if exists "administrador ve o proprio registro" on public.administradores;
create policy "administrador ve o proprio registro"
  on public.administradores for select to authenticated
  using (user_id = (select auth.uid()));
-- Ninguém inclui/remove administradores pela API: só por este SQL Editor.

-- Função usada pelas regras e pelo site/app para saber se quem está logado é administrador.
create or replace function public.e_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.administradores a where a.user_id = (select auth.uid())
  );
$$;

revoke all on function public.e_admin() from public, anon;
grant execute on function public.e_admin() to authenticated;

-- 2 a 4. Tabelas do aplicativo -------------------------------------------
do $$
declare
  t text;
  p record;
begin
  foreach t in array array['entrevistados', 'entrevistas', 'localizacoes'] loop
    if to_regclass(format('public.%I', t)) is null then
      raise notice 'Tabela public.% não existe (ainda). Pulando.', t;
      continue;
    end if;

    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);

    -- remove TODAS as regras existentes, inclusive as abertas ao público
    for p in select policyname from pg_policies where schemaname = 'public' and tablename = t loop
      execute format('drop policy %I on public.%I', p.policyname, t);
    end loop;

    execute format('revoke all on public.%I from anon', t);
    execute format('revoke all on public.%I from authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);

    execute format(
      'create policy "somente administradores" on public.%I for all to authenticated '
      'using ((select public.e_admin())) with check ((select public.e_admin()))', t);
  end loop;
end $$;

-- 5. Qualquer OUTRA tabela ou view do esquema public: fechada também -------
-- (o aplicativo só usa as três acima; uma tabela esquecida não pode ficar aberta)
do $$
declare
  r record;
begin
  for r in
    select c.relname, c.relkind from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm', 'f')
      and c.relname not in ('entrevistados', 'entrevistas', 'localizacoes', 'administradores')
  loop
    if r.relkind in ('r', 'p') then
      execute format('alter table public.%I enable row level security', r.relname);
    end if;
    execute format('revoke all on public.%I from anon, authenticated', r.relname);
    raise notice 'Fechado para visitantes e usuários comuns: public.%', r.relname;
  end loop;
end $$;

-- 6. Funções do esquema public: ninguém executa pela API, exceto e_admin ----
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.e_admin() to authenticated;

-- 7. Sequências (numeração automática): visitante não usa.
revoke all on all sequences in schema public from anon;

-- 8. O que for criado no futuro neste esquema já nasce fechado ------------
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public revoke execute on functions from public, anon, authenticated;

-- 9. Arquivos (Storage): nenhum bucket público e nenhuma regra para visitante --
do $$
declare
  p record;
begin
  if to_regclass('storage.buckets') is not null then
    update storage.buckets set public = false where public;
    for p in
      select policyname, tablename from pg_policies
      where schemaname = 'storage' and (roles && array['anon', 'public']::name[])
    loop
      execute format('drop policy %I on storage.%I', p.policyname, p.tablename);
      raise notice 'Regra de Storage aberta removida: %', p.policyname;
    end loop;
  end if;
end $$;

commit;

-- =====================================================================
-- CADASTRAR ADMINISTRADORES
-- 1. Authentication → Users → "Add user" → "Create new user"
--    (e-mail + senha forte; marque "Auto Confirm User").
-- 2. Troque os e-mails abaixo e rode só este bloco:
-- =====================================================================
-- insert into public.administradores (user_id, email)
-- select id, email from auth.users
-- where email in ('pessoa1@exemplo.org', 'pessoa2@exemplo.org')
-- on conflict (user_id) do nothing;
--
-- Para remover alguém:
-- delete from public.administradores where email = 'pessoa@exemplo.org';
