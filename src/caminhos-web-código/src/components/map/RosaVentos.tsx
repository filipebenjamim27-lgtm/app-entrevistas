export function RosaVentos({ className = 'rosa-ventos' }: { className?: string }) {
  return (
    <svg className={className} viewBox="-50 -50 100 100" aria-hidden>
      <circle r="30" fill="rgba(255,252,246,.75)" stroke="#5A3A28" strokeWidth="1" />
      <circle r="24" fill="none" stroke="#5A3A28" strokeWidth=".6" strokeDasharray="2 2" />
      <path d="M0 -40 L6 0 L0 40 L-6 0Z" fill="#3B2418" />
      <path d="M0 -40 L6 0 L0 0Z" fill="#B5532D" />
      <path d="M-40 0 L0 -6 L40 0 L0 6Z" fill="#5A3A28" opacity=".7" />
      <path d="M-22 -22 L3 -3 L22 22 L-3 3Z" fill="#B98A1E" opacity=".55" />
      <path d="M22 -22 L3 3 L-22 22 L-3 -3Z" fill="#B98A1E" opacity=".55" />
      <text y="-42" textAnchor="middle" fontSize="11" fontWeight="700" fill="#3B2418" fontFamily="Georgia, serif">N</text>
    </svg>
  );
}
