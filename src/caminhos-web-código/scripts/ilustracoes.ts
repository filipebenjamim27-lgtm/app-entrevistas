/**
 * Ilustrações SVG geradas no próprio navegador para as mídias de demonstração.
 * Assim o modo mock funciona 100% offline, sem depender de imagens externas.
 * [MOCK] — em produção as URLs virão do Storage do Supabase.
 */
export type Cena = 'rio' | 'mangue' | 'casario' | 'roda' | 'barco' | 'feira' | 'cana' | 'igreja';

const ceus: Record<Cena, [string, string]> = {
  rio: ['#F2C14E', '#E08A1E'],
  mangue: ['#CFE3D4', '#8DB59A'],
  casario: ['#F7D9B5', '#E9A66B'],
  roda: ['#E9B872', '#B5532D'],
  barco: ['#BFDCE8', '#6FA9C4'],
  feira: ['#F6E2B3', '#D4A73A'],
  cana: ['#EAF0C8', '#A9C27A'],
  igreja: ['#F3D3C3', '#D98C8C'],
};

function corpo(cena: Cena): string {
  switch (cena) {
    case 'rio':
      return `<circle cx="300" cy="120" r="42" fill="#FFF3D6" opacity=".9"/>
        <path d="M0 210 Q120 180 220 205 T400 195 V300 H0Z" fill="#4E8040"/>
        <path d="M0 240 Q100 225 200 245 T400 238 V300 H0Z" fill="#1478A0"/>
        <path d="M30 262 h60 M150 270 h80 M280 258 h70" stroke="#BFE3F0" stroke-width="3" stroke-linecap="round"/>`;
    case 'mangue':
      return `<path d="M0 230 H400 V300 H0Z" fill="#5B7F6A"/>
        ${[40, 110, 190, 260, 330].map((x, i) => `<g transform="translate(${x} ${150 + (i % 2) * 15})">
          <ellipse cx="0" cy="0" rx="42" ry="30" fill="#2F4F3A"/>
          <path d="M0 20 L-18 85 M0 20 L0 85 M0 20 L20 85 M-8 40 L-30 85 M8 40 L32 85" stroke="#3B2418" stroke-width="3" fill="none"/></g>`).join('')}
        <path d="M0 262 Q200 250 400 265" stroke="#A9C9D6" stroke-width="3" fill="none"/>`;
    case 'casario':
      return `${[
        [10, '#F2C14E'], [90, '#D98C8C'], [170, '#7FB3C9'], [250, '#F6EFE3'], [330, '#9CC08A'],
      ].map(([x, c]) => `<g transform="translate(${x} 120)">
          <rect width="76" height="140" fill="${c}" stroke="#3B2418" stroke-width="2"/>
          <path d="M-4 0 H80 L70 -16 H6Z" fill="#B5532D"/>
          <rect x="12" y="24" width="18" height="28" fill="#2B4C8C"/><rect x="46" y="24" width="18" height="28" fill="#2B4C8C"/>
          <rect x="26" y="84" width="24" height="56" fill="#6B3A22"/></g>`).join('')}
        <rect y="260" width="400" height="40" fill="#8C7B6A"/>`;
    case 'roda':
      return `<path d="M0 240 H400 V300 H0Z" fill="#6B3A22"/>
        ${[60, 130, 200, 270, 340].map((x, i) => `<g transform="translate(${x} ${170 + (i % 2) * 8})">
          <circle cx="0" cy="0" r="14" fill="#3B2418"/>
          <path d="M-26 70 Q0 ${i % 2 ? 10 : 0} 26 70Z" fill="${['#F6EFE3', '#F2C14E', '#D98C8C', '#F6EFE3', '#7FB3C9'][i]}"/></g>`).join('')}
        <circle cx="200" cy="90" r="30" fill="#FFF3D6" opacity=".8"/>`;
    case 'barco':
      return `<path d="M0 200 H400 V300 H0Z" fill="#1478A0"/>
        <path d="M110 200 Q200 230 290 200 L270 225 H130Z" fill="#B5532D"/>
        <path d="M200 70 V200" stroke="#3B2418" stroke-width="4"/>
        <path d="M204 76 Q262 130 204 190Z" fill="#F6EFE3"/>
        <path d="M30 240 h50 M300 250 h70 M160 262 h60" stroke="#BFE3F0" stroke-width="3" stroke-linecap="round"/>`;
    case 'feira':
      return `<rect y="240" width="400" height="60" fill="#8C7B6A"/>
        ${[30, 150, 270].map((x, i) => `<g transform="translate(${x} 150)">
          <path d="M0 0 H100 L90 -30 H10Z" fill="${['#B5532D', '#1478A0', '#4E8040'][i]}"/>
          <rect x="6" y="0" width="88" height="10" fill="#F6EFE3"/>
          <rect x="10" y="50" width="80" height="40" fill="#6B3A22"/>
          ${[20, 40, 60, 80].map((cx) => `<circle cx="${cx}" cy="46" r="8" fill="${['#E08A1E', '#F2C14E', '#4E8040', '#D98C8C'][(cx / 20 + i) % 4]}"/>`).join('')}</g>`).join('')}`;
    case 'cana':
      return `<path d="M0 250 H400 V300 H0Z" fill="#6B3A22"/>
        ${Array.from({ length: 22 }, (_, i) => {
          const x = 10 + i * 18;
          return `<path d="M${x} 250 Q${x + 4} 170 ${x + (i % 2 ? 14 : -10)} 110" stroke="#4E8040" stroke-width="5" fill="none"/>`;
        }).join('')}`;
    case 'igreja':
      return `<rect y="250" width="400" height="50" fill="#8C7B6A"/>
        <g transform="translate(130 70)">
          <rect x="0" y="60" width="140" height="120" fill="#F6EFE3" stroke="#3B2418" stroke-width="2"/>
          <rect x="10" y="0" width="34" height="70" fill="#F6EFE3" stroke="#3B2418" stroke-width="2"/>
          <rect x="96" y="0" width="34" height="70" fill="#F6EFE3" stroke="#3B2418" stroke-width="2"/>
          <path d="M10 0 L27 -24 L44 0Z M96 0 L113 -24 L130 0Z" fill="#B5532D"/>
          <path d="M52 180 V130 Q70 108 88 130 V180Z" fill="#2B4C8C"/>
          <circle cx="70" cy="90" r="12" fill="#D4A73A"/></g>`;
  }
}

export function ilustracao(cena: Cena, rotulo?: string): string {
  const [a, b] = ceus[cena];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">
    <defs><linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
    <rect width="400" height="300" fill="url(#c)"/>${corpo(cena)}
    ${rotulo ? `<text x="16" y="290" font-family="Georgia,serif" font-size="14" fill="#F6EFE3" opacity=".85">${rotulo}</text>` : ''}
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
