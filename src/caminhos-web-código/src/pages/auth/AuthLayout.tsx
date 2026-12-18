import type { ReactNode } from 'react';
import { env } from '@/config/env';
import { Logo } from '@/components/layout/Logo';

/** Arte da tela de entrada: curvas de nível, o rio e um caminho pontilhado ligando lugares de memória. */
function ArteMapa() {
  const curvas = Array.from({ length: 9 }, (_, i) => {
    const r = 60 + i * 46;
    return <ellipse key={i} cx="78%" cy="18%" rx={r * 1.25} ry={r} fill="none" stroke="#E3C46E" strokeOpacity={0.09 + (i % 3) * 0.02} />;
  });
  return (
    <svg className="auth__mapa" viewBox="0 0 800 900" preserveAspectRatio="xMidYMid slice" aria-hidden>
      {curvas}
      {/* rio */}
      <path d="M-20 300 C 140 280, 220 380, 330 420 S 520 470, 600 560 S 760 720, 840 760" fill="none" stroke="#1478A0" strokeOpacity=".55" strokeWidth="26" strokeLinecap="round" />
      <path d="M-20 300 C 140 280, 220 380, 330 420 S 520 470, 600 560 S 760 720, 840 760" fill="none" stroke="#6FB7D3" strokeOpacity=".35" strokeWidth="2" strokeDasharray="10 14" />
      {/* caminho de vida */}
      <path className="trilha-vida" d="M110 470 C 180 420, 240 450, 320 400 S 430 320, 520 290 S 640 240, 690 170" fill="none" stroke="#E08A1E" strokeWidth="4" />
      {[[110, 470, '#B5532D'], [320, 400, '#4E8040'], [520, 290, '#B98A1E'], [690, 170, '#94507F']].map(([x, y, c], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <circle r="16" fill={c as string} stroke="#F6EFE3" strokeWidth="3" />
          <text y="5" textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff" fontFamily="Work Sans, sans-serif">{i + 1}</text>
        </g>
      ))}
      {/* rosa dos ventos */}
      <g transform="translate(650 760)" opacity=".55">
        <circle r="44" fill="none" stroke="#E3C46E" />
        <path d="M0 -56 L8 0 L0 56 L-8 0Z" fill="#E3C46E" />
        <path d="M-56 0 L0 -8 L56 0 L0 8Z" fill="#E3C46E" fillOpacity=".55" />
        <text y="-62" textAnchor="middle" fill="#E3C46E" fontSize="14" fontFamily="Georgia, serif">N</text>
      </g>
    </svg>
  );
}

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="auth">
      <div className="auth__arte">
        <ArteMapa />
        <div className="linha" style={{ position: 'relative', gap: 12 }}>
          <Logo tamanho={44} />
          <div>
            <div className="site-topo__nome">{env.appName}</div>
            <div className="site-topo__sub">Área da equipe</div>
          </div>
        </div>
        <div className="auth__frase">
          <h1>Cada liderança carrega um <em>mapa</em> dentro de si.</h1>
          <p>Preencha a planilha em campo, mesmo sem sinal. Depois, envie aqui para conferir e atualizar o site.</p>
        </div>
      </div>
      <div className="auth__lado">
        <div className="auth__card">{children}</div>
      </div>
    </div>
  );
}
