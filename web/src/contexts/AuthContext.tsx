import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { auth } from '@/services/auth';
import { previa } from '@/dados/previa';
import type { Usuario } from '@/types/domain';

interface AuthValor {
  usuario: Usuario | null;
  carregando: boolean;
  /** true quando o usuário chegou pelo link de recuperação de senha. */
  emRecuperacao: boolean;
  concluirRecuperacao: () => void;
  entrar: (email: string, senha: string) => Promise<void>;
  sair: () => Promise<void>;
}

const Ctx = createContext<AuthValor | null>(null);
const INATIVIDADE_MS = 20 * 60 * 1000;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [emRecuperacao, setEmRecuperacao] = useState(false);

  // Sai sozinho depois de 20 min sem uso (computador esquecido aberto).
  useEffect(() => {
    if (!usuario) return;
    let t = 0;
    const reiniciar = () => { window.clearTimeout(t); t = window.setTimeout(() => { void auth.sair().then(() => setUsuario(null)); }, INATIVIDADE_MS); };
    const eventos = ['pointerdown', 'keydown', 'scroll', 'visibilitychange'] as const;
    eventos.forEach((e) => window.addEventListener(e, reiniciar, { passive: true }));
    reiniciar();
    return () => { window.clearTimeout(t); eventos.forEach((e) => window.removeEventListener(e, reiniciar)); };
  }, [usuario]);

  useEffect(() => {
    auth.usuarioAtual()
      .then((u) => { setUsuario(u); if (!u) void previa.limpar().catch(() => undefined); }).catch(() => setUsuario(null)).finally(() => setCarregando(false));
    return auth.aoMudar((u, evento) => {
      setUsuario(u);
      if (evento === 'recuperacao') setEmRecuperacao(true);
    });
  }, []);

  const valor = useMemo<AuthValor>(() => ({
    usuario,
    carregando,
    emRecuperacao,
    concluirRecuperacao: () => setEmRecuperacao(false),
    entrar: async (email, senha) => { setUsuario(await auth.entrar(email, senha)); },
    sair: async () => { await auth.sair(); setUsuario(null); },
  }), [usuario, carregando, emRecuperacao]);

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth fora do AuthProvider');
  return v;
}
