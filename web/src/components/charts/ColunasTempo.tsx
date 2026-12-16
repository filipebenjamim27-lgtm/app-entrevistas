import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Serie } from '@/dados/indicadores';
import { EIXO, GRADE, SERIES } from './paleta';
import { TooltipGrafico } from './TooltipGrafico';
import { TabelaDados } from './TabelaDados';

export function ColunasTempo({ dados, cor = SERIES[1], nomeValor = 'Total', nomeCategoria = 'Período', altura = 240 }: { dados: Serie[]; cor?: string; nomeValor?: string; nomeCategoria?: string; altura?: number }) {
  return (
    <>
      <div style={{ width: '100%', height: altura }}>
        <ResponsiveContainer>
          <BarChart data={dados} margin={{ top: 8, right: 8, left: -18, bottom: 0 }} barCategoryGap="22%">
            <CartesianGrid vertical={false} stroke={GRADE} />
            <XAxis dataKey="rotulo" tick={{ fill: EIXO, fontSize: 11.5 }} axisLine={{ stroke: GRADE }} tickLine={false} interval={0} />
            <YAxis allowDecimals={false} tick={{ fill: EIXO, fontSize: 12 }} axisLine={false} tickLine={false} />
            <Tooltip cursor={{ fill: 'rgba(20,120,160,.07)' }} content={<TooltipGrafico />} />
            <Bar dataKey="valor" name={nomeValor} fill={cor} radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <TabelaDados colunas={[nomeCategoria, nomeValor]} linhas={dados.map((d) => [d.rotulo, d.valor])} />
    </>
  );
}
