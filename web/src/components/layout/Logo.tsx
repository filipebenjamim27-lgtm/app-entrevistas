/** Marca: um caminho pontilhado que termina num pino — o rastro de uma vida no território. */
export function Logo({ tamanho = 40 }: { tamanho?: number }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 64 64" aria-hidden>
      <rect width="64" height="64" rx="16" fill="#E08A1E" fillOpacity=".14" />
      <path d="M10 48c8-10 14 2 22-8s10-12 14-12" fill="none" stroke="#E3C46E" strokeWidth="4" strokeLinecap="round" strokeDasharray="1 8" />
      <circle cx="10" cy="48" r="4.5" fill="#F6EFE3" />
      <path d="M46 10c-6 0-10.5 4.5-10.5 10.2C35.5 28 46 37 46 37s10.5-9 10.5-16.8C56.5 14.5 52 10 46 10z" fill="#B5532D" stroke="#F6EFE3" strokeWidth="2" />
      <circle cx="46" cy="20.5" r="3.6" fill="#F6EFE3" />
    </svg>
  );
}
