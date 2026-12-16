import { lazy, Suspense, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import type { Acervo } from '@/types/domain';
import { MapaLiderancas } from '@/components/map/MapaLiderancas';
import { Avatar } from '@/components/ui';
import { useAcervo, urlFoto } from '@/dados/AcervoContext';
import { Loading } from '@/components/ui';

const MapaGeralGL = lazy(() => import('@/components/map/MapaGeralGL').then((m) => ({ default: m.MapaGeralGL })));

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function SecaoMapa({ acervo }: { acervo: Acervo }) {
  const { lugaresDe } = useAcervo();
  const [busca, setBusca] = useState('');
  const [comunidade, setComunidade] = useState('');
  const [area, setArea] = useState('');
  const [caminhos, setCaminhos] = useState(true);
  const [sel, setSel] = useState<string | null>(null);
  const [semWebGL, setSemWebGL] = useState(false);

  const comunidades = useMemo(() => [...new Set(acervo.liderancas.map((l) => l.comunidade))].sort(), [acervo]);
  const areas = useMemo(() => [...new Set(acervo.liderancas.map((l) => l.area).filter(Boolean) as string[])].sort(), [acervo]);
  const filtradas = acervo.liderancas.filter((l) =>
    (!comunidade || l.comunidade === comunidade) && (!area || l.area === area)
    && (!busca || norm(`${l.nome} ${l.apelido ?? ''} ${l.comunidade} ${l.papel ?? ''}`).includes(norm(busca))));
  const semMapa = filtradas.filter((l) => l.latitude == null).length;

  return (
    <section className="site-secao site-secao--mapa" id="secao-mapa">
      <header className="secao-cab">
        <p className="sobretitulo">O mapa</p>
        <h2>Onde vivem as lideranças</h2>
        <p className="secao-cab__texto">Toque num pino para ver quem é. Os círculos com número juntam lideranças vizinhas: toque para aproximar. As linhas pontilhadas mostram os caminhos da vida de cada pessoa — do lugar onde nasceu aos lugares onde trabalhou, rezou, festejou e lutou.</p>
      </header>

      <div className="barra-filtros mapa-filtros" role="search">
        <label className="input-icone">
          <Search size={16} aria-hidden />
          <input className="input" placeholder="Buscar por nome ou comunidade" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar liderança" />
        </label>
        <select className="input" value={comunidade} onChange={(e) => setComunidade(e.target.value)} aria-label="Comunidade">
          <option value="">Todas as comunidades</option>
          {comunidades.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select className="input" value={area} onChange={(e) => setArea(e.target.value)} aria-label="Área de atuação">
          <option value="">Todas as áreas</option>
          {areas.map((c) => <option key={c}>{c}</option>)}
        </select>
        <label className="chave">
          <input type="checkbox" checked={caminhos} onChange={(e) => setCaminhos(e.target.checked)} /> Mostrar caminhos de vida
        </label>
      </div>

      <div className="mapa-geral">
        <div className="mapa-geral__mapa">
          {semWebGL ? (
            <MapaLiderancas liderancas={filtradas} lugaresDe={lugaresDe} selecionada={sel} aoSelecionar={setSel} caminhos={caminhos} />
          ) : (
            <Suspense fallback={<Loading texto="Abrindo o mapa…" />}>
              <MapaGeralGL liderancas={filtradas} lugaresDe={lugaresDe} selecionada={sel} aoSelecionar={setSel} caminhos={caminhos} aoFalhar={() => setSemWebGL(true)} />
            </Suspense>
          )}
        </div>
        <aside className="mapa-geral__lista" aria-label="Lideranças no mapa">
          <p className="small muted">{filtradas.length} de {acervo.liderancas.length} lideranças{semMapa ? ` · ${semMapa} sem ponto no mapa (a pedido)` : ''}</p>
          <ul>
            {filtradas.map((l) => (
              <li key={l.id} className={l.id === sel ? 'ativa' : ''}>
                <button className="item-lideranca" onClick={() => setSel(l.id)} disabled={l.latitude == null} title={l.latitude == null ? 'Sem ponto no mapa' : 'Mostrar no mapa'}>
                  <Avatar nome={l.nome} foto={l.foto ? urlFoto(l.foto) : null} />
                  <span><strong>{l.apelido || l.nome}</strong><span className="small muted">{l.comunidade}</span></span>
                </button>
                <Link to={`/lideranca/${l.id}`} className="item-lideranca__ir" aria-label={`Abrir perfil de ${l.nome}`}>Perfil →</Link>
              </li>
            ))}
            {!filtradas.length && <li className="muted small">Nenhuma liderança com esses filtros.</li>}
          </ul>
        </aside>
      </div>
    </section>
  );
}
