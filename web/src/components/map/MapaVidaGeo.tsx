import { useEffect, useMemo } from 'react';
import { Marker, Polyline, Popup, Tooltip, useMapEvents } from 'react-leaflet';
import { BaseMap, VoarPara } from './BaseMap';
import { iconeLugar, iconePino } from './icones';
import { LegendaLugares } from './LegendaLugares';
import { TIPOS_LUGAR, periodo, type LugarPosicionado } from '@/utils/lugares';
import type { LatLng } from '@/utils/geo';

interface Props {
  posicionados: LugarPosicionado[];
  origem: LatLng | null;
  nomeOrigem?: string;
  selecionado: string | null;
  aoSelecionar: (id: string) => void;
  /** ids visíveis no momento (tocador do tempo). */
  visiveis: Set<string>;
  sobreposicao?: React.ReactNode;
  /** Modo "escolher no mapa": clique devolve a coordenada. */
  aoClicarMapa?: (p: LatLng) => void;
}

/** Cartografia de vida sobre o mapa geográfico real. */
export function MapaVidaGeo({ posicionados, origem, nomeOrigem, selecionado, aoSelecionar, visiveis, sobreposicao, aoClicarMapa }: Props) {
  const comGeo = posicionados.filter((p) => p.geo);
  const mostrados = comGeo.filter((p) => visiveis.has(p.lugar.id));
  const caminho = mostrados.map((p) => [p.geo!.lat, p.geo!.lng] as [number, number]);
  const todos = useMemo(() => [...comGeo.map((p) => p.geo!), ...(origem ? [origem] : [])], [comGeo, origem]);
  const sel = comGeo.find((p) => p.lugar.id === selecionado);

  return (
    <BaseMap enquadrar={todos} sobreposicao={<>
      <LegendaLugares tipos={comGeo.map((p) => p.lugar.tipo)} />
      {sobreposicao}
    </>}>
      {caminho.length > 1 && <>
        <Polyline positions={caminho} pathOptions={{ color: '#3B2418', weight: 7, opacity: 0.12 }} />
        <Polyline positions={caminho} pathOptions={{ color: '#B5532D', weight: 3.5, opacity: 0.95, className: 'trilha-vida' }} />
      </>}
      {origem && (
        <Marker position={[origem.lat, origem.lng]} icon={iconePino('#3B2418', '⌂')} zIndexOffset={-100}>
          <Tooltip direction="top" offset={[0, -36]}>{nomeOrigem ?? 'Referência'}</Tooltip>
        </Marker>
      )}
      {mostrados.map((p) => {
        const n = posicionados.indexOf(p) + 1;
        const ativo = p.lugar.id === selecionado;
        return (
          <Marker key={p.lugar.id} position={[p.geo!.lat, p.geo!.lng]} zIndexOffset={ativo ? 1000 : n}
            icon={iconeLugar(p.lugar.tipo, n, { ativo, aproximado: p.aproximado, rotulo: ativo ? p.lugar.nome : undefined })}
            eventHandlers={{ click: () => aoSelecionar(p.lugar.id) }}>
            {/* Só o lugar ativo leva rótulo fixo — evita sobreposição; os demais mostram o nome ao passar o mouse. */}
            {!ativo && <Tooltip direction="top" offset={[0, -14]}>{n}. {p.lugar.nome}</Tooltip>}
            <Popup>
              <div className="popup__tit">{p.lugar.nome}</div>
              <div className="popup__sub">{TIPOS_LUGAR[p.lugar.tipo].rotulo} · {periodo(p.lugar)}</div>
              {p.lugar.relato && <p className="citacao" style={{ fontSize: '.88rem', marginTop: 8 }}>“{p.lugar.relato}”</p>}
              {p.aproximado && <p className="small muted" style={{ marginTop: 6 }}>Posição aproximada, a partir do mapa cartesiano.</p>}
            </Popup>
          </Marker>
        );
      })}
      <VoarPara ponto={sel?.geo ?? null} />
      {aoClicarMapa && <CapturarClique aoClicar={aoClicarMapa} />}
    </BaseMap>
  );
}

function CapturarClique({ aoClicar }: { aoClicar: (p: LatLng) => void }) {
  const map = useMapEvents({ click: (e) => aoClicar({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  useEffect(() => {
    const el = map.getContainer();
    el.style.cursor = 'crosshair';
    return () => { el.style.cursor = ''; };
  }, [map]);
  return null;
}
