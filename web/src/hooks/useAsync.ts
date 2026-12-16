import { useCallback, useEffect, useRef, useState, type DependencyList } from 'react';

/** Carrega dados assíncronos com estados de carregamento/erro e permite recarregar. */
export function useAsync<T>(fn: () => Promise<T>, deps: DependencyList) {
  const [data, setData] = useState<T | undefined>(undefined);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);
  const seq = useRef(0);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const executar = useCallback(fn, deps);

  const recarregar = useCallback(async () => {
    const id = ++seq.current;
    setCarregando(true);
    setErro(null);
    try {
      const r = await executar();
      if (id === seq.current) setData(r);
    } catch (e) {
      if (id === seq.current) setErro(e instanceof Error ? e.message : String(e));
    } finally {
      if (id === seq.current) setCarregando(false);
    }
  }, [executar]);

  useEffect(() => { void recarregar(); }, [recarregar]);

  return { data, erro, carregando, recarregar, setData };
}
