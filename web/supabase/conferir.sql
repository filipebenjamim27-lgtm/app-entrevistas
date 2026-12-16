-- =====================================================================
-- Conferência: rode no SQL Editor depois de seguranca.sql.
-- =====================================================================

-- 1. Toda tabela do esquema public com RLS ligado. Deve voltar VAZIO:
select c.relname as tabela_sem_rls
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind in ('r', 'p') and not c.relrowsecurity;

-- 2. Regras: só "somente administradores" nas três tabelas e a de administradores.
select tablename, policyname, roles, cmd from pg_policies where schemaname = 'public' order by tablename;

-- 3. Visitante (anon) sem nenhum privilégio. Deve voltar VAZIO:
select table_name, privilege_type from information_schema.role_table_grants
where grantee in ('anon', 'PUBLIC') and table_schema = 'public';

-- 4. Usuário logado: só select/insert/update/delete nas três tabelas e select em administradores.
select table_name, privilege_type from information_schema.role_table_grants
where grantee = 'authenticated' and table_schema = 'public' order by table_name;

-- 5. Funções que visitantes ou usuários comuns executam. Deve voltar só e_admin (para authenticated):
select p.proname, r.rolname
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
cross join (values ('anon'), ('authenticated')) as r(rolname)
where n.nspname = 'public' and has_function_privilege(r.rolname, p.oid, 'execute');

-- 6. Arquivos: nenhum bucket público e nenhuma regra para visitante. Devem voltar VAZIOS:
select id, name from storage.buckets where public;
select policyname, tablename, roles from pg_policies
where schemaname = 'storage' and (roles && array['anon', 'public']::name[]);

-- 7. Administradores cadastrados:
select email, criado_em from public.administradores order by criado_em;
