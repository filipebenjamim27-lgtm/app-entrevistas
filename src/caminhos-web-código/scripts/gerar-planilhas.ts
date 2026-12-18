/**
 * Gera:
 *   public/modelo/planilha-cartografia.xlsx  → modelo em branco (com linhas EXEMPLO)
 *   public/dados/cartografia.xlsx            → planilha de demonstração lida pelo site
 *   public/fotos/*.svg                       → ilustrações usadas na demonstração
 * Uso: npm run planilhas
 */
import ExcelJS from 'exceljs';
import { mkdirSync, writeFileSync } from 'node:fs';
import { gerarPlanilha } from '../src/planilha/gerar';
import { acervoDemo } from './demo';
import { acervoPublico } from '../src/planilha/publico';
import { ilustracao, type Cena } from './ilustracoes';

for (const d of ['public/modelo', 'public/dados', 'public/fotos']) mkdirSync(d, { recursive: true });

const cenas: Cena[] = ['rio', 'mangue', 'casario', 'roda', 'barco', 'feira', 'cana', 'igreja'];
for (const c of cenas) writeFileSync(`public/fotos/${c}.svg`, decodeURIComponent(ilustracao(c).split(',')[1]));

await gerarPlanilha(ExcelJS.Workbook, null).xlsx.writeFile('public/modelo/planilha-cartografia.xlsx');
// O arquivo lido pelo site é sempre a versão FILTRADA (como o botão "Gerar arquivo para publicar").
const publicado = acervoPublico(acervoDemo);
await gerarPlanilha(ExcelJS.Workbook, publicado).xlsx.writeFile('public/dados/cartografia.xlsx');
// Mesmo acervo em JSON, para hospedagens que não servem .xlsx (VITE_PLANILHA_URL=dados/cartografia.json).
writeFileSync('public/dados/cartografia.json', JSON.stringify(publicado));
console.log('Planilhas geradas.');
