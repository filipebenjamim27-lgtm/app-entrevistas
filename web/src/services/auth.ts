/**
 * Login da Área da equipe.
 *  - Produção: Supabase Auth + verificação de ADMINISTRADOR (função e_admin no banco).
 *    Quem não está na tabela "administradores" é desconectado na hora.
 *    A proteção de verdade está no banco (RLS): mesmo burlando esta tela, sem ser
 *    administrador o banco não entrega nem aceita nada. Ver supabase/seguranca.sql.
 *  - Prévia de apresentação (VITE_MODO_DEMO=sim, sem Supabase): senha fixa, dados fictícios.
 *  - Sem Supabase e sem prévia: ninguém entra.
 */
import { authDemo, loginIndisponivel } from '@/config/env';
import { previa } from '@/dados/previa';
import { obterSupabase } from '@/lib/supabase';
import type { Usuario } from '@/types/domain';

export const SENHA_DEMO = authDemo ? 'reconcavo' : '';
const CHAVE_DEMO = 'caminhos.demo.usuario';

type Ouvinte = (u: Usuario | null, evento?: 'recuperacao') => void;
const ouvintesDemo = new Set<Ouvinte>();

const paraUsuario = (u: { id: string; email?: string; user_metadata?: { nome?: string } } | null): Usuario | null =>
  u ? { id: u.id, email: u.email ?? '', nome: u.user_metadata?.nome ?? null } : null;

// Mesma mensagem da senha errada: não revela a quem tenta adivinhar que a senha estava certa.
export const ERRO_NAO_ADMIN = 'E-mail ou senha incorretos, ou conta sem acesso de administrador.';
export const ERRO_BANCO_SEM_SEGURANCA = 'O banco ainda não está com a proteção ativada (falta rodar supabase/seguranca.sql). Por segurança, ninguém entra até isso ser feito.';

/** Pergunta ao BANCO se quem está logado é administrador. */
async function eAdmin(): Promise<boolean> {
  const sb = await obterSupabase();
  const { data, error } = await sb.rpc('e_admin');
  if (error) {
    if (/e_admin|PGRST202|404/i.test(`${error.code} ${error.message}`)) throw new Error(ERRO_BANCO_SEM_SEGURANCA);
    throw new Error(error.message);
  }
  return data === true;
}

export const auth = {
  demo: authDemo,
  indisponivel: loginIndisponivel,

  async usuarioAtual(): Promise<Usuario | null> {
    if (authDemo) {
      const s = sessionStorage.getItem(CHAVE_DEMO);
      return s ? (JSON.parse(s) as Usuario) : null;
    }
    if (loginIndisponivel) return null;
    const sb = await obterSupabase();
    const { data } = await sb.auth.getSession();
    if (!data.session) return null;
    // confere no servidor (getUser valida o token) e o papel de administrador
    const { data: u, error } = await sb.auth.getUser();
    if (error || !u.user || !(await eAdmin().catch(() => false))) {
      await sb.auth.signOut();
      return null;
    }
    return paraUsuario(u.user);
  },

  async entrar(email: string, senha: string): Promise<Usuario> {
    if (loginIndisponivel) throw new Error('A Área da equipe ainda não está configurada.');
    if (authDemo) {
      if (senha.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase() !== SENHA_DEMO) throw new Error('Invalid login credentials');
      const u: Usuario = { id: 'demo', email, nome: 'Equipe (demonstração)' };
      sessionStorage.setItem(CHAVE_DEMO, JSON.stringify(u));
      ouvintesDemo.forEach((f) => f(u));
      return u;
    }
    const sb = await obterSupabase();
    const { data, error } = await sb.auth.signInWithPassword({ email, password: senha });
    if (error) throw new Error(error.message);
    let admin = false;
    try { admin = await eAdmin(); } catch (e) { await sb.auth.signOut(); throw e; }
    if (!admin) { await sb.auth.signOut(); throw new Error(ERRO_NAO_ADMIN); }
    return paraUsuario(data.user)!;
  },

  async recuperarSenha(email: string) {
    if (authDemo || loginIndisponivel) return;
    const { error } = await (await obterSupabase()).auth.resetPasswordForEmail(email, {
      redirectTo: `${location.origin}${location.pathname}`,
    });
    if (error) throw new Error(error.message);
  },

  async redefinirSenha(novaSenha: string) {
    if (authDemo || loginIndisponivel) return;
    const { error } = await (await obterSupabase()).auth.updateUser({ password: novaSenha });
    if (error) throw new Error(error.message);
  },

  async sair() {
    // a pré-visualização é da sessão de quem estava logado: some junto
    await previa.limpar().catch(() => undefined);
    if (authDemo) {
      sessionStorage.removeItem(CHAVE_DEMO);
      ouvintesDemo.forEach((f) => f(null));
      return;
    }
    if (loginIndisponivel) return;
    // 'global' encerra a sessão em todos os aparelhos e invalida o token de renovação
    await (await obterSupabase()).auth.signOut({ scope: 'global' }).catch(async () => (await obterSupabase()).auth.signOut({ scope: 'local' }));
  },

  aoMudar(cb: Ouvinte): () => void {
    if (authDemo) {
      ouvintesDemo.add(cb);
      return () => ouvintesDemo.delete(cb);
    }
    if (loginIndisponivel) return () => {};
    let desfazer = () => {};
    let ativo = true;
    obterSupabase().then((sb) => {
      if (!ativo) return;
      const { data } = sb.auth.onAuthStateChange((e, s) => {
        if (e === 'PASSWORD_RECOVERY') { cb(paraUsuario(s?.user ?? null), 'recuperacao'); return; }
        if (!s) { cb(null); return; }
        // nunca bloquear dentro do callback do Supabase: confere o papel em seguida
        setTimeout(() => {
          eAdmin().then((ok) => {
            if (ok) cb(paraUsuario(s.user));
            else { cb(null); void sb.auth.signOut(); }
          }).catch(() => cb(null));
        }, 0);
      });
      desfazer = () => data.subscription.unsubscribe();
    });
    return () => { ativo = false; desfazer(); };
  },
};
