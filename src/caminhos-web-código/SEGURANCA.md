# Segurança — passo a passo (você ou o Benjamim)

O site já está preparado. O que falta só pode ser feito por quem entra no **painel do Supabase**
(supabase.com → projeto do app) e no **GitHub do app**. Leva uns 20 minutos. Faça **antes** de
colocar o site no ar.

> Por que é urgente: hoje, com a chave que está no repositório do app, **qualquer pessoa lê, altera
> e apaga** os entrevistados, as entrevistas e os pontos GPS. Testei com `npm run seguranca`
> (o teste não grava nada).

## 1. Criar as contas de administrador
Supabase → **Authentication → Users → Add user → Create new user**
- E-mail de cada pessoa da equipe que pode entrar e uma senha forte (12+ caracteres, letras e números).
- Marque **Auto Confirm User**.

## 2. Fechar o banco
Supabase → **SQL Editor → New query**
1. Cole todo o conteúdo de `supabase/seguranca.sql` e clique em **Run**.
2. No fim do arquivo há o bloco **CADASTRAR ADMINISTRADORES**: tire os `--`, troque os e-mails pelos
   do passo 1 e rode só esse bloco.
3. Cole `supabase/conferir.sql` e rode: a lista de "acesso de visitante" tem que vir **vazia** e a de
   administradores tem que mostrar as pessoas certas.

Depois disso: visitante não lê nem grava nada; conta logada que **não** é administradora também não.
O script também fecha **qualquer outra** tabela, view ou função do esquema `public`, o que for criado
no futuro e os arquivos públicos do Storage. Se algum outro sistema usar esse mesmo banco, avise antes.

> Testei o script num PostgreSQL local que imita o Supabase: visitante e usuário comum foram
> barrados em tudo (ler, incluir, alterar, apagar, se promover a administrador, view, funções,
> arquivos); o administrador lê e grava normalmente. Rodar duas vezes dá o mesmo resultado.

## 3. Fechar o cadastro e acertar os endereços
Supabase → **Authentication**
- **Sign In / Providers → Email:** desligue **Allow new users to sign up**.
- **URL Configuration:** *Site URL* = endereço do site (ex.: `https://caminhos.org.br`).
  Em *Redirect URLs*, deixe só esse endereço (e `http://localhost:5173` se for testar no computador).
- Recomendado: **Attack Protection → Leaked password protection** ligado, se o plano permitir.

## 4. Atualizar o aplicativo (senão ele para de sincronizar)
Depois do passo 2, o app só sincroniza com login de administrador. A mudança está pronta em
`entregas/app-entrevistas-login.patch`. Na pasta do app:

```bash
git am caminho/para/app-entrevistas-login.patch
```

Depois, gere o app de novo (EAS/Expo) e instale nos celulares. Na tela **Sincronização**, a pessoa
entra com o e-mail e a senha do passo 1.

## 5. Fechar o repositório do app
- GitHub → app-entrevistas → **Settings → General → Change visibility → Private**.
- Tire o `.env` do git (o patch já o põe no `.gitignore`):

```bash
git rm --cached .env
```

```bash
git commit -m "Remove .env do repositório"
```

- A chave publicável não é segredo: depois do passo 2 ela não abre nada. Se quiser trocá-la mesmo
  assim (Settings → API Keys), troque também no app e no `.env.local` do site.

## 6. Conferir
Na pasta do site:

```bash
npm run seguranca
```

Tem que terminar com **"Tudo fechado para visitantes."**. Para gerar o site para publicar, use

```bash
npm run publicar
```

que só gera o site se esse teste passar.

## 7. Hospedagem
Use uma hospedagem que aplique os cabeçalhos gerados no build: **Netlify** ou **Cloudflare Pages**
(`dist/_headers`) ou **Vercel** (`dist/vercel.json`). Sempre com HTTPS.

---

## O que o site já faz
- **Site público** lê só o arquivo publicado, que sai filtrado: só quem autorizou; casa protegida
  (e também os lugares de vida a menos de 1,5 km dela e a moradia atual); sem anotações da equipe,
  sem números internos do app e sem pontos GPS de quem não escolheu casa "Exata". Ele não lê o banco.
  `npm run testar` confere esse filtro.
- **Área da equipe, relatório em PDF e leitura do aplicativo:** só com login de **administrador**.
  Depois da senha, o site pergunta ao banco se a conta é administradora; se não for, sai na hora.
  Não existe cadastro no site. Senha errada e conta sem acesso dão a mesma mensagem.
- A pré-visualização da equipe guarda no navegador só a versão filtrada, e é apagada ao sair.
- Trocar a senha só pelo link do e-mail de recuperação.
- Sem Supabase configurado, o login fica **indisponível** (a senha de demonstração existe só na prévia).
- Sessão expira após **20 minutos** parado; "Sair" encerra a sessão em todos os aparelhos.
- Senha errada várias vezes: espera crescente (e o Supabase também limita tentativas).
- **CSP** e cabeçalhos: o navegador só roda código do próprio site, não deixa o site ser embutido
  em outro (proteção contra clickjacking) e só conversa com o Supabase e os servidores de mapa.
- Links e fotos vindos da planilha passam por filtro (só `https`/`http`); textos nunca viram HTML.
- Dependências sem vulnerabilidades conhecidas (`npm audit`).

## Recomendado para depois (muda a estrutura do banco: decidir com o Benjamim)
- **Papel de entrevistador:** hoje quem sincroniza pelo celular precisa ser administrador, e
  administrador lê e apaga tudo. Um celular perdido com a senha salva seria um risco. O ideal é uma
  tabela `entrevistadores` e uma coluna `criado_por` em cada tabela, para cada pessoa só incluir e
  alterar o que ela mesma registrou. Até lá: poucas contas, senhas fortes e troca de senha se um
  aparelho sumir (Authentication → Users → a pessoa → *Send password recovery*).
- **Fotos:** guarde as fotos na pasta `fotos/` do próprio site em vez de links para outros sites;
  um link externo deixa o outro site saber quem visitou a página.

## Limites que continuam existindo
- O que está **publicado** é público por definição: publique só o que as pessoas autorizaram.
- O código do site é visível para qualquer um (como todo site), mas não contém segredos.
- IDs repetidos entre celulares: até o app usar UUID, sincronize com **um celular só**.
