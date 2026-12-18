/**
 * ESQUEMA DA PLANILHA — fonte única.
 * Usado para (1) gerar a planilha-modelo e (2) ler/validar a planilha preenchida.
 * Mudou uma coluna aqui? O modelo e o leitor mudam juntos.
 */
import type { TipoLugar } from '../types/domain';

export type TipoColuna = 'texto' | 'textoLongo' | 'inteiro' | 'decimal' | 'lista' | 'data' | 'simnao';

export interface Coluna {
  chave: string;
  titulo: string;
  tipo: TipoColuna;
  largura: number;
  obrigatorio?: boolean;
  /** Valores permitidos (tipo 'lista'), ou 'liderancas' = códigos da aba Lideranças. */
  lista?: readonly string[] | 'liderancas';
  min?: number;
  max?: number;
  ajuda: string;
  padrao?: string;
}

export interface Aba {
  nome: string;
  cor: string; // ARGB da aba e do cabeçalho
  descricao: string;
  colunas: Coluna[];
}

export const ANO_ATUAL = new Date().getFullYear();

export const AREAS = [
  'Quilombola', 'Pesca e mariscagem', 'Cultura popular', 'Religiosidade', 'Agricultura',
  'Artesanato', 'Associação comunitária', 'Educação', 'Saúde', 'Outra',
] as const;

export const TIPOS_LUGAR_PLANILHA: Record<string, TipoLugar> = {
  'Nascimento': 'nascimento', 'Moradia': 'moradia', 'Trabalho': 'trabalho', 'Roça': 'roca',
  'Pesca / mangue': 'pesca', 'Fé / terreiro': 'fe', 'Festa / cultura': 'festa', 'Feira': 'feira',
  'Luta / resistência': 'luta', 'Passagem / viagem': 'passagem',
};

export const DIRECOES: Record<string, number> = { N: 0, NE: 45, L: 90, SE: 135, S: 180, SO: 225, O: 270, NO: 315 };

export const PRECISOES = { 'Aproximada (≈1 km)': 'aproximada', 'Exata': 'exata', 'Não mostrar': 'oculta' } as const;

const SIM_NAO = ['Sim', 'Não'] as const;
const lat = { min: -90, max: 90 };
const lng = { min: -180, max: 180 };

export const ABA_LIDERANCAS: Aba = {
  nome: 'Lideranças', cor: 'FFB5532D',
  descricao: 'Uma linha por liderança. O código liga esta pessoa aos lugares, fotos e entrevistas.',
  colunas: [
    { chave: 'id', titulo: 'Código', tipo: 'texto', largura: 10, obrigatorio: true, ajuda: 'Código único: L001, L002, L003… Não repita.' },
    { chave: 'nome', titulo: 'Nome completo', tipo: 'texto', largura: 30, obrigatorio: true, ajuda: 'Nome como a pessoa quer aparecer no site.' },
    { chave: 'apelido', titulo: 'Como é conhecida', tipo: 'texto', largura: 20, ajuda: 'Ex.: Dona Dora, Mestre Augusto.' },
    { chave: 'comunidade', titulo: 'Comunidade', tipo: 'texto', largura: 24, obrigatorio: true, ajuda: 'Escreva sempre do mesmo jeito (os gráficos agrupam por este nome).' },
    { chave: 'municipio', titulo: 'Município', tipo: 'texto', largura: 18, ajuda: 'Ex.: Cachoeira, Santo Amaro, Maragogipe.' },
    { chave: 'papel', titulo: 'Papel na comunidade', tipo: 'texto', largura: 26, ajuda: 'Ex.: Liderança quilombola, mestra louceira.' },
    { chave: 'area', titulo: 'Área de atuação', tipo: 'lista', lista: AREAS, largura: 22, ajuda: 'Escolha na lista.' },
    { chave: 'ano_nascimento', titulo: 'Ano de nascimento', tipo: 'inteiro', min: 1900, max: ANO_ATUAL, largura: 12, ajuda: 'Só o ano, ex.: 1951.' },
    { chave: 'latitude', titulo: 'Latitude da casa', tipo: 'decimal', ...lat, largura: 14, ajuda: 'No Recôncavo começa com -12 ou -13. No Google Maps: toque e segure no local, copie o 1º número.' },
    { chave: 'longitude', titulo: 'Longitude da casa', tipo: 'decimal', ...lng, largura: 14, ajuda: 'No Recôncavo começa com -38 ou -39. É o 2º número do Google Maps.' },
    { chave: 'precisao_casa', titulo: 'Mostrar casa no site', tipo: 'lista', lista: Object.keys(PRECISOES), padrao: 'Aproximada (≈1 km)', largura: 20, ajuda: 'Proteção: "Aproximada" desloca o ponto em ~1 km. "Não mostrar" esconde a casa no site público.' },
    { chave: 'foto', titulo: 'Foto (link ou arquivo)', tipo: 'texto', largura: 26, ajuda: 'Link público da imagem, ou o nome do arquivo colocado na pasta "fotos" do site.' },
    { chave: 'resumo', titulo: 'Resumo (1 frase)', tipo: 'texto', largura: 40, ajuda: 'Aparece no mapa ao clicar na pessoa.' },
    { chave: 'historia', titulo: 'História', tipo: 'textoLongo', largura: 60, ajuda: 'A história da liderança. Pode ser longa; use Alt+Enter para pular linha.' },
    { chave: 'citacao', titulo: 'Frase de destaque', tipo: 'texto', largura: 40, ajuda: 'Uma fala marcante, sem aspas.' },
    { chave: 'publicar', titulo: 'Autoriza publicação?', tipo: 'simnao', lista: SIM_NAO, obrigatorio: true, padrao: 'Não', largura: 14, ajuda: 'Só "Sim" aparece no site público. Confirme o consentimento da pessoa.' },
    { chave: 'id_app', titulo: 'Nº no aplicativo', tipo: 'inteiro', min: 1, max: 1e9, largura: 12, ajuda: 'Preenchido sozinho quando a pessoa vem do aplicativo de campo. Não mude: é o que liga esta linha aos dados do app.' },
  ],
};

export const ABA_LUGARES: Aba = {
  nome: 'Lugares de vida', cor: 'FF1478A0',
  descricao: 'Os lugares que marcaram a vida de cada liderança. Viram o mapa e a linha do tempo do perfil.',
  colunas: [
    { chave: 'lideranca', titulo: 'Código da liderança', tipo: 'lista', lista: 'liderancas', obrigatorio: true, largura: 12, ajuda: 'Escolha o código da aba Lideranças.' },
    { chave: 'nome', titulo: 'Nome do lugar', tipo: 'texto', obrigatorio: true, largura: 30, ajuda: 'Ex.: Casa de farinha da avó.' },
    { chave: 'tipo', titulo: 'Tipo', tipo: 'lista', lista: Object.keys(TIPOS_LUGAR_PLANILHA), obrigatorio: true, largura: 18, ajuda: 'Escolha na lista.' },
    { chave: 'ano_inicio', titulo: 'Desde (ano)', tipo: 'inteiro', min: 1900, max: ANO_ATUAL, largura: 11, ajuda: 'Ano em que começou. Ordena a linha do tempo.' },
    { chave: 'ano_fim', titulo: 'Até (ano)', tipo: 'inteiro', min: 1900, max: ANO_ATUAL, largura: 11, ajuda: 'Deixe vazio se continua até hoje.' },
    { chave: 'latitude', titulo: 'Latitude', tipo: 'decimal', ...lat, largura: 13, ajuda: 'Se souber o ponto exato. Senão, use distância e direção.' },
    { chave: 'longitude', titulo: 'Longitude', tipo: 'decimal', ...lng, largura: 13, ajuda: 'Junto com a latitude.' },
    { chave: 'distancia', titulo: 'OU distância de casa (km)', tipo: 'decimal', min: 0, max: 5000, largura: 14, ajuda: 'Para lugares sem GPS: "uns 3 km de casa" → 3.' },
    { chave: 'direcao', titulo: 'Direção', tipo: 'lista', lista: Object.keys(DIRECOES), largura: 10, ajuda: 'N, NE, L (leste), SE, S, SO, O (oeste), NO.' },
    { chave: 'relato', titulo: 'Relato', tipo: 'textoLongo', largura: 50, ajuda: 'O que a pessoa contou sobre este lugar.' },
  ],
};

export const ABA_FOTOS: Aba = {
  nome: 'Fotos', cor: 'FFB98A1E',
  descricao: 'Fotos que aparecem no perfil de cada liderança.',
  colunas: [
    { chave: 'lideranca', titulo: 'Código da liderança', tipo: 'lista', lista: 'liderancas', obrigatorio: true, largura: 12, ajuda: 'Escolha o código.' },
    { chave: 'arquivo', titulo: 'Foto (link ou arquivo)', tipo: 'texto', obrigatorio: true, largura: 40, ajuda: 'Link público ou nome do arquivo na pasta "fotos".' },
    { chave: 'legenda', titulo: 'Legenda', tipo: 'texto', largura: 40, ajuda: 'O que aparece na foto.' },
    { chave: 'credito', titulo: 'Crédito', tipo: 'texto', largura: 22, ajuda: 'Quem fotografou.' },
  ],
};

export const ABA_ENTREVISTAS: Aba = {
  nome: 'Entrevistas', cor: 'FF4E8040',
  descricao: 'Registro das entrevistas feitas com cada liderança.',
  colunas: [
    { chave: 'lideranca', titulo: 'Código da liderança', tipo: 'lista', lista: 'liderancas', obrigatorio: true, largura: 12, ajuda: 'Escolha o código.' },
    { chave: 'data', titulo: 'Data', tipo: 'data', largura: 12, ajuda: 'Data da entrevista (dd/mm/aaaa).' },
    { chave: 'local', titulo: 'Local', tipo: 'texto', largura: 26, ajuda: 'Onde aconteceu.' },
    { chave: 'entrevistador', titulo: 'Entrevistador(a)', tipo: 'texto', largura: 22, ajuda: 'Quem conduziu.' },
    { chave: 'resumo', titulo: 'Resumo', tipo: 'textoLongo', largura: 50, ajuda: 'Sobre o que foi a conversa.' },
    { chave: 'trecho', titulo: 'Trecho marcante', tipo: 'textoLongo', largura: 50, ajuda: 'Uma fala para aparecer no perfil (sem aspas).' },
    { chave: 'notas_equipe', titulo: 'Respostas e anotações (só equipe)', tipo: 'textoLongo', largura: 50, ajuda: 'Vem do aplicativo. NUNCA aparece no site público. Copie para "Resumo" ou "Trecho" só o que a pessoa autorizou.' },
    { chave: 'id_app', titulo: 'Nº no aplicativo', tipo: 'inteiro', min: 1, max: 1e9, largura: 12, ajuda: 'Preenchido sozinho quando a entrevista vem do aplicativo. Não mude.' },
  ],
};

export const ABA_PONTOS: Aba = {
  nome: 'Pontos GPS', cor: 'FF2E6B5E',
  descricao: 'Pontos marcados em campo com o GPS do aplicativo. Aparecem no mapa do perfil só se a casa estiver como "Exata".',
  colunas: [
    { chave: 'lideranca', titulo: 'Código da liderança', tipo: 'lista', lista: 'liderancas', obrigatorio: true, largura: 12, ajuda: 'Escolha o código.' },
    { chave: 'latitude', titulo: 'Latitude', tipo: 'decimal', ...lat, obrigatorio: true, largura: 13, ajuda: 'Ex.: -12,6044' },
    { chave: 'longitude', titulo: 'Longitude', tipo: 'decimal', ...lng, obrigatorio: true, largura: 13, ajuda: 'Ex.: -38,9558' },
    { chave: 'precisao', titulo: 'Precisão (m)', tipo: 'decimal', min: 0, max: 100000, largura: 11, ajuda: 'Margem de erro do GPS, em metros.' },
    { chave: 'altitude', titulo: 'Altitude (m)', tipo: 'decimal', min: -500, max: 9000, largura: 11, ajuda: 'Em metros.' },
    { chave: 'registrado_em', titulo: 'Registrado em', tipo: 'texto', largura: 20, ajuda: 'Data e hora do registro (AAAA-MM-DD HH:MM).' },
    { chave: 'entrevista_app', titulo: 'Nº da entrevista no app', tipo: 'inteiro', min: 1, max: 1e9, largura: 12, ajuda: 'Se o ponto foi marcado numa entrevista.' },
    { chave: 'id_app', titulo: 'Nº no aplicativo', tipo: 'inteiro', min: 1, max: 1e9, largura: 12, ajuda: 'Preenchido sozinho. Não mude.' },
  ],
};

export const ABA_EQUIPE: Aba = {
  nome: 'Equipe', cor: 'FF94507F',
  descricao: 'Quem desenvolveu a pesquisa. Aparece na seção "Sobre".',
  colunas: [
    { chave: 'nome', titulo: 'Nome', tipo: 'texto', obrigatorio: true, largura: 30, ajuda: 'Nome da pessoa.' },
    { chave: 'funcao', titulo: 'Função', tipo: 'texto', largura: 28, ajuda: 'Ex.: Coordenação, pesquisa de campo.' },
    { chave: 'instituicao', titulo: 'Instituição', tipo: 'texto', largura: 30, ajuda: 'Vínculo da pessoa.' },
  ],
};

export const ABA_PARCEIROS: Aba = {
  nome: 'Parceiros', cor: 'FF2B4C8C',
  descricao: 'Instituições parceiras e apoiadoras.',
  colunas: [
    { chave: 'nome', titulo: 'Nome', tipo: 'texto', obrigatorio: true, largura: 34, ajuda: 'Nome da instituição.' },
    { chave: 'tipo', titulo: 'Tipo de apoio', tipo: 'texto', largura: 26, ajuda: 'Ex.: Realização, apoio, financiamento.' },
    { chave: 'site', titulo: 'Site', tipo: 'texto', largura: 32, ajuda: 'Endereço do site (opcional).' },
  ],
};

/** Aba "Sobre a pesquisa": formato Campo | Conteúdo (uma linha por campo). */
export const ABA_SOBRE = {
  nome: 'Sobre a pesquisa', cor: 'FF3B2418',
  campos: [
    { chave: 'titulo', rotulo: 'Título do projeto', ajuda: 'Aparece no topo do site.' },
    { chave: 'subtitulo', rotulo: 'Subtítulo', ajuda: 'Uma frase que explica o projeto.' },
    { chave: 'apresentacao', rotulo: 'Apresentação', ajuda: 'O que é a pesquisa, em linguagem simples.' },
    { chave: 'objetivo', rotulo: 'Objetivo', ajuda: 'Para que serve.' },
    { chave: 'metodologia', rotulo: 'Como foi feita', ajuda: 'Entrevistas, caminhadas, mapas…' },
    { chave: 'instituicao', rotulo: 'Instituição responsável', ajuda: 'Quem realizou.' },
    { chave: 'financiamento', rotulo: 'Financiamento / apoio', ajuda: 'Se houver.' },
    { chave: 'periodo', rotulo: 'Período', ajuda: 'Ex.: 2025–2026.' },
    { chave: 'contato', rotulo: 'Contato', ajuda: 'E-mail ou telefone públicos.' },
    { chave: 'demonstracao', rotulo: 'Dados de demonstração?', ajuda: 'Deixe "Não" na planilha real.' },
  ],
} as const;

export const ABAS_TABELA = [ABA_LIDERANCAS, ABA_LUGARES, ABA_FOTOS, ABA_ENTREVISTAS, ABA_PONTOS, ABA_EQUIPE, ABA_PARCEIROS];

/** Linhas cujo código começa com isto são ignoradas (exemplos do modelo). */
export const PREFIXO_EXEMPLO = 'EXEMPLO';
