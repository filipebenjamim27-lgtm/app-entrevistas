import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';

interface Base { rotulo: string; ajuda?: ReactNode; erro?: string | null; opcional?: boolean; className?: string }

function Moldura({ id, rotulo, ajuda, erro, opcional, className = '', children }: Base & { id: string; children: ReactNode }) {
  return (
    <div className={`campo ${className}`}>
      <label htmlFor={id} className="campo__rotulo">{rotulo}{opcional && <span className="opcional"> (opcional)</span>}</label>
      {children}
      {erro ? <span className="campo__erro" id={`${id}-erro`} role="alert">{erro}</span>
        : ajuda ? <span className="campo__ajuda" id={`${id}-ajuda`}>{ajuda}</span> : null}
    </div>
  );
}

const descritoPor = (id: string, erro?: string | null, ajuda?: ReactNode) => (erro ? `${id}-erro` : ajuda ? `${id}-ajuda` : undefined);

export function TextField({ rotulo, ajuda, erro, opcional, className, ...p }: Base & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <Moldura id={id} {...{ rotulo, ajuda, erro, opcional, className }}>
      <input id={id} className="input" aria-invalid={!!erro || undefined} aria-describedby={descritoPor(id, erro, ajuda)} {...p} />
    </Moldura>
  );
}

export function SelectField({ rotulo, ajuda, erro, opcional, className, children, ...p }: Base & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <Moldura id={id} {...{ rotulo, ajuda, erro, opcional, className }}>
      <select id={id} className="select" aria-invalid={!!erro || undefined} aria-describedby={descritoPor(id, erro, ajuda)} {...p}>{children}</select>
    </Moldura>
  );
}

export function TextAreaField({ rotulo, ajuda, erro, opcional, className, ...p }: Base & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <Moldura id={id} {...{ rotulo, ajuda, erro, opcional, className }}>
      <textarea id={id} className="textarea" aria-invalid={!!erro || undefined} aria-describedby={descritoPor(id, erro, ajuda)} {...p} />
    </Moldura>
  );
}
