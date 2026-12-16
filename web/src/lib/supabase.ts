import type { SupabaseClient } from '@supabase/supabase-js';
import { env, supabaseConfigurado } from '@/config/env';

/**
 * Cliente Supabase com a chave ANON (pública), carregado só na área interna.
 * Regras de acesso ficam no backend (RLS) — o frontend não é barreira de segurança.
 */
let cliente: Promise<SupabaseClient> | null = null;

export function obterSupabase(): Promise<SupabaseClient> {
  if (!supabaseConfigurado) return Promise.reject(new Error('Supabase não configurado: preencha VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY.'));
  cliente ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(env.supabaseUrl, env.supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' },
    }));
  return cliente;
}
