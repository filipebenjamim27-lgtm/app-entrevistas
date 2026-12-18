import { BarChart3, Map, UserRound } from 'lucide-react';
import type { Acervo } from '@/types/domain';
import { indicadores } from '@/dados/indicadores';
import { useIrPara } from '../navegacao';

/** Abertura auto-explicativa: o que é o site e como usar, em três passos. */
export function Abertura({ acervo }: { acervo: Acervo }) {
  const irPara = useIrPara();
  const t = indicadores(acervo).totais;
  const intro = acervo.sobre.apresentacao?.split(/\n\s*\n/)[0];
  const passos = [
    { icone: <Map size={22} />, titulo: 'Explore o mapa', texto: 'Cada pino é uma liderança, na sua comunidade. As linhas finas são os caminhos da vida de cada uma.', secao: 'mapa' as const },
    { icone: <UserRound size={22} />, titulo: 'Abra um perfil', texto: 'Conheça a história, as falas e o mapa em 3D dos lugares onde a pessoa nasceu, viveu, trabalhou e lutou.', secao: 'liderancas' as const },
    { icone: <BarChart3 size={22} />, titulo: 'Veja os números', texto: 'Gráficos sobre comunidades, áreas de atuação e lugares de memória, com a tabela de cada um.', secao: 'numeros' as const },
  ];
  return (
    <section className="abertura" id="secao-inicio">
      <div className="abertura__conteudo">
        <p className="sobretitulo">Recôncavo da Bahia</p>
        <h1 className="abertura__titulo">{acervo.sobre.titulo}</h1>
        {acervo.sobre.subtitulo && <p className="abertura__sub">{acervo.sobre.subtitulo}</p>}
        {intro && <p className="abertura__intro">{intro.replace(/\[DEMONSTRAÇÃO\].*/, '').trim()}</p>}
        <div className="abertura__numeros">
          <div><strong>{t.liderancas}</strong><span>lideranças</span></div>
          <div><strong>{t.comunidades}</strong><span>comunidades</span></div>
          <div><strong>{t.lugares}</strong><span>lugares de vida</span></div>
          {t.anosDeMemoria != null && <div><strong>{t.anosDeMemoria}</strong><span>anos de memória</span></div>}
        </div>
        <button className="btn btn--primario abertura__cta" onClick={() => irPara('mapa')}>Começar pelo mapa</button>
      </div>
      <ol className="como-usar" aria-label="Como usar este site">
        {passos.map((p, i) => (
          <li key={p.titulo}>
            <button className="como-usar__passo" onClick={() => irPara(p.secao)}>
              <span className="como-usar__n">{i + 1}</span>
              <span className="como-usar__icone">{p.icone}</span>
              <strong>{p.titulo}</strong>
              <span>{p.texto}</span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
