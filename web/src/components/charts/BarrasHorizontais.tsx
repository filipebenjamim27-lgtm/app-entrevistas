import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Serie } from '@/dados/indicadores';
import { EIXO, GRADE, SERIES, TEXTO } from './paleta';
import { TooltipGrafico } from './TooltipGrafico';
import { TabelaDados } from './TabelaDados';

/** Uma série → uma cor, sem legenda; rótulo de valor no fim de cada barra. */
export function BarrasHorizontais({ dados, cor = SERIES[0], nomeValor = 'Total', nomeCategoria = 'Categoria', unidade, fmt }: { dados: Serie[]; cor?: string; nomeValor?: string; nomeCategoria?: string; unidade?: string; fmt?: (v: number) => string }) {
  const altura = Math.max(160, dados.length * 38 + 30);
  return (
    <>
      <div style={{ width: '100%', height: altura }}>
        <ResponsiveContainer>
          <BarChart data={dados} layout="vertical" margin={{ top: 4, right: 36, left: 4, bottom: 4 }} barCategoryGap={8}>
            <CartesianGrid horizontal={false} stroke={GRADE} />
            <XAxis type="number" allowDecimals={!!fmt} tick={{ fill: EIXO, fontSize: 12 }} axisLine={false} tickLine={false} />
            <YAxis type="category" dataKey="rotulo" width={170} tick={{ fill: TEXTO, fontSize: 12.5 }} axisLine={false} tickLine={false} />
            <Tooltip cursor={{ fill: 'rgba(224,138,30,.08)' }} content={<TooltipGrafico unidade={unidade} />} />
            <Bar dataKey="valor" name={nomeValor} fill={cor} radius={[0, 4, 4, 0]} maxBarSize={22} isAnimationActive={false}>
              <LabelList dataKey="valor" position="right" formatter={fmt ? (v: unknown) => fmt(Number(v)) : undefined} style={{ fill: TEXTO, fontSize: 12, fontWeight: 600 }} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <TabelaDados colunas={[nomeCategoria, nomeValor]} linhas={dados.map((d) => [d.rotulo, fmt ? fmt(d.valor) : d.valor])} />
    </>
  );
}
