import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Box, ChevronLeft, ChevronRight, Grid3x3, Map, MapPin, Pause, Play, UserRound, X } from 'lucide-react';
import { useAcervo, urlFoto } from '@/dados/AcervoContext';
import { origemCartografia, periodo, posicionar, TIPOS_LUGAR } from '@/utils/lugares';
import { distanciaKm, formatarKm } from '@/utils/geo';
import { iniciais } from '@/utils/format';
import { EmptyState, Loading } from '@/components/ui';
import { MapaVidaGeo } from '@/components/map/MapaVidaGeo';
import { MapaCartesiano, descreverPosicao } from '@/components/map/MapaCartesiano';
import { LegendaLugares } from '@/components/map/LegendaLugares';
import { Lightbox } from '@/components/media/Lightbox';
import { Paragrafos } from './Paragrafos';

const Mapa3D = lazy(() => import('@/components/map/Mapa3D').then((m) => ({ default: m.Mapa3D })));

type Modo = '3d' | 'plano' | 'cartesiano';
const PASSO_MS = 5200;
const ANO_ATUAL = new Date().getFullYear();

export function PerfilPage() {
  const { id = '' } = useParams();
  const { acervo, lideranca, lugaresDe, fotosDe, entrevistasDe, pontosDe } = useAcervo();
  const l = lideranca(id);
  const lugares = lugaresDe(id);
  const fotos = fotosDe(id);
  const entrevistas = entrevistasDe(id);
  const pontos = pontosDe(id);

  const [modo, setModo] = useState<Modo>('3d');
  const [sel, setSel] = useState<string | null>(null);
  const [passeio, setPasseio] = useState(false);
  const [foto, setFoto] = useState<number | null>(null);
  const palco = useRef<HTMLDivElement>(null);

  const origem = useMemo(() => origemCartografia(l ?? null, lugares), [l, lugares]);
  const pos = useMemo(() => posicionar(lugares, origem), [lugares, origem]);
  const visiveis = useMemo(() => new Set(lugares.map((g) => g.id)), [lugares]);
  const nomeOrigem = l?.latitude == null ? 'Referência' : l.precisao_casa === 'exata' ? 'Casa' : 'Casa (aprox.)';

  useEffect(() => { window.scrollTo(0, 0); setSel(null); setPasseio(false); }, [id]);

  // Passeio: percorre os lugares em ordem no tempo
  useEffect(() => {
    if (!passeio) return;
    const ordem = pos.filter((p) => (modo === 'cartesiano' ? p.xy : p.geo));
    if (!ordem.length) { setPasseio(false); return; }
    const i = ordem.findIndex((p) => p.lugar.id === sel);
    if (i === -1) { setSel(ordem[0].lugar.id); return; }
    const t = setTimeout(() => {
      if (i + 1 >= ordem.length) { setPasseio(false); setSel(null); } else setSel(ordem[i + 1].lugar.id);
    }, PASSO_MS);
    return () => clearTimeout(t);
  }, [passeio, sel, pos, modo]);

  if (!acervo) return <Loading />;
  if (!l) {
    return (
      <div className="site-secao">
        <EmptyState icone={<UserRound />} titulo="Perfil não encontrado"
          texto="Esta liderança não está no site — talvez o código tenha mudado ou a publicação não foi autorizada."
          acao={<Link to="/" className="btn btn--secundario">Voltar ao início</Link>} />
      </div>
    );
  }

  const idx = acervo.liderancas.findIndex((x) => x.id === l.id);
  const anterior = acervo.liderancas[(idx - 1 + acervo.liderancas.length) % acervo.liderancas.length];
  const proxima = acervo.liderancas[(idx + 1) % acervo.liderancas.length];

  const comGeo = pos.filter((p) => p.geo);
  const maisLonge = origem && comGeo.length
    ? comGeo.reduce((m, p) => { const d = distanciaKm(origem, p.geo!); return d > m.d ? { d, nome: p.lugar.nome } : m; }, { d: 0, nome: '' })
    : null;
  const anos = lugares.map((g) => g.ano_inicio).filter((x): x is number => x != null);
  const selP = pos.find((p) => p.lugar.id === sel);
  const selN = selP ? pos.indexOf(selP) + 1 : 0;

  const escolher = (lid: string) => {
    setPasseio(false);
    setSel(lid);
    palco.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
  const vizinho = (d: number) => {
    const n = (pos.findIndex((p) => p.lugar.id === sel) + d + pos.length) % pos.length;
    setPasseio(false);
    setSel(pos[n].lugar.id);
  };

  const cartao = selP && (
    <div className="mapa-painel cartao-lugar" role="status" aria-live="polite">
      <button className="cartao-lugar__x" onClick={() => { setPasseio(false); setSel(null); }} aria-label="Fechar"><X size={16} /></button>
      <div className="cartao-lugar__tipo">
        <span style={{ background: TIPOS_LUGAR[selP.lugar.tipo].cor }}>{TIPOS_LUGAR[selP.lugar.tipo].glifo}</span>
        {TIPOS_LUGAR[selP.lugar.tipo].rotulo} · {periodo(selP.lugar)}
      </div>
      <h3>{selN}. {selP.lugar.nome}</h3>
      {selP.lugar.relato && <p className="cartao-lugar__relato">“{selP.lugar.relato}”</p>}
      {selP.xy && <p className="small muted">{descreverPosicao(selP.xy, 'casa')}{selP.aproximado ? ' · posição contada, sem GPS' : ''}</p>}
      <div className="cartao-lugar__nav">
        <button onClick={() => vizinho(-1)} aria-label="Lugar anterior"><ChevronLeft size={18} /></button>
        <span className="small">{selN} de {pos.length}</span>
        <button onClick={() => vizinho(1)} aria-label="Próximo lugar"><ChevronRight size={18} /></button>
      </div>
      {passeio && <div className="cartao-lugar__progresso" key={sel} style={{ animationDuration: `${PASSO_MS}ms` }} />}
    </div>
  );

  return (
    <article className="perfil">
      <div className="perfil__voltar">
        <Link to="/" state={{ secao: 'liderancas' }} className="voltar"><ArrowLeft size={16} /> Todas as lideranças</Link>
      </div>

      <header className="perfil-hero">
        <div className="perfil-hero__foto">
          {l.foto ? <img src={urlFoto(l.foto)} alt={`Foto de ${l.nome}`} /> : <span>{iniciais(l.nome)}</span>}
        </div>
        <div className="perfil-hero__texto">
          {l.area && <p className="sobretitulo">{l.area}</p>}
          <h1>{l.nome}</h1>
          {l.apelido && <p className="perfil-hero__apelido">conhecida(o) como <strong>{l.apelido}</strong></p>}
          <p className="perfil-hero__meta">
            {l.papel && <span>{l.papel}</span>}
            <span><MapPin size={14} aria-hidden /> {[l.comunidade, l.municipio].filter(Boolean).join(', ')}</span>
            {l.ano_nascimento && <span>Nascida(o) em {l.ano_nascimento}</span>}
          </p>
          {l.citacao && <blockquote className="perfil-hero__citacao">“{l.citacao}”</blockquote>}
          <dl className="perfil-hero__numeros">
            <div><dt>Lugares de vida</dt><dd>{lugares.length}</dd></div>
            <div><dt>Anos de memória</dt><dd>{anos.length ? ANO_ATUAL - Math.min(...anos) : '—'}</dd></div>
            <div title={maisLonge?.nome}><dt>Mais longe de casa</dt><dd>{maisLonge && maisLonge.d > 0 ? formatarKm(maisLonge.d) : '—'}</dd></div>
          </dl>
        </div>
      </header>

      <section className="perfil-mapa" aria-label="Mapa da vida">
        <div className="perfil-mapa__barra">
          <div>
            <h2>Caminhos de {l.apelido || l.nome.split(' ')[0]}</h2>
            <p className="small muted">
              {modo === '3d' ? 'Arraste para girar · dois dedos ou botão direito inclinam · relevo exagerado para ser visto.'
                : modo === 'plano' ? 'Mapa plano do território. Tracejados = posição contada, sem GPS.'
                : 'Casa no centro, norte para cima. Os anéis marcam a distância real em km.'}
            </p>
          </div>
          <div className="linha">
            <div className="alternador" role="group" aria-label="Tipo de mapa">
              <button aria-pressed={modo === '3d'} onClick={() => setModo('3d')}><Box size={15} /> 3D</button>
              <button aria-pressed={modo === 'plano'} onClick={() => setModo('plano')}><Map size={15} /> Plano</button>
              <button aria-pressed={modo === 'cartesiano'} onClick={() => setModo('cartesiano')}><Grid3x3 size={15} /> Mapa da vida</button>
            </div>
            {pos.length > 0 && (
              <button className="btn btn--primario" onClick={() => { if (!passeio) setSel(null); setPasseio(!passeio); }}>
                {passeio ? <><Pause size={16} /> Pausar</> : <><Play size={16} /> Percorrer a história</>}
              </button>
            )}
          </div>
        </div>
        <div className="perfil-mapa__palco" ref={palco}>
          {!pos.length ? (
            <EmptyState icone={<Map />} titulo="Mapa ainda não preenchido" texto="Os lugares de vida desta liderança ainda não foram registrados na planilha." />
          ) : modo === '3d' ? (
            <Suspense fallback={<Loading texto="Abrindo o mapa 3D…" />}>
              <Mapa3D posicionados={pos} origem={origem} nomeOrigem={nomeOrigem} selecionado={sel} aoSelecionar={escolher} aoFalhar={() => setModo('plano')} pontos={pontos} />
              <LegendaLugares tipos={lugares.map((g) => g.tipo)} gps={pontos.length} />
            </Suspense>
          ) : modo === 'plano' ? (
            <MapaVidaGeo posicionados={pos} origem={origem} nomeOrigem={nomeOrigem} selecionado={sel} aoSelecionar={escolher} visiveis={visiveis} />
          ) : (
            <MapaCartesiano posicionados={pos} selecionado={sel} aoSelecionar={(x) => x && escolher(x)} visiveis={visiveis} nomeOrigem="Casa" />
          )}
          {cartao}
        </div>
      </section>

      <div className="perfil-corpo">
        <section className="perfil-historia">
          <h2>História</h2>
          {l.historia ? <Paragrafos texto={l.historia} className="perfil-historia__p" /> : <p className="muted">{l.resumo ?? 'História ainda não registrada.'}</p>}

          {entrevistas.length > 0 && <>
            <h2 style={{ marginTop: 40 }}>Nas palavras de {l.apelido || l.nome.split(' ')[0]}</h2>
            <ul className="trechos">
              {entrevistas.map((e, i) => (
                <li key={i}>
                  {e.trecho && <blockquote>“{e.trecho}”</blockquote>}
                  <p className="small muted">
                    {[e.resumo, e.local, e.data && new Date(`${e.data}T12:00:00`).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })].filter(Boolean).join(' · ')}
                  </p>
                </li>
              ))}
            </ul>
          </>}
        </section>

        <aside className="perfil-tempo">
          <h2>Linha do tempo</h2>
          {!pos.length ? <p className="muted small">Sem lugares registrados.</p> : (
            <ol className="linha-tempo">
              {pos.map((p, i) => {
                const t = TIPOS_LUGAR[p.lugar.tipo];
                return (
                  <li key={p.lugar.id}>
                    <button className="lugar" aria-current={sel === p.lugar.id} onClick={() => escolher(p.lugar.id)}>
                      <span className={`lugar__icone ${p.aproximado ? 'lugar__icone--aprox' : ''}`} style={{ background: t.cor }}>{t.glifo}</span>
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <span className="lugar__ano">{periodo(p.lugar)}</span>
                        <span className="lugar__nome">{i + 1}. {p.lugar.nome}</span>
                        <span className="lugar__meta">{t.rotulo}{!p.geo && !p.xy ? ' · sem posição no mapa' : ''}</span>
                        {p.lugar.relato && <span className="lugar__relato">“{p.lugar.relato}”</span>}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
        </aside>
      </div>

      {fotos.length > 0 && (
        <section className="perfil-fotos">
          <h2>Fotos</h2>
          <ul className="galeria">
            {fotos.map((f, i) => (
              <li key={i}>
                <button onClick={() => setFoto(i)} aria-label={`Ampliar: ${f.legenda ?? 'foto'}`}>
                  <img src={urlFoto(f.arquivo)} alt={f.legenda ?? ''} loading="lazy" />
                  {f.legenda && <span>{f.legenda}</span>}
                </button>
              </li>
            ))}
          </ul>
          <Lightbox fotos={fotos} indice={foto} aoMudar={setFoto} />
        </section>
      )}

      {acervo.liderancas.length > 1 && (
        <nav className="perfil-vizinhos" aria-label="Outras lideranças">
          <Link to={`/lideranca/${anterior.id}`}><ArrowLeft size={16} /> <span><small>Anterior</small>{anterior.apelido || anterior.nome}</span></Link>
          <Link to={`/lideranca/${proxima.id}`} className="perfil-vizinhos__prox"><span><small>Próxima</small>{proxima.apelido || proxima.nome}</span> <ArrowRight size={16} /></Link>
        </nav>
      )}
    </article>
  );
}
