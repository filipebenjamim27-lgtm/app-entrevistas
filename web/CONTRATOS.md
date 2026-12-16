# Contratos frontend ↔ backend — para alinhar com o Benjamim

Desde a v2 o site **não depende de banco para funcionar**: o público lê uma planilha publicada
e a equipe atualiza essa planilha pela Área da equipe. Nada foi criado no Supabase.
Esta lista mostra onde o backend entra.

## 1. Login da Área da equipe (Supabase Auth) — necessário

| Uso | Chamada |
|---|---|
| Entrar | `auth.signInWithPassword` |
| Recuperar senha | `auth.resetPasswordForEmail` com `redirectTo` = URL do site (o evento `PASSWORD_RECOVERY` abre a tela de nova senha) |
| Nova senha | `auth.updateUser({ password })` |
| Sessão | `persistSession`, `autoRefreshToken`, fluxo **PKCE** |

**Preciso do Benjamim:**
- URL do projeto e **anon key** (pública). A `service_role` **nunca** vai para o frontend.
- Contas da equipe criadas no painel do Supabase. **Não há cadastro aberto** no site.
- Cadastrar as URLs do site (produção e `http://localhost:5173`) em *Auth → URL Configuration*.

O login é **só para administradores**: depois da senha, o site pergunta ao banco (`rpc('e_admin')`)
se a conta está na tabela `administradores`; se não estiver, sai na hora. Sem Supabase configurado,
o login fica indisponível. A senha de demonstração existe **só** na prévia (`.env.previa`), que não tem banco.

## 2. Publicação da planilha — hoje é manual

Hoje o botão "Gerar arquivo para publicar" baixa `cartografia.xlsx`, já filtrado:
- só lideranças com consentimento;
- a casa arredondada (~1 km) ou removida, conforme a planilha.

Alguém troca esse arquivo na hospedagem, ou usa uma Google Planilha publicada (`VITE_PLANILHA_URL`).

**Proposta para automatizar (a decidir com o Benjamim):**
- bucket público no Storage (ex.: `site/cartografia.xlsx` e `site/fotos/*`);
- política: só usuários da equipe podem gravar; leitura pública;
- o frontend passaria a enviar o arquivo filtrado direto para o bucket (`storage.upload`, com upsert).
  O filtro de consentimento e privacidade **também deveria rodar no servidor** (Edge Function),
  para não depender só do navegador.

## 3. Fotos

Na planilha, a coluna "Foto" aceita um **link público** ou um **nome de arquivo** na pasta `fotos/` do site.
Com o bucket do item 2, o upload das fotos pode ir para o Storage.

## 4. Integração com o aplicativo de campo (repositório `app-entrevistas`) — FEITA

Li o código do app. O "backend" hoje é o próprio app: ele grava no SQLite do celular e o
`services/syncService.ts` envia para o Supabase **três tabelas** (os campos abaixo são exatamente os do app):

| Tabela | Campos |
|---|---|
| `entrevistados` | id, nome, comunidade, data_nascimento, observacoes, criado_em, atualizado_em |
| `entrevistas` | id, entrevistado_id, data_entrevista, local_entrevista, observacoes, respostas, criado_em, atualizado_em |
| `localizacoes` | id, entrevistado_id, entrevista_id, latitude, longitude, precisao, altitude, registrado_em |

O site **só lê** essas tabelas (`src/services/appCampo.ts`), na Área da equipe, botão
"Buscar dados do aplicativo". A junção com a planilha (`src/planilha/importarApp.ts`):

- liga pela coluna nova **"Nº no aplicativo"** (= `entrevistados.id`);
- pessoa nova do app → linha `A0001…` com **"Autoriza publicação?" = Não**;
- o que a equipe escreveu na planilha nunca é apagado (o app só preenche campos vazios);
- `respostas` e `observacoes` vão para **"Respostas e anotações (só equipe)"**, que nunca é publicada;
- `localizacoes` vira a aba **"Pontos GPS"**. No site, os pontos só aparecem se a casa da pessoa estiver como "Exata".

O site público **não** lê o Supabase: lê só o arquivo publicado, que já sai filtrado. Assim, o consentimento
fica garantido mesmo que o banco tenha dados de quem não autorizou.

Nenhuma tabela nova foi criada. Nenhuma alteração no app.

## 5. ⚠️ Segurança do banco do app — URGENTE (passo a passo em `SEGURANCA.md`)

Hoje, com a chave publicável que está no repositório do app, **qualquer pessoa lê, altera e apaga**
as três tabelas (testado com `npm run seguranca`, sem gravar nada). A correção está pronta, mas só
quem tem acesso ao painel do Supabase pode aplicar:

- `supabase/seguranca.sql`: liga e **força** RLS, tira todo acesso de visitantes (`anon`) e deixa
  ler/gravar **só quem está na tabela `administradores`** (função `e_admin()`). Usuário logado que
  não é administrador também não vê nada.
- `entregas/app-entrevistas-login.patch`: o app passa a pedir e-mail e senha de administrador antes
  de sincronizar (sem isso, depois do SQL, o app para de sincronizar).
- `supabase/conferir.sql` e `npm run seguranca`: conferem que ficou tudo fechado.
- **IDs que se repetem entre celulares:** o app usa o `id` autoincremento do SQLite como chave no
  Supabase. Dois celulares criam o "entrevistado 1" e um sobrescreve o outro. Correção sugerida: UUID
  gerado no celular. Até lá, **um celular só**.

## 6. Mapas (serviços externos, sem chave)

- Bases: CARTO Voyager (cartografia), Esri World Imagery (satélite), OSM.
- Relevo 3D: Terrain Tiles (AWS, `s3.amazonaws.com/elevation-tiles-prod`, formato terrarium).
- Para uso intenso em produção, vale contratar um provedor com chave pública restrita por domínio.
- O mapa cartesiano ("mapa da vida") não usa nenhum serviço externo.
