import type { ReactNode } from 'react';

/** Visão em tabela de um gráfico (acessibilidade e conferência). */
export function TabelaDados({ colunas, linhas }: { colunas: string[]; linhas: ReactNode[][] }) {
  return (
    <details className="tabela-dados">
      <summary>Ver dados em tabela</summary>
      <table className="tabela">
        <thead><tr>{colunas.map((c, i) => <th key={c} className={i ? 'num' : ''}>{c}</th>)}</tr></thead>
        <tbody>{linhas.map((l, i) => <tr key={i}>{l.map((v, j) => <td key={j} className={j ? 'num' : ''}>{v}</td>)}</tr>)}</tbody>
      </table>
    </details>
  );
}
