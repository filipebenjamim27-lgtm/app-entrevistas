import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

export type Secao = 'inicio' | 'mapa' | 'liderancas' | 'numeros' | 'sobre';

/** Rola até uma seção da página inicial (o # da URL é do roteador, por isso sem âncoras). */
export function useIrPara() {
  const nav = useNavigate();
  const loc = useLocation();
  return useCallback((s: Secao) => {
    if (loc.pathname === '/') document.getElementById(`secao-${s}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    else nav('/', { state: { secao: s } });
  }, [loc.pathname, nav]);
}
