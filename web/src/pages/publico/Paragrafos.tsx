/** Texto da planilha → parágrafos (linha em branco ou quebra de linha separa). */
export function Paragrafos({ texto, className }: { texto: string; className?: string }) {
  return <>{texto.split(/\n+/).map((p) => p.trim()).filter(Boolean).map((p, i) => <p key={i} className={className}>{p}</p>)}</>;
}
