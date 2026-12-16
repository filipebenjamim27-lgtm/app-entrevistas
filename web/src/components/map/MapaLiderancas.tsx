import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Marker, Polyline, Popup, Tooltip } from 'react-leaflet';
import { ArrowRight } from 'lucide-react';
import type { Lideranca, LugarVida } from '@/types/domain';
import { BaseMap, VoarPara } from './BaseMap';
import { iconePino } from './icones';
import { origemCartografia, posicionar } from '@/utils/lugares';
import { iniciais } from '@/utils/format';
import { urlFoto } from '@/dados/AcervoContext';
import type { LatLng } from '@/utils/geo';

interface Props {
  liderancas: Lideranca[];
  lugaresDe: (id: string) => LugarVida[];
  selecionada: string | null;
  aoSelecionar: (id: string | null) => void;
  caminhos: boolean;
}

/** Mapa geral: um pino por liderança (na casa, aproximada) e, opcionalmente, os caminhos de vida de todas. */
export function MapaLiderancas({ liderancas, lugaresDe, selecionada, aoSelecionar, caminhos }: Props) {
  const comCasa = liderancas.filter((l) => l.latitude != null && l.longitude != null);
  const trilhas = useMemo(() => liderancas.map((l) => {
    const lug = lugaresDe(l.id);
    const pos = posicionar(lug, origemCartografia(l, lug)).filter((p) => p.geo).map((p) => [p.geo!.lat, p.geo!.lng] as [number, number]);
    return { id: l.id, pos };
  }).filter((t) => t.pos.length > 1), [liderancas, lugaresDe]);

  const enquadrar = useMemo<LatLng[]>(() => comCasa.map((l) => ({ lat: l.latitude!, lng: l.longitude! })), [comCasa]);
  const sel = comCasa.find((l) => l.id === selecionada);

  return (
    <BaseMap enquadrar={enquadrar} zoom={10}>
      {caminhos && trilhas.map((t) => {
        const ativa = t.id === selecionada;
        return <Polyline key={`${t.id}-${ativa}`} positions={t.pos}
          pathOptions={ativa ? { color: '#B5532D', weight: 3.5, opacity: 0.95, className: 'trilha-vida' } : { color: '#8C6A1E', weight: 1.6, opacity: 0.45, dashArray: '2 6' }} />;
      })}
      {comCasa.map((l) => {
        const ativa = l.id === selecionada;
        return (
          <Marker key={l.id} position={[l.latitude!, l.longitude!]} zIndexOffset={ativa ? 1000 : 0}
            icon={iconePino(ativa ? '#E08A1E' : '#B5532D', iniciais(l.apelido || l.nome))}
            eventHandlers={{ click: () => aoSelecionar(l.id), popupclose: () => ativa && aoSelecionar(null) }}>
            <Tooltip direction="top" offset={[0, -38]}>{l.apelido || l.nome}</Tooltip>
            <Popup minWidth={240} maxWidth={280}>
              <div className="popup-lideranca">
                {l.foto && <img src={urlFoto(l.foto)} alt="" className="popup-lideranca__foto" />}
                <div className="popup__tit">{l.nome}</div>
                <div className="popup__sub">{[l.papel, l.comunidade].filter(Boolean).join(' · ')}</div>
                {l.resumo && <p style={{ margin: '8px 0 10px' }}>{l.resumo}</p>}
                <Link to={`/lideranca/${l.id}`} className="btn btn--primario btn--sm">Conhecer a história <ArrowRight size={14} /></Link>
              </div>
            </Popup>
          </Marker>
        );
      })}
      <VoarPara ponto={sel ? { lat: sel.latitude!, lng: sel.longitude! } : null} zoom={12} />
    </BaseMap>
  );
}
