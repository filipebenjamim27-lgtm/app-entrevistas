/**
 * Modelo de dados do site — espelha a PLANILHA, que é a fonte da verdade.
 * Cada aba da planilha vira uma lista abaixo (ver src/planilha/esquema.ts).
 */

export type TipoLugar =
  | 'nascimento' | 'moradia' | 'trabalho' | 'roca' | 'pesca'
  | 'fe' | 'festa' | 'feira' | 'luta' | 'passagem';

/** Como a casa da liderança aparece no site público (proteção da pessoa). */
export type PrecisaoCasa = 'exata' | 'aproximada' | 'oculta';

export interface Lideranca {
  id: string;                 // código da planilha, ex.: L001
  nome: string;
  apelido?: string | null;    // como é conhecida
  comunidade: string;
  municipio?: string | null;
  papel?: string | null;      // ex.: "Mestra louceira"
  area?: string | null;       // área de atuação (lista fixa)
  ano_nascimento?: number | null;
  latitude?: number | null;   // casa / referência
  longitude?: number | null;
  precisao_casa: PrecisaoCasa;
  foto?: string | null;       // URL ou nome de arquivo em /fotos
  resumo?: string | null;     // uma frase
  historia?: string | null;   // texto longo
  citacao?: string | null;    // frase de destaque
  publicar: boolean;          // consentimento para aparecer no site público
  /** id da tabela `entrevistados` do app de campo (Supabase), quando veio de lá. */
  id_app?: number | null;
}

/**
 * Um lugar na trajetória de vida. Pode ter coordenadas (lat/lng) OU posição
 * relativa à casa (cart_x/cart_y em km, leste/norte) — para lugares de memória sem GPS.
 * O formato é o mesmo usado pelos componentes de mapa.
 */
export interface LugarVida {
  id: string;
  entrevistado_id: string;    // = Lideranca.id
  nome: string;
  tipo: TipoLugar;
  ano_inicio?: number | null;
  ano_fim?: number | null;
  relato?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  cart_x?: number | null;
  cart_y?: number | null;
  ordem: number;
}

export interface Foto {
  lideranca_id: string;
  arquivo: string;            // URL ou nome do arquivo
  legenda?: string | null;
  credito?: string | null;
}

export interface Entrevista {
  lideranca_id: string;
  data?: string | null;       // AAAA-MM-DD
  local?: string | null;
  entrevistador?: string | null;
  resumo?: string | null;
  trecho?: string | null;
  /** id da tabela `entrevistas` do app de campo. */
  id_app?: number | null;
  /** Respostas e observações do app. Só a equipe vê: nunca vão para o site público. */
  notas_equipe?: string | null;
}

/** Ponto GPS registrado em campo pelo app (tabela `localizacoes`). */
export interface PontoGps {
  lideranca_id: string;
  latitude: number;
  longitude: number;
  precisao?: number | null;   // metros
  altitude?: number | null;   // metros
  registrado_em?: string | null; // ISO
  entrevista_app?: number | null;
  id_app?: number | null;
}

export interface PessoaEquipe { nome: string; funcao?: string | null; instituicao?: string | null }
export interface Parceiro { nome: string; tipo?: string | null; site?: string | null }

export interface Sobre {
  titulo: string;
  subtitulo?: string | null;
  apresentacao?: string | null;
  objetivo?: string | null;
  metodologia?: string | null;
  instituicao?: string | null;
  financiamento?: string | null;
  periodo?: string | null;
  contato?: string | null;
  /** "Sim" na planilha de demonstração: o site mostra o aviso de dados fictícios. */
  demonstracao?: boolean;
}

/** Tudo o que o site exibe, lido de uma planilha. */
export interface Acervo {
  liderancas: Lideranca[];
  lugares: LugarVida[];
  fotos: Foto[];
  entrevistas: Entrevista[];
  pontos: PontoGps[];
  sobre: Sobre;
  equipe: PessoaEquipe[];
  parceiros: Parceiro[];
}

export interface Usuario { id: string; email: string; nome?: string | null }
