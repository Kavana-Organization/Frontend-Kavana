'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export default function KaprodiAngkatanChart({ data }) {
  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ left: 8, right: 8, top: 10, bottom: 0 }}>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="name"
            tickLine={false}
            axisLine={false}
            tick={{ fill: 'hsl(var(--ctp-subtext0))', fontSize: 12 }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fill: 'hsl(var(--ctp-subtext0))', fontSize: 12 }}
          />
          <Tooltip />
          <Bar
            dataKey="v"
            name="Mahasiswa"
            fill="hsl(var(--ctp-sapphire)/0.75)"
            radius={[6, 6, 2, 2]}
            maxBarSize={96}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
