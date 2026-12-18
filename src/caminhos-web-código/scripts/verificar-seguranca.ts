/**
 * Testa o banco DE FORA, como um visitante sem login (só a chave pública).
 * Uso: npx tsx scripts/verificar-seguranca.ts   (lê .env.local)
 *
 * Os testes de escrita NUNCA gravam nada:
 *  - inclusão com id inválido (o banco recusa antes de gravar);
 *  - alteração/exclusão de um id que não existe (-987654).
 */
import { readFileSync } from 'node:fs';

const env = Object.fromEntries(readFileSync('.env.local', 'utf8').split('\n')
  .filter((l) => /^\s*VITE_/.test(l)).map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }));
const URL_SB = env.VITE_SUPABASE_URL;
const CHAVE = env.VITE_SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_ANON_KEY;
if (!URL_SB || !CHAVE) { console.error('Falta VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY no .env.local'); process.exit(2); }

const h = { apikey: CHAVE, 'Content-Type': 'application/json', Prefer: 'return=minimal' };
let falhas = 0;
const ok = (m: string) => console.log(`  ✔ ${m}`);
const ruim = (m: string) => { falhas++; console.log(`  ✘ ${m}`); };
const negado = (status: number, corpo: string) => status === 401 || status === 403 || /42501|permission denied/i.test(corpo);

async function pedir(metodo: string, caminho: string, corpo?: unknown) {
  const r = await fetch(`${URL_SB}${caminho}`, { method: metodo, headers: h, body: corpo ? JSON.stringify(corpo) : undefined });
  return { status: r.status, corpo: await r.text() };
}

for (const t of ['entrevistados', 'entrevistas', 'localizacoes', 'administradores']) {
  console.log(`\nTabela ${t}`);
  const ler = await pedir('GET', `/rest/v1/${t}?select=*&limit=1`);
  if (ler.status >= 500) { ruim(`banco fora do ar (${ler.status})`); continue; }
  if (negado(ler.status, ler.corpo)) ok('leitura NEGADA a visitantes');
  else if (ler.status === 200 && ler.corpo.trim() === '[]') ok('leitura não devolve nada (filtrada pelo RLS)');
  else if (ler.status === 404 || /PGRST205|does not exist/.test(ler.corpo)) ok('tabela não existe/ não exposta');
  else ruim(`VISITANTE CONSEGUE LER (${ler.status}): ${ler.corpo.slice(0, 80)}…`);

  const incluir = await pedir('POST', `/rest/v1/${t}`, { id: 'nao-e-numero' });
  if (negado(incluir.status, incluir.corpo)) ok('inclusão NEGADA');
  else if (incluir.status === 404) ok('tabela não exposta');
  else ruim(`inclusão NÃO foi negada por permissão (${incluir.status}: ${incluir.corpo.slice(0, 70)}) — nada foi gravado, mas o banco aceitaria`);

  for (const [m, nome] of [['PATCH', 'alteração'], ['DELETE', 'exclusão']] as const) {
    const r = await pedir(m, `/rest/v1/${t}?id=eq.-987654`, m === 'PATCH' ? { id: -987654 } : undefined);
    if (negado(r.status, r.corpo)) ok(`${nome} NEGADA`);
    else if (r.status === 404) ok('tabela não exposta');
    else ruim(`${nome} NÃO foi negada por permissão (${r.status})`);
  }
}

console.log('\nFunção e_admin');
const fn = await pedir('POST', '/rest/v1/rpc/e_admin', {});
if (negado(fn.status, fn.corpo)) ok('visitante não pode chamar');
else if (fn.status === 404) ruim('função e_admin não existe: rode supabase/seguranca.sql');
else ruim(`visitante chamou e_admin (${fn.status}: ${fn.corpo})`);

console.log('\nCadastro aberto (Authentication → Sign In / Providers)');
const cfg = await fetch(`${URL_SB}/auth/v1/settings`, { headers: { apikey: CHAVE } });
const s = (await cfg.json().catch(() => ({}))) as { disable_signup?: boolean };
if (s.disable_signup) ok('cadastro de novas contas DESLIGADO');
else ruim('qualquer pessoa pode criar conta (desligue "Allow new users to sign up"). Os dados continuam protegidos pela tabela administradores, mas feche a porta.');

console.log(falhas ? `\n${falhas} PROBLEMA(S) DE SEGURANÇA.` : '\nTudo fechado para visitantes.');
process.exit(falhas ? 1 : 0);
