/**
 * Dados do APLICATIVO DE CAMPO (repositório app-entrevistas).
 *
 * O app grava no SQLite do celular e sincroniza com o Supabase (services/syncService.ts de lá)
 * três tabelas, com exatamente estes campos. NÃO inventar campos aqui: se o app mudar, mude junto.
 *   entrevistados(id, nome, comunidade, data_nascimento, observacoes, criado_em, atualizado_em)
 *   entrevistas(id, entrevistado_id, data_entrevista, local_entrevista, observacoes, respostas, criado_em, atualizado_em)
 *   localizacoes(id, entrevistado_id, entrevista_id, latitude, longitude, precisao, altitude, registrado_em)
 *
 * Só LEITURA: o site nunca altera nem apaga o que o app enviou.
 */
import { obterSupabase } from '@/lib/supabase';

export interface EntrevistadoApp {
  id: number;
  nome: string;
  comunidade: string | null;
  data_nascimento: string | null;
  observacoes: string | null;
  criado_em: string;
  atualizado_em: string;
}

export interface EntrevistaApp {
  id: number;
  entrevistado_id: number;
  data_entrevista: string;
  local_entrevista: string | null;
  observacoes: string | null;
  respostas: string | null;
  criado_em: string;
  atualizado_em: string;
}

export interface LocalizacaoApp {
  id: number;
  entrevistado_id: number;
  entrevista_id: number | null;
  latitude: number;
  longitude: number;
  precisao: number | null;
  altitude: number | null;
  registrado_em: string;
}

export interface DadosApp {
  entrevistados: EntrevistadoApp[];
  entrevistas: EntrevistaApp[];
  localizacoes: LocalizacaoApp[];
  buscadoEm: string;
}

const FORA_DO_AR = 'O banco do aplicativo não respondeu. O projeto no Supabase pode estar pausado (acontece no plano gratuito após dias sem uso): o responsável entra em supabase.com e clica em “Restore project”.';
const LOTE = 1000; // o Supabase devolve no máximo 1000 linhas por pedido

async function tudo<T>(tabela: string, colunas: string): Promise<T[]> {
  const sb = await obterSupabase();
  const out: T[] = [];
  for (let de = 0; ; de += LOTE) {
    const { data, error, status } = await sb.from(tabela).select(colunas).order('id').range(de, de + LOTE - 1);
    if (status >= 500 || status === 0) throw new Error(FORA_DO_AR);
    if (error) throw new Error(explicar(tabela, error.message, error.code));
    out.push(...((data ?? []) as T[]));
    if (!data || data.length < LOTE) return out;
  }
}

function explicar(tabela: string, msg: string, code?: string): string {
  if (code === '42P01' || /does not exist/i.test(msg)) return `A tabela "${tabela}" não existe no Supabase. O aplicativo já sincronizou alguma vez?`;
  if (code === '42501' || /permission|policy/i.test(msg)) return `Sem permissão para ler "${tabela}". Peça ao responsável pelo banco a regra de leitura (ver CONTRATOS.md).`;
  return `Erro ao ler "${tabela}": ${msg}`;
}

export async function buscarDadosApp(): Promise<DadosApp> {
  try {
    const [entrevistados, entrevistas, localizacoes] = await Promise.all([
      tudo<EntrevistadoApp>('entrevistados', 'id,nome,comunidade,data_nascimento,observacoes,criado_em,atualizado_em'),
      tudo<EntrevistaApp>('entrevistas', 'id,entrevistado_id,data_entrevista,local_entrevista,observacoes,respostas,criado_em,atualizado_em'),
      tudo<LocalizacaoApp>('localizacoes', 'id,entrevistado_id,entrevista_id,latitude,longitude,precisao,altitude,registrado_em'),
    ]);
    return { entrevistados, entrevistas, localizacoes, buscadoEm: new Date().toISOString() };
  } catch (e) {
    if (e instanceof TypeError) throw new Error(`Sem conexão com o banco do aplicativo. Confira a internet. ${FORA_DO_AR}`);
    throw e;
  }
}
