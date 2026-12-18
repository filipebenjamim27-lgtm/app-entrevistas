import type { ReactNode } from 'react';
import { AlertTriangle, Info, CheckCircle2, Loader2 } from 'lucide-react';

export function Loading({ texto = 'Carregando…' }: { texto?: string }) {
  return <div className="carregando" role="status"><Loader2 className="spin" size={20} aria-hidden /> {texto}</div>;
}

export function EmptyState({ icone, titulo, texto, acao }: { icone: ReactNode; titulo: string; texto?: ReactNode; acao?: ReactNode }) {
  return (
    <div className="vazio">
      <div className="vazio__icone">{icone}</div>
      <h3>{titulo}</h3>
      {texto && <p className="muted" style={{ maxWidth: 420 }}>{texto}</p>}
      {acao}
    </div>
  );
}

type TipoAlerta = 'erro' | 'info' | 'aviso' | 'ok';
const icones = { erro: AlertTriangle, aviso: AlertTriangle, info: Info, ok: CheckCircle2 };

export function Alert({ tipo = 'info', children }: { tipo?: TipoAlerta; children: ReactNode }) {
  const I = icones[tipo];
  return (
    <div className={`alerta alerta--${tipo}`} role={tipo === 'erro' ? 'alert' : undefined}>
      <I size={18} style={{ flex: 'none', marginTop: 1 }} aria-hidden />
      <div>{children}</div>
    </div>
  );
}

export function ErrorState({ erro, aoTentar }: { erro: string; aoTentar?: () => void }) {
  return (
    <Alert tipo="erro">
      <strong>Não foi possível carregar.</strong> {erro}{' '}
      {aoTentar && <button className="btn btn--sm btn--secundario" style={{ marginLeft: 8 }} onClick={aoTentar}>Tentar de novo</button>}
    </Alert>
  );
}
