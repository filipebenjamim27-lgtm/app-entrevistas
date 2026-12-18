import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Eye, Lock, Menu, X } from 'lucide-react';
import { Logo } from '@/components/layout/Logo';
import { Loading, ErrorState } from '@/components/ui';
import { useAcervo } from '@/dados/AcervoContext';
import { previa } from '@/dados/previa';
import { useIrPara, type Secao } from './navegacao';

const MENU: [Secao, string][] = [['mapa', 'Mapa'], ['liderancas', 'Lideranças'], ['numeros', 'Números'], ['sobre', 'Sobre a pesquisa']];

export function SiteLayout() {
  const { acervo, carga, carregando, erro, recarregar } = useAcervo();
  const irPara = useIrPara();
  const loc = useLocation();
  const [menu, setMenu] = useState(false);

  useEffect(() => { setMenu(false); }, [loc.pathname]);
  useEffect(() => { if (acervo) document.title = acervo.sobre.titulo; }, [acervo]);

  const sairPrevia = async () => { await previa.limpar(); await recarregar(); };

  return (
    <div className="site">
      {carga?.origem === 'previa' && (
        <div className="faixa-previa" role="status">
          <Eye size={16} aria-hidden />
          <span><strong>Pré-visualização</strong> da planilha “{carga.nomePrevia}” — só você vê, neste navegador.</span>
          <button className="btn btn--sm btn--secundario" onClick={sairPrevia}>Voltar ao site publicado</button>
        </div>
      )}
      {acervo?.sobre.demonstracao && (
        <div className="faixa-demo">Site de demonstração: as pessoas e histórias são fictícias. As comunidades são reais.</div>
      )}
      <header className="site-topo">
        <Link to="/" className="site-topo__marca" onClick={() => irPara('inicio')}>
          <Logo tamanho={38} />
          <span>
            <span className="site-topo__nome">{acervo?.sobre.titulo ?? 'Caminhos do Recôncavo'}</span>
            <span className="site-topo__sub">Cartografia das lideranças</span>
          </span>
        </Link>
        <button className="btn btn--fantasma btn--icone site-topo__menu" aria-label={menu ? 'Fechar menu' : 'Abrir menu'} aria-expanded={menu} onClick={() => setMenu(!menu)}>
          {menu ? <X /> : <Menu />}
        </button>
        <nav className={`site-topo__nav ${menu ? 'aberto' : ''}`} aria-label="Seções">
          {MENU.map(([s, r]) => <button key={s} onClick={() => { setMenu(false); irPara(s); }}>{r}</button>)}
        </nav>
      </header>

      <main className="site-principal">
        {carregando && !acervo ? <div className="site-carregando"><Loading texto="Abrindo a cartografia…" /></div>
          : erro ? <div className="site-secao"><ErrorState erro={erro} aoTentar={recarregar} /></div>
          : <Outlet />}
      </main>

      <footer className="site-rodape">
        <div className="site-rodape__grade">
          <div>
            <div className="linha"><Logo tamanho={32} /><strong className="site-rodape__nome">{acervo?.sobre.titulo ?? 'Caminhos do Recôncavo'}</strong></div>
            {acervo?.sobre.subtitulo && <p className="site-rodape__texto">{acervo.sobre.subtitulo}</p>}
          </div>
          <div className="site-rodape__texto">
            {acervo?.sobre.instituicao && <p>{acervo.sobre.instituicao}</p>}
            {acervo?.sobre.contato && <p>Contato: {acervo.sobre.contato}</p>}
            <p>Só aparecem lideranças que autorizaram a publicação. As casas aparecem em localização aproximada.</p>
          </div>
          <div className="site-rodape__texto">
            <p>Mapas: © OpenStreetMap, CARTO. Relevo: Mapzen/AWS Terrain Tiles.</p>
            <Link to="/painel" className="site-rodape__equipe"><Lock size={13} aria-hidden /> Área da equipe</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
