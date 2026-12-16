import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { Plus, Minus, Maximize2 } from 'lucide-react';
import { TIPOS_LUGAR, periodo, type LugarPosicionado } from '@/utils/lugares';
import { formatarKm, passoBonito, pontoCardeal, type XY } from '@/utils/geo';

/**
 * Mapa cartesiano da vida de uma liderança.
 *
 * Plano em km com a casa/referência na origem (0,0): leste = +x, norte = +y.
 * Funciona 100% offline (SVG puro, sem tiles) e aceita lugares de memória que
 * não têm GPS — basta uma posição relativa ("uns 3 km rio abaixo").
 *
 * Interações: arrastar para mover o plano, roda/pinça/botões para zoom,
 * arrastar um lugar sem GPS para reposicioná-lo (modo edição), clicar no plano
 * vazio para escolher a posição de um novo lugar.
 */
interface Props {
  posicionados: LugarPosicionado[];
  selecionado: string | null;
  aoSelecionar: (id: string | null) => void;
  visiveis: Set<string>;
  nomeOrigem?: string;
  editavel?: boolean;
  aoMover?: (id: string, xy: XY) => void;
  /** Quando definido, um clique no plano vazio devolve a posição (modo "adicionar"). */
  aoClicarPlano?: (xy: XY) => void;
}

interface Vista { cx: number; cy: number; s: number } // centro e escala (px por unidade do plano)

/**
 * Escala "afetiva": compressão radial pela raiz quadrada da distância.
 * Mantém a direção (rumo) exata e a ordem das distâncias, mas dá mais espaço
 * ao entorno de casa — onde a maior parte da vida acontece — sem que um lugar
 * distante (Salvador, a feira da cidade) esmague todo o resto. Os anéis
 * continuam rotulados em km reais.
 */
export type Escala = 'linear' | 'afetiva';
const projetar = (p: XY, e: Escala): XY => {
  if (e === 'linear') return p;
  const r = Math.hypot(p.x, p.y);
  if (r === 0) return p;
  const k = Math.sqrt(r) / r;
  return { x: p.x * k, y: p.y * k };
};
const desprojetar = (p: XY, e: Escala): XY => {
  if (e === 'linear') return p;
  const r = Math.hypot(p.x, p.y);
  if (r === 0) return p;
  return { x: p.x * r, y: p.y * r };
};

const ANEIS = [0.5, 1, 2, 5, 10, 20, 50, 100, 200];

export function MapaCartesiano({ posicionados, selecionado, aoSelecionar, visiveis, nomeOrigem = 'Casa', editavel, aoMover, aoClicarPlano }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [tam, setTam] = useState({ w: 800, h: 600 });
  const [vista, setVista] = useState<Vista>({ cx: 0, cy: 0, s: 60 });
  const [escala, setEscala] = useState<Escala>('afetiva');
  const [hover, setHover] = useState<string | null>(null);
  const [cursor, setCursor] = useState<XY | null>(null);
  const [arrastandoLugar, setArrastandoLugar] = useState<{ id: string; xy: XY } | null>(null);
  const pan = useRef<{ x: number; y: number; v: Vista; moveu: boolean } | null>(null);
  const toques = useRef(new Map<number, { x: number; y: number }>());
  const pinca = useRef<{ d: number; v: Vista } | null>(null);

  const pontos = posicionados.filter((p) => p.xy);

  // Observa o tamanho do container
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setTam({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const enquadrar = useCallback(() => {
    const pl = [{ x: 0, y: 0 }, ...pontos.map((p) => projetar(p.xy!, escala))];
    const xs = pl.map((p) => p.x);
    const ys = pl.map((p) => p.y);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const larg = Math.max(x1 - x0, 0.5);
    const alt = Math.max(y1 - y0, 0.5);
    const [mTopo, mBase, mLado] = [80, 150, 90]; // espaço para rótulos, controles e o tocador do tempo
    const s = Math.max(2, Math.min((tam.w - 2 * mLado) / larg, (tam.h - mTopo - mBase) / alt, 900));
    const deslocY = (mBase - mTopo) / 2 / s; // sobe o desenho para não ficar sob o tocador
    setVista({ cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 - deslocY, s });
  }, [pontos.length, tam.w, tam.h, escala]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { enquadrar(); }, [enquadrar]);

  /** plano (já projetado) → pixel */
  const paraPx = useCallback((p: XY) => ({ x: tam.w / 2 + (p.x - vista.cx) * vista.s, y: tam.h / 2 - (p.y - vista.cy) * vista.s }), [tam, vista]);
  /** pixel → plano */
  const paraPlano = useCallback((px: number, py: number): XY => ({ x: vista.cx + (px - tam.w / 2) / vista.s, y: vista.cy - (py - tam.h / 2) / vista.s }), [tam, vista]);
  /** km reais ↔ pixel, passando pela escala escolhida */
  const kmParaPx = useCallback((p: XY) => paraPx(projetar(p, escala)), [paraPx, escala]);
  const paraKm = useCallback((px: number, py: number): XY => desprojetar(paraPlano(px, py), escala), [paraPlano, escala]);

  const zoomEm = (fator: number, px = tam.w / 2, py = tam.h / 2) => {
    setVista((v) => {
      const s = Math.max(1.5, Math.min(v.s * fator, 2000));
      const antes = { x: v.cx + (px - tam.w / 2) / v.s, y: v.cy - (py - tam.h / 2) / v.s };
      return { s, cx: antes.x - (px - tam.w / 2) / s, cy: antes.y + (py - tam.h / 2) / s };
    });
  };

  // Roda do mouse (listener não-passivo para poder evitar o scroll da página)
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const roda = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomEm(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top);
    };
    el.addEventListener('wheel', roda, { passive: false });
    return () => el.removeEventListener('wheel', roda);
  });

  const local = (e: RPointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  function aoBaixar(e: RPointerEvent<SVGSVGElement>) {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    toques.current.set(e.pointerId, local(e));
    if (toques.current.size === 2) {
      const [a, b] = [...toques.current.values()];
      pinca.current = { d: Math.hypot(a.x - b.x, a.y - b.y), v: vista };
      pan.current = null;
      return;
    }
    pan.current = { ...local(e), v: vista, moveu: false };
  }

  function aoMoverPonteiro(e: RPointerEvent<SVGSVGElement>) {
    const p = local(e);
    setCursor(paraKm(p.x, p.y));
    if (toques.current.has(e.pointerId)) toques.current.set(e.pointerId, p);

    if (pinca.current && toques.current.size === 2) {
      const [a, b] = [...toques.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const s = Math.max(1.5, Math.min(pinca.current.v.s * (d / pinca.current.d), 2000));
      setVista({ ...pinca.current.v, s });
      return;
    }
    if (arrastandoLugar) {
      setArrastandoLugar({ id: arrastandoLugar.id, xy: paraKm(p.x, p.y) });
      return;
    }
    if (pan.current) {
      const dx = p.x - pan.current.x;
      const dy = p.y - pan.current.y;
      if (Math.abs(dx) + Math.abs(dy) > 3) pan.current.moveu = true;
      setVista({ ...pan.current.v, cx: pan.current.v.cx - dx / pan.current.v.s, cy: pan.current.v.cy + dy / pan.current.v.s });
    }
  }

  function aoSoltar(e: RPointerEvent<SVGSVGElement>) {
    toques.current.delete(e.pointerId);
    if (toques.current.size < 2) pinca.current = null;
    if (arrastandoLugar) {
      aoMover?.(arrastandoLugar.id, { x: +arrastandoLugar.xy.x.toFixed(3), y: +arrastandoLugar.xy.y.toFixed(3) });
      setArrastandoLugar(null);
      return;
    }
    if (pan.current && !pan.current.moveu && e.target === e.currentTarget.querySelector('.fundo-plano')) {
      const p = local(e);
      if (aoClicarPlano) aoClicarPlano(paraKm(p.x, p.y));
      else aoSelecionar(null);
    }
    pan.current = null;
  }

  /* ------------------------- Geometria do desenho ------------------------- */
  const extKm = Math.max(tam.w, tam.h) / vista.s;
  const passo = passoBonito(extKm / 10);
  const canto0 = paraPlano(0, tam.h);
  const canto1 = paraPlano(tam.w, 0);

  const linhasGrade = useMemo(() => {
    const ls: { x1: number; y1: number; x2: number; y2: number; forte: boolean }[] = [];
    if (escala !== 'linear') return ls;
    for (let x = Math.floor(canto0.x / passo) * passo; x <= canto1.x; x += passo) {
      const px = paraPx({ x, y: 0 }).x;
      ls.push({ x1: px, y1: 0, x2: px, y2: tam.h, forte: Math.round(x / passo) % 5 === 0 });
    }
    for (let y = Math.floor(canto0.y / passo) * passo; y <= canto1.y; y += passo) {
      const py = paraPx({ x: 0, y }).y;
      ls.push({ x1: 0, y1: py, x2: tam.w, y2: py, forte: Math.round(y / passo) % 5 === 0 });
    }
    return ls;
  }, [canto0.x, canto0.y, canto1.x, canto1.y, passo, paraPx, tam, escala]);

  const maxDist = Math.max(1, ...pontos.map((p) => Math.hypot(p.xy!.x, p.xy!.y)));
  const raioPx = (km: number) => projetar({ x: km, y: 0 }, escala).x * vista.s;
  const aneis = ANEIS.filter((r) => r <= maxDist * 1.3 && raioPx(r) > 26).slice(escala === 'linear' ? -4 : -6);
  const o = paraPx({ x: 0, y: 0 });
  const raioRaios = Math.hypot(tam.w, tam.h);

  const posDe = (p: LugarPosicionado) => (arrastandoLugar?.id === p.lugar.id ? arrastandoLugar.xy : p.xy!);
  const mostrados = pontos.filter((p) => visiveis.has(p.lugar.id));
  const caminho = curvaSuave(mostrados.map((p) => kmParaPx(posDe(p))));

  // a dica aparece só ao passar o mouse; o lugar selecionado já tem o cartão da página
  const emFoco = pontos.find((p) => p.lugar.id === hover);
  const focoPx = emFoco ? kmParaPx(posDe(emFoco)) : null;

  const rotulos = posicionarRotulos(
    pontos.map((p) => ({ id: p.lugar.id, texto: p.lugar.nome, ...kmParaPx(posDe(p)), prioridade: p.lugar.id === selecionado ? 2 : visiveis.has(p.lugar.id) ? 1 : 0 })),
    tam,
  );

  return (
    <div className="cartesiano" ref={ref}>
      <svg
        className={pan.current?.moveu || arrastandoLugar ? 'arrastando' : ''}
        onPointerDown={aoBaixar} onPointerMove={aoMoverPonteiro} onPointerUp={aoSoltar} onPointerCancel={aoSoltar}
        onPointerLeave={() => setCursor(null)}
        role="application" aria-label="Mapa cartesiano da trajetória de vida. Origem na casa de referência."
        style={aoClicarPlano ? { cursor: 'crosshair' } : undefined}
      >
        <defs>
          <radialGradient id="vinheta" cx="50%" cy="50%" r="75%">
            <stop offset="60%" stopColor="#F3EAD7" stopOpacity="0" />
            <stop offset="100%" stopColor="#B99A6B" stopOpacity=".35" />
          </radialGradient>
          <filter id="tracoMao"><feTurbulence baseFrequency=".02" numOctaves="2" seed="3" /><feDisplacementMap in="SourceGraphic" scale="2.2" /></filter>
        </defs>

        <rect className="fundo-plano" width={tam.w} height={tam.h} fill="#F3EAD7" />
        {linhasGrade.map((l, i) => (
          <line key={i} {...l} className={l.forte ? 'cartesiano__grade cartesiano__grade--forte' : 'cartesiano__grade'} opacity={l.forte ? 0.7 : 0.45} pointerEvents="none" />
        ))}

        {/* anéis de distância a partir de casa */}
        <g pointerEvents="none">
          {escala === 'afetiva' && [0, 45, 90, 135].map((g) => {
            const t = (g * Math.PI) / 180;
            return <line key={g} x1={o.x - Math.sin(t) * raioRaios} y1={o.y + Math.cos(t) * raioRaios} x2={o.x + Math.sin(t) * raioRaios} y2={o.y - Math.cos(t) * raioRaios}
              className="cartesiano__grade" opacity={g % 90 ? 0.35 : 0} />;
          })}
          {aneis.map((r) => (
            <g key={r}>
              <circle cx={o.x} cy={o.y} r={raioPx(r)} className="cartesiano__anel" />
              <text x={o.x + raioPx(r) * Math.SQRT1_2 + 4} y={o.y - raioPx(r) * Math.SQRT1_2 - 4} className="cartesiano__anel-rotulo">{formatarKm(r)}</text>
            </g>
          ))}
        </g>

        {/* eixos */}
        <g pointerEvents="none">
          <line x1={0} y1={o.y} x2={tam.w} y2={o.y} className="cartesiano__eixo" opacity=".55" />
          <line x1={o.x} y1={0} x2={o.x} y2={tam.h} className="cartesiano__eixo" opacity=".55" />
          <text x={tam.w - 14} y={o.y - 8} textAnchor="end" className="cartesiano__eixo-rotulo">Leste →</text>
          <text x={14} y={o.y - 8} className="cartesiano__eixo-rotulo">← Oeste</text>
          <text x={o.x + 8} y={18} className="cartesiano__eixo-rotulo">↑ Norte</text>
          <text x={o.x + 8} y={tam.h - 12} className="cartesiano__eixo-rotulo">↓ Sul</text>
        </g>

        <rect width={tam.w} height={tam.h} fill="url(#vinheta)" pointerEvents="none" />

        {/* trilha da vida */}
        {caminho && <>
          <path d={caminho} fill="none" stroke="#3B2418" strokeOpacity=".12" strokeWidth="8" strokeLinecap="round" pointerEvents="none" filter="url(#tracoMao)" />
          <path d={caminho} fill="none" stroke="#B5532D" strokeWidth="3.2" className="trilha-vida" pointerEvents="none" />
        </>}

        {/* origem */}
        <g transform={`translate(${o.x} ${o.y})`} pointerEvents="none">
          <circle r="20" fill="#3B2418" opacity=".1" />
          <path d="M-11 2 L0 -10 L11 2 V12 H-11Z" fill="#3B2418" stroke="#F3EAD7" strokeWidth="2" strokeLinejoin="round" />
          <rect x="-3" y="5" width="6" height="7" fill="#E3C46E" />
          <text y="30" textAnchor="middle" className="cartesiano__nome">{nomeOrigem}</text>
        </g>

        {/* lugares */}
        {pontos.map((p) => {
          const vis = visiveis.has(p.lugar.id);
          const { x, y } = kmParaPx(posDe(p));
          const rot = rotulos.get(p.lugar.id);
          const t = TIPOS_LUGAR[p.lugar.tipo];
          const ativo = p.lugar.id === selecionado;
          const n = posicionados.indexOf(p) + 1;
          const podeArrastar = editavel && p.aproximado;
          return (
            <g key={p.lugar.id} transform={`translate(${x} ${y})`} className="cartesiano__lugar" tabIndex={vis ? 0 : -1}
              role="button" aria-label={`${n}. ${p.lugar.nome}, ${t.rotulo}, ${periodo(p.lugar)}`} aria-pressed={ativo}
              opacity={vis ? 1 : 0.18}
              style={{ cursor: podeArrastar ? 'move' : 'pointer', transition: 'opacity .3s' }}
              onPointerDown={(e) => {
                e.stopPropagation();
                aoSelecionar(p.lugar.id);
                if (podeArrastar) {
                  (e.currentTarget.ownerSVGElement as SVGSVGElement).setPointerCapture(e.pointerId);
                  setArrastandoLugar({ id: p.lugar.id, xy: p.xy! });
                }
              }}
              onPointerEnter={() => setHover(p.lugar.id)} onPointerLeave={() => setHover(null)}
              onFocus={() => setHover(p.lugar.id)} onBlur={() => setHover(null)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), aoSelecionar(p.lugar.id))}
            >
              <circle r="24" fill="transparent" />{/* área de toque maior que o marcador */}
              {ativo && <circle r="22" fill={t.cor} opacity=".22"><animate attributeName="r" values="16;26;16" dur="2s" repeatCount="indefinite" /></circle>}
              <circle className="disco" r={ativo ? 17 : 14} fill={t.cor} stroke="#FFFCF6" strokeWidth="2.5" strokeDasharray={p.aproximado ? '4 3' : undefined} />
              <text y="5" textAnchor="middle" fontSize="14" fill="#fff" pointerEvents="none">{t.glifo}</text>
              <g transform="translate(12 -14)" pointerEvents="none">
                <rect x="-2" y="-8" width={n > 9 ? 20 : 16} height="16" rx="8" fill="#2E1C13" stroke="#FFFCF6" strokeWidth="1.5" />
                <text x={n > 9 ? 8 : 6} y="4" textAnchor="middle" fontSize="10" fontWeight="700" fill="#FFFCF6">{n}</text>
              </g>
              {rot && <text x={rot.dx} y={rot.dy} textAnchor={rot.ancora} className="cartesiano__nome" pointerEvents="none">{p.lugar.nome}</text>}
            </g>
          );
        })}
      </svg>

      {emFoco && focoPx && (
        <div className={`mapa-painel cartesiano__dica ${focoPx.y < 120 ? 'cartesiano__dica--abaixo' : ''}`} style={{ left: focoPx.x, top: focoPx.y }}>
          <strong style={{ fontFamily: 'var(--fonte-titulo)' }}>{emFoco.lugar.nome}</strong>
          <div className="muted small">{TIPOS_LUGAR[emFoco.lugar.tipo].rotulo} · {periodo(emFoco.lugar)}</div>
          <div className="small" style={{ marginTop: 4 }}>{descreverPosicao(posDe(emFoco), nomeOrigem)}</div>
        </div>
      )}

      <div className="mapa-painel cartesiano__escala alternador" role="group" aria-label="Escala do plano">
        <button aria-pressed={escala === 'afetiva'} onClick={() => setEscala('afetiva')} title="Comprime distâncias longas: o entorno de casa ganha espaço">Escala afetiva</button>
        <button aria-pressed={escala === 'linear'} onClick={() => setEscala('linear')} title="Distâncias proporcionais, com grade em km">Linear (km)</button>
      </div>

      <div className="mapa-painel cartesiano__controles">
        <button className="btn btn--fantasma btn--sm btn--icone" onClick={() => zoomEm(1.4)} aria-label="Aproximar"><Plus size={16} /></button>
        <button className="btn btn--fantasma btn--sm btn--icone" onClick={() => zoomEm(1 / 1.4)} aria-label="Afastar"><Minus size={16} /></button>
        <button className="btn btn--fantasma btn--sm btn--icone" onClick={enquadrar} aria-label="Enquadrar todos os lugares"><Maximize2 size={15} /></button>
      </div>

      <div className="mapa-painel cartesiano__coords" aria-live="off">
        {cursor ? <>x {fmt(cursor.x)} km · y {fmt(cursor.y)} km · {formatarKm(Math.hypot(cursor.x, cursor.y))} de {nomeOrigem.toLowerCase()}</>
          : escala === 'linear' ? <>Grade: {formatarKm(passo)} · origem = {nomeOrigem}</> : <>Anéis em km reais · direções exatas · origem = {nomeOrigem}</>}
        {editavel && <span className="muted"> · arraste lugares tracejados para reposicionar</span>}
      </div>
    </div>
  );
}

const fmt = (n: number) => (n >= 0 ? '+' : '−') + Math.abs(n).toFixed(2).replace('.', ',');

export function descreverPosicao(p: XY, origem: string) {
  const d = Math.hypot(p.x, p.y);
  if (d < 0.05) return `Junto de ${origem.toLowerCase()}`;
  const ang = (Math.atan2(p.x, p.y) * 180) / Math.PI;
  return `${formatarKm(d)} a ${pontoCardeal((ang + 360) % 360)} de ${origem.toLowerCase()}`;
}

/** Curva Catmull-Rom → Bézier: um traço orgânico, como desenhado à mão. */
function curvaSuave(pts: { x: number; y: number }[]): string | null {
  if (pts.length < 2) return null;
  let d = `M${pts[0].x},${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const t = 0.18;
    d += ` C${p1.x + (p2.x - p0.x) * t},${p1.y + (p2.y - p0.y) * t} ${p2.x - (p3.x - p1.x) * t},${p2.y - (p3.y - p1.y) * t} ${p2.x},${p2.y}`;
  }
  return d;
}

/**
 * Posicionamento guloso de rótulos: tenta abaixo, acima, à direita e à
 * esquerda de cada marcador; se nenhuma posição estiver livre, omite o rótulo
 * (o número e a dica ao passar o mouse continuam identificando o lugar).
 * Lugares selecionados/visíveis têm prioridade.
 */
function posicionarRotulos(
  itens: { id: string; texto: string; x: number; y: number; prioridade: number }[],
  tam: { w: number; h: number },
) {
  type Caixa = { x0: number; y0: number; x1: number; y1: number };
  const ocupadas: Caixa[] = itens.map((i) => ({ x0: i.x - 16, y0: i.y - 22, x1: i.x + 30, y1: i.y + 16 })); // marcadores
  const colide = (c: Caixa) => c.x0 < 4 || c.x1 > tam.w - 4 || c.y0 < 4 || c.y1 > tam.h - 4 || ocupadas.some((o) => c.x0 < o.x1 && c.x1 > o.x0 && c.y0 < o.y1 && c.y1 > o.y0);
  const res = new Map<string, { dx: number; dy: number; ancora: 'middle' | 'start' | 'end' }>();
  for (const i of [...itens].sort((a, b) => b.prioridade - a.prioridade)) {
    if (i.prioridade === 0) continue;
    const w = i.texto.length * 7 + 6;
    const cands: { dx: number; dy: number; ancora: 'middle' | 'start' | 'end'; c: Caixa }[] = [
      { dx: 0, dy: 34, ancora: 'middle', c: { x0: i.x - w / 2, y0: i.y + 21, x1: i.x + w / 2, y1: i.y + 38 } },
      { dx: 0, dy: -26, ancora: 'middle', c: { x0: i.x - w / 2, y0: i.y - 39, x1: i.x + w / 2, y1: i.y - 22 } },
      { dx: 22, dy: 5, ancora: 'start', c: { x0: i.x + 32, y0: i.y - 8, x1: i.x + 32 + w, y1: i.y + 9 } },
      { dx: -22, dy: 5, ancora: 'end', c: { x0: i.x - 22 - w, y0: i.y - 8, x1: i.x - 22, y1: i.y + 9 } },
    ];
    const livre = cands.find((k) => !colide(k.c));
    if (livre) { ocupadas.push(livre.c); res.set(i.id, livre); }
  }
  return res;
}
