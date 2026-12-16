import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Loading } from '@/components/ui';

export function RequireAuth() {
  const { usuario, carregando, emRecuperacao } = useAuth();
  const loc = useLocation();
  if (carregando) return <Loading texto="Verificando sessão…" />;
  if (emRecuperacao) return <Navigate to="/redefinir-senha" replace />;
  if (!usuario) return <Navigate to="/entrar" replace state={{ de: loc.pathname }} />;
  return <Outlet />;
}
