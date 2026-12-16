import { numero } from '@/utils/format';

interface Item { name?: string | number; value?: number | string; color?: string; dataKey?: string | number }
interface Props { active?: boolean; payload?: Item[]; label?: string | number; unidade?: string }

export function TooltipGrafico({ active, payload, label, unidade = '' }: Props) {
  if (!active || !payload?.length) return null;
  return (
    <div className="tooltip-grafico">
      <strong>{label}</strong>
      {payload.map((p) => (
        <div key={String(p.dataKey)} className="linha" style={{ gap: 6 }}>
          {payload.length > 1 && <span className="legenda__cor" style={{ background: p.color }} />}
          {payload.length > 1 && <span className="muted">{p.name}:</span>}
          <span style={{ fontWeight: 600 }}>{numero(Number(p.value))}{unidade}</span>
        </div>
      ))}
    </div>
  );
}
