import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useAsync } from '@/hooks/useAsync';
import type { Acervo, Entrevista, Foto, Lideranca, LugarVida, PontoGps } from '@/types/domain';
import { carregarAcervo, type Carga } from './fonte';

interface Valor {
  carga: Carga | undefined;
  acervo: Acervo | undefined;
  carregando: boolean;
  erro: string | null;
  recarregar: () => Promise<void>;
  lideranca: (id: string) => Lideranca | undefined;
  lugaresDe: (id: string) => LugarVida[];
  fotosDe: (id: string) => Foto[];
  entrevistasDe: (id: string) => Entrevista[];
  pontosDe: (id: string) => PontoGps[];
}

const Ctx = createContext<Valor | null>(null);

function agrupar<T>(itens: T[], chave: (t: T) => string) {
  const m = new Map<string, T[]>();
  for (const i of itens) m.set(chave(i), [...(m.get(chave(i)) ?? []), i]);
  return m;
}

export function AcervoProvider({ children }: { children: ReactNode }) {
  const { data, carregando, erro, recarregar } = useAsync(carregarAcervo, []);
  const valor = useMemo<Valor>(() => {
    const a = data?.acervo;
    const lug = agrupar(a?.lugares ?? [], (g) => g.entrevistado_id);
    const fot = agrupar(a?.fotos ?? [], (f) => f.lideranca_id);
    const ent = agrupar(a?.entrevistas ?? [], (e) => e.lideranca_id);
    const pts = agrupar(a?.pontos ?? [], (g) => g.lideranca_id);
    return {
      carga: data, acervo: a, carregando, erro, recarregar,
      lideranca: (id) => a?.liderancas.find((l) => l.id === id),
      lugaresDe: (id) => lug.get(id) ?? [],
      fotosDe: (id) => fot.get(id) ?? [],
      entrevistasDe: (id) => ent.get(id) ?? [],
      pontosDe: (id) => pts.get(id) ?? [],
    };
  }, [data, carregando, erro, recarregar]);
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useAcervo() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAcervo fora do AcervoProvider');
  return v;
}

/** Caminho de uma foto: link completo, ou nome de arquivo na pasta "fotos" do site. */
export const urlFoto = (f: string) => {
  if (/^https?:\/\//i.test(f) || /^data:image\/(png|jpe?g|gif|webp);/i.test(f) || /^blob:/.test(f)) return f;
  if (/^[a-z][a-z0-9+.-]*:/i.test(f)) return ''; // outros esquemas (javascript:, file:…) não
  // nome de arquivo na pasta "fotos" — sem subir de pasta
  return `fotos/${f.replace(/^\/?(fotos\/)?/, '').replace(/\.\.+[\\/]/g, '')}`;
};
