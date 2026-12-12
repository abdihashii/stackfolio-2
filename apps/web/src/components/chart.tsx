import {
  CartesianGrid,
  type DotItemDotProps,
  Line,
  LineChart,
  Text,
  Tooltip,
  XAxis,
  type XAxisTickContentProps,
  YAxis,
} from 'recharts';

import type { HistoryResponse } from '@/types/inventory.types';

import { formatUsd } from '@/lib/utils';

const stackColor = 'var(--color-foreground)';
const costColor = 'var(--color-muted-foreground)';
const tick = { fill: costColor, fontSize: 13, fontFamily: 'Arial, sans-serif' };
const compactUsd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumSignificantDigits: 3,
});

function dateTick({ payload, y, index, visibleTicksCount, tickFormatter }: XAxisTickContentProps) {
  let anchor: 'start' | 'middle' | 'end' = 'middle';
  if (visibleTicksCount > 1 && index === 0) anchor = 'start';
  else if (index > 0 && index === visibleTicksCount - 1) anchor = 'end';

  return (
    <Text {...tick} x={payload.coordinate} y={y} verticalAnchor="start" textAnchor={anchor}>
      {tickFormatter?.(payload.value, index)}
    </Text>
  );
}

function isolatedDot({ points, index, cx, cy, stroke }: DotItemDotProps) {
  if (cy == null || points[index - 1]?.y != null || points[index + 1]?.y != null) return null;
  return <circle className="recharts-line-dot" cx={cx} cy={cy} r={3} fill={stroke} />;
}

export function Chart({ points }: Pick<HistoryResponse, 'points'>) {
  const dates =
    points.length <= 5
      ? points.map((point) => point.date)
      : [0, 1, 2, 3, 4].map((i) => points[Math.round((i * (points.length - 1)) / 4)].date);
  const dateFormat = new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    month: 'short',
    ...(points.length > 365 ? { year: 'numeric' } : { day: 'numeric' }),
  });

  return (
    <div className="space-y-4">
      <LineChart
        title="Historical stack value"
        data={points}
        responsive
        width="100%"
        height={212}
        margin={{ top: 20, right: 10, bottom: 0, left: 0 }}
      >
        <CartesianGrid vertical={false} stroke="var(--color-border)" />
        <XAxis
          dataKey="date"
          ticks={dates}
          interval="preserveStartEnd"
          minTickGap={32}
          tickFormatter={(date) => dateFormat.format(new Date(date))}
          height={36}
          tickMargin={14}
          tick={dateTick}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          width="auto"
          tickCount={4}
          tick={tick}
          tickMargin={22}
          axisLine={false}
          tickLine={false}
          tickFormatter={(value) => compactUsd.format(value).replace('K', 'k')}
        />
        <Line
          dataKey="totalValue"
          type="linear"
          stroke={stackColor}
          strokeWidth={2.5}
          dot={isolatedDot}
          connectNulls={false}
          isAnimationActive={false}
        />
        <Line
          dataKey={(point) => (point.costBasis === null ? null : Number(point.costBasis))}
          type="stepAfter"
          stroke={costColor}
          strokeWidth={2}
          strokeDasharray="2 4"
          dot={isolatedDot}
          connectNulls={false}
          isAnimationActive={false}
        />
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
      <ul aria-label="Chart legend" className="flex flex-wrap gap-x-6 gap-y-2 text-[13px] leading-4 text-foreground">
        <li className="flex items-center gap-2">
          <svg aria-hidden="true" width="24" height="10">
            <path d="M1 5H23" stroke={stackColor} strokeWidth="2.5" />
          </svg>
          Stack Value
        </li>
        <li className="flex items-center gap-2">
          <svg aria-hidden="true" width="24" height="10">
            <path d="M1 5H23" stroke={costColor} strokeWidth="2" strokeDasharray="2 3" />
          </svg>
          Cost basis
        </li>
      </ul>
    </div>
  );
}
