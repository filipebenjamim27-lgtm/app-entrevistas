import type { Acervo, LugarVida } from '../types/domain';
import { distanciaKm } from '../utils/geo';

/** Arredonda para a grade de 0,01° (~1,1 km): esconde o endereço sem tirar a pessoa da comunidade. */
const aprox = (v: number) => Math.round(v * 100) / 100;

/** Lugares a menos disto da casa revelariam o endereço: recebem a mesma proteção da casa. */
export const RAIO_PROTEGIDO_KM = 1.5;

/**
 * O que pode aparecer no site público:
 *  - só lideranças com "Autoriza publicação? = Sim" (e seus lugares, fotos, entrevistas);
 *  - casa "Aproximada" arredondada (~1 km) e "Não mostrar" sem coordenadas;
 *  - a MESMA proteção vale para os lugares de vida perto da casa e para a moradia atual
 *    (senão o lugar "Casa atual" entregaria o endereço);
 *  - sem anotações da equipe, sem números internos do aplicativo;
 *  - pontos GPS só de quem escolheu casa "Exata".
 *
 * Use também para gerar o ARQUIVO publicado: assim a planilha que fica no
 * servidor não carrega dados de quem não autorizou nem endereços exatos.
 */
export function acervoPublico(a: Acervo): Acervo {
  const pub = a.liderancas.filter((l) => l.publicar);
  const ids = new Set(pub.map((l) => l.id));
  const porId = new Map(pub.map((l) => [l.id, l]));
  const exata = new Set(pub.filter((l) => l.precisao_casa === 'exata').map((l) => l.id));

  const protegerLugar = (g: LugarVida): LugarVida => {
    const l = porId.get(g.entrevistado_id);
    if (!l || l.precisao_casa === 'exata' || g.latitude == null || g.longitude == null) return g;
    const casa = l.latitude != null && l.longitude != null ? { lat: l.latitude, lng: l.longitude } : null;
    const pertoDeCasa = casa ? distanciaKm(casa, { lat: g.latitude, lng: g.longitude }) <= RAIO_PROTEGIDO_KM : false;
    const moradiaAtual = g.tipo === 'moradia' && g.ano_fim == null;
    // Sem casa cadastrada e casa "não mostrar": nenhum lugar pode servir de pista exata.
    const semReferencia = !casa;
    if (!pertoDeCasa && !moradiaAtual && !semReferencia) return g;
    if (l.precisao_casa === 'oculta' && (pertoDeCasa || moradiaAtual)) return { ...g, latitude: null, longitude: null };
    return { ...g, latitude: aprox(g.latitude), longitude: aprox(g.longitude) };
  };

  return {
    ...a,
    liderancas: pub.map((l) => {
      const semId = { ...l, id_app: null };
      if (l.latitude == null || l.longitude == null || l.precisao_casa === 'exata') return semId;
      if (l.precisao_casa === 'oculta') return { ...semId, latitude: null, longitude: null };
      return { ...semId, latitude: aprox(l.latitude), longitude: aprox(l.longitude) };
    }),
    lugares: a.lugares.filter((g) => ids.has(g.entrevistado_id)).map(protegerLugar),
    fotos: a.fotos.filter((f) => ids.has(f.lideranca_id)),
    entrevistas: a.entrevistas.filter((e) => ids.has(e.lideranca_id)).map((e) => ({ ...e, notas_equipe: null, id_app: null })),
    // Pontos GPS podem revelar a casa: só saem quando a pessoa escolheu casa "Exata".
    pontos: (a.pontos ?? []).filter((g) => exata.has(g.lideranca_id)).map((g) => ({ ...g, id_app: null, entrevista_app: null })),
  };
}
