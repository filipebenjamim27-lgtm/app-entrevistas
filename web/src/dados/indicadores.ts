/** Números e séries dos gráficos públicos e do relatório em PDF — calculados da planilha. */
import type { Acervo, Lideranca } from '@/types/domain';
import { TIPOS_LUGAR, origemCartografia, posicionar } from '@/utils/lugares';
import { distanciaKm } from '@/utils/geo';

export interface Serie { rotulo: string; valor: number }

function contar<T>(itens: T[], chave: (t: T) => string | null | undefined, vazio = 'Não informado'): Serie[] {
  const m = new Map<string, number>();
  for (const i of itens) {
    const k = chave(i)?.trim() || vazio;
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  return [...m].map(([rotulo, valor]) => ({ rotulo, valor })).sort((a, b) => b.valor - a.valor || a.rotulo.localeCompare(b.rotulo));
}

/** Mantém as N maiores e junta o resto em "Outras". */
export function topN(s: Serie[], n: number, outros = 'Outras'): Serie[] {
  if (s.length <= n) return s;
  const resto = s.slice(n - 1).reduce((t, x) => t + x.valor, 0);
  return [...s.slice(0, n - 1), { rotulo: outros, valor: resto }];
}

/** Distância (km) mais longe de casa a que a vida levou a pessoa. */
export function raioDeVida(l: Lideranca, a: Acervo): number | null {
  const lugares = a.lugares.filter((g) => g.entrevistado_id === l.id);
  const origem = origemCartografia(l, lugares);
  if (!origem) return null;
  const ds = posicionar(lugares, origem).filter((p) => p.geo).map((p) => distanciaKm(origem, p.geo!));
  return ds.length ? Math.max(...ds) : null;
}

export function indicadores(a: Acervo) {
  const anoAtual = new Date().getFullYear();
  const anos = a.lugares.map((g) => g.ano_inicio).filter((x): x is number => x != null);
  const primeiroAno = anos.length ? Math.min(...anos) : null;

  const decadas = new Map<number, number>();
  for (const y of anos) decadas.set(Math.floor(y / 10) * 10, (decadas.get(Math.floor(y / 10) * 10) ?? 0) + 1);
  const porDecada: Serie[] = [...decadas].sort((x, y) => x[0] - y[0]).map(([d, v]) => ({ rotulo: `${d}s`, valor: v }));

  const nasc = contar(a.liderancas.filter((l) => l.ano_nascimento), (l) => `${Math.floor(l.ano_nascimento! / 10) * 10}s`)
    .sort((x, y) => x.rotulo.localeCompare(y.rotulo));

  const raios = a.liderancas
    .map((l) => ({ rotulo: l.apelido || l.nome, valor: raioDeVida(l, a) }))
    .filter((r): r is Serie => r.valor != null)
    .map((r) => ({ ...r, valor: Math.round(r.valor * 10) / 10 }))
    .sort((x, y) => y.valor - x.valor);

  return {
    totais: {
      liderancas: a.liderancas.length,
      comunidades: new Set(a.liderancas.map((l) => l.comunidade)).size,
      municipios: new Set(a.liderancas.map((l) => l.municipio).filter(Boolean)).size,
      lugares: a.lugares.length,
      fotos: a.fotos.length,
      entrevistas: a.entrevistas.length,
      anosDeMemoria: primeiroAno ? anoAtual - primeiroAno : null,
      primeiroAno,
    },
    porComunidade: contar(a.liderancas, (l) => l.comunidade),
    porMunicipio: contar(a.liderancas, (l) => l.municipio),
    porArea: contar(a.liderancas, (l) => l.area),
    porTipoLugar: contar(a.lugares, (g) => TIPOS_LUGAR[g.tipo].rotulo),
    porDecada,
    porNascimento: nasc,
    raios,
  };
}

export type Indicadores = ReturnType<typeof indicadores>;
