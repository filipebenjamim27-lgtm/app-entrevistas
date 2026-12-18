import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

type Variante = 'primario' | 'secundario' | 'fantasma' | 'perigo';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante;
  tamanho?: 'md' | 'sm';
  icone?: ReactNode;
  carregando?: boolean;
  soIcone?: boolean;
  bloco?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variante = 'secundario', tamanho = 'md', icone, carregando, soIcone, bloco, className = '', children, disabled, type = 'button', ...resto },
  ref,
) {
  const cls = ['btn', `btn--${variante}`, tamanho === 'sm' && 'btn--sm', soIcone && 'btn--icone', bloco && 'btn--bloco', className]
    .filter(Boolean).join(' ');
  return (
    <button ref={ref} type={type} className={cls} disabled={disabled || carregando} aria-busy={carregando || undefined} {...resto}>
      {carregando ? <Loader2 size={16} className="spin" aria-hidden /> : icone}
      {children}
    </button>
  );
});
