/**
 * Gera o mapa-base OFFLINE do Recôncavo (public/mapa/reconcavo.geojson) a partir da malha
 * municipal do IBGE (via github.com/tbrugz/geodata-br, arquivo geojs-29-mun.json).
 * Uso: npx tsx scripts/gerar-base-mapa.ts caminho/geojs-29-mun.json
 *
 * Resultado: municípios (terra) + pontos de rótulo. O mar/baía é o fundo do mapa.
 * Assim o mapa mostra onde fica cada lugar mesmo sem internet ou com os mapas externos bloqueados.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

type Anel = [number, number][];
type Geo = { type: 'Polygon'; coordinates: Anel[] } | { type: 'MultiPolygon'; coordinates: Anel[][] };

const [, , entrada] = process.argv;
if (!entrada) { console.error('Informe o arquivo geojs-29-mun.json'); process.exit(2); }
const CAIXA = { oeste: -39.75, leste: -38.0, sul: -13.45, norte: -12.05 };
const r = (v: number) => Math.round(v * 10000) / 10000;

const poligonos = (g: Geo): Anel[][] => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates);
const dentroDaCaixa = (g: Geo) => poligonos(g).some((p) => p[0].some(([x, y]) => x >= CAIXA.oeste && x <= CAIXA.leste && y >= CAIXA.sul && y <= CAIXA.norte));

/** Simplificação simples (remove pontos a menos de ~40 m do anterior) e arredondamento. */
function simplificar(anel: Anel): Anel {
  const out: Anel = [];
  for (const [x, y] of anel) {
    const p: [number, number] = [r(x), r(y)];
    const u = out[out.length - 1];
    if (!u || Math.hypot(p[0] - u[0], p[1] - u[1]) > 0.0004) out.push(p);
  }
  if (out.length && (out[0][0] !== out[out.length - 1][0] || out[0][1] !== out[out.length - 1][1])) out.push(out[0]);
  return out.length >= 4 ? out : anel.map(([x, y]) => [r(x), r(y)] as [number, number]);
}

function dentro([x, y]: [number, number], anel: Anel) {
  let d = false;
  for (let i = 0, j = anel.length - 1; i < anel.length; j = i++) {
    const [xi, yi] = anel[i]; const [xj, yj] = anel[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) d = !d;
  }
  return d;
}
const area = (a: Anel) => Math.abs(a.reduce((s, [x, y], i) => { const [x2, y2] = a[(i + 1) % a.length]; return s + x * y2 - x2 * y; }, 0) / 2);

/** Ponto de rótulo: centro do maior pedaço; se cair fora (formas tortas), procura numa grade. */
function pontoRotulo(g: Geo): [number, number] {
  const maior = poligonos(g).sort((a, b) => area(b[0]) - area(a[0]))[0][0];
  const xs = maior.map((p) => p[0]); const ys = maior.map((p) => p[1]);
  const c: [number, number] = [xs.reduce((a, b) => a + b) / xs.length, ys.reduce((a, b) => a + b) / ys.length];
  if (dentro(c, maior)) return [r(c[0]), r(c[1])];
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  let melhor = c; let dist = Infinity;
  for (let i = 1; i < 20; i++) for (let j = 1; j < 20; j++) {
    const p: [number, number] = [x0 + ((x1 - x0) * i) / 20, y0 + ((y1 - y0) * j) / 20];
    if (dentro(p, maior)) { const d = Math.hypot(p[0] - c[0], p[1] - c[1]); if (d < dist) { dist = d; melhor = p; } }
  }
  return [r(melhor[0]), r(melhor[1])];
}

const src = JSON.parse(readFileSync(entrada, 'utf8')) as { features: { properties: { name: string; id: string }; geometry: Geo }[] };
const feicoes = src.features.filter((f) => dentroDaCaixa(f.geometry));
const municipios = feicoes.map((f) => ({
  type: 'Feature' as const,
  properties: { nome: f.properties.name, ibge: f.properties.id },
  geometry: f.geometry.type === 'Polygon'
    ? { type: 'Polygon' as const, coordinates: f.geometry.coordinates.map(simplificar) }
    : { type: 'MultiPolygon' as const, coordinates: f.geometry.coordinates.map((p) => p.map(simplificar)) },
}));
const rotulos = feicoes.map((f) => ({ type: 'Feature' as const, properties: { nome: f.properties.name, tipo: 'municipio' }, geometry: { type: 'Point' as const, coordinates: pontoRotulo(f.geometry) } }));

mkdirSync('public/mapa', { recursive: true });
writeFileSync('public/mapa/reconcavo.geojson', JSON.stringify({
  type: 'FeatureCollection',
  fonte: 'Malha municipal IBGE, via github.com/tbrugz/geodata-br',
  features: [...municipios, ...rotulos],
}));
console.log(`${municipios.length} municípios; ${(JSON.stringify(municipios).length / 1024).toFixed(0)} KB`);
