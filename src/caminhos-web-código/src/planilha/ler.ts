/**
 * Lê e confere a planilha preenchida → Acervo + lista de problemas.
 * As colunas são encontradas pelo TÍTULO do cabeçalho (a ordem pode mudar).
 */
import type { Workbook, Worksheet, CellValue } from 'exceljs';
import type { Acervo, Lideranca, LugarVida, Foto, Entrevista, PontoGps, PessoaEquipe, Parceiro, Sobre, TipoLugar } from '../types/domain';
import {
  ABAS_TABELA, ABA_SOBRE, ABA_LIDERANCAS, ABA_LUGARES, ABA_FOTOS, ABA_ENTREVISTAS, ABA_PONTOS, ABA_EQUIPE, ABA_PARCEIROS,
  DIRECOES, PRECISOES, PREFIXO_EXEMPLO, TIPOS_LUGAR_PLANILHA, AREAS, type Aba, type Coluna,
} from './esquema';

export type Nivel = 'erro' | 'aviso' | 'info';
export interface Problema { nivel: Nivel; aba: string; linha?: number; coluna?: string; mensagem: string }
export interface ResultadoLeitura { acervo: Acervo; problemas: Problema[] }

type Linha = { n: number; v: Record<string, CellValue> };

export const normalizar = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\*/g, '').replace(/\s+/g, ' ').trim().toLowerCase();

/** Valor "puro" de uma célula do exceljs (fórmula, link, rich text…). */
function puro(v: CellValue): unknown {
  if (v == null) return null;
  if (v instanceof Date) return v;
  if (typeof v === 'object') {
    const o = v as unknown as Record<string, unknown>;
    if ('result' in o) return puro(o.result as CellValue);
    if ('richText' in o) return (o.richText as { text: string }[]).map((t) => t.text).join('');
    if ('text' in o) return o.text;
    if ('hyperlink' in o) return o.hyperlink;
    if ('error' in o) return null;
  }
  return v;
}

const texto = (v: CellValue): string | null => {
  const p = puro(v);
  if (p == null) return null;
  const s = (p instanceof Date ? p.toISOString().slice(0, 10) : String(p)).trim();
  return s ? s : null;
};

const numero = (v: CellValue): number | null => {
  const p = puro(v);
  if (p == null || p === '') return null;
  if (typeof p === 'number') return p;
  const s = String(p).trim().replace(/\s/g, '');
  // aceita "-12,7160" e "1.234,5"
  const t = s.includes(',') ? s.replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.') : s;
  const n = Number(t);
  return Number.isFinite(n) ? n : NaN;
};

const dataISO = (v: CellValue): string | null => {
  const p = puro(v);
  if (p == null) return null;
  if (p instanceof Date) return p.toISOString().slice(0, 10);
  if (typeof p === 'number') return new Date(Math.round((p - 25569) * 86400000)).toISOString().slice(0, 10); // serial do Excel
  const m = String(p).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return /^\d{4}-\d{2}-\d{2}/.test(String(p)) ? String(p).slice(0, 10) : null;
};

const simNao = (v: CellValue) => {
  const s = texto(v);
  return s ? ['sim', 's', 'yes', 'x', 'true', 'verdadeiro'].includes(normalizar(s)) : false;
};

function porNome<T>(mapa: Record<string, T>, s: string | null): T | undefined {
  if (!s) return undefined;
  const k = Object.keys(mapa).find((x) => normalizar(x) === normalizar(s));
  return k ? mapa[k] : undefined;
}

class Leitor {
  problemas: Problema[] = [];
  constructor(private wb: Workbook) {}

  p(nivel: Nivel, aba: string, mensagem: string, linha?: number, coluna?: string) {
    this.problemas.push({ nivel, aba, linha, coluna, mensagem });
  }

  aba(nome: string): Worksheet | undefined {
    return this.wb.worksheets.find((w) => normalizar(w.name) === normalizar(nome));
  }

  /** Linhas de uma aba tabular, com colunas mapeadas por título. */
  linhas(aba: Aba): Linha[] {
    const ws = this.aba(aba.nome);
    if (!ws) {
      // A aba de pontos GPS é nova: planilhas antigas não a têm, e tudo bem.
      if (aba !== ABA_PONTOS) this.p(aba === ABA_LIDERANCAS ? 'erro' : 'aviso', aba.nome, `Aba "${aba.nome}" não encontrada.`);
      return [];
    }
    const cab = ws.getRow(1);
    const mapa = new Map<number, Coluna>();
    cab.eachCell((cell, i) => {
      const t = normalizar(texto(cell.value) ?? '');
      const c = aba.colunas.find((c) => normalizar(c.titulo) === t || c.chave === t);
      if (c) mapa.set(i, c);
    });
    for (const c of aba.colunas) {
      if (c.obrigatorio && ![...mapa.values()].includes(c)) this.p('erro', aba.nome, `Coluna obrigatória "${c.titulo}" não encontrada no cabeçalho.`);
    }
    const out: Linha[] = [];
    ws.eachRow((row, n) => {
      if (n === 1) return;
      const v: Record<string, CellValue> = {};
      let algo = false;
      mapa.forEach((c, i) => {
        const val = row.getCell(i).value;
        v[c.chave] = val;
        if (texto(val)) algo = true;
      });
      if (!algo) return;
      const primeira = texto(v[aba.colunas[0].chave]) ?? '';
      if (primeira.toUpperCase().startsWith(PREFIXO_EXEMPLO)) return;
      out.push({ n, v });
    });
    return out;
  }

  obrigatorios(aba: Aba, l: Linha): boolean {
    let ok = true;
    for (const c of aba.colunas) {
      if (c.obrigatorio && !texto(l.v[c.chave])) {
        this.p('erro', aba.nome, `"${c.titulo}" está vazio.`, l.n, c.titulo);
        ok = false;
      }
    }
    return ok;
  }

  num(aba: Aba, l: Linha, chave: string): number | null {
    const c = aba.colunas.find((x) => x.chave === chave)!;
    const n = numero(l.v[chave]);
    if (n == null) return null;
    if (Number.isNaN(n)) { this.p('erro', aba.nome, `"${texto(l.v[chave])}" não é um número.`, l.n, c.titulo); return null; }
    if ((c.min != null && n < c.min) || (c.max != null && n > c.max)) {
      this.p('erro', aba.nome, `${n} fora do intervalo permitido (${c.min} a ${c.max}).`, l.n, c.titulo);
      return null;
    }
    return c.tipo === 'inteiro' ? Math.round(n) : n;
  }

  coordenadas(aba: Aba, l: Linha, chLat = 'latitude', chLng = 'longitude') {
    const lat = this.num(aba, l, chLat);
    const lng = this.num(aba, l, chLng);
    if ((lat == null) !== (lng == null)) {
      this.p('erro', aba.nome, 'Preencha latitude E longitude (ou nenhuma das duas).', l.n);
      return { lat: null, lng: null };
    }
    if (lat != null && lng != null) {
      if (lat > 0 || lng > 0) this.p('aviso', aba.nome, 'Coordenada positiva: no Recôncavo latitude e longitude são negativas. Esqueceu o sinal de menos?', l.n);
      else if (lat < -14.5 || lat > -11 || lng < -40.5 || lng > -37.5) this.p('aviso', aba.nome, `Ponto (${lat}, ${lng}) fica longe do Recôncavo. Confira se não trocou latitude e longitude.`, l.n);
    }
    return { lat, lng };
  }

  ler(): Acervo {
    // Lideranças
    const liderancas: Lideranca[] = [];
    const ids = new Set<string>();
    const A = ABA_LIDERANCAS;
    for (const l of this.linhas(A)) {
      if (!this.obrigatorios(A, l)) continue;
      const id = texto(l.v.id)!.toUpperCase();
      if (ids.has(id)) { this.p('erro', A.nome, `Código ${id} repetido.`, l.n, 'Código'); continue; }
      ids.add(id);
      const area = texto(l.v.area);
      if (area && !AREAS.some((a) => normalizar(a) === normalizar(area))) this.p('aviso', A.nome, `Área "${area}" fora da lista — vai aparecer separada nos gráficos.`, l.n, 'Área de atuação');
      const { lat, lng } = this.coordenadas(A, l);
      const precTxt = texto(l.v.precisao_casa);
      const precisao = porNome(PRECISOES as Record<string, Lideranca['precisao_casa']>, precTxt) ?? 'aproximada';
      if (precTxt && !porNome(PRECISOES, precTxt)) this.p('aviso', A.nome, `"${precTxt}" não reconhecido; usando "Aproximada".`, l.n, 'Mostrar casa no site');
      const publicar = simNao(l.v.publicar);
      liderancas.push({
        id, nome: texto(l.v.nome)!, apelido: texto(l.v.apelido), comunidade: texto(l.v.comunidade)!, municipio: texto(l.v.municipio),
        papel: texto(l.v.papel), area, ano_nascimento: this.num(A, l, 'ano_nascimento'), latitude: lat, longitude: lng,
        precisao_casa: precisao, foto: texto(l.v.foto), resumo: texto(l.v.resumo), historia: texto(l.v.historia),
        citacao: texto(l.v.citacao)?.replace(/^["“”']+|["“”']+$/g, '') ?? null, publicar, id_app: this.num(A, l, 'id_app'),
      });
      if (lat == null) this.p('aviso', A.nome, `${id} sem coordenadas da casa: não aparece no mapa geral.`, l.n);
    }
    const ocultas = liderancas.filter((x) => !x.publicar).length;
    if (ocultas) this.p('info', A.nome, `${ocultas} liderança(s) sem "Autoriza publicação? = Sim" ficam fora do site público.`);

    const ref = (aba: Aba, l: Linha): string | null => {
      const id = texto(l.v.lideranca)?.toUpperCase() ?? null;
      if (id && !ids.has(id)) { this.p('erro', aba.nome, `Código ${id} não existe na aba Lideranças.`, l.n, 'Código da liderança'); return null; }
      return id;
    };

    // Lugares de vida
    const lugares: LugarVida[] = [];
    const G = ABA_LUGARES;
    for (const l of this.linhas(G)) {
      if (!this.obrigatorios(G, l)) continue;
      const lid = ref(G, l);
      if (!lid) continue;
      const tipoTxt = texto(l.v.tipo);
      const tipo = porNome<TipoLugar>(TIPOS_LUGAR_PLANILHA, tipoTxt);
      if (!tipo) { this.p('erro', G.nome, `Tipo "${tipoTxt}" não está na lista.`, l.n, 'Tipo'); continue; }
      const ini = this.num(G, l, 'ano_inicio');
      const fim = this.num(G, l, 'ano_fim');
      if (ini != null && fim != null && fim < ini) { this.p('erro', G.nome, `"Até" (${fim}) é antes de "Desde" (${ini}).`, l.n, 'Até (ano)'); continue; }
      const { lat, lng } = this.coordenadas(G, l);
      let cx: number | null = null;
      let cy: number | null = null;
      if (lat == null) {
        const d = this.num(G, l, 'distancia');
        const dirTxt = texto(l.v.direcao);
        const ang = porNome(DIRECOES, dirTxt);
        if (d != null && ang != null) {
          cx = +(d * Math.sin((ang * Math.PI) / 180)).toFixed(3);
          cy = +(d * Math.cos((ang * Math.PI) / 180)).toFixed(3);
        } else if (d != null || dirTxt) {
          this.p('erro', G.nome, 'Para lugar sem GPS, preencha distância E direção.', l.n);
          continue;
        } else {
          this.p('aviso', G.nome, `"${texto(l.v.nome)}" sem posição: aparece só na linha do tempo, não no mapa.`, l.n);
        }
      }
      lugares.push({
        id: `g${l.n}`, entrevistado_id: lid, nome: texto(l.v.nome)!, tipo, ano_inicio: ini, ano_fim: fim,
        relato: texto(l.v.relato), latitude: lat, longitude: lng, cart_x: cx, cart_y: cy, ordem: l.n,
      });
    }

    const fotos: Foto[] = [];
    for (const l of this.linhas(ABA_FOTOS)) {
      if (!this.obrigatorios(ABA_FOTOS, l)) continue;
      const lid = ref(ABA_FOTOS, l);
      if (lid) fotos.push({ lideranca_id: lid, arquivo: texto(l.v.arquivo)!, legenda: texto(l.v.legenda), credito: texto(l.v.credito) });
    }

    const entrevistas: Entrevista[] = [];
    for (const l of this.linhas(ABA_ENTREVISTAS)) {
      if (!this.obrigatorios(ABA_ENTREVISTAS, l)) continue;
      const lid = ref(ABA_ENTREVISTAS, l);
      if (!lid) continue;
      const data = dataISO(l.v.data);
      if (texto(l.v.data) && !data) this.p('aviso', ABA_ENTREVISTAS.nome, `Data "${texto(l.v.data)}" não reconhecida (use dd/mm/aaaa).`, l.n, 'Data');
      entrevistas.push({
        lideranca_id: lid, data, local: texto(l.v.local), entrevistador: texto(l.v.entrevistador), resumo: texto(l.v.resumo), trecho: texto(l.v.trecho),
        notas_equipe: texto(l.v.notas_equipe), id_app: this.num(ABA_ENTREVISTAS, l, 'id_app'),
      });
    }

    const pontos: PontoGps[] = [];
    const P = ABA_PONTOS;
    for (const l of this.linhas(P)) {
      if (!this.obrigatorios(P, l)) continue;
      const lid = ref(P, l);
      if (!lid) continue;
      const { lat, lng } = this.coordenadas(P, l);
      if (lat == null || lng == null) continue;
      pontos.push({
        lideranca_id: lid, latitude: lat, longitude: lng, precisao: this.num(P, l, 'precisao'), altitude: this.num(P, l, 'altitude'),
        registrado_em: texto(l.v.registrado_em), entrevista_app: this.num(P, l, 'entrevista_app'), id_app: this.num(P, l, 'id_app'),
      });
    }

    const equipe: PessoaEquipe[] = this.linhas(ABA_EQUIPE).filter((l) => this.obrigatorios(ABA_EQUIPE, l))
      .map((l) => ({ nome: texto(l.v.nome)!, funcao: texto(l.v.funcao), instituicao: texto(l.v.instituicao) }));
    const parceiros: Parceiro[] = this.linhas(ABA_PARCEIROS).filter((l) => this.obrigatorios(ABA_PARCEIROS, l))
      .map((l) => ({ nome: texto(l.v.nome)!, tipo: texto(l.v.tipo), site: texto(l.v.site) }));

    return { liderancas, lugares, fotos, entrevistas, pontos, sobre: this.sobre(), equipe, parceiros };
  }

  sobre(): Sobre {
    const s: Record<string, unknown> = {};
    const ws = this.aba(ABA_SOBRE.nome);
    if (!ws) this.p('aviso', ABA_SOBRE.nome, 'Aba "Sobre a pesquisa" não encontrada: a seção Sobre fica vazia.');
    ws?.eachRow((row, n) => {
      if (n === 1) return;
      const rot = normalizar(texto(row.getCell(1).value) ?? '');
      const campo = ABA_SOBRE.campos.find((c) => normalizar(c.rotulo) === rot || c.chave === rot);
      if (!campo) return;
      const v = row.getCell(2).value;
      s[campo.chave] = campo.chave === 'demonstracao' ? simNao(v) : texto(v);
    });
    if (!s.titulo) this.p('aviso', ABA_SOBRE.nome, 'Título do projeto vazio; usando "Caminhos do Recôncavo".');
    return { ...(s as Partial<Sobre>), titulo: (s.titulo as string) || 'Caminhos do Recôncavo' };
  }
}

type ConstrutorWorkbook = new () => Workbook;

export const acervoVazio = (): Acervo => ({ liderancas: [], lugares: [], fotos: [], entrevistas: [], pontos: [], equipe: [], parceiros: [], sobre: { titulo: 'Caminhos do Recôncavo' } });

async function semComentarios(arquivo: ArrayBuffer): Promise<ArrayBuffer> {
  const { default: JSZip } = await import('jszip');
  const zip = await JSZip.loadAsync(arquivo);
  for (const nome of Object.keys(zip.files)) {
    if (/^xl\/worksheets\/_rels\/.*\.rels$/.test(nome)) {
      const xml = await zip.file(nome)!.async('string');
      zip.file(nome, xml.replace(/<Relationship\b[^>]*\/(comments|vmlDrawing)"[^>]*\/>/g, ''));
    }
    if (/^xl\/worksheets\/[^/]+\.xml$/.test(nome)) {
      const xml = await zip.file(nome)!.async('string');
      zip.file(nome, xml.replace(/<legacyDrawing\b[^>]*\/>/g, ''));
    }
  }
  return zip.generateAsync({ type: 'arraybuffer' });
}

export async function lerPlanilha(WorkbookCtor: ConstrutorWorkbook, arquivo: ArrayBuffer): Promise<ResultadoLeitura> {
  let wb = new WorkbookCtor();
  try {
    try {
      await wb.xlsx.load(arquivo);
    } catch {
      // Excel/LibreOffice/Google às vezes salvam comentários de um jeito que o leitor não entende.
      // Comentários não são dados: tiramos e tentamos de novo.
      wb = new WorkbookCtor();
      await wb.xlsx.load(await semComentarios(arquivo));
    }
  } catch {
    return {
      acervo: acervoVazio(),
      problemas: [{ nivel: 'erro', aba: '—', mensagem: 'Não consegui abrir o arquivo. Salve como Excel (.xlsx) e tente de novo.' }],
    };
  }
  const leitor = new Leitor(wb);
  const acervo = leitor.ler();
  return { acervo, problemas: leitor.problemas };
}

/** Abas que o leitor conhece (para mensagens de ajuda). */
export const NOMES_ABAS = [...ABAS_TABELA.map((a) => a.nome), ABA_SOBRE.nome];
