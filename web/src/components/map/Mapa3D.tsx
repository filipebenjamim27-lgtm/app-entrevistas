import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Map as MapaGL, Marker, NavigationControl, LngLatBounds, Popup } from 'maplibre-gl';
import { estilo, desenharPontosGps, lerQuilombo, type Base, type Quilombo } from './estiloGL';
import { FichaQuilombo } from './FichaQuilombo';
import type { PontoGps } from '@/types/domain';
import { TIPOS_LUGAR, periodo, type LugarPosicionado } from '@/utils/lugares';
import type { LatLng } from '@/utils/geo';

/**
 * Mapa da vida em 3D (MapLibre GL): relevo real do Recôncavo, mapa vetorial próprio (mundo +
 * Recôncavo detalhado) ou satélite, comunidades quilombolas do IBGE, e o caminho entre os lugares em ordem no tempo.
 * Ao mudar o lugar selecionado, a câmera voa até ele (é assim que o passeio funciona).
 * Se o navegador não tiver WebGL, chama aoFalhar e a página mostra o mapa 2D.
 */

interface Props {
  posicionados: LugarPosicionado[];
  origem: LatLng | null;
  nomeOrigem: string;
  selecionado: string | null;
  aoSelecionar: (id: string) => void;
  aoFalhar: () => void;
  /** Pontos GPS registrados em campo pelo aplicativo. */
  pontos?: PontoGps[];
}

function elementoMarco(p: LugarPosicionado, n: number) {
  const t = TIPOS_LUGAR[p.lugar.tipo];
  const el = document.createElement('button');
  el.type = 'button';
  el.className = `marco marco--3d ${p.aproximado ? 'marco--aproximado' : ''}`;
  el.setAttribute('aria-label', `${n}. ${p.lugar.nome} — ${t.rotulo}, ${periodo(p.lugar)}`);
  el.title = `${n}. ${p.lugar.nome}`;
  el.innerHTML = `<div class="marco__circulo" style="background:${t.cor};position:relative">${t.glifo}<span class="marco__num">${n}</span></div>`;
  return el;
}

function elementoCasa(nome: string) {
  const el = document.createElement('div');
  el.className = 'pino';
  el.title = nome;
  el.innerHTML = '<div class="pino__gota" style="background:#3B2418"></div><div class="pino__conteudo">⌂</div><div class="pino__sombra"></div>';
  return el;
}

export function Mapa3D({ posicionados, origem, nomeOrigem, selecionado, aoSelecionar, aoFalhar, pontos = [] }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const mapa = useRef<MapaGL | null>(null);
  const marcos = useRef(new Map<string, HTMLElement>());
  const [base, setBase] = useState<Base>('cartografia');
  const [pronto, setPronto] = useState(false);
  const [noQuilombo, setNoQuilombo] = useState<{ el: HTMLElement; q: Quilombo } | null>(null);
  const comGeo = posicionados.filter((p) => p.geo);
  const aoSel = useRef(aoSelecionar);
  aoSel.current = aoSelecionar;

  const enquadrar = (m: MapaGL, animar: boolean) => {
    const pts = [...comGeo.map((p) => p.geo!), ...(origem ? [origem] : [])];
    if (!pts.length) return;
    const b = new LngLatBounds();
    pts.forEach((p) => b.extend([p.lng, p.lat]));
    m.fitBounds(b, { padding: { top: 90, bottom: 90, left: 70, right: 70 }, pitch: 55, bearing: -18, maxZoom: 14, duration: animar ? 1800 : 0 });
  };

  // cria o mapa uma vez
  useEffect(() => {
    if (!ref.current) return;
    let m: MapaGL;
    try {
      m = new MapaGL({
        container: ref.current, style: estilo('cartografia'), center: origem ? [origem.lng, origem.lat] : [-38.9, -12.7],
        zoom: 11, pitch: 55, bearing: -18, maxPitch: 78, attributionControl: { compact: true },
      });
    } catch {
      aoFalhar();
      return;
    }
    m.addControl(new NavigationControl({ visualizePitch: true }), 'top-right');
    let fichaQ: Popup | null = null;
    m.on('click', 'quilombolas', (e) => {
      const q = lerQuilombo(e.features?.[0]?.properties as Record<string, unknown>);
      const g = e.features?.[0]?.geometry as GeoJSON.Point | undefined;
      if (!q || !g) return;
      fichaQ?.remove();
      const el = document.createElement('div');
      fichaQ = new Popup({ offset: 10, maxWidth: '260px', focusAfterOpen: false }).setLngLat(g.coordinates as [number, number]).setDOMContent(el).addTo(m);
      fichaQ.on('close', () => setNoQuilombo((x) => (x?.el === el ? null : x)));
      setNoQuilombo({ el, q });
    });
    m.on('mouseenter', 'quilombolas', () => { m.getCanvas().style.cursor = 'pointer'; });
    m.on('mouseleave', 'quilombolas', () => { m.getCanvas().style.cursor = ''; });
    m.on('load', () => setPronto(true));
    m.on('style.load', () => { desenharCaminho(m); desenharPontosGps(m, pontos); });
    mapa.current = m;
    enquadrar(m, false);
    return () => { fichaQ?.remove(); m.remove(); mapa.current = null; marcos.current.clear(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function desenharCaminho(m: MapaGL) {
    const coords = comGeo.map((p) => [p.geo!.lng, p.geo!.lat]);
    if (coords.length < 2) return;
    if (m.getSource('caminho')) return;
    m.addSource('caminho', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: coords } } });
    m.addLayer({ id: 'caminho-sombra', type: 'line', source: 'caminho', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#24150E', 'line-width': 8, 'line-opacity': 0.18, 'line-blur': 2 } });
    m.addLayer({ id: 'caminho', type: 'line', source: 'caminho', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#B5532D', 'line-width': 3.5, 'line-dasharray': [1, 2] } });
  }

  // marcadores (HTML, ficam por cima do relevo)
  useEffect(() => {
    const m = mapa.current;
    if (!m) return;
    const criados: Marker[] = [];
    if (origem) criados.push(new Marker({ element: elementoCasa(nomeOrigem), anchor: 'bottom' }).setLngLat([origem.lng, origem.lat]).addTo(m));
    posicionados.forEach((p, i) => {
      if (!p.geo) return;
      const el = elementoMarco(p, i + 1);
      el.addEventListener('click', (e) => { e.stopPropagation(); aoSel.current(p.lugar.id); });
      marcos.current.set(p.lugar.id, el);
      criados.push(new Marker({ element: el }).setLngLat([p.geo.lng, p.geo.lat]).addTo(m));
    });
    return () => { criados.forEach((c) => c.remove()); marcos.current.clear(); };
  }, [posicionados, origem, nomeOrigem]);

  // troca de base (cartografia/satélite)
  const baseAtual = useRef<Base>('cartografia');
  useEffect(() => {
    const m = mapa.current;
    if (!m || base === baseAtual.current) return;
    baseAtual.current = base;
    m.setStyle(estilo(base));
  }, [base]);

  // voo até o lugar selecionado
  useEffect(() => {
    const m = mapa.current;
    if (!m) return;
    marcos.current.forEach((el, id) => el.classList.toggle('marco--ativo', id === selecionado));
    const p = comGeo.find((x) => x.lugar.id === selecionado);
    if (!p) { if (pronto) enquadrar(m, true); return; }
    const i = comGeo.indexOf(p);
    m.flyTo({ center: [p.geo!.lng, p.geo!.lat], zoom: 14.2, pitch: 64, bearing: -30 + i * 24, duration: 2600, essential: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selecionado]);

  return (
    <div className="mapa3d">
      <div ref={ref} className="mapa3d__gl" />
      <div className="mapa-painel mapa-camadas mapa3d__camadas" role="group" aria-label="Fundo do mapa">
        <button aria-pressed={base === 'cartografia'} onClick={() => setBase('cartografia')}>Cartografia</button>
        <button aria-pressed={base === 'satelite'} onClick={() => setBase('satelite')}>Satélite</button>
      </div>
      {noQuilombo && createPortal(<FichaQuilombo q={noQuilombo.q} />, noQuilombo.el)}
    </div>
  );
}
