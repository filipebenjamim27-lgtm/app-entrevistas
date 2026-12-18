/** Confere planilhas pelo terminal: npx tsx scripts/conferir-planilha.ts arquivo.xlsx [outro.xlsx] */
import ExcelJS from 'exceljs';
import { readFileSync } from 'node:fs';
import { lerPlanilha } from '../src/planilha/ler';
import { acervoPublico } from '../src/planilha/publico';
for (const f of process.argv.slice(2)) {
  const b = readFileSync(f);
  const r = await lerPlanilha(ExcelJS.Workbook, b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  const pub = acervoPublico(r.acervo);
  console.log('\n==', f.split('/').pop(), 'lid', r.acervo.liderancas.length, 'pub', pub.liderancas.length, 'lug', r.acervo.lugares.length);
  for (const p of r.problemas) console.log(' ', p.nivel, p.aba, p.linha ?? '', p.coluna ?? '', '-', p.mensagem);
  console.log('  L001 casa publica:', pub.liderancas.find(l => l.id === 'L001')?.latitude, pub.liderancas.find(l => l.id === 'L001')?.longitude);
}
