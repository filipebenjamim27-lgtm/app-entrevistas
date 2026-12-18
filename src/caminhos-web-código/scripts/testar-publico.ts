/**
 * Confere o filtro do site público (acervoPublico) com os dados de demonstração:
 * nenhum lugar publicado pode entregar a casa exata de quem não escolheu "Exata".
 * Uso: npx tsx scripts/testar-publico.ts
 */
import { acervoDemo } from './demo';
import { acervoPublico, RAIO_PROTEGIDO_KM } from '../src/planilha/publico';
import { distanciaKm } from '../src/utils/geo';
import type { Acervo } from '../src/types/domain';

let falhas = 0;
const falha = (m: string) => { falhas++; console.log('✘', m); };
const naGrade = (v: number) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-9;

function conferir(original: Acervo, rotulo: string) {
  const pub = acervoPublico(original);
  for (const l of original.liderancas) {
    const p = pub.liderancas.find((x) => x.id === l.id);
    if (!l.publicar) { if (p) falha(`${rotulo}: ${l.id} sem autorização foi publicado`); continue; }
    if (!p) { falha(`${rotulo}: ${l.id} autorizado sumiu`); continue; }
    if (p.id_app != null) falha(`${rotulo}: ${l.id} publicou nº do aplicativo`);
    if (l.precisao_casa === 'exata' || l.latitude == null || l.longitude == null) continue;
    const casa = { lat: l.latitude, lng: l.longitude };
    for (const g of pub.lugares.filter((x) => x.entrevistado_id === l.id)) {
      if (g.latitude == null || g.longitude == null) continue;
      const perto = distanciaKm(casa, { lat: g.latitude, lng: g.longitude }) <= RAIO_PROTEGIDO_KM;
      const atual = g.tipo === 'moradia' && g.ano_fim == null;
      if (l.precisao_casa === 'oculta' && (perto && (g.latitude === l.latitude || atual))) falha(`${rotulo}: ${l.id} "${g.nome}" mostra casa oculta`);
      if ((perto || atual) && !(naGrade(g.latitude) && naGrade(g.longitude))) falha(`${rotulo}: ${l.id} "${g.nome}" exato perto de casa (${g.latitude}, ${g.longitude})`);
    }
    if (pub.pontos?.some((x) => x.lideranca_id === l.id)) falha(`${rotulo}: ${l.id} publicou pontos GPS`);
  }
  if (pub.entrevistas.some((e) => e.notas_equipe)) falha(`${rotulo}: anotações da equipe publicadas`);
}

conferir(acervoDemo, 'demo');
// Variações: todo mundo "oculta", todo mundo não autorizado, todo mundo aproximado.
conferir({ ...acervoDemo, liderancas: acervoDemo.liderancas.map((l) => ({ ...l, precisao_casa: 'oculta' as const })) }, 'oculta');
conferir({ ...acervoDemo, liderancas: acervoDemo.liderancas.map((l) => ({ ...l, precisao_casa: 'aproximada' as const })) }, 'aproximada');
conferir({ ...acervoDemo, liderancas: acervoDemo.liderancas.map((l) => ({ ...l, publicar: false })) }, 'sem autorização');
console.log(falhas ? `\n${falhas} falha(s).` : 'Filtro público OK: nenhuma casa exata escapa.');
process.exit(falhas ? 1 : 0);
