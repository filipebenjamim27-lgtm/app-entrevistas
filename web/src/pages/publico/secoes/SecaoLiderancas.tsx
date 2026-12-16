import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import type { Acervo } from '@/types/domain';
import { urlFoto } from '@/dados/AcervoContext';
import { iniciais } from '@/utils/format';

/** Galeria de lideranças: a porta de entrada para os perfis (também sem mapa). */
export function SecaoLiderancas({ acervo }: { acervo: Acervo }) {
  return (
    <section className="site-secao" id="secao-liderancas">
      <header className="secao-cab">
        <p className="sobretitulo">As pessoas</p>
        <h2>Conheça as lideranças</h2>
        <p className="secao-cab__texto">Cada perfil reúne a história da liderança, suas palavras, fotos e o mapa dos lugares que marcaram a sua vida.</p>
      </header>
      <ul className="grade-liderancas">
        {acervo.liderancas.map((l) => (
          <li key={l.id}>
            <Link to={`/lideranca/${l.id}`} className="cartao-lideranca">
              <div className="cartao-lideranca__foto">
                {l.foto ? <img src={urlFoto(l.foto)} alt="" loading="lazy" /> : <span>{iniciais(l.nome)}</span>}
                {l.area && <span className="cartao-lideranca__area">{l.area}</span>}
              </div>
              <div className="cartao-lideranca__corpo">
                <h3>{l.apelido || l.nome}</h3>
                {l.apelido && <p className="small muted">{l.nome}</p>}
                {l.papel && <p className="cartao-lideranca__papel">{l.papel}</p>}
                <p className="cartao-lideranca__local"><MapPin size={13} aria-hidden /> {[l.comunidade, l.municipio].filter(Boolean).join(', ')}</p>
                {l.citacao && <p className="cartao-lideranca__citacao">“{l.citacao}”</p>}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
