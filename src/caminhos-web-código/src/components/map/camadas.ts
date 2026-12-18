/**
 * Camadas-base do mapa. Todas gratuitas, exigindo apenas atribuição.
 * Para uso intenso em produção, alinhar com o backend um provedor com chave
 * (ex.: MapTiler/Stadia) — a chave seria pública, restrita por domínio.
 */
export type EstiloMapa = 'cartografia' | 'satelite' | 'ruas';

export const CAMADAS: Record<EstiloMapa, { rotulo: string; url: string; atribuicao: string; maxZoom: number; subdomains?: string }> = {
  cartografia: {
    rotulo: 'Cartografia',
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    atribuicao: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    maxZoom: 19,
    subdomains: 'abcd',
  },
  satelite: {
    rotulo: 'Satélite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    atribuicao: 'Imagens &copy; Esri, Maxar, Earthstar Geographics',
    maxZoom: 18,
  },
  ruas: {
    rotulo: 'Ruas',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    atribuicao: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 19,
    subdomains: 'abc',
  },
};
