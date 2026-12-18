/**
 * Gráficos desenhados em <canvas> para exportação (PDF/Excel).
 * Imagem estática: rótulos de eixo e valores diretos substituem o tooltip/tabela.
 * Mesma paleta validada das telas.
 */
import type { Serie } from '@/dados/indicadores';

const ESCALA = 2; // nitidez em impressão
const TINTA = '#54453A';
const FRACO = '#7D6C5E';
const GRADE = '#E6D9C3';
const FUNDO = '#FFFCF6';
const FONTE = '"Work Sans", system-ui, sans-serif';
const TITULO = '"Fraunces Variable", Georgia, serif';

function tela(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w * ESCALA; c.height = h * ESCALA;
  const g = c.getContext('2d')!;
  g.scale(ESCALA, ESCALA);
  g.fillStyle = FUNDO; g.fillRect(0, 0, w, h);
  return { c, g };
}

function titulo(g: CanvasRenderingContext2D, t: string) {
  g.fillStyle = '#3B2418'; g.font = `600 17px ${TITULO}`; g.textBaseline = 'alphabetic';
  g.fillText(t, 16, 28);
}

function arredondado(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, lados: 'dir' | 'topo') {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath();
  if (lados === 'dir') {
    g.moveTo(x, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x, y + h);
  } else {
    g.moveTo(x, y + h); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y);
    g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r); g.lineTo(x + w, y + h);
  }
  g.closePath(); g.fill();
}

export function graficoBarrasH(t: string, dados: Serie[], cor: string, w = 720, fmt: (v: number) => string = String): string {
  const linha = 30;
  const h = 56 + dados.length * linha + 16;
  const { c, g } = tela(w, h);
  titulo(g, t);
  const x0 = 214, x1 = w - (fmt === String ? 50 : 84), max = Math.max(1, ...dados.map((d) => d.valor));
  g.font = `13px ${FONTE}`;
  dados.forEach((d, i) => {
    const y = 50 + i * linha;
    g.fillStyle = TINTA; g.textAlign = 'right'; g.textBaseline = 'middle';
    g.fillText(d.rotulo.length > 30 ? `${d.rotulo.slice(0, 29)}…` : d.rotulo, x0 - 10, y + 11);
    g.fillStyle = GRADE; g.fillRect(x0, y + 10, x1 - x0, 1);
    const bw = ((x1 - x0) * d.valor) / max;
    if (bw > 0) { g.fillStyle = cor; arredondado(g, x0, y + 2, bw, 18, 4, 'dir'); }
    g.fillStyle = TINTA; g.textAlign = 'left'; g.font = `600 13px ${FONTE}`;
    g.fillText(fmt(d.valor), x0 + bw + 6, y + 11);
    g.font = `13px ${FONTE}`;
  });
  return c.toDataURL('image/png');
}

export function graficoColunas(t: string, dados: Serie[], cor: string, w = 720, h = 300): string {
  const { c, g } = tela(w, h);
  titulo(g, t);
  const x0 = 44, x1 = w - 16, y0 = h - 40, y1 = 52;
  const max = Math.max(1, ...dados.map((d) => d.valor));
  const passo = Math.max(1, Math.ceil(max / 4));
  g.font = `12px ${FONTE}`; g.textBaseline = 'middle';
  for (let v = 0; v <= max + passo - 1; v += passo) {
    const y = y0 - ((y0 - y1) * v) / (Math.ceil(max / passo) * passo);
    g.fillStyle = GRADE; g.fillRect(x0, y, x1 - x0, 1);
    g.fillStyle = FRACO; g.textAlign = 'right'; g.fillText(String(v), x0 - 8, y);
  }
  const topo = Math.ceil(max / passo) * passo;
  const slot = (x1 - x0) / dados.length;
  const bw = Math.min(28, slot * 0.62);
  dados.forEach((d, i) => {
    const x = x0 + slot * i + (slot - bw) / 2;
    const bh = ((y0 - y1) * d.valor) / topo;
    if (bh > 0) { g.fillStyle = cor; arredondado(g, x, y0 - bh, bw, bh, 4, 'topo'); }
    g.fillStyle = FRACO; g.textAlign = 'center'; g.textBaseline = 'top';
    g.fillText(d.rotulo, x + bw / 2, y0 + 8);
    if (d.valor) { g.fillStyle = TINTA; g.textBaseline = 'bottom'; g.font = `600 12px ${FONTE}`; g.fillText(String(d.valor), x + bw / 2, y0 - bh - 3); g.font = `12px ${FONTE}`; }
  });
  return c.toDataURL('image/png');
}

/** Garante que as fontes do app estejam carregadas antes de desenhar. */
export async function prepararFontes() {
  try { await Promise.all([document.fonts.load(`13px ${FONTE}`), document.fonts.load(`600 17px ${TITULO}`)]); } catch { /* usa fallback */ }
}
