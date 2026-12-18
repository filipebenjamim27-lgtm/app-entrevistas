import { TIPOS_LUGAR } from '@/utils/lugares';
import type { TipoLugar } from '@/types/domain';

/** Legenda só com os tipos presentes — tipo nunca é comunicado só pela cor (há glifo e rótulo). */
export function LegendaLugares({ tipos, gps = 0, className = 'mapa-painel mapa-legenda' }: { tipos: TipoLugar[]; gps?: number; className?: string }) {
  const unicos = [...new Set(tipos)];
  if (!unicos.length) return null;
  return (
    <div className={className} aria-label="Legenda">
      {unicos.map((t) => (
        <div key={t} className="mapa-legenda__item">
          <span className="mapa-legenda__simbolo" style={{ background: TIPOS_LUGAR[t].cor }}>{TIPOS_LUGAR[t].glifo}</span>
          {TIPOS_LUGAR[t].rotulo}
        </div>
      ))}
      <div className="mapa-legenda__item muted" style={{ marginTop: 4 }}>
        <span className="mapa-legenda__simbolo" style={{ background: 'transparent', border: '2px dashed #7D6C5E' }} />
        Posição aproximada (sem GPS)
      </div>
      {gps > 0 && (
        <div className="mapa-legenda__item">
          <span className="mapa-legenda__simbolo" style={{ background: '#1478A0', width: 10, height: 10, margin: '0 4px', boxShadow: '0 0 0 2px #fff' }} />
          {gps} pontos GPS das entrevistas
        </div>
      )}
    </div>
  );
}
