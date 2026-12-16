/**
 * Gera a planilha (modelo em branco ou preenchida com um acervo).
 * Funciona no navegador (botão "Baixar modelo") e no Node (scripts/gerar-planilhas.ts).
 */
import type { Workbook, Worksheet, Cell } from 'exceljs';
import type { Acervo } from '../types/domain';
import {
  ABAS_TABELA, ABA_SOBRE, ABA_LIDERANCAS, AREAS, DIRECOES, PRECISOES, PREFIXO_EXEMPLO, TIPOS_LUGAR_PLANILHA, type Aba,
} from './esquema';

type ConstrutorWorkbook = new () => Workbook;

const MASSAPE = 'FF3B2418';
const CAL = 'FFF6EFE3';
const CAL_ESCURO = 'FFEDE3D1';
const LINHAS = 600; // linhas preparadas com listas/validação

const tipoInverso = Object.fromEntries(Object.entries(TIPOS_LUGAR_PLANILHA).map(([k, v]) => [v, k]));
const precisaoInversa = Object.fromEntries(Object.entries(PRECISOES).map(([k, v]) => [v, k]));

function letra(n: number) {
  let s = '';
  for (n += 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}

const LISTAS: Record<string, readonly string[]> = {
  areas: AREAS, tipos: Object.keys(TIPOS_LUGAR_PLANILHA), direcoes: Object.keys(DIRECOES),
  precisoes: Object.keys(PRECISOES), simnao: ['Sim', 'Não'],
};
const REFS: Record<string, string> = Object.fromEntries(
  Object.entries(LISTAS).map(([nome, v], i) => [nome, `Listas!$${letra(i)}$1:$${letra(i)}$${v.length}`]),
);

/** Aba oculta com as listas usadas nos menus suspensos (criada por último). */
function abaListas(wb: Workbook) {
  const ws = wb.addWorksheet('Listas', { state: 'veryHidden' });
  Object.values(LISTAS).forEach((valores, i) => valores.forEach((v, j) => { ws.getCell(`${letra(i)}${j + 1}`).value = v; }));
}

function refLista(c: Aba['colunas'][number], refs: Record<string, string>): string | null {
  if (c.lista === 'liderancas') return `'${ABA_LIDERANCAS.nome}'!$A$2:$A$${LINHAS}`;
  if (!c.lista) return null;
  if (c.chave === 'area') return refs.areas;
  if (c.chave === 'tipo') return refs.tipos;
  if (c.chave === 'direcao') return refs.direcoes;
  if (c.chave === 'precisao_casa') return refs.precisoes;
  if (c.tipo === 'simnao') return refs.simnao;
  return null;
}

function validar(ws: Worksheet, col: number, v: Record<string, unknown>) {
  for (let r = 2; r <= LINHAS; r++) ws.getCell(r, col).dataValidation = v as unknown as Cell['dataValidation'];
}

function montarAba(wb: Workbook, aba: Aba, linhas: (string | number | Date | null | undefined)[][]) {
  const ws = wb.addWorksheet(aba.nome, { properties: { tabColor: { argb: aba.cor } }, views: [{ state: 'frozen', ySplit: 1, xSplit: 1 }] });
  ws.columns = aba.colunas.map((c) => ({ header: c.obrigatorio ? `${c.titulo} *` : c.titulo, key: c.chave, width: c.largura }));

  const cab = ws.getRow(1);
  cab.height = 38;
  cab.eachCell((cell, n) => {
    const c = aba.colunas[n - 1];
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c.obrigatorio ? aba.cor : MASSAPE } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = { right: { style: 'thin', color: { argb: 'FFFFFFFF' } } };
    cell.note = { texts: [{ text: c.ajuda }] };
  });

  linhas.forEach((l) => {
    const r = ws.addRow(l);
    if (String(l[0] ?? '').startsWith(PREFIXO_EXEMPLO)) r.font = { italic: true, color: { argb: 'FF7D6C5E' } };
  });

  aba.colunas.forEach((c, i) => {
    const base = { allowBlank: !c.obrigatorio, showInputMessage: true, promptTitle: c.titulo, prompt: c.ajuda.slice(0, 250), showErrorMessage: true, errorStyle: 'stop' };
    const ref = refLista(c, REFS);
    if (ref) validar(ws, i + 1, { ...base, type: 'list', formulae: [ref], errorTitle: 'Valor fora da lista', error: 'Escolha uma opção da lista.' });
    else if (c.tipo === 'inteiro') validar(ws, i + 1, { ...base, type: 'whole', operator: 'between', formulae: [c.min ?? 0, c.max ?? 9999], errorTitle: 'Número inválido', error: `Use um número inteiro entre ${c.min} e ${c.max}.` });
    else if (c.tipo === 'decimal') validar(ws, i + 1, { ...base, type: 'decimal', operator: 'between', formulae: [c.min ?? -1e9, c.max ?? 1e9], errorTitle: 'Número inválido', error: `Use um número entre ${c.min} e ${c.max}. Coordenadas do Recôncavo são negativas.` });
    else if (c.tipo === 'data') validar(ws, i + 1, { ...base, type: 'date', operator: 'greaterThan', formulae: [new Date(1950, 0, 1)], errorTitle: 'Data inválida', error: 'Use dd/mm/aaaa.' });
    else validar(ws, i + 1, { ...base, type: 'textLength', operator: 'lessThan', formulae: [32000], errorStyle: 'information' });

    const coluna = ws.getColumn(i + 1);
    if (c.tipo === 'data') coluna.numFmt = 'dd/mm/yyyy';
    if (c.tipo === 'decimal') coluna.numFmt = '0.000000';
    coluna.alignment = { vertical: 'top', wrapText: c.tipo === 'textoLongo' || c.largura >= 30 };
  });

  // listras suaves nas linhas de dados para facilitar a leitura
  for (let r = 2; r <= Math.max(linhas.length + 1, 40); r++) {
    if (r % 2) continue;
    for (let c = 1; c <= aba.colunas.length; c++) ws.getCell(r, c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: CAL } };
  }
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: aba.colunas.length } };
  return ws;
}

function abaInicio(wb: Workbook) {
  const ws = wb.addWorksheet('Comece aqui', { properties: { tabColor: { argb: 'FFE08A1E' } }, views: [{ showGridLines: false }] });
  ws.columns = [{ width: 3 }, { width: 5 }, { width: 34 }, { width: 80 }];
  const t = ws.getCell('B2');
  t.value = 'Caminhos do Recôncavo — planilha de campo';
  t.font = { size: 20, bold: true, color: { argb: MASSAPE } };
  ws.getCell('B3').value = 'Preencha aqui, mesmo sem internet. Depois envie o arquivo na Área interna do site.';
  ws.getCell('B3').font = { size: 12, italic: true, color: { argb: 'FF7D6C5E' } };

  const passos: [string, string][] = [
    ['1. Lideranças', 'Uma linha por pessoa. Dê um código (L001, L002…) e marque "Autoriza publicação?" = Sim somente com o consentimento da pessoa.'],
    ['2. Lugares de vida', 'Para cada liderança, os lugares onde nasceu, morou, trabalhou, pescou, rezou, festejou, lutou. Escolha o código da pessoa na lista.'],
    ['3. Fotos e Entrevistas', 'Opcional. Fotos e trechos aparecem no perfil. "Respostas e anotações (só equipe)" nunca vão para o site.'],
    ['4. Sobre a pesquisa, Equipe, Parceiros', 'Textos da seção "Sobre" do site: o que é a pesquisa e quem a desenvolveu.'],
    ['5. Salvar e enviar', 'Salve como .xlsx (Excel, LibreOffice ou Google Planilhas) e envie na Área interna do site. O site confere tudo e mostra o que precisa corrigir.'],
  ];
  passos.forEach(([a, b], i) => {
    const r = 5 + i * 2;
    ws.mergeCells(`B${r}:C${r}`);
    Object.assign(ws.getCell(`B${r}`), { value: a });
    ws.getCell(`B${r}`).font = { bold: true, size: 12, color: { argb: 'FFB5532D' } };
    ws.getCell(`D${r}`).value = b;
    ws.getCell(`D${r}`).alignment = { wrapText: true, vertical: 'top' };
    ws.getRow(r).height = 34;
  });

  const dicas: [string, string][] = [
    ['Colunas com *', 'São obrigatórias. Cabeçalho colorido = obrigatório; marrom = opcional.'],
    ['Passe o mouse no cabeçalho', 'Aparece uma explicação de cada coluna. Ao clicar numa célula também aparece uma dica.'],
    ['Listas', 'Onde houver seta ▾, escolha da lista — assim os gráficos ficam certos.'],
    ['Coordenadas', 'No Google Maps (celular): toque e segure no local → copie os dois números. O 1º é a latitude (-12,…), o 2º a longitude (-38,…).'],
    ['Sem GPS?', 'Nos lugares de vida, use "distância de casa (km)" + "direção". Ex.: 3 km a NE.'],
    ['Dados do aplicativo', 'Na Área da equipe, "Trazer do aplicativo" acrescenta as pessoas, entrevistas e pontos GPS do app de campo. Pessoas novas entram com publicação = Não.'],
    ['Linhas EXEMPLO', 'Linhas cujo código começa com EXEMPLO são ignoradas pelo site. Pode apagar.'],
    ['Privacidade', 'A casa aparece "Aproximada" (~1 km deslocada) por padrão. Use "Não mostrar" se a pessoa preferir. A mesma proteção vale, no site, para os lugares de vida a menos de 1,5 km da casa e para a moradia atual.'],
  ];
  const r0 = 17;
  ws.getCell(`B${r0}`).value = 'Dicas';
  ws.getCell(`B${r0}`).font = { bold: true, size: 14, color: { argb: MASSAPE } };
  dicas.forEach(([a, b], i) => {
    const r = r0 + 1 + i;
    ws.mergeCells(`B${r}:C${r}`);
    ws.getCell(`B${r}`).value = a;
    ws.getCell(`B${r}`).font = { bold: true };
    ws.getCell(`D${r}`).value = b;
    ws.getCell(`D${r}`).alignment = { wrapText: true, vertical: 'top' };
    [ws.getCell(`B${r}`), ws.getCell(`D${r}`)].forEach((c) => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: i % 2 ? CAL : CAL_ESCURO } }; });
    ws.getRow(r).height = 30;
  });
}

function abaSobre(wb: Workbook, acervo: Acervo | null) {
  const ws = wb.addWorksheet(ABA_SOBRE.nome, { properties: { tabColor: { argb: ABA_SOBRE.cor } } });
  ws.columns = [{ header: 'Campo', width: 26 }, { header: 'Conteúdo', width: 90 }, { header: 'Dica', width: 34 }];
  const cab = ws.getRow(1);
  cab.eachCell((c) => { c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: MASSAPE } }; });
  cab.height = 26;
  ABA_SOBRE.campos.forEach((f, i) => {
    const v = acervo?.sobre[f.chave as keyof Acervo['sobre']];
    const r = ws.addRow([f.rotulo, f.chave === 'demonstracao' ? (v ? 'Sim' : 'Não') : (v as string) ?? '', f.ajuda]);
    r.getCell(1).font = { bold: true, color: { argb: MASSAPE } };
    r.getCell(2).alignment = { wrapText: true, vertical: 'top' };
    r.getCell(3).font = { italic: true, color: { argb: 'FF7D6C5E' } };
    r.height = ['apresentacao', 'objetivo', 'metodologia'].includes(f.chave) ? 90 : 22;
    if (i % 2) r.eachCell((c) => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: CAL } }; });
  });
}

/** Linhas de exemplo do modelo em branco. */
function exemplos(): Record<string, (string | number | null)[][]> {
  return {
    'Lideranças': [[`${PREFIXO_EXEMPLO}1`, 'Nome da Pessoa', 'Dona Fulana', 'Nome da comunidade', 'Cachoeira', 'Liderança quilombola', 'Quilombola', 1950, -12.6044, -38.9558, 'Aproximada (≈1 km)', '', 'Uma frase sobre ela.', 'A história da liderança…', 'Uma fala marcante', 'Não']],
    'Lugares de vida': [
      [`${PREFIXO_EXEMPLO}1`, 'Casa onde nasceu', 'Nascimento', 1950, 1970, -12.61, -38.96, null, null, 'O que ela contou sobre este lugar.'],
      [`${PREFIXO_EXEMPLO}1`, 'Roça da família (sem GPS)', 'Roça', 1958, null, null, null, 3, 'NE', 'Exemplo de lugar marcado só por distância e direção.'],
    ],
    'Fotos': [[`${PREFIXO_EXEMPLO}1`, 'https://exemplo.org/foto.jpg', 'Legenda da foto', 'Nome de quem fotografou']],
    'Entrevistas': [[`${PREFIXO_EXEMPLO}1`, null, 'Local da conversa', 'Nome', 'Resumo da conversa', 'Trecho marcante']],
    'Pontos GPS': [], 'Equipe': [], 'Parceiros': [],
  };
}

function linhasDe(acervo: Acervo): Record<string, (string | number | Date | null | undefined)[][]> {
  const inv = Object.fromEntries(Object.entries(DIRECOES).map(([k, v]) => [v, k]));
  return {
    'Lideranças': acervo.liderancas.map((l) => [l.id, l.nome, l.apelido, l.comunidade, l.municipio, l.papel, l.area, l.ano_nascimento, l.latitude, l.longitude,
      precisaoInversa[l.precisao_casa], l.foto, l.resumo, l.historia, l.citacao, l.publicar ? 'Sim' : 'Não', l.id_app]),
    'Lugares de vida': acervo.lugares.map((g) => {
      const temXY = g.cart_x != null && g.cart_y != null;
      const dist = temXY ? +Math.hypot(g.cart_x!, g.cart_y!).toFixed(2) : null;
      const dir = temXY ? inv[(Math.round(((Math.atan2(g.cart_x!, g.cart_y!) * 180) / Math.PI + 360) % 360 / 45) * 45) % 360] : null;
      return [g.entrevistado_id, g.nome, tipoInverso[g.tipo], g.ano_inicio, g.ano_fim, g.latitude, g.longitude, dist, dir, g.relato];
    }),
    'Fotos': acervo.fotos.map((f) => [f.lideranca_id, f.arquivo, f.legenda, f.credito]),
    'Entrevistas': acervo.entrevistas.map((e) => [e.lideranca_id, e.data ? new Date(`${e.data}T12:00:00`) : null, e.local, e.entrevistador, e.resumo, e.trecho, e.notas_equipe, e.id_app]),
    'Pontos GPS': (acervo.pontos ?? []).map((g) => [g.lideranca_id, g.latitude, g.longitude, g.precisao, g.altitude, g.registrado_em, g.entrevista_app, g.id_app]),
    'Equipe': acervo.equipe.map((p) => [p.nome, p.funcao, p.instituicao]),
    'Parceiros': acervo.parceiros.map((p) => [p.nome, p.tipo, p.site]),
  };
}

export function gerarPlanilha(WorkbookCtor: ConstrutorWorkbook, acervo: Acervo | null): Workbook {
  const wb = new WorkbookCtor();
  wb.creator = 'Caminhos do Recôncavo';
  wb.created = new Date();
  abaInicio(wb);
  const dados = acervo ? linhasDe(acervo) : exemplos();
  for (const aba of ABAS_TABELA) montarAba(wb, aba, dados[aba.nome] ?? []);
  abaSobre(wb, acervo);
  abaListas(wb);
  return wb;
}
