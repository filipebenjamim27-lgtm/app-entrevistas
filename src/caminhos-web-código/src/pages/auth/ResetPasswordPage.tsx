import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import { auth } from '@/services/auth';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { Alert, Button, TextField } from '@/components/ui';
import { AuthLayout } from './AuthLayout';
import { traduzirErroAuth } from './LoginPage';
const SENHA_MIN = 12;
/** Senha forte: 12+ caracteres, com letras e números (o Supabase também aplica a regra dele). */
const fraca = (s: string) => !/[a-zA-Z]/.test(s) || !/\d/.test(s);

export function ResetPasswordPage() {
  const { concluirRecuperacao, sair, emRecuperacao } = useAuth();
  const avisar = useToast();
  const navegar = useNavigate();
  const [senha, setSenha] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (senha.length < SENHA_MIN) return setErro(`Use pelo menos ${SENHA_MIN} caracteres.`);
    if (fraca(senha)) return setErro('Misture letras e números.');
    if (senha !== confirmar) return setErro('As senhas não conferem.');
    setEnviando(true); setErro(null);
    try {
      await auth.redefinirSenha(senha);
      concluirRecuperacao();
      // encerra a sessão de recuperação: para entrar, login normal (com verificação de administrador)
      await sair();
      avisar('Senha alterada. Entre com a senha nova.');
      navegar('/entrar', { replace: true });
    } catch (err) { setErro(traduzirErroAuth(err)); } finally { setEnviando(false); }
  }

  // Só pelo link do e-mail de recuperação: assim ninguém troca a senha de uma conta
  // num computador que ficou aberto.
  if (!emRecuperacao) {
    return (
      <AuthLayout>
        <h2>Nova senha</h2>
        <p className="muted">Para trocar a senha, peça o link em “Esqueci minha senha” e abra o e-mail recebido.</p>
        <Link to="/recuperar-senha">Esqueci minha senha</Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <h2>Nova senha</h2>
      <p className="muted">Escolha uma senha nova para sua conta.</p>
      <form onSubmit={enviar}>
        <TextField rotulo="Nova senha" type="password" autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} />
        <TextField rotulo="Confirmar nova senha" type="password" autoComplete="new-password" value={confirmar} onChange={(e) => setConfirmar(e.target.value)} />
        {erro && <Alert tipo="erro">{erro}</Alert>}
        <Button type="submit" variante="primario" bloco carregando={enviando} icone={<KeyRound size={16} />}>Salvar nova senha</Button>
      </form>
    </AuthLayout>
  );
}
