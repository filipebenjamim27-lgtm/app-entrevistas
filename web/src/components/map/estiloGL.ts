/**
 * Estilos MapLibre compartilhados (mapa geral e mapa 3D do perfil).
 *
 * Mapa-base VETORIAL e próprio, servido pelo site (sem chave, sem servidor de terceiros):
 *  - public/mapa/mundo.pmtiles   → mundo inteiro (zoom 0–5) + Bahia (zoom 6–10)
 *  - public/mapa/detalhe.pmtiles → Recôncavo com ruas, rios, prédios e nomes (zoom 11–15)
 *  Dados © OpenStreetMap, recortados do Protomaps Basemap (scripts/gerar-mapa-vetorial.sh).
 *  - public/mapa/relevo.pmtiles → relevo da região (AWS Terrain Tiles) para sombra e 3D
 *  - public/mapa/quilombolas.geojson   → Localidades Quilombolas do Censo 2022 (IBGE)
 *  - public/mapa/reconcavo.geojson     → limites municipais (IBGE)
 * Só o "Satélite" vem de fora (Esri), e o mapa continua legível se ele não carregar.
 */
import { addProtocol, setWorkerUrl, type Map as MapaGL, type StyleSpecification, type LayerSpecification, type ExpressionSpecification } from 'maplibre-gl';
import urlWorker from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Protocol } from 'pmtiles';
import { registrarMapas } from './fontePmtiles';
import { layers as camadasBase, namedFlavor } from '@protomaps/basemaps';
import type { PontoGps } from '@/types/domain';
import { MUNICIPIOS_RECONCAVO, REFERENCIAS } from './referencias';

export { MUNICIPIOS_RECONCAVO };

// O worker do MapLibre vai como arquivo próprio no build (funciona em qualquer hospedagem).
setWorkerUrl(urlWorker);
// Arquivos .pmtiles: o navegador lê só os pedaços de que precisa (requisições parciais).
export type Base = 'cartografia' | 'satelite';

const local = (arquivo: string) => new URL(`mapa/${arquivo}`, document.baseURI).href;
const protocolo = new Protocol();
registrarMapas(protocolo, [local('mundo.pmtiles'), local('detalhe.pmtiles'), local('relevo.pmtiles')]);
addProtocol('pmtiles', protocolo.tile);
export const LIMITES_BASE: [[number, number], [number, number]] = [[-39.75, -13.45], [-38.0, -12.05]];
/** A partir deste zoom, o Recôncavo usa o arquivo detalhado. */
const ZOOM_DETALHE = 11;

/** Paleta do Recôncavo sobre o estilo "light" do Protomaps: massapê, mangue, maré e dendê. */
function paleta() {
  const f = namedFlavor('light');
  return {
    ...f,
    background: '#A9CFD9', earth: '#F1E9D8', water: '#A9CFD9',
    park_a: '#D9E4C8', park_b: '#B9D3A2', wood_a: '#D4E0C2', wood_b: '#A9C98E',
    scrub_a: '#E2E3C6', scrub_b: '#C8D6A6', sand: '#EFE3C4', beach: '#F3E6C2',
    buildings: '#D9CBB4', urban: '#EADFCB',
    minor_a: '#FBF6EC', minor_b: '#FFFFFF', other: '#F4EDE0', minor_service: '#F4EDE0',
    major: '#FFF4DF', major_casing_early: '#E2CFAE', major_casing_late: '#E2CFAE',
    highway: '#F6D28B', highway_casing_early: '#D9A95A', highway_casing_late: '#D9A95A',
    link: '#FFF4DF', railway: '#A08C78', boundaries: '#A88F78',
    ocean_label: '#3E6F86', city_label: '#4A3324', city_label_halo: '#F6EFE3',
    subplace_label: '#7A6352', subplace_label_halo: '#F6EFE3', state_label: '#9C8571', state_label_halo: '#F6EFE3',
    country_label: '#8C735E', roads_label_major: '#7B6655', roads_label_minor: '#8E7B6B',
    landcover: { ...f.landcover, farmland: 'rgba(232, 230, 200, 1)', forest: 'rgba(205, 224, 190, 1)', grassland: 'rgba(226, 232, 200, 1)', scrub: 'rgba(230, 232, 204, 1)', urban_area: 'rgba(234, 223, 203, 1)', barren: 'rgba(242, 232, 208, 1)' },
  };
}

/** Camadas do Protomaps para uma fonte; `faixa` limita os zooms (o detalhe só entra de perto). */
function camadas(fonte: 'mundo' | 'detalhe'): LayerSpecification[] {
  const base = camadasBase(fonte, paleta() as never, { lang: 'pt' }) as LayerSpecification[];
  return base
    .filter((l) => l.type !== 'background')
    .map((l) => {
      const c = { ...l, id: `${fonte}-${l.id}` } as LayerSpecification & { minzoom?: number; maxzoom?: number };
      if (fonte === 'detalhe') c.minzoom = Math.max(c.minzoom ?? 0, ZOOM_DETALHE);
      // nomes e ruas do mapa geral saem de cena onde o detalhado assume (evita nomes repetidos)
      else if (l.type === 'symbol') c.maxzoom = Math.min(c.maxzoom ?? 24, ZOOM_DETALHE);
      return c;
    });
}

const eRecôncavo: ExpressionSpecification = ['in', ['get', 'nome'], ['literal', MUNICIPIOS_RECONCAVO]];
const naoPonto: ExpressionSpecification = ['!=', ['geometry-type'], 'Point'];

export function estilo(base: Base, relevo = true): StyleSpecification {
  const e = estiloCompleto(base, relevo);
  return MAPA_SIMPLES ? simplificar(e) : e;
}

function estiloCompleto(base: Base, relevo: boolean): StyleSpecification {
  const satelite = base === 'satelite';
  const todas = [...camadas('mundo'), ...camadas('detalhe')];
  const simbolos = todas.filter((l) => l.type === 'symbol');
  const fundo: LayerSpecification[] = todas.filter((l) => l.type !== 'symbol');
  // sombra do relevo ENTRE a terra e a água (na água o modelo de relevo tem degraus que sujariam o mar)
  const sombra = (id: string, faixa: { minzoom?: number; maxzoom?: number }): LayerSpecification => ({
    id, type: 'hillshade', source: 'sombra', ...faixa,
    paint: { 'hillshade-shadow-color': '#5A3A28', 'hillshade-highlight-color': '#FFF8EC', 'hillshade-accent-color': '#6B4A2E', 'hillshade-exaggeration': ['interpolate', ['linear'], ['zoom'], 7, 0.45, 10, 0.4, 12, 0.12, 13, 0] },
  });
  for (const [agua, id, faixa] of [['mundo-water', 'sombra-mundo', { maxzoom: ZOOM_DETALHE }], ['detalhe-water', 'sombra-detalhe', { minzoom: ZOOM_DETALHE }]] as const) {
    const i = fundo.findIndex((l) => l.id === agua);
    if (i >= 0) fundo.splice(i, 0, sombra(id, faixa));
  }
  if (satelite) {
    // satélite: as áreas (terra, mata, água) ficam por baixo, de reserva se a imagem não carregar;
    // ruas, rios e limites vão por cima da imagem
    const areas = fundo.filter((l) => l.type === 'fill' || l.type === 'hillshade');
    const linhas = fundo.filter((l) => l.type !== 'fill' && l.type !== 'hillshade');
    fundo.splice(0, fundo.length, ...areas, { id: 'satelite', type: 'raster', source: 'satelite', paint: { 'raster-saturation': -0.1 } }, ...linhas);
  }
  return {
    version: 8,
    glyphs: `${local('fontes/')}{fontstack}/{range}.pbf`, // (sem new URL: ele trocaria as chaves por %7B)
    sprite: local('sprites/light'),
    sources: {
      mundo: { type: 'vector', url: `pmtiles://${local('mundo.pmtiles')}`, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · <a href="https://protomaps.com">Protomaps</a>' },
      detalhe: { type: 'vector', url: `pmtiles://${local('detalhe.pmtiles')}` },
      relevo: { type: 'raster-dem', url: `pmtiles://${local('relevo.pmtiles')}`, tileSize: 256, encoding: 'terrarium', attribution: 'Relevo: Mapzen/AWS Terrain Tiles' },
      sombra: { type: 'raster-dem', url: `pmtiles://${local('relevo.pmtiles')}`, tileSize: 256, encoding: 'terrarium' },
      municipios: { type: 'geojson', data: local('reconcavo.geojson'), attribution: 'Limites e quilombos: IBGE' },
      quilombolas: { type: 'geojson', data: local('quilombolas.geojson') },
      referencias: { type: 'geojson', data: { type: 'FeatureCollection', features: REFERENCIAS.map((r) => ({ type: 'Feature', properties: { nome: r.nome, tipo: r.tipo }, geometry: { type: 'Point', coordinates: [r.lng, r.lat] } })) } },
      ...(satelite ? { satelite: { type: 'raster' as const, tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'], tileSize: 256, maxzoom: 19, attribution: 'Imagens © Esri, Maxar' } } : {}),
    },
    layers: [
      { id: 'fundo', type: 'background', paint: { 'background-color': '#A9CFD9' } },
      ...fundo,
      // Território do Recôncavo: um véu de massapê e o contorno de cada município
      { id: 'reconcavo-fundo', type: 'fill', source: 'municipios', maxzoom: 12, filter: ['all', naoPonto, eRecôncavo], paint: { 'fill-color': '#B5532D', 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 7, 0.12, 12, 0] } },
      { id: 'limites', type: 'line', source: 'municipios', filter: naoPonto, paint: { 'line-color': satelite ? '#FFFFFF' : '#8C6A50', 'line-opacity': ['interpolate', ['linear'], ['zoom'], 10, 0.45, 11.5, 0], 'line-width': ['interpolate', ['linear'], ['zoom'], 7, 0.4, 11, 1], 'line-dasharray': [3, 2] } },
      { id: 'reconcavo-contorno', type: 'line', source: 'municipios', filter: ['all', naoPonto, eRecôncavo], paint: { 'line-color': satelite ? '#FFE3A3' : '#B5532D', 'line-opacity': ['interpolate', ['linear'], ['zoom'], 9.5, 0.6, 11, 0], 'line-width': ['interpolate', ['linear'], ['zoom'], 7, 0.8, 11, 1.6] } },
      ...simbolos,
      {
        id: 'municipios-nomes', type: 'symbol', source: 'municipios', minzoom: 7.5, maxzoom: 9.6, filter: ['==', ['geometry-type'], 'Point'],
        layout: { 'text-field': ['get', 'nome'], 'text-font': ['Noto Sans Medium'], 'text-size': ['interpolate', ['linear'], ['zoom'], 8, 10, 11, 13], 'text-transform': 'uppercase', 'text-letter-spacing': 0.08, 'text-max-width': 8, 'symbol-sort-key': ['case', eRecôncavo, 0, 1] },
        paint: { 'text-color': ['case', eRecôncavo, '#8A3A1A', '#7A6352'], 'text-halo-color': '#F6EFE3', 'text-halo-width': 1.6, 'text-opacity': ['case', eRecôncavo, 1, 0.75] },
      },
      {
        id: 'referencias', type: 'symbol', source: 'referencias', minzoom: 8, maxzoom: 13,
        layout: { 'text-field': ['get', 'nome'], 'text-font': ['Noto Sans Italic'], 'text-size': ['match', ['get', 'tipo'], 'agua', 14, 12], 'text-letter-spacing': 0.12, 'text-max-width': 9 },
        paint: { 'text-color': ['match', ['get', 'tipo'], 'agua', '#2D6177', '#6B5646'], 'text-halo-color': ['match', ['get', 'tipo'], 'agua', '#D8ECF1', '#F6EFE3'], 'text-halo-width': 1.4 },
      },
      ...camadasQuilombolas(),
    ],
    ...(relevo ? { terrain: { source: 'relevo', exaggeration: 1.5 } } : {}),
    sky: { 'sky-color': '#F6D9A8', 'horizon-color': '#F6EFE3', 'fog-color': '#F6EFE3', 'sky-horizon-blend': 0.6, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.4 },
  };
}

/** Cores das comunidades quilombolas (certificada pela Palmares ou não). */
export const COR_QUILOMBO = '#2F6B3A';
export const COR_QUILOMBO_CERT = '#7A3E8F';

/** Localidades quilombolas do IBGE: pontos (de longe), nomes (de perto). */
function camadasQuilombolas(): LayerSpecification[] {
  const cor: ExpressionSpecification = ['case', ['has', 'c'], COR_QUILOMBO_CERT, COR_QUILOMBO];
  return [
    {
      id: 'quilombolas', type: 'circle', source: 'quilombolas', minzoom: 4,
      paint: {
        'circle-color': cor,
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 4, 1.4, 8, 3, 12, 6, 15, 8],
        'circle-stroke-color': '#FFF8EC', 'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 4, 0.3, 9, 1.2, 13, 2],
        'circle-opacity': ['interpolate', ['linear'], ['zoom'], 4, 0.7, 9, 0.95],
      },
    },
    {
      id: 'quilombolas-nomes', type: 'symbol', source: 'quilombolas', minzoom: 10.5,
      layout: { 'text-field': ['get', 'n'], 'text-font': ['Noto Sans Medium'], 'text-size': ['interpolate', ['linear'], ['zoom'], 10.5, 10.5, 14, 13], 'text-offset': [0, 0.9], 'text-anchor': 'top', 'text-max-width': 9, 'text-optional': true },
      paint: { 'text-color': cor, 'text-halo-color': '#FFF8EC', 'text-halo-width': 1.6 },
    },
  ];
}

/** Liga/desliga a camada de quilombos (sobrevive à troca de fundo: chame após style.load). */
export function mostrarQuilombolas(m: MapaGL, visivel: boolean) {
  for (const id of ['quilombolas', 'quilombolas-nomes']) if (m.getLayer(id)) m.setLayoutProperty(id, 'visibility', visivel ? 'visible' : 'none');
}

export interface Quilombo { nome: string; municipio: string; uf: string; certificada: boolean; agrupamento?: string; territorio?: string }

/** Lê as propriedades de uma localidade clicada (só texto, validado). */
export function lerQuilombo(p: Record<string, unknown> | null | undefined): Quilombo | null {
  if (!p || typeof p.n !== 'string') return null;
  const txt = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 160) : undefined);
  return { nome: p.n.slice(0, 160), municipio: txt(p.m) ?? '', uf: txt(p.uf) ?? '', certificada: !!p.c, agrupamento: txt(p.a), territorio: txt(p.t) };
}

/** Pontos GPS do app (círculos pequenos + o trajeto na ordem em que foram marcados). */
export function desenharPontosGps(m: MapaGL, pontos: PontoGps[]) {
  if (!pontos.length || m.getSource('gps')) return;
  const ordem = [...pontos].sort((a, b) => (a.registrado_em ?? '').localeCompare(b.registrado_em ?? ''));
  m.addSource('gps', {
    type: 'geojson',
    data: {
      type: 'FeatureCollection',
      features: ordem.map((p) => ({ type: 'Feature', properties: { precisao: p.precisao ?? 0 }, geometry: { type: 'Point', coordinates: [p.longitude, p.latitude] } })),
    },
  });
  if (ordem.length > 1) {
    m.addSource('gps-trajeto', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: ordem.map((p) => [p.longitude, p.latitude]) } } });
    m.addLayer({ id: 'gps-trajeto', type: 'line', source: 'gps-trajeto', paint: { 'line-color': '#1478A0', 'line-width': 2, 'line-opacity': 0.7 } });
  }
  m.addLayer({ id: 'gps', type: 'circle', source: 'gps', paint: { 'circle-radius': 5, 'circle-color': '#1478A0', 'circle-stroke-color': '#FFFFFF', 'circle-stroke-width': 2 } });
}

/**
 * Só na prévia do visualizador do Claude (build --mode previa), que não serve arquivos .pmtiles/.pbf:
 * troca o mapa vetorial pela imagem de relevo e mar do Recôncavo (relevo.jpg/mar.png). O site de verdade
 * usa sempre o estilo completo.
 */
const MAPA_SIMPLES = import.meta.env.MODE === 'previa';
const CANTOS_LOCAIS: [[number, number], [number, number], [number, number], [number, number]] = [[-39.74991, -12.05007], [-38.00034, -12.05007], [-38.00034, -13.44973], [-39.74991, -13.44973]];
function simplificar(e: StyleSpecification): StyleSpecification {
  const fora = new Set(['mundo', 'detalhe', 'relevo', 'sombra']);
  const sources = Object.fromEntries(Object.entries(e.sources).filter(([k]) => !fora.has(k)));
  sources['img-relevo'] = { type: 'image', url: local('relevo.jpg'), coordinates: CANTOS_LOCAIS };
  sources['img-mar'] = { type: 'image', url: local('mar.png'), coordinates: CANTOS_LOCAIS };
  const layers = e.layers.filter((l) => !('source' in l) || !fora.has(l.source as string));
  layers.splice(1, 0, { id: 'img-relevo', type: 'raster', source: 'img-relevo' }, { id: 'img-mar', type: 'raster', source: 'img-mar' });
  const { terrain: _t, glyphs: _g, ...resto } = e;
  void _t; void _g;
  // sem as letras (.pbf), as camadas de texto saem
  return { ...resto, sources, layers: layers.filter((l) => l.type !== 'symbol') };
}
