import { useEffect, useRef, useState } from 'react';
import {
  CartesianGrid,
  type DotItemDotProps,
  Line,
  LineChart,
  Text,
  Tooltip,
  usePlotArea,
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

const fullDate = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });
const quoteDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

function PlotBounds({ ref }: { ref: React.Ref<SVGRectElement> }) {
  const plot = usePlotArea();
  return plot && <rect ref={ref} {...plot} fill="none" />;
}

function HistoryLines({ points }: Pick<HistoryResponse, 'points'>) {
  'use memo';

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
    <>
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
    </>
  );
}

export function Chart({ points }: Pick<HistoryResponse, 'points'>) {
  'use memo';

  const bounds = useRef<SVGRectElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const [index, inspect] = useState<number | null>(null);
  const [cardOnLeft, setCardOnLeft] = useState(false);
  const point = index === null ? undefined : points[index];
  const open = !!point;

  function dismiss() {
    setCardOnLeft(false);
    inspect(null);
  }

  function positionCard(x: number) {
    const chart = surface.current?.getBoundingClientRect();
    if (chart) setCardOnLeft(x >= chart.left + chart.width / 2);
  }

  function selectByKeyboard(requested: number) {
    const next = Math.max(0, Math.min(points.length - 1, requested));
    const plot = bounds.current?.getBoundingClientRect();
    if (plot) {
      // The Y axis offsets the plot, and a single date sits at its center.
      const fraction = points.length === 1 ? 0.5 : next / (points.length - 1);
      positionCard(plot.left + fraction * plot.width);
    }
    inspect(next);
  }

  function select(event: React.PointerEvent<HTMLDivElement>) {
    const plot = bounds.current?.getBoundingClientRect();
    const { clientX, clientY } = event;
    if (!plot?.width || clientX < plot.left || clientX > plot.right || clientY < plot.top || clientY > plot.bottom) {
      if (event.type === 'pointerup') dismiss();
      return;
    }
    positionCard(clientX);
    inspect(Math.round(((clientX - plot.left) / plot.width) * (points.length - 1)));
  }

  useEffect(() => {
    if (!open) return;
    function outside(event: MouseEvent) {
      if (!surface.current?.contains(event.target as Node)) dismiss();
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') dismiss();
    }
    document.addEventListener('click', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('click', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  return (
    <div className="space-y-4">
      <div
        ref={surface}
        className="@container relative"
        onPointerUp={select}
        onPointerLeave={(event) => {
          if (event.pointerType !== 'touch') dismiss();
        }}
      >
        <div
          role="application"
          aria-label="Historical stack value. Use left and right arrows to inspect dates. Escape closes details."
          tabIndex={0}
          className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
          onPointerMove={(event) => {
            if (event.pointerType !== 'touch') select(event);
          }}
          onMouseDown={(event) => event.preventDefault()}
          onFocus={() => selectByKeyboard(index ?? 0)}
          onKeyDown={(event) => {
            if (event.key === 'Tab') dismiss();
            if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
            event.preventDefault();
            selectByKeyboard((index ?? -1) + (event.key === 'ArrowRight' ? 1 : -1));
          }}
        >
          {/* Keep the SVG layers out of the tab order. The parent handles inspection. */}
          <div inert>
            <LineChart
              accessibilityLayer={false}
              title="Historical stack value"
              data={points}
              responsive
              width="100%"
              height={212}
              margin={{ top: 20, right: 10, bottom: 0, left: 0 }}
            >
              <HistoryLines points={points} />
              <PlotBounds ref={bounds} />
              <Tooltip
                active={open}
                defaultIndex={index ?? undefined}
                filterNull={false}
                isAnimationActive={false}
                content={() => null}
                cursor={{ stroke: costColor, strokeDasharray: '3 3' }}
              />
            </LineChart>
          </div>
        </div>
        <div
          role="status"
          aria-atomic="true"
          className={`top-0 z-10 w-59 max-w-full @min-[520px]:absolute ${cardOnLeft ? 'left-0' : 'right-0'}`}
        >
          {point && (
            <div className="space-y-1.75 rounded-md border border-border bg-surface p-3.5 text-sm leading-4.5 text-muted-foreground shadow-sm">
              <p className="text-[13px] leading-4 font-semibold text-foreground">
                {fullDate.format(new Date(point.date))} UTC
              </p>
              <p className="flex flex-wrap justify-between gap-x-2">
                Stack value{' '}
                <span className="font-semibold text-foreground">
                  {point.totalValue === null ? 'Unavailable' : formatUsd(point.totalValue)}
                </span>
              </p>
              <p className="flex flex-wrap justify-between gap-x-2">
                Cost basis{' '}
                <span className="font-medium text-foreground">
                  {point.costBasis === null ? 'Unavailable' : formatUsd(point.costBasis)}
                </span>
              </p>
              {point.costBasis === null && (
                <p className="text-xs leading-4.25">
                  At least one purchase you held on this date is missing its total paid.
                </p>
              )}
              <div className="border-t border-border pt-1.75 text-xs leading-4.25 empty:hidden">
                {(['gold', 'silver'] as const).map((metal) => {
                  const timestamp = point.quoteTimestamps[metal];
                  if (timestamp === undefined) return null;
                  const date = new Date(timestamp * 1000);
                  const formatter =
                    date.getUTCFullYear() === new Date(point.date).getUTCFullYear() ? quoteDate : fullDate;
                  return (
                    <p key={metal}>
                      {metal === 'gold' ? 'Gold' : 'Silver'} quote · {formatter.format(date)}
                    </p>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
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
