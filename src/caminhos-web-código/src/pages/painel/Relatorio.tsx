import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';
import type { ResultadoLeitura, Nivel } from '@/planilha/ler';

const ROTULO: Record<Nivel, string> = { erro: 'Erros', aviso: 'Avisos', info: 'Informações' };
const ICONE = { erro: XCircle, aviso: AlertTriangle, info: Info };

/** Resultado da conferência: o que entrou e o que precisa corrigir, com aba e linha. */
export function Relatorio({ nome, resultado }: { nome: string; resultado: ResultadoLeitura }) {
  const { acervo: a, problemas } = resultado;
  const [nivel, setNivel] = useState<Nivel | 'todos'>('todos');
  const lista = problemas.filter((p) => nivel === 'todos' || p.nivel === nivel);
  const n = (x: Nivel) => problemas.filter((p) => p.nivel === x).length;
  const publicadas = a.liderancas.filter((l) => l.publicar).length;

  return (
    <div className="conferencia">
      <h3>“{nome}”</h3>
      <dl className="conferencia__numeros">
        <div><dt>Lideranças</dt><dd>{a.liderancas.length}</dd></div>
        <div><dt>Autorizadas</dt><dd>{publicadas}</dd></div>
        <div><dt>Lugares</dt><dd>{a.lugares.length}</dd></div>
        <div><dt>Fotos</dt><dd>{a.fotos.length}</dd></div>
        <div><dt>Entrevistas</dt><dd>{a.entrevistas.length}</dd></div>
      </dl>

      {!problemas.length ? (
        <p className="ok-texto"><CheckCircle2 size={16} aria-hidden /> Tudo certo: nenhum problema encontrado.</p>
      ) : (
        <>
          <div className="alternador" role="group" aria-label="Filtrar problemas">
            <button aria-pressed={nivel === 'todos'} onClick={() => setNivel('todos')}>Todos ({problemas.length})</button>
            {(['erro', 'aviso', 'info'] as Nivel[]).filter((x) => n(x)).map((x) => (
              <button key={x} aria-pressed={nivel === x} onClick={() => setNivel(x)}>{ROTULO[x]} ({n(x)})</button>
            ))}
          </div>
          <ul className="problemas">
            {lista.map((p, i) => {
              const I = ICONE[p.nivel];
              return (
                <li key={i} className={`problema problema--${p.nivel}`}>
                  <I size={16} aria-hidden />
                  <span className="problema__onde">{p.aba}{p.linha ? ` · linha ${p.linha}` : ''}{p.coluna ? ` · ${p.coluna}` : ''}</span>
                  <span>{p.mensagem}</span>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {a.liderancas.length > 0 && (
        <details className="tabela-dados">
          <summary>Quem vai aparecer no site</summary>
          <table className="tabela">
            <thead><tr><th>Código</th><th>Nome</th><th>Comunidade</th><th>Publicar</th><th>Casa no site</th></tr></thead>
            <tbody>
              {a.liderancas.map((l) => (
                <tr key={l.id}>
                  <td className="mono">{l.id}</td><td>{l.nome}</td><td>{l.comunidade}</td>
                  <td>{l.publicar ? 'Sim' : <strong style={{ color: 'var(--erro)' }}>Não</strong>}</td>
                  <td>{l.latitude == null ? 'sem ponto' : { exata: 'exata', aproximada: 'aproximada', oculta: 'não mostrar' }[l.precisao_casa]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </div>
  );
}
