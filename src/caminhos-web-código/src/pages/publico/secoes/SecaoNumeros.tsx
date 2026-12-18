import type { ReactNode } from 'react';
import { CalendarClock, MapPinned, Users, Home } from 'lucide-react';
import type { Acervo } from '@/types/domain';
import { indicadores, topN } from '@/dados/indicadores';
import { BarrasHorizontais } from '@/components/charts/BarrasHorizontais';
import { ColunasTempo } from '@/components/charts/ColunasTempo';
import { SERIES } from '@/components/charts/paleta';

const km = (v: number) => `${v.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km`;

function Grafico({ titulo, pergunta, children }: { titulo: string; pergunta: string; children: ReactNode }) {
  return (
    <figure className="card grafico-card">
      <figcaption>
        <h3>{titulo}</h3>
        <p className="small muted">{pergunta}</p>
      </figcaption>
      {children}
    </figure>
  );
}

export function SecaoNumeros({ acervo }: { acervo: Acervo }) {
  const ind = indicadores(acervo);
  const t = ind.totais;

  const kpis = [
    { icone: <Users size={20} />, valor: t.liderancas, rotulo: 'lideranças', nota: `em ${t.comunidades} comunidades` },
    { icone: <Home size={20} />, valor: t.municipios, rotulo: 'municípios', nota: 'do Recôncavo' },
    { icone: <MapPinned size={20} />, valor: t.lugares, rotulo: 'lugares de vida', nota: 'mapeados com as lideranças' },
    { icone: <CalendarClock size={20} />, valor: t.anosDeMemoria ?? '—', rotulo: 'anos de memória', nota: t.primeiroAno ? `desde ${t.primeiroAno}` : '' },
  ];

  return (
    <section className="site-secao site-secao--numeros" id="secao-numeros">
      <header className="secao-cab secao-cab--com-acao">
        <div>
          <p className="sobretitulo">Os números</p>
          <h2>O que a pesquisa encontrou</h2>
          <p className="secao-cab__texto">Gráficos feitos a partir dos dados da pesquisa. Em cada um, “Ver dados em tabela” mostra os números exatos.</p>
        </div>
      </header>

      <div className="numeros-kpi">
        {kpis.map((k) => (
          <div key={k.rotulo} className="numero-kpi">
            <span className="numero-kpi__icone">{k.icone}</span>
            <strong>{k.valor}</strong>
            <span className="numero-kpi__rotulo">{k.rotulo}</span>
            {k.nota && <span className="small muted">{k.nota}</span>}
          </div>
        ))}
      </div>

      <div className="grade-graficos">
        <Grafico titulo="Lideranças por comunidade" pergunta="Quantas lideranças foram ouvidas em cada comunidade?">
          <BarrasHorizontais dados={topN(ind.porComunidade, 10)} cor={SERIES[0]} nomeValor="Lideranças" nomeCategoria="Comunidade" />
        </Grafico>
        <Grafico titulo="Área de atuação" pergunta="Em que campos essas lideranças atuam?">
          <BarrasHorizontais dados={ind.porArea} cor={SERIES[1]} nomeValor="Lideranças" nomeCategoria="Área" />
        </Grafico>
        <Grafico titulo="Que lugares marcam as trajetórias" pergunta="De todos os lugares de vida mapeados, de que tipo são?">
          <BarrasHorizontais dados={ind.porTipoLugar} cor={SERIES[2]} nomeValor="Lugares" nomeCategoria="Tipo de lugar" />
        </Grafico>
        <Grafico titulo="Décadas de memória" pergunta="Em que década começa cada lugar lembrado pelas lideranças?">
          <ColunasTempo dados={ind.porDecada} cor={SERIES[3]} nomeValor="Lugares" nomeCategoria="Década" altura={260} />
        </Grafico>
        {ind.raios.length > 0 && (
          <Grafico titulo="Até onde a vida levou" pergunta="Distância entre a casa e o lugar mais longe da trajetória de cada liderança.">
            <BarrasHorizontais dados={topN(ind.raios, 12, 'Demais')} cor={SERIES[4]} nomeValor="Distância" nomeCategoria="Liderança" unidade=" km" fmt={km} />
          </Grafico>
        )}
        {ind.porNascimento.length > 0 && (
          <Grafico titulo="Gerações" pergunta="Em que década nasceram as lideranças?">
            <ColunasTempo dados={ind.porNascimento} cor={SERIES[0]} nomeValor="Lideranças" nomeCategoria="Década de nascimento" altura={260} />
          </Grafico>
        )}
      </div>
    </section>
  );
}
