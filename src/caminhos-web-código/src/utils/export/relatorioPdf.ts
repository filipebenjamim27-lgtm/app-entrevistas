/**
 * Relatório em PDF da área de gráficos (site público).
 * Capa + números + gráficos + quadro das lideranças + perfis resumidos + sobre a pesquisa.
 * Gerado no navegador, a partir da mesma planilha que alimenta o site.
 */
import type { jsPDF as JsPDF } from 'jspdf';
import type { Acervo } from '@/types/domain';
import { indicadores, raioDeVida, topN } from '@/dados/indicadores';
import { TIPOS_LUGAR, ordenarLugares, periodo } from '../lugares';
import { carimbo } from './baixar';
import { graficoBarrasH, graficoColunas, prepararFontes } from './graficos';

type RGB = [number, number, number];
const MASSAPE: RGB = [59, 36, 24];
const BARRO: RGB = [181, 83, 45];
const CAL: RGB = [246, 239, 227];
const TINTA: RGB = [42, 31, 24];
const FRACO: RGB = [125, 108, 94];
const OURO: RGB = [227, 196, 110];

const km = (v: number) => `${v.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km`;

function bandeirolas(doc: JsPDF, y: number) {
  const w = doc.internal.pageSize.getWidth();
  const cores: RGB[] = [[181, 83, 45], [242, 193, 78], [20, 120, 160], [78, 128, 64], [217, 140, 140]];
  for (let x = 0, i = 0; x < w; x += 8, i++) { doc.setFillColor(...cores[i % 5]); doc.triangle(x, y, x + 6, y, x + 3, y + 4, 'F'); }
}

function cabecalho(doc: JsPDF, titulo: string, projeto: string) {
  const w = doc.internal.pageSize.getWidth();
  doc.setFillColor(...MASSAPE); doc.rect(0, 0, w, 20, 'F');
  bandeirolas(doc, 20);
  doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(13);
  doc.text(titulo, 14, 13);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(...OURO);
  doc.text(projeto, w - 14, 13, { align: 'right' });
}

function rodape(doc: JsPDF, projeto: string) {
  const n = doc.getNumberOfPages();
  for (let i = 2; i <= n; i++) {
    doc.setPage(i);
    const w = doc.internal.pageSize.getWidth(), h = doc.internal.pageSize.getHeight();
    doc.setFontSize(8); doc.setTextColor(...FRACO);
    doc.text(`${projeto} · página ${i} de ${n}`, w / 2, h - 7, { align: 'center' });
  }
}

export async function baixarRelatorioPdf(a: Acervo) {
  await prepararFontes();
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight();
  const ind = indicadores(a);
  const projeto = a.sobre.titulo;
  const hoje = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });

  // ---------- capa ----------
  doc.setFillColor(...MASSAPE); doc.rect(0, 0, W, H, 'F');
  bandeirolas(doc, 0);
  doc.setDrawColor(...OURO); doc.setLineWidth(0.6);
  doc.setLineDashPattern([0.5, 3], 0);
  doc.lines([[30, -18], [26, 10], [40, -30], [30, 8]], 24, 120, [1, 1], 'S');
  doc.setLineDashPattern([], 0);
  doc.setTextColor(...OURO); doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
  doc.text('RELATÓRIO DA PESQUISA', 24, 150);
  doc.setTextColor(255, 255, 255); doc.setFont('times', 'bold'); doc.setFontSize(32);
  doc.text(doc.splitTextToSize(projeto, W - 48), 24, 166);
  if (a.sobre.subtitulo) {
    doc.setFont('times', 'italic'); doc.setFontSize(14); doc.setTextColor(237, 227, 209);
    doc.text(doc.splitTextToSize(a.sobre.subtitulo, W - 48), 24, 186);
  }
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(237, 227, 209);
  const capa = [a.sobre.instituicao, a.sobre.periodo, `Gerado em ${hoje}`].filter(Boolean) as string[];
  doc.text(capa, 24, H - 40);
  if (a.sobre.demonstracao) {
    doc.setTextColor(...OURO); doc.text('DADOS DE DEMONSTRAÇÃO — pessoas e histórias fictícias.', 24, H - 22);
  }

  // ---------- números + gráficos ----------
  doc.addPage();
  cabecalho(doc, 'A pesquisa em números', projeto);
  const t = ind.totais;
  const kpis: [string, string][] = [
    ['Lideranças', String(t.liderancas)], ['Comunidades', String(t.comunidades)], ['Lugares de vida', String(t.lugares)],
    ['Anos de memória', t.anosDeMemoria != null ? String(t.anosDeMemoria) : '—'],
  ];
  const cw = (W - 28 - 9) / 4;
  kpis.forEach(([k, v], i) => {
    const x = 14 + i * (cw + 3), y = 32;
    doc.setFillColor(...CAL); doc.roundedRect(x, y, cw, 22, 2, 2, 'F');
    doc.setTextColor(...BARRO); doc.setFont('helvetica', 'bold'); doc.setFontSize(18); doc.text(v, x + 4, y + 11);
    doc.setTextColor(84, 69, 58); doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.text(k, x + 4, y + 18);
  });
  doc.setFontSize(9); doc.setTextColor(84, 69, 58);
  doc.text(`${t.municipios} municípios · ${t.entrevistas} entrevistas · ${t.fotos} fotos${t.primeiroAno ? ` · memórias desde ${t.primeiroAno}` : ''}`, 14, 62);

  let y = 68;
  const graficos = [
    graficoBarrasH('Lideranças por comunidade', topN(ind.porComunidade, 10), '#B5532D'),
    graficoBarrasH('Área de atuação', ind.porArea, '#1478A0'),
    graficoBarrasH('Que lugares marcam as trajetórias', ind.porTipoLugar, '#B98A1E'),
    graficoColunas('Décadas de memória (lugares por década de início)', ind.porDecada, '#4E8040'),
    ...(ind.raios.length ? [graficoBarrasH('Até onde a vida levou (km do lugar mais distante de casa)', topN(ind.raios, 12, 'Demais'), '#94507F', 720, (v) => km(v))] : []),
  ];
  for (const src of graficos) {
    const p = doc.getImageProperties(src);
    const w = W - 28, h = (p.height / p.width) * w;
    if (y + h > H - 14) { doc.addPage(); cabecalho(doc, 'A pesquisa em números', projeto); y = 32; }
    doc.addImage(src, 'PNG', 14, y, w, h, undefined, 'FAST');
    y += h + 5;
  }

  // ---------- quadro das lideranças ----------
  doc.addPage();
  cabecalho(doc, 'As lideranças', projeto);
  autoTable(doc, {
    startY: 30,
    head: [['Liderança', 'Comunidade', 'Área', 'Lugares', 'Raio de vida']],
    body: a.liderancas.map((l) => {
      const r = raioDeVida(l, a);
      return [l.apelido ? `${l.nome}\n(${l.apelido})` : l.nome, [l.comunidade, l.municipio].filter(Boolean).join(' — '), l.area ?? '',
        a.lugares.filter((g) => g.entrevistado_id === l.id).length, r != null ? km(Math.round(r * 10) / 10) : '—'];
    }),
    styles: { fontSize: 9, textColor: TINTA, cellPadding: 2.2 },
    headStyles: { fillColor: MASSAPE, textColor: 255 },
    alternateRowStyles: { fillColor: CAL },
    columnStyles: { 3: { halign: 'right' }, 4: { halign: 'right' } },
    margin: { top: 30 },
    didDrawPage: () => cabecalho(doc, 'As lideranças', projeto),
  });

  // ---------- perfis ----------
  for (const l of a.liderancas) {
    doc.addPage();
    cabecalho(doc, 'Perfil', projeto);
    let yy = 36;
    doc.setTextColor(...MASSAPE); doc.setFont('times', 'bold'); doc.setFontSize(20);
    doc.text(l.nome, 14, yy); yy += 7;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(...BARRO);
    doc.text([l.papel, l.comunidade, l.municipio].filter(Boolean).join(' · '), 14, yy); yy += 8;
    if (l.citacao) {
      doc.setFont('times', 'italic'); doc.setFontSize(13); doc.setTextColor(84, 69, 58);
      const c = doc.splitTextToSize(`“${l.citacao}”`, W - 36);
      doc.setDrawColor(...BARRO); doc.setLineWidth(0.8); doc.line(14, yy - 4, 14, yy - 4 + c.length * 5.6);
      doc.text(c, 18, yy); yy += c.length * 5.6 + 4;
    }
    const hist = l.historia || l.resumo;
    if (hist) {
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(...TINTA);
      const linhas = doc.splitTextToSize(hist, W - 28) as string[];
      const caber = Math.max(4, Math.floor((H - 110 - yy) / 4.4));
      const mostrar = linhas.length > caber ? [...linhas.slice(0, caber - 1), `${linhas[caber - 1]}…`] : linhas;
      doc.text(mostrar, 14, yy); yy += mostrar.length * 4.4 + 4;
    }
    const lugares = a.lugares.filter((g) => g.entrevistado_id === l.id).sort(ordenarLugares);
    if (lugares.length) {
      autoTable(doc, {
        startY: yy,
        head: [['Lugar da trajetória', 'Tipo', 'Período']],
        body: lugares.map((g) => [g.nome, TIPOS_LUGAR[g.tipo].rotulo, periodo(g)]),
        styles: { fontSize: 8.5, textColor: TINTA, cellPadding: 1.8 },
        headStyles: { fillColor: BARRO, textColor: 255 },
        alternateRowStyles: { fillColor: CAL },
        margin: { left: 14, right: 14, top: 30 },
        didDrawPage: () => cabecalho(doc, 'Perfil', projeto),
      });
    }
  }

  // ---------- sobre ----------
  doc.addPage();
  cabecalho(doc, 'Sobre a pesquisa', projeto);
  let ys = 34;
  const bloco = (titulo: string, texto?: string | null) => {
    if (!texto) return;
    if (ys > H - 40) { doc.addPage(); cabecalho(doc, 'Sobre a pesquisa', projeto); ys = 34; }
    doc.setFont('times', 'bold'); doc.setFontSize(13); doc.setTextColor(...MASSAPE); doc.text(titulo, 14, ys); ys += 6;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(...TINTA);
    const l = doc.splitTextToSize(texto, W - 28); doc.text(l, 14, ys); ys += l.length * 4.4 + 6;
  };
  bloco('Apresentação', a.sobre.apresentacao);
  bloco('Objetivo', a.sobre.objetivo);
  bloco('Como foi feita', a.sobre.metodologia);
  bloco('Realização', [a.sobre.instituicao, a.sobre.financiamento && `Apoio: ${a.sobre.financiamento}`, a.sobre.periodo && `Período: ${a.sobre.periodo}`, a.sobre.contato && `Contato: ${a.sobre.contato}`].filter(Boolean).join('\n'));
  if (a.equipe.length) bloco('Equipe', a.equipe.map((p) => [p.nome, p.funcao, p.instituicao].filter(Boolean).join(' — ')).join('\n'));
  if (a.parceiros.length) bloco('Parceiros', a.parceiros.map((p) => [p.nome, p.tipo].filter(Boolean).join(' — ')).join('\n'));
  bloco('Cuidado com as pessoas', 'Só aparecem lideranças que autorizaram a publicação. Para proteger as famílias, a localização das casas é aproximada (cerca de 1 km) ou omitida.');

  rodape(doc, projeto);
  doc.save(`relatorio-caminhos-do-reconcavo-${carimbo()}.pdf`);
}
