import { ExternalLink, Mail } from 'lucide-react';
import type { Acervo } from '@/types/domain';
import { TIPOS_LUGAR } from '@/utils/lugares';
import { Paragrafos } from '../Paragrafos';

/** Só links http(s) de verdade: nada de "javascript:" ou outros esquemas vindos da planilha. */
function linkSeguro(site?: string | null): string | null {
  if (!site) return null;
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(site) ? site : `https://${site}`);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null;
  } catch { return null; }
}

export function SecaoSobre({ acervo }: { acervo: Acervo }) {
  const s = acervo.sobre;
  const tipos = [...new Set(acervo.lugares.map((g) => g.tipo))];
  return (
    <section className="site-secao site-secao--sobre" id="secao-sobre">
      <header className="secao-cab">
        <p className="sobretitulo">Sobre a pesquisa</p>
        <h2>Por que este mapa existe</h2>
      </header>

      <div className="sobre-grade">
        <div className="sobre-texto">
          {s.apresentacao && <Paragrafos texto={s.apresentacao} />}
          {s.objetivo && <><h3>Objetivo</h3><Paragrafos texto={s.objetivo} /></>}
          {s.metodologia && <><h3>Como foi feita</h3><Paragrafos texto={s.metodologia} /></>}

          <h3>Como ler os mapas</h3>
          <p>No <strong>mapa geral</strong>, cada pino é a casa de uma liderança — em posição aproximada, para proteger as famílias. No <strong>perfil</strong>, o mapa 3D mostra o relevo do Recôncavo e o caminho entre os lugares da vida, em ordem no tempo; o botão “Percorrer a história” voa de lugar em lugar.</p>
          <p>O <strong>mapa da vida</strong> é um mapa cartesiano: a casa fica no centro, o norte para cima, e cada lugar aparece na direção certa. Os anéis marcam a distância em km. Lugares lembrados sem GPS (“uns 3 km rio abaixo”) aparecem com contorno tracejado.</p>
          {tipos.length > 0 && (
            <ul className="legenda-tipos" aria-label="Tipos de lugar">
              {tipos.map((t) => (
                <li key={t}><span style={{ background: TIPOS_LUGAR[t].cor }}>{TIPOS_LUGAR[t].glifo}</span>{TIPOS_LUGAR[t].rotulo}</li>
              ))}
            </ul>
          )}
        </div>

        <aside className="sobre-ficha card">
          <h3>Quem fez</h3>
          <dl className="lista-def">
            {s.instituicao && <><dt>Realização</dt><dd>{s.instituicao}</dd></>}
            {s.financiamento && <><dt>Apoio</dt><dd>{s.financiamento}</dd></>}
            {s.periodo && <><dt>Período</dt><dd>{s.periodo}</dd></>}
          </dl>
          {acervo.equipe.length > 0 && <>
            <h4>Equipe</h4>
            <ul className="sobre-equipe">
              {acervo.equipe.map((p) => (
                <li key={p.nome}><strong>{p.nome}</strong>{(p.funcao || p.instituicao) && <span className="small muted">{[p.funcao, p.instituicao].filter(Boolean).join(' · ')}</span>}</li>
              ))}
            </ul>
          </>}
          {acervo.parceiros.length > 0 && <>
            <h4>Parceiros</h4>
            <ul className="sobre-equipe">
              {acervo.parceiros.map((p) => (
                <li key={p.nome}>
                  {linkSeguro(p.site) ? <a href={linkSeguro(p.site)!} target="_blank" rel="noopener noreferrer"><strong>{p.nome}</strong> <ExternalLink size={12} /></a> : <strong>{p.nome}</strong>}
                  {p.tipo && <span className="small muted">{p.tipo}</span>}
                </li>
              ))}
            </ul>
          </>}
          {s.contato && <p className="sobre-contato"><Mail size={15} aria-hidden /> {s.contato}</p>}
        </aside>
      </div>
    </section>
  );
}
