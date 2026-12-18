import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAcervo } from '@/dados/AcervoContext';
import { Abertura } from './secoes/Abertura';
import { SecaoMapa } from './secoes/SecaoMapa';
import { SecaoLiderancas } from './secoes/SecaoLiderancas';
import { SecaoNumeros } from './secoes/SecaoNumeros';
import { SecaoSobre } from './secoes/SecaoSobre';
import type { Secao } from './navegacao';

export function HomePage() {
  const { acervo } = useAcervo();
  const loc = useLocation();
  const secao = (loc.state as { secao?: Secao } | null)?.secao;

  useEffect(() => {
    if (!acervo || !secao) return;
    const t = setTimeout(() => document.getElementById(`secao-${secao}`)?.scrollIntoView({ block: 'start' }), 60);
    return () => clearTimeout(t);
  }, [acervo, secao]);

  if (!acervo) return null;
  return (
    <>
      <Abertura acervo={acervo} />
      <SecaoMapa acervo={acervo} />
      <SecaoLiderancas acervo={acervo} />
      <SecaoNumeros acervo={acervo} />
      <SecaoSobre acervo={acervo} />
    </>
  );
}
