const fData = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
const fDataHora = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const fNum = new Intl.NumberFormat('pt-BR');

export const data = (iso?: string | null) => (iso ? fData.format(new Date(iso)) : '—');
export const dataHora = (iso?: string | null) => (iso ? fDataHora.format(new Date(iso)) : '—');
export const numero = (n: number) => fNum.format(n);

/** Data de nascimento "AAAA-MM-DD" sem sofrer com fuso horário. */
export function dataSimples(ymd?: string | null) {
  if (!ymd) return '—';
  const [a, m, d] = ymd.split('-');
  return `${d}/${m}/${a}`;
}

export function idade(ymd?: string | null): number | null {
  if (!ymd) return null;
  const n = new Date(`${ymd}T12:00:00`);
  const h = new Date();
  let i = h.getFullYear() - n.getFullYear();
  if (h < new Date(h.getFullYear(), n.getMonth(), n.getDate())) i--;
  return i;
}

export function relativo(iso?: string | null): string {
  if (!iso) return 'nunca';
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return 'agora mesmo';
  if (s < 3600) return `há ${Math.round(s / 60)} min`;
  if (s < 86400) return `há ${Math.round(s / 3600)} h`;
  const d = Math.round(s / 86400);
  return d === 1 ? 'ontem' : `há ${d} dias`;
}

export function bytes(n?: number | null) {
  if (!n) return '—';
  const u = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  while (n >= 1024 && i < u.length - 1) { n /= 1024; i++; }
  return `${n.toFixed(i ? 1 : 0).replace('.', ',')} ${u[i]}`;
}

export function duracao(s?: number | null) {
  if (!s) return '—';
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.round(s % 60)).padStart(2, '0')}`;
}

export const coord = (n?: number | null, casas = 5) => (n == null ? '—' : n.toFixed(casas).replace('.', ','));

export function iniciais(nome: string) {
  const p = nome.trim().split(/\s+/).filter((x) => !['da', 'das', 'de', 'do', 'dos', 'e'].includes(x.toLowerCase()));
  return ((p[0]?.[0] ?? '') + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase();
}
