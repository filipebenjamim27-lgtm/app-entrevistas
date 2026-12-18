/**
 * Junta os dados do aplicativo de campo com a planilha.
 *
 * Regras (a planilha é o texto curado; o app é o registro de campo):
 *  - A ligação é pela coluna "Nº no aplicativo" (id_app).
 *  - Pessoa nova do app → linha nova com código A0001…, comunidade e ano de nascimento do app,
 *    e "Autoriza publicação?" = NÃO. Ninguém vai ao site sem a equipe confirmar o consentimento.
 *  - Pessoa que já está na planilha → só preenche o que estiver vazio. Nada escrito pela equipe é apagado.
 *  - Entrevistas e pontos GPS do app → atualizados pelo app (data, local, respostas, coordenadas).
 *  - Respostas/observações do app vão para "Respostas e anotações (só equipe)", que nunca é publicada.
 *  - Nada é apagado: o que sumiu do app só é avisado.
 */
import type { Acervo, Entrevista, Lideranca, PontoGps } from '../types/domain';
import type { DadosApp } from '../services/appCampo';

export interface ResumoImportacao {
  pessoasNovas: string[];
  pessoasAtualizadas: number;
  entrevistasNovas: number;
  entrevistasAtualizadas: number;
  pontos: number;
  casasDoGps: string[];
  semPessoa: number;             // entrevistas/pontos cujo entrevistado não veio
  foraDoApp: string[];           // na planilha com nº do app, mas não existem mais no app
}

const anoDe = (d: string | null) => {
  const m = d?.match(/(\d{4})/);
  const a = m ? Number(m[1]) : NaN;
  return a >= 1900 && a <= new Date().getFullYear() ? a : null;
};
const dia = (d: string | null) => (d && /^\d{4}-\d{2}-\d{2}/.test(d) ? d.slice(0, 10) : null);
const juntar = (...t: (string | null | undefined)[]) => t.map((x) => x?.trim()).filter(Boolean).join('\n\n') || null;

export function importarDoApp(base: Acervo, app: DadosApp): { acervo: Acervo; resumo: ResumoImportacao } {
  const r: ResumoImportacao = { pessoasNovas: [], pessoasAtualizadas: 0, entrevistasNovas: 0, entrevistasAtualizadas: 0, pontos: 0, casasDoGps: [], semPessoa: 0, foraDoApp: [] };
  const liderancas: Lideranca[] = base.liderancas.map((l) => ({ ...l }));
  const usados = new Set(liderancas.map((l) => l.id));
  const porApp = new Map<number, Lideranca>();
  liderancas.forEach((l) => { if (l.id_app != null) porApp.set(l.id_app, l); });

  // 1. Pessoas
  for (const e of app.entrevistados) {
    const l = porApp.get(e.id);
    if (l) {
      let mudou = false;
      if (!l.comunidade && e.comunidade) { l.comunidade = e.comunidade; mudou = true; }
      if (l.ano_nascimento == null && anoDe(e.data_nascimento)) { l.ano_nascimento = anoDe(e.data_nascimento); mudou = true; }
      if (mudou) r.pessoasAtualizadas++;
      continue;
    }
    let id = `A${String(e.id).padStart(4, '0')}`;
    for (let n = 2; usados.has(id); n++) id = `A${String(e.id).padStart(4, '0')}-${n}`;
    usados.add(id);
    const nova: Lideranca = {
      id, nome: e.nome.trim(), comunidade: e.comunidade?.trim() || 'Comunidade não informada', ano_nascimento: anoDe(e.data_nascimento),
      precisao_casa: 'aproximada', publicar: false, id_app: e.id,
    };
    liderancas.push(nova);
    porApp.set(e.id, nova);
    r.pessoasNovas.push(`${id} — ${nova.nome}`);
  }
  const idsApp = new Set(app.entrevistados.map((e) => e.id));
  liderancas.forEach((l) => { if (l.id_app != null && !idsApp.has(l.id_app)) r.foraDoApp.push(`${l.id} — ${l.nome}`); });

  // 2. Entrevistas
  const entrevistas: Entrevista[] = base.entrevistas.map((e) => ({ ...e }));
  const entPorApp = new Map<number, Entrevista>();
  entrevistas.forEach((e) => { if (e.id_app != null) entPorApp.set(e.id_app, e); });
  for (const a of app.entrevistas) {
    const dono = porApp.get(a.entrevistado_id);
    if (!dono) { r.semPessoa++; continue; }
    const notas = juntar(a.respostas, a.observacoes && `Observações: ${a.observacoes}`);
    const atual = entPorApp.get(a.id);
    if (atual) {
      Object.assign(atual, { lideranca_id: dono.id, data: dia(a.data_entrevista) ?? atual.data, local: a.local_entrevista ?? atual.local, notas_equipe: notas });
      r.entrevistasAtualizadas++;
    } else {
      entrevistas.push({ lideranca_id: dono.id, data: dia(a.data_entrevista), local: a.local_entrevista, notas_equipe: notas, id_app: a.id });
      r.entrevistasNovas++;
    }
  }

  // 3. Pontos GPS: os do app são substituídos pela versão do app; os digitados à mão ficam.
  const pontos: PontoGps[] = (base.pontos ?? []).filter((p) => p.id_app == null);
  for (const g of app.localizacoes) {
    const dono = porApp.get(g.entrevistado_id);
    if (!dono) { r.semPessoa++; continue; }
    if (!Number.isFinite(g.latitude) || !Number.isFinite(g.longitude)) continue;
    pontos.push({
      lideranca_id: dono.id, latitude: g.latitude, longitude: g.longitude, precisao: g.precisao, altitude: g.altitude,
      registrado_em: g.registrado_em, entrevista_app: g.entrevista_id, id_app: g.id,
    });
    r.pontos++;
  }

  // 4. Quem não tem casa no mapa ganha o primeiro ponto GPS (mostrado "Aproximado", ~1 km).
  for (const l of liderancas) {
    if (l.latitude != null) continue;
    const p = pontos.filter((x) => x.lideranca_id === l.id).sort((a, b) => (a.registrado_em ?? '').localeCompare(b.registrado_em ?? ''))[0];
    if (!p) continue;
    l.latitude = p.latitude;
    l.longitude = p.longitude;
    if (l.precisao_casa === 'exata') l.precisao_casa = 'aproximada';
    r.casasDoGps.push(l.id);
  }

  return { acervo: { ...base, liderancas, entrevistas, pontos }, resumo: r };
}
