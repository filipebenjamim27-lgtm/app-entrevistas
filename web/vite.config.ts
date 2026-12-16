import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Cabeçalhos de segurança, gerados a partir da configuração:
 *  - CSP (Content-Security-Policy) em <meta> no index.html → vale em qualquer hospedagem;
 *  - dist/_headers (Netlify, Cloudflare Pages) e dist/vercel.json → CSP + anti-iframe, HSTS etc.
 * A prévia de apresentação (modo "previa") não leva CSP, porque roda dentro do visualizador do Claude.
 */
const MAPAS = ['https://*.basemaps.cartocdn.com', 'https://server.arcgisonline.com', 'https://*.tile.openstreetmap.org'];

function origem(u: string | undefined): string | null {
  if (!u || !/^https:\/\//.test(u)) return null;
  try { return new URL(u).origin; } catch { return null; }
}

function politica(env: Record<string, string>) {
  const conectar = ["'self'", ...MAPAS, origem(env.VITE_SUPABASE_URL), origem(env.VITE_PLANILHA_URL)].filter(Boolean);
  return [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",          // estilos inline do React e do mapa (não executam código)
    `img-src 'self' data: blob: https:`,         // fotos podem estar em qualquer link https
    "font-src 'self'",
    `connect-src ${conectar.join(' ')}`,
    "worker-src 'self' blob:",
    "child-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "manifest-src 'self'",
    'upgrade-insecure-requests',
  ];
}

function seguranca(mode: string): Plugin {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  // CSP_NA_PREVIA=sim: só para testar a prévia com a CSP de produção.
  const previa = mode === 'previa' && process.env.CSP_NA_PREVIA !== 'sim';
  const csp = politica(env);
  let saida = 'dist';
  return {
    name: 'cabecalhos-de-seguranca',
    apply: 'build',
    configResolved(c) { saida = c.build.outDir; },
    transformIndexHtml(html) {
      if (previa) return html;
      return html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${csp.join('; ')}" />\n    <meta name="referrer" content="strict-origin-when-cross-origin" />`);
    },
    closeBundle() {
      if (previa) return;
      const cabecalhos: Record<string, string> = {
        'Content-Security-Policy': [...csp, "frame-ancestors 'none'"].join('; '),
        'X-Frame-Options': 'DENY',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
        'Strict-Transport-Security': 'max-age=63072000; includeSubDomains',
        'Cross-Origin-Opener-Policy': 'same-origin',
        'X-Permitted-Cross-Domain-Policies': 'none',
      };
      writeFileSync(join(saida, '_headers'), `/*\n${Object.entries(cabecalhos).map(([k, v]) => `  ${k}: ${v}`).join('\n')}\n`);
      writeFileSync(join(saida, 'vercel.json'), JSON.stringify({ headers: [{ source: '/(.*)', headers: Object.entries(cabecalhos).map(([key, value]) => ({ key, value })) }] }, null, 2));
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), seguranca(mode)],
  base: './',
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: {
    chunkSizeWarningLimit: 1200,
    sourcemap: false, // não publica o código-fonte original
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('leaflet')) return 'mapas';
          if (id.includes('recharts') || id.includes('d3-')) return 'graficos';
          if (id.includes('@supabase')) return 'supabase';
        },
      },
    },
  },
}));
