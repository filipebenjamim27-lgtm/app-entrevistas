import { lazy } from 'react';
import { createHashRouter, Navigate, Outlet, RouterProvider } from 'react-router-dom';
import { RequireAuth } from '@/components/layout/RequireAuth';
import { AuthProvider } from '@/contexts/AuthContext';
import { SiteLayout } from '@/pages/publico/SiteLayout';
import { HomePage } from '@/pages/publico/HomePage';

/*
 * HashRouter: funciona em qualquer hospedagem estática (sem configurar o servidor).
 * Site público: / e /lideranca/:id — sem login.
 * Área da equipe: /painel (login), /entrar, /recuperar-senha, /redefinir-senha.
 */
const p = <T,>(f: () => Promise<Record<string, T>>, nome: string) =>
  lazy(() => f().then((m) => ({ default: m[nome] as React.ComponentType })));

const Perfil = p(() => import('@/pages/publico/PerfilPage'), 'PerfilPage');
const Login = p(() => import('@/pages/auth/LoginPage'), 'LoginPage');
const Recuperar = p(() => import('@/pages/auth/ForgotPasswordPage'), 'ForgotPasswordPage');
const Redefinir = p(() => import('@/pages/auth/ResetPasswordPage'), 'ResetPasswordPage');
const Painel = p(() => import('@/pages/painel/PainelPage'), 'PainelPage');

const ComAuth = () => <AuthProvider><Outlet /></AuthProvider>;

const router = createHashRouter([
  {
    element: <SiteLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'lideranca/:id', element: <Perfil /> },
    ],
  },
  {
    element: <ComAuth />,
    children: [
      { path: 'entrar', element: <Login /> },
      { path: 'recuperar-senha', element: <Recuperar /> },
      { path: 'redefinir-senha', element: <Redefinir /> },
      { element: <RequireAuth />, children: [{ path: 'painel', element: <Painel /> }] },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
]);

export function App() {
  return <RouterProvider router={router} />;
}
