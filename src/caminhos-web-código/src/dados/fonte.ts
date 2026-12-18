/**
 * De onde o site tira os dados — sempre de UMA planilha:
 *   1. a pré-visualização guardada neste navegador (Área interna), se houver;
 *   2. senão, a planilha publicada (env.planilhaUrl: arquivo do site ou link do Google Planilhas).
 * O leitor (exceljs) é carregado sob demanda, em pedaço separado.
 */
import { env } from '@/config/env';
import type { Acervo } from '@/types/domain';
import type { ResultadoLeitura } from '@/planilha/ler';
import { acervoPublico } from '@/planilha/publico';
import { previa } from './previa';

export interface Carga { acervo: Acervo; origem: 'publicada' | 'previa'; nomePrevia?: string; quandoPrevia?: string }

export async function lerArquivo(arquivo: ArrayBuffer): Promise<ResultadoLeitura> {
  const [{ default: ExcelJS }, { lerPlanilha }] = await Promise.all([import('exceljs'), import('@/planilha/ler')]);
  return lerPlanilha(ExcelJS.Workbook, arquivo);
}

export async function carregarAcervo(): Promise<Carga> {
  const p = await previa.obter();
  if (p) {
    const r = await lerArquivo(p.arquivo);
    return { acervo: acervoPublico(r.acervo), origem: 'previa', nomePrevia: p.nome, quandoPrevia: p.quando };
  }
  const resp = await fetch(env.planilhaUrl, { cache: 'no-cache' });
  if (!resp.ok) throw new Error(`Não consegui baixar a planilha (${resp.status}).`);
  // Alternativa para hospedagens que não servem .xlsx: o mesmo acervo já convertido em JSON.
  if (/\.json(\?|$)/i.test(env.planilhaUrl)) return { acervo: acervoPublico((await resp.json()) as Acervo), origem: 'publicada' };
  const r = await lerArquivo(await resp.arrayBuffer());
  return { acervo: acervoPublico(r.acervo), origem: 'publicada' };
}
