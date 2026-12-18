import type { ReactNode } from 'react';

export function Badge({ tipo = 'neutro', children }: { tipo?: 'ok' | 'aviso' | 'erro' | 'info' | 'neutro'; children: ReactNode }) {
  return <span className={`badge badge--${tipo}`}>{children}</span>;
}
