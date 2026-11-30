import { Line, LineChart, Tooltip, XAxis, YAxis } from 'recharts';

import { formatUsd } from '@/lib/utils';

export function Chart({
  points,
}: {
  points: {
    date: string;
    totalValue: number | null;
    costBasis: string | null;
    quoteTimestamps: {
      gold?: number | undefined;
      silver?: number | undefined;
    };
  }[];
}) {
  return (
    <LineChart title="Historical stack value" data={points} responsive width="100%" height={280}>
      <XAxis dataKey="date" />
      <YAxis width="auto" tickFormatter={(value) => `$${value}`} />
      <Line dataKey="totalValue" type="linear" />
      <Line dataKey={(point) => (point.costBasis === null ? null : Number(point.costBasis))} type="stepAfter" />
      <Tooltip
        filterNull={false}
        content={({ active, label }) => {
          if (!active) return null;

          const point = points.find(({ date }) => date === label);
          if (!point) return null;

          return (
            <div role="status" className="rounded border border-gray-300 bg-white p-2 text-sm">
              <p className="font-semibold">{point.date}</p>
              <p>Stack value: {point.totalValue === null ? 'Unavailable' : formatUsd(point.totalValue)}</p>
              <p>Cost basis: {point.costBasis === null ? 'Unavailable' : formatUsd(point.costBasis)}</p>
              {(['gold', 'silver'] as const).map((metal) => {
                const timestamp = point.quoteTimestamps[metal];
                if (timestamp === undefined) return null;

                return (
                  <p key={metal}>
                    <span className="capitalize">{metal}</span> quote:{' '}
                    {new Date(timestamp * 1000).toISOString().slice(0, 10)}
                  </p>
                );
              })}
            </div>
          );
        }}
      />
    </LineChart>
  );
}
