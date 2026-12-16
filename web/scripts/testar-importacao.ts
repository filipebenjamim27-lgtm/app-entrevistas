/** Teste da junção app → planilha, ida e volta pelo Excel. Uso: npx tsx scripts/testar-importacao.ts */
import ExcelJS from 'exceljs';
import { acervoDemo } from './demo';
import { importarDoApp } from '../src/planilha/importarApp';
import { gerarPlanilha } from '../src/planilha/gerar';
import { lerPlanilha } from '../src/planilha/ler';
import { acervoPublico } from '../src/planilha/publico';
import type { DadosApp } from '../src/services/appCampo';

const t = '2026-03-01T10:00:00Z';
const app: DadosApp = {
  buscadoEm: t,
  entrevistados: [
    { id: 1, nome: 'Maria das Dores', comunidade: 'Kaonge', data_nascimento: '1951-04-02', observacoes: 'x', criado_em: t, atualizado_em: t },
    { id: 7, nome: 'José Teste', comunidade: null, data_nascimento: '12/05/1960', observacoes: null, criado_em: t, atualizado_em: t },
  ],
  entrevistas: [
    { id: 1, entrevistado_id: 1, data_entrevista: '2026-02-13', local_entrevista: 'Associação', observacoes: 'obs', respostas: 'resp privada', criado_em: t, atualizado_em: t },
    { id: 9, entrevistado_id: 7, data_entrevista: '2026-03-01', local_entrevista: 'Casa dele', observacoes: null, respostas: 'outra resposta', criado_em: t, atualizado_em: t },
    { id: 10, entrevistado_id: 99, data_entrevista: '2026-03-01', local_entrevista: null, observacoes: null, respostas: null, criado_em: t, atualizado_em: t },
  ],
  localizacoes: [
    { id: 50, entrevistado_id: 7, entrevista_id: 9, latitude: -12.6, longitude: -38.95, precisao: 5, altitude: 10, registrado_em: t },
    { id: 51, entrevistado_id: 1, entrevista_id: 1, latitude: -12.71, longitude: -38.88, precisao: 4, altitude: 3, registrado_em: t },
  ],
};
const { acervo, resumo } = importarDoApp(acervoDemo, app);
console.log(resumo);
const buf = await gerarPlanilha(ExcelJS.Workbook, acervo).xlsx.writeBuffer();
const { acervo: lido, problemas } = await lerPlanilha(ExcelJS.Workbook, buf as ArrayBuffer);
console.log('lido', lido.liderancas.length, 'ent', lido.entrevistas.length, 'pontos', lido.pontos.length, 'erros', problemas.filter((p) => p.nivel === 'erro'));
const nova = lido.liderancas.find((l) => l.id_app === 7)!;
console.log('nova', nova.id, nova.publicar, nova.ano_nascimento, nova.latitude, nova.precisao_casa);
const pub = acervoPublico(lido);
console.log('publico: tem A0007?', pub.liderancas.some((l) => l.id === nova.id), '| notas publicas:', pub.entrevistas.filter((e) => e.notas_equipe).length, '| pontos públicos:', pub.pontos.length, [...new Set(pub.pontos.map((p) => p.lideranca_id))]);
// segunda importação não duplica
const de2 = importarDoApp(lido, app);
console.log('2a vez: novas', de2.resumo.pessoasNovas.length, 'ent novas', de2.resumo.entrevistasNovas, 'pontos', de2.acervo.pontos.length);
