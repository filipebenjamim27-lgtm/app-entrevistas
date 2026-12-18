import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Send } from 'lucide-react';
import { auth } from '@/services/auth';
import { Alert, Button, TextField } from '@/components/ui';
import { AuthLayout } from './AuthLayout';
import { traduzirErroAuth } from './LoginPage';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [estado, setEstado] = useState<'idle' | 'enviando' | 'ok'>('idle');
  const [erro, setErro] = useState<string | null>(null);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setEstado('enviando'); setErro(null);
    try { await auth.recuperarSenha(email.trim()); setEstado('ok'); }
    catch (err) { setErro(traduzirErroAuth(err)); setEstado('idle'); }
  }

  return (
    <AuthLayout>
      <h2>Recuperar senha</h2>
      <p className="muted">Enviaremos um link para você criar uma nova senha.</p>
      <form onSubmit={enviar}>
        {estado === 'ok' ? (
          // Mensagem neutra: não revela se o e-mail existe ou não.
          <Alert tipo="ok">Se houver uma conta com <strong>{email}</strong>, você receberá o link em instantes.</Alert>
        ) : (
          <>
            <TextField rotulo="E-mail" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            {erro && <Alert tipo="erro">{erro}</Alert>}
            <Button type="submit" variante="primario" bloco carregando={estado === 'enviando'} icone={<Send size={16} />}>Enviar link</Button>
          </>
        )}
        <div className="auth__links"><Link to="/entrar">Voltar ao login</Link></div>
      </form>
    </AuthLayout>
  );
}
