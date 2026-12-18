/** Configuração pública do frontend. Só variáveis VITE_* (vão para o navegador — nada secreto aqui). */
export const env = {
  appName: (import.meta.env.VITE_APP_NAME as string) || 'Caminhos do Recôncavo',
  /** Planilha lida pelo site. Padrão: o arquivo publicado junto com o site. */
  planilhaUrl: (import.meta.env.VITE_PLANILHA_URL as string) || 'dados/cartografia.xlsx',
  /** Mesmo projeto Supabase do aplicativo de campo (app-entrevistas). */
  supabaseUrl: (import.meta.env.VITE_SUPABASE_URL as string) || '',
  /** Chave PÚBLICA (publishable/anon). Nunca a secret / service_role. */
  supabaseAnonKey: ((import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY) as string) || '',
};

/** Há um projeto Supabase configurado. */
export const supabaseConfigurado = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(env.supabaseUrl) && !!env.supabaseAnonKey;

/**
 * Login de DEMONSTRAÇÃO (senha fixa, dados fictícios) — só existe na prévia de apresentação,
 * construída com `--mode previa`, VITE_MODO_DEMO=sim e SEM Supabase. Com Supabase configurado, ele é impossível:
 * o login é sempre real e exige conta de administrador.
 */
export const authDemo = import.meta.env.MODE === 'previa' && import.meta.env.VITE_MODO_DEMO === 'sim' && !supabaseConfigurado;
// (MODE é fixado no build: no site de produção esta linha vira `false` e o código da demonstração
// nem entra no pacote.)

/** Sem Supabase e fora da prévia: a Área da equipe fica fechada (ninguém entra). */
export const loginIndisponivel = !supabaseConfigurado && !authDemo;
