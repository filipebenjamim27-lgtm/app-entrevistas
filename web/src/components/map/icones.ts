import L from 'leaflet';
import { TIPOS_LUGAR } from '@/utils/lugares';
import type { TipoLugar } from '@/types/domain';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

/** Marco de um lugar de vida: círculo colorido por tipo + glifo + número da ordem. */
export function iconeLugar(tipo: TipoLugar, numero: number, opcoes: { ativo?: boolean; aproximado?: boolean; rotulo?: string } = {}) {
  const t = TIPOS_LUGAR[tipo];
  const cls = ['marco', opcoes.ativo && 'marco--ativo', opcoes.aproximado && 'marco--aproximado'].filter(Boolean).join(' ');
  return L.divIcon({
    className: '',
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -16],
    html: `<div class="${cls}"><div class="marco__circulo" style="background:${t.cor};position:relative">${t.glifo}<span class="marco__num">${numero}</span></div>${opcoes.rotulo ? `<div class="marco__rotulo">${esc(opcoes.rotulo)}</div>` : ''}</div>`,
  });
}

/** Pino de entrevistado (casa / referência). */
export function iconePino(cor: string, texto: string) {
  return L.divIcon({
    className: '',
    iconSize: [34, 44],
    iconAnchor: [17, 42],
    popupAnchor: [0, -40],
    html: `<div class="pino"><div class="pino__gota" style="background:${cor}"></div><div class="pino__conteudo">${esc(texto)}</div><div class="pino__sombra"></div></div>`,
  });
}

export function iconePonto(variante: 'meio' | 'inicio' | 'fim' = 'meio') {
  const s = variante === 'meio' ? 12 : 16;
  return L.divIcon({ className: '', iconSize: [s, s], iconAnchor: [s / 2, s / 2], html: `<div class="ponto-gps ${variante !== 'meio' ? `ponto-gps--${variante}` : ''}"></div>` });
}
