import type { LugarVida, TipoLugar } from '@/types/domain';
import { paraCartesiano, paraGeografico, type LatLng, type XY } from './geo';

export function ordenarLugares(a: LugarVida, b: LugarVida) {
  return (a.ano_inicio ?? 9999) - (b.ano_inicio ?? 9999) || a.ordem - b.ordem;
}

/**
 * Vocabulário visual dos tipos de lugar. Cores da paleta do Recôncavo;
 * o ícone (glifo) garante que o tipo nunca dependa só da cor.
 */
export const TIPOS_LUGAR: Record<TipoLugar, { rotulo: string; cor: string; glifo: string }> = {
  nascimento: { rotulo: 'Nascimento', cor: '#B5532D', glifo: '✶' },
  moradia: { rotulo: 'Moradia', cor: '#6B3A22', glifo: '⌂' },
  trabalho: { rotulo: 'Trabalho', cor: '#B98A1E', glifo: '⚒' },
  roca: { rotulo: 'Roça', cor: '#4E8040', glifo: '❦' },
  pesca: { rotulo: 'Pesca / mangue', cor: '#1478A0', glifo: '≈' },
  fe: { rotulo: 'Fé / terreiro', cor: '#94507F', glifo: '✧' },
  festa: { rotulo: 'Festa / cultura', cor: '#E08A1E', glifo: '♪' },
  feira: { rotulo: 'Feira', cor: '#8C6A1E', glifo: '◍' },
  luta: { rotulo: 'Luta / resistência', cor: '#8E2B1E', glifo: '✊' },
  passagem: { rotulo: 'Passagem / viagem', cor: '#2B4C8C', glifo: '➝' },
};

export function periodo(l: Pick<LugarVida, 'ano_inicio' | 'ano_fim'>): string {
  if (!l.ano_inicio && !l.ano_fim) return 'Período não informado';
  if (l.ano_inicio && !l.ano_fim) return `${l.ano_inicio} – hoje`;
  if (l.ano_inicio === l.ano_fim) return `${l.ano_inicio}`;
  return `${l.ano_inicio ?? '?'} – ${l.ano_fim}`;
}


export interface LugarPosicionado {
  lugar: LugarVida;
  geo: LatLng | null;
  xy: XY | null;
  /** true quando a posição foi derivada (não veio de GPS). */
  aproximado: boolean;
}

/**
 * Resolve a origem da cartografia: a casa/referência do entrevistado,
 * ou o primeiro lugar com coordenada geográfica.
 */
export function origemCartografia(ref: { latitude?: number | null; longitude?: number | null } | null, lugares: LugarVida[]): LatLng | null {
  if (ref?.latitude != null && ref.longitude != null) return { lat: ref.latitude, lng: ref.longitude };
  const g = lugares.find((l) => l.latitude != null && l.longitude != null);
  return g ? { lat: g.latitude!, lng: g.longitude! } : null;
}

/** Calcula as duas representações (geográfica e cartesiana) de cada lugar. */
export function posicionar(lugares: LugarVida[], origem: LatLng | null): LugarPosicionado[] {
  return [...lugares].sort(ordenarLugares).map((l) => {
    const temGeo = l.latitude != null && l.longitude != null;
    const temXY = l.cart_x != null && l.cart_y != null;
    const geo = temGeo ? { lat: l.latitude!, lng: l.longitude! } : temXY && origem ? paraGeografico({ x: l.cart_x!, y: l.cart_y! }, origem) : null;
    const xy = temXY ? { x: l.cart_x!, y: l.cart_y! } : temGeo && origem ? paraCartesiano(geo!, origem) : null;
    return { lugar: l, geo, xy, aproximado: !temGeo };
  });
}

/** Lugares "já vividos" até determinado ano (para o tocador do tempo). */
export const visivelAte = (l: LugarVida, ano: number | null) => ano == null || l.ano_inicio == null || l.ano_inicio <= ano;
