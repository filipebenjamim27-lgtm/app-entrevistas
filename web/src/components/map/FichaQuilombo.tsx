import type { Quilombo } from './estiloGL';

/** Ficha de uma localidade quilombola (Censo 2022, IBGE). */
export function FichaQuilombo({ q }: { q: Quilombo }) {
  return (
    <div className="popup-quilombo">
      <div className="popup-quilombo__tipo">Comunidade quilombola</div>
      <div className="popup__tit">{q.nome}</div>
      <div className="popup__sub">{q.municipio}{q.uf ? ` – ${q.uf}` : ''}</div>
      {q.territorio && <p><strong>Território:</strong> {q.territorio}</p>}
      {q.agrupamento && <p><strong>Agrupamento:</strong> {q.agrupamento}</p>}
      <p className="popup-quilombo__cert">{q.certificada ? 'Certificada pela Fundação Cultural Palmares' : 'Sem certidão da Palmares registrada no Censo'}</p>
      <p className="popup-quilombo__fonte">IBGE, Censo 2022 · localidade quilombola</p>
    </div>
  );
}
