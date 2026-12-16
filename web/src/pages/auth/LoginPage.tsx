import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { auth, SENHA_DEMO, ERRO_NAO_ADMIN } from '@/services/auth';
import { Alert, Button, TextField } from '@/components/ui';
import { AuthLayout } from './AuthLayout';

const CHAVE_FALHAS = 'caminhos.login.falhas';
const CHAVE_BLOQUEIO = 'caminhos.login.bloqueio';

export function LoginPage() {
  const { usuario, entrar } = useAuth();
  const navegar = useNavigate();
  const loc = useLocation() as { state?: { de?: string } };
  const [email, setEmail] = useState(auth.demo ? 'equipe@exemplo.org' : '');
  const [senha, setSenha] = useState(auth.demo ? SENHA_DEMO : '');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [bloqueadoAte, setBloqueadoAte] = useState(() => Number(sessionStorage.getItem(CHAVE_BLOQUEIO) ?? 0));

  // só volta para rotas internas conhecidas (evita redirecionamento para fora)
  const destino = loc.state?.de?.startsWith('/painel') ? loc.state.de : '/painel';
  if (usuario) return <Navigate to={destino} replace />;

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    const agora = Date.now();
    if (bloqueadoAte > agora) {
      setErro(`Muitas tentativas. Aguarde ${Math.ceil((bloqueadoAte - agora) / 1000)} segundos.`);
      return;
    }
    setEnviando(true);
    try {
      await entrar(email.trim(), senha);
      sessionStorage.removeItem(CHAVE_FALHAS);
      navegar(destino, { replace: true });
    } catch (err) {
      setSenha('');
      setErro(traduzirErroAuth(err));
      // espera crescente depois de 3 erros (o Supabase também limita tentativas no servidor)
      const falhas = Number(sessionStorage.getItem(CHAVE_FALHAS) ?? 0) + 1;
      sessionStorage.setItem(CHAVE_FALHAS, String(falhas));
      if (falhas >= 3) {
        const ate = Date.now() + Math.min(300, 15 * 2 ** (falhas - 3)) * 1000;
        sessionStorage.setItem(CHAVE_BLOQUEIO, String(ate));
        setBloqueadoAte(ate);
      }
    } finally {
      setEnviando(false);
    }
  }

  if (auth.indisponivel) {
    return (
      <AuthLayout>
        <h2>Área da equipe</h2>
        <Alert tipo="info">A Área da equipe ainda não foi ligada ao banco de dados. Até lá, ninguém consegue entrar.</Alert>
        <div className="auth__links"><Link to="/">Voltar ao site</Link></div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <h2>Área da equipe</h2>
      <p className="muted">Acesso restrito aos administradores do projeto. Visitantes não precisam entrar: <Link to="/">ver o site</Link>.</p>
      {auth.demo && <div style={{ marginTop: 16 }}><Alert tipo="info">Prévia de apresentação, com dados fictícios e sem banco de dados: qualquer e-mail e a senha “{SENHA_DEMO}”. No site de verdade, só administradores cadastrados entram.</Alert></div>}
      <form onSubmit={enviar} noValidate>
        <TextField rotulo="E-mail" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <TextField rotulo="Senha" type="password" autoComplete="current-password" required value={senha} onChange={(e) => setSenha(e.target.value)} />
        {erro && <Alert tipo="erro">{erro}</Alert>}
        <Button type="submit" variante="primario" bloco carregando={enviando} icone={<LogIn size={18} />}>Entrar</Button>
        <div className="auth__links">
          <Link to="/recuperar-senha">Esqueci minha senha</Link>
          <Link to="/">Voltar ao site</Link>
        </div>
      </form>
    </AuthLayout>
  );
}

export function traduzirErroAuth(err: unknown): string {
  const m = err instanceof Error ? err.message : String(err);
  if (/invalid login credentials/i.test(m)) return ERRO_NAO_ADMIN;
  if (/email not confirmed/i.test(m)) return 'Confirme seu e-mail antes de entrar (verifique a caixa de entrada).';
  if (/already registered/i.test(m)) return 'Este e-mail já está cadastrado.';
  if (/password should be at least/i.test(m)) return 'A senha é curta demais.';
  if (/fetch|network/i.test(m)) return 'Sem conexão com o servidor. Verifique sua internet.';
  if (/rate limit|too many/i.test(m)) return 'Muitas tentativas. Aguarde alguns minutos.';
  return m;
}
