import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  Map as MapaGL, Marker, Popup, NavigationControl, FullscreenControl, ScaleControl, LngLatBounds,
  type GeoJSONSource, type MapGeoJSONFeature,
} from 'maplibre-gl';
import { ArrowRight, Globe2, Maximize, Mountain } from 'lucide-react';
import type { Lideranca, LugarVida } from '@/types/domain';
import { estilo, type Base, mostrarQuilombolas, lerQuilombo, COR_QUILOMBO, COR_QUILOMBO_CERT, type Quilombo } from './estiloGL';
import { origemCartografia, posicionar } from '@/utils/lugares';
import { FichaQuilombo } from './FichaQuilombo';
import { iniciais } from '@/utils/format';
import { urlFoto } from '@/dados/AcervoContext';

/**
 * Mapa geral (MapLibre GL, código aberto):
 *  - pinos agrupados quando estão perto (o número diz quantas lideranças há ali; clique para abrir);
 *  - caminhos de vida de todas, com o da pessoa escolhida em destaque;
 *  - fundo cartográfico ou satélite, e relevo 3D opcional;
 *  - ao escolher alguém (no mapa ou na lista), a câmera voa até a pessoa e abre o cartão.
 * Sem WebGL, chama aoFalhar e a seção usa o mapa 2D (Leaflet).
 */
interface Props {
  liderancas: Lideranca[];
  lugaresDe: (id: string) => LugarVida[];
  selecionada: string | null;
  aoSelecionar: (id: string | null) => void;
  caminhos: boolean;
  aoFalhar: () => void;
}

const RECONCAVO: [[number, number], [number, number]] = [[-39.45, -13.15], [-38.45, -12.2]];
const COR = '#B5532D';
const COR_ATIVA = '#E08A1E';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

function elementoPino(l: Lideranca) {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'pino pino--gl';
  el.setAttribute('aria-label', `${l.nome}, ${l.comunidade}`);
  el.title = l.apelido || l.nome;
  el.innerHTML = `<div class="pino__gota" style="background:${COR}"></div><div class="pino__conteudo">${esc(iniciais(l.apelido || l.nome))}</div><div class="pino__sombra"></div>`;
  return el;
}

function elementoGrupo(n: number) {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = 'grupo-pinos';
  el.style.setProperty('--tam', `${Math.min(64, 34 + Math.sqrt(n) * 7)}px`);
  el.setAttribute('aria-label', `${n} lideranças aqui. Clique para aproximar.`);
  el.innerHTML = `<span>${n}</span>`;
  return el;
}

export function MapaGeralGL({ liderancas, lugaresDe, selecionada, aoSelecionar, caminhos, aoFalhar }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const mapa = useRef<MapaGL | null>(null);
  const marcadores = useRef(new Map<string, Marker>());
  const popup = useRef<Popup | null>(null);
  const [noPopup, setNoPopup] = useState<{ el: HTMLElement; l: Lideranca } | null>(null);
  const [base, setBase] = useState<Base>('cartografia');
  const [relevo, setRelevo] = useState(false);
  const [carregado, setCarregado] = useState(false);
  const [quilombos, setQuilombos] = useState(true);
  const [noQuilombo, setNoQuilombo] = useState<{ el: HTMLElement; q: Quilombo } | null>(null);
  const quilombosRef = useRef(quilombos);
  quilombosRef.current = quilombos;
  const aoSel = useRef(aoSelecionar);
  aoSel.current = aoSelecionar;

  const comCasa = useMemo(() => liderancas.filter((l) => l.latitude != null && l.longitude != null), [liderancas]);
  const porId = useMemo(() => new Map(comCasa.map((l) => [l.id, l])), [comCasa]);

  const pontosGeo = useMemo<GeoJSON.FeatureCollection>(() => ({
    type: 'FeatureCollection',
    features: comCasa.map((l) => ({ type: 'Feature', properties: { id: l.id }, geometry: { type: 'Point', coordinates: [l.longitude!, l.latitude!] } })),
  }), [comCasa]);

  const trilhasGeo = useMemo<GeoJSON.FeatureCollection>(() => ({
    type: 'FeatureCollection',
    features: liderancas.flatMap((l) => {
      const lug = lugaresDe(l.id);
      const c = posicionar(lug, origemCartografia(l, lug)).filter((p) => p.geo).map((p) => [p.geo!.lng, p.geo!.lat]);
      return c.length > 1 ? [{ type: 'Feature' as const, properties: { id: l.id }, geometry: { type: 'LineString' as const, coordinates: c } }] : [];
    }),
  }), [liderancas, lugaresDe]);

  const dados = useRef({ pontosGeo, trilhasGeo, caminhos, selecionada });
  dados.current = { pontosGeo, trilhasGeo, caminhos, selecionada };

  function enquadrar(m: MapaGL, animar: boolean) {
    const b = new LngLatBounds();
    dados.current.pontosGeo.features.forEach((f) => b.extend((f.geometry as GeoJSON.Point).coordinates as [number, number]));
    if (b.isEmpty()) { m.fitBounds(RECONCAVO, { duration: animar ? 1200 : 0 }); return; }
    m.fitBounds(b, { padding: 70, maxZoom: 11.5, duration: animar ? 1400 : 0, pitch: m.getPitch() });
  }

  /** (Re)cria fontes e camadas — também depois de trocar o fundo. */
  function montarCamadas(m: MapaGL) {
    const d = dados.current;
    if (!m.getSource('trilhas')) {
      m.addSource('trilhas', { type: 'geojson', data: d.trilhasGeo });
      m.addLayer({ id: 'trilhas', type: 'line', source: 'trilhas', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#8C6A1E', 'line-width': 1.6, 'line-opacity': 0.5, 'line-dasharray': [1, 3] } });
      m.addLayer({ id: 'trilha-ativa-sombra', type: 'line', source: 'trilhas', filter: ['==', ['get', 'id'], ''], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#24150E', 'line-width': 8, 'line-opacity': 0.18, 'line-blur': 2 } });
      m.addLayer({ id: 'trilha-ativa', type: 'line', source: 'trilhas', filter: ['==', ['get', 'id'], ''], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': COR, 'line-width': 3.5 } });
    }
    if (!m.getSource('liderancas')) {
      m.addSource('liderancas', { type: 'geojson', data: d.pontosGeo, cluster: true, clusterRadius: 34, clusterMaxZoom: 11 });
      // camada invisível: só para o MapLibre calcular os grupos; o desenho é feito com marcadores HTML
      m.addLayer({ id: 'liderancas-calc', type: 'circle', source: 'liderancas', paint: { 'circle-radius': 0, 'circle-opacity': 0 } });
    }
    aplicarVisibilidade(m);
    mostrarQuilombolas(m, quilombosRef.current);
  }

  function aplicarVisibilidade(m: MapaGL) {
    const { caminhos: c, selecionada: s } = dados.current;
    if (!m.getLayer('trilhas')) return;
    m.setLayoutProperty('trilhas', 'visibility', c ? 'visible' : 'none');
    m.setFilter('trilha-ativa', ['==', ['get', 'id'], s ?? '']);
    m.setFilter('trilha-ativa-sombra', ['==', ['get', 'id'], s ?? '']);
  }

  /** Marcadores HTML para grupos e pinos visíveis. */
  function atualizarMarcadores(m: MapaGL) {
    if (!m.getSource('liderancas')) return;
    const vistos = new Set<string>();
    const feats = m.querySourceFeatures('liderancas') as MapGeoJSONFeature[];
    for (const f of feats) {
      const p = f.properties as Record<string, unknown>;
      const coord = (f.geometry as GeoJSON.Point).coordinates as [number, number];
      const chave = p.cluster ? `g${p.cluster_id}` : `p${p.id}`;
      if (vistos.has(chave)) continue;
      vistos.add(chave);
      if (marcadores.current.has(chave)) continue;
      let mk: Marker;
      if (p.cluster) {
        const el = elementoGrupo(Number(p.point_count));
        el.addEventListener('click', async (e) => {
          e.stopPropagation();
          const z = await (m.getSource('liderancas') as GeoJSONSource).getClusterExpansionZoom(Number(p.cluster_id));
          m.easeTo({ center: coord, zoom: z + 0.3, duration: 700 });
        });
        mk = new Marker({ element: el }).setLngLat(coord);
      } else {
        const l = porIdRef.current.get(String(p.id));
        if (!l) continue;
        const el = elementoPino(l);
        el.addEventListener('click', (e) => { e.stopPropagation(); aoSel.current(l.id); });
        mk = new Marker({ element: el, anchor: 'bottom' }).setLngLat(coord);
      }
      mk.addTo(m);
      marcadores.current.set(chave, mk);
    }
    marcadores.current.forEach((mk, k) => { if (!vistos.has(k)) { mk.remove(); marcadores.current.delete(k); } });
    destacar();
  }

  const porIdRef = useRef(porId);
  porIdRef.current = porId;

  function destacar() {
    marcadores.current.forEach((mk, k) => {
      const ativo = k === `p${dados.current.selecionada}`;
      const el = mk.getElement();
      el.classList.toggle('pino--ativo', ativo);
      const gota = el.querySelector<HTMLElement>('.pino__gota');
      if (gota) gota.style.background = ativo ? COR_ATIVA : COR;
      el.style.zIndex = ativo ? '5' : '';
    });
  }

  // cria o mapa uma vez
  useEffect(() => {
    if (!ref.current) return;
    let m: MapaGL;
    try {
      m = new MapaGL({ container: ref.current, style: estilo('cartografia', false), bounds: RECONCAVO, minZoom: 1, maxZoom: 17, maxPitch: 75, attributionControl: { compact: true }, cooperativeGestures: false });
    } catch {
      aoFalhar();
      return;
    }
    m.addControl(new NavigationControl({ visualizePitch: true }), 'top-right');
    m.addControl(new FullscreenControl(), 'top-right');
    m.addControl(new ScaleControl({ unit: 'metric' }), 'bottom-right');
    // ficha da comunidade quilombola (dados do IBGE, só texto)
    let fichaQ: Popup | null = null;
    m.on('click', 'quilombolas', (e) => {
      const q = lerQuilombo(e.features?.[0]?.properties as Record<string, unknown>);
      const g = e.features?.[0]?.geometry as GeoJSON.Point | undefined;
      if (!q || !g) return;
      e.originalEvent.stopPropagation();
      fichaQ?.remove();
      const el = document.createElement('div');
      fichaQ = new Popup({ offset: 10, maxWidth: '260px', focusAfterOpen: false }).setLngLat(g.coordinates as [number, number]).setDOMContent(el).addTo(m);
      fichaQ.on('close', () => setNoQuilombo((x) => (x?.el === el ? null : x)));
      setNoQuilombo({ el, q });
    });
    m.on('mouseenter', 'quilombolas', () => { m.getCanvas().style.cursor = 'pointer'; });
    m.on('mouseleave', 'quilombolas', () => { m.getCanvas().style.cursor = ''; });
    m.on('style.load', () => montarCamadas(m));
    m.on('load', () => { enquadrar(m, false); setCarregado(true); });
    let pendente = false;
    m.on('render', () => {
      if (pendente || !m.isSourceLoaded('liderancas')) return;
      pendente = true;
      requestAnimationFrame(() => { pendente = false; atualizarMarcadores(m); });
    });
    m.on('click', (e) => {
      if (m.getLayer('quilombolas') && m.queryRenderedFeatures(e.point, { layers: ['quilombolas'] }).length) return;
      aoSel.current(null);
    });
    m.on('error', (e) => { const msg = String(e.error?.message ?? ''); if (/webgl/i.test(msg)) aoFalhar(); else if (!/fetch|ajax|load/i.test(msg)) console.warn('[mapa]', msg); });
    mapa.current = m;
    return () => {
      popup.current?.remove();
      marcadores.current.forEach((mk) => mk.remove());
      marcadores.current.clear();
      fichaQ?.remove();
      m.remove();
      mapa.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // dados mudaram (filtros)
  useEffect(() => {
    const m = mapa.current;
    if (!m || !carregado) return;
    (m.getSource('liderancas') as GeoJSONSource | undefined)?.setData(pontosGeo);
    (m.getSource('trilhas') as GeoJSONSource | undefined)?.setData(trilhasGeo);
    marcadores.current.forEach((mk) => mk.remove());
    marcadores.current.clear();
    enquadrar(m, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pontosGeo, trilhasGeo, carregado]);

  // camada quilombola
  useEffect(() => {
    if (mapa.current && carregado) mostrarQuilombolas(mapa.current, quilombos);
  }, [quilombos, carregado]);

  // caminhos ligados/desligados e destaque
  useEffect(() => {
    const m = mapa.current;
    if (m && carregado) aplicarVisibilidade(m);
    destacar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [caminhos, selecionada, carregado]);

  // fundo e relevo
  const estiloAtual = useRef('cartografia-false');
  useEffect(() => {
    const m = mapa.current;
    const chave = `${base}-${relevo}`;
    if (!m || chave === estiloAtual.current) return;
    estiloAtual.current = chave;
    m.setStyle(estilo(base, relevo));
    m.easeTo({ pitch: relevo ? 55 : 0, bearing: relevo ? -15 : 0, duration: 900 });
  }, [base, relevo]);

  // voo + cartão da pessoa escolhida
  useEffect(() => {
    const m = mapa.current;
    popup.current?.remove();
    popup.current = null;
    setNoPopup(null);
    if (!m) return;
    const l = selecionada ? porId.get(selecionada) : undefined;
    if (!l) return;
    const alvo: [number, number] = [l.longitude!, l.latitude!];
    m.flyTo({ center: alvo, zoom: Math.max(m.getZoom(), 12.5), duration: 1600, essential: true, pitch: relevo ? 60 : m.getPitch() });
    const el = document.createElement('div');
    const p = new Popup({ offset: [0, -44], maxWidth: '290px', closeButton: true, focusAfterOpen: false })
      .setLngLat(alvo).setDOMContent(el).addTo(m);
    p.on('close', () => { if (popup.current === p) aoSel.current(null); });
    popup.current = p;
    setNoPopup({ el, l });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selecionada, porId]);

  const semPonto = liderancas.length - comCasa.length;

  return (
    <div className="mapa-gl">
      <div ref={ref} className="mapa-gl__mapa" />
      <div className="mapa-painel mapa-camadas mapa-gl__camadas" role="group" aria-label="Fundo do mapa">
        <button aria-pressed={base === 'cartografia'} onClick={() => setBase('cartografia')}>Mapa</button>
        <button aria-pressed={base === 'satelite'} onClick={() => setBase('satelite')}>Satélite</button>
        <button aria-pressed={relevo} onClick={() => setRelevo(!relevo)} title="Mostrar o relevo em 3D"><Mountain size={14} aria-hidden /> Relevo 3D</button>
      </div>
      <div className="mapa-gl__acoes">
        <button className="mapa-painel" onClick={() => { aoSelecionar(null); if (mapa.current) enquadrar(mapa.current, true); }}>
          <Maximize size={14} aria-hidden /> Ver todos
        </button>
        <button className="mapa-painel" onClick={() => { aoSelecionar(null); mapa.current?.flyTo({ center: [-30, -5], zoom: 1.6, pitch: 0, bearing: 0, duration: 1800 }); }}>
          <Globe2 size={14} aria-hidden /> Mundo
        </button>
      </div>
      <div className="mapa-painel mapa-gl__legenda">
        <label className="legenda-quilombo">
          <input type="checkbox" checked={quilombos} onChange={(e) => setQuilombos(e.target.checked)} />
          <span>Comunidades quilombolas</span>
        </label>
        {quilombos && (
          <ul aria-label="Legenda das comunidades quilombolas">
            <li><i style={{ background: COR_QUILOMBO_CERT }} /> certificada (Palmares)</li>
            <li><i style={{ background: COR_QUILOMBO }} /> outras localidades</li>
          </ul>
        )}
        <span className="mapa-gl__fonte">Fonte: IBGE, Censo 2022</span>
      </div>
      {semPonto > 0 && <p className="mapa-gl__nota small">{semPonto} sem ponto no mapa, a pedido</p>}
      {noPopup && createPortal(
        <div className="popup-lideranca">
          {noPopup.l.foto && <img src={urlFoto(noPopup.l.foto)} alt="" className="popup-lideranca__foto" />}
          <div className="popup__tit">{noPopup.l.nome}</div>
          <div className="popup__sub">{[noPopup.l.papel, noPopup.l.comunidade].filter(Boolean).join(' · ')}</div>
          {noPopup.l.resumo && <p style={{ margin: '8px 0 10px' }}>{noPopup.l.resumo}</p>}
          <Link to={`/lideranca/${noPopup.l.id}`} className="btn btn--primario btn--sm">Conhecer a história <ArrowRight size={14} /></Link>
        </div>, noPopup.el)}
      {noQuilombo && createPortal(<FichaQuilombo q={noQuilombo.q} />, noQuilombo.el)}
    </div>
  );
}

