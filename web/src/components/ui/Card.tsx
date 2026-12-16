import type { HTMLAttributes, ReactNode } from 'react';

interface Props extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  titulo?: ReactNode;
  acoes?: ReactNode;
  semCorpo?: boolean;
}

export function Card({ titulo, acoes, semCorpo, children, className = '', ...resto }: Props) {
  return (
    <section className={`card ${className}`} {...resto}>
      {(titulo || acoes) && (
        <header className="card__cab">
          {typeof titulo === 'string' ? <h2 style={{ fontSize: '1.08rem' }}>{titulo}</h2> : titulo}
          {acoes}
        </header>
      )}
      {semCorpo ? children : <div className="card__corpo">{children}</div>}
    </section>
  );
}
