/**
 * Utilitários geográficos e cartesianos.
 *
 * A conversão lat/lng ↔ plano cartesiano usa a projeção equirretangular local
 * (plano tangente). Para as escalas de uma vida no Recôncavo (dezenas de km),
 * o erro é desprezível (< 0,1%) e a matemática fica simples e auditável.
 */
const R_TERRA_KM = 6371.0088;
const rad = (g: number) => (g * Math.PI) / 180;
const graus = (r: number) => (r * 180) / Math.PI;

export interface LatLng { lat: number; lng: number }
export interface XY { x: number; y: number }

/** Distância em km (haversine). */
export function distanciaKm(a: LatLng, b: LatLng): number {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R_TERRA_KM * Math.asin(Math.sqrt(h));
}

/** lat/lng → (x leste, y norte) em km relativos à origem. */
export function paraCartesiano(p: LatLng, origem: LatLng): XY {
  return {
    x: rad(p.lng - origem.lng) * R_TERRA_KM * Math.cos(rad(origem.lat)),
    y: rad(p.lat - origem.lat) * R_TERRA_KM,
  };
}

/** (x, y) em km → lat/lng. Inverso de paraCartesiano. */
export function paraGeografico(c: XY, origem: LatLng): LatLng {
  return {
    lat: origem.lat + graus(c.y / R_TERRA_KM),
    lng: origem.lng + graus(c.x / (R_TERRA_KM * Math.cos(rad(origem.lat)))),
  };
}

/** Rumo (0° = norte, sentido horário). */
export function rumo(a: LatLng, b: LatLng): number {
  const y = Math.sin(rad(b.lng - a.lng)) * Math.cos(rad(b.lat));
  const x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lng - a.lng));
  return (graus(Math.atan2(y, x)) + 360) % 360;
}

const PONTOS = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'];
export const pontoCardeal = (g: number) => PONTOS[Math.round(g / 45) % 8];

export function comprimentoTrilhaKm(pts: LatLng[]): number {
  let t = 0;
  for (let i = 1; i < pts.length; i++) t += distanciaKm(pts[i - 1], pts[i]);
  return t;
}

export function formatarKm(km: number) {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(km < 10 ? 1 : 0).replace('.', ',')} km`;
}

/** "Escala bonita" (1, 2, 5 × 10ⁿ) para réguas e grades. */
export function passoBonito(alvo: number) {
  const p = 10 ** Math.floor(Math.log10(alvo));
  const n = alvo / p;
  return (n < 1.5 ? 1 : n < 3.5 ? 2 : n < 7.5 ? 5 : 10) * p;
}

export function validarLatLng(lat: number, lng: number) {
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
}

/** Centro do Recôncavo (aprox. Baía do Iguape) — vista inicial dos mapas. */
export const CENTRO_RECONCAVO: LatLng = { lat: -12.70, lng: -38.85 };
