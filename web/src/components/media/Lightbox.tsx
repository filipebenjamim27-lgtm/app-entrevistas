import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { Foto } from '@/types/domain';
import { urlFoto } from '@/dados/AcervoContext';
import { Button } from '@/components/ui';

/** Foto em tamanho grande, com legenda e crédito. Setas do teclado navegam; Esc fecha. */
export function Lightbox({ fotos, indice, aoMudar }: { fotos: Foto[]; indice: number | null; aoMudar: (i: number | null) => void }) {
  const f = indice != null ? fotos[indice] : null;

  useEffect(() => {
    if (indice == null) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') aoMudar(null);
      if (e.key === 'ArrowRight') aoMudar((indice + 1) % fotos.length);
      if (e.key === 'ArrowLeft') aoMudar((indice - 1 + fotos.length) % fotos.length);
    };
    document.addEventListener('keydown', tecla);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', tecla); document.body.style.overflow = ''; };
  }, [indice, fotos.length, aoMudar]);

  if (!f || indice == null) return null;
  return createPortal(
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={f.legenda ?? 'Foto'}>
      <div className="lightbox__palco" onClick={(e) => e.target === e.currentTarget && aoMudar(null)}>
        <img src={urlFoto(f.arquivo)} alt={f.legenda ?? ''} />
        {fotos.length > 1 && <>
          <button className="lightbox__nav lightbox__nav--ant" onClick={() => aoMudar((indice - 1 + fotos.length) % fotos.length)} aria-label="Anterior"><ChevronLeft /></button>
          <button className="lightbox__nav lightbox__nav--prox" onClick={() => aoMudar((indice + 1) % fotos.length)} aria-label="Próxima"><ChevronRight /></button>
        </>}
      </div>
      <aside className="lightbox__painel" style={{ position: 'relative' }}>
        <Button className="lightbox__fechar" variante="fantasma" soIcone onClick={() => aoMudar(null)} aria-label="Fechar"><X /></Button>
        <div>
          <div className="cabecalho-pagina__sobre">Foto {indice + 1} de {fotos.length}</div>
          <h2 style={{ paddingRight: 40 }}>{f.legenda || 'Sem legenda'}</h2>
          {f.credito && <p className="muted small" style={{ marginTop: 8 }}>Crédito: {f.credito}</p>}
        </div>
      </aside>
    </div>,
    document.body,
  );
}
