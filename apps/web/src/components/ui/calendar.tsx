import { DayPicker } from '@daypicker/react';
import { useEffect, useRef, useState } from 'react';

import { type AcquisitionDate, earliestAcquisitionDate } from '@/types/form.schema';

type CalendarProps = {
  value: AcquisitionDate;
  onValueChange: (date: AcquisitionDate) => void;
};

const fullDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'full', timeZone: 'UTC' });
const start = new Date(earliestAcquisitionDate);
const months = Array.from({ length: 12 }, (_, i) =>
  new Date(Date.UTC(2000, i)).toLocaleString('en-US', { month: 'long', timeZone: 'UTC' }),
);
const control =
  'inline-flex items-center justify-center gap-1 rounded cursor-pointer hover:bg-interactive-hover active:bg-interactive-pressed focus-visible:outline-foreground focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-default disabled:opacity-35 disabled:hover:bg-transparent';
const choice = control + ' aria-pressed:bg-foreground aria-pressed:text-surface aria-pressed:hover:bg-primary-hover';

function Chevron({ direction }: { direction: 'left' | 'right' | 'down' }) {
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      className={{ left: 'rotate-90', right: '-rotate-90', down: 'text-muted-foreground' }[direction]}
    >
      <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function Calendar({ value, onValueChange }: CalendarProps) {
  const [today, setToday] = useState(() => new Date());
  useEffect(() => {
    const midnight = new Date(today).setUTCHours(24, 0, 0, 0);
    const timer = setTimeout(() => setToday(new Date()), midnight - Date.now());
    return () => clearTimeout(timer);
  }, [today]);

  const selected = value ? new Date(value) : undefined;
  const [previousValue, setPreviousValue] = useState(value);
  const [month, setMonth] = useState(selected ?? today);
  const [view, setView] = useState<'day' | 'month' | 'year'>('day');
  const [page, setPage] = useState(0);
  const calendar = useRef<HTMLDivElement>(null);
  const year = month.getUTCFullYear();
  const index = month.getUTCMonth();
  const lastYear = today.getUTCFullYear();
  const firstYear = lastYear - page * 12 - 11;
  const years = view === 'year';
  const days = view === 'day';

  if (value !== previousValue) {
    setPreviousValue(value);
    if (selected) {
      setMonth(selected);
      setPage(Math.floor((lastYear - selected.getUTCFullYear()) / 12));
    }
  }

  function show(next: typeof view) {
    setPage(Math.floor((lastYear - year) / 12));
    setView(next);
    requestAnimationFrame(() =>
      calendar.current
        ?.querySelector<HTMLButtonElement>(next === 'day' ? '[aria-live] button' : '[aria-pressed="true"]:enabled')
        ?.focus(),
    );
  }

  function inYear(target: number) {
    const m = target === lastYear ? Math.min(index, today.getUTCMonth()) : index;
    return new Date(Date.UTC(target, m));
  }

  function move(step: number, button: HTMLButtonElement) {
    if (years) setPage(page - step);
    else if (days) setMonth(new Date(Date.UTC(year, index + step)));
    else setMonth(inYear(year + step));

    requestAnimationFrame(() => {
      if (button.disabled && (document.activeElement === button || document.activeElement === document.body)) {
        button.parentElement?.querySelector<HTMLButtonElement>(':scope > button:enabled')?.focus();
      }
    });
  }

  const previous = years ? firstYear > start.getUTCFullYear() : year > start.getUTCFullYear() || (days && index > 0);
  const next = years ? page > 0 : year < lastYear || (days && index < today.getUTCMonth());
  const unit = years ? '12 years' : days ? 'month' : 'year';

  return (
    <div
      ref={calendar}
      role="group"
      aria-label="Acquisition date"
      className="w-[336px] max-w-full rounded-lg border border-border bg-surface p-3 text-[13px] text-foreground shadow-popover"
    >
      <div className="flex items-center justify-between px-1">
        <button
          type="button"
          aria-label={`Previous ${unit}`}
          className={control + ' size-8'}
          disabled={!previous}
          onClick={(event) => move(-1, event.currentTarget)}
        >
          <Chevron direction="left" />
        </button>
        <div aria-live="polite" className="flex items-center gap-1 text-sm font-semibold">
          {days && (
            <button type="button" className={control + ' h-8 px-1'} onClick={() => show('month')}>
              {months[index]}
              <Chevron direction="down" />
            </button>
          )}
          {years ? (
            <span>
              {firstYear}–{firstYear + 11}
            </span>
          ) : (
            <button type="button" className={control + ' h-8 px-1'} onClick={() => show('year')}>
              {year}
              <Chevron direction="down" />
            </button>
          )}
        </div>
        <button
          type="button"
          aria-label={`Next ${unit}`}
          className={control + ' size-8'}
          disabled={!next}
          onClick={(event) => move(1, event.currentTarget)}
        >
          <Chevron direction="right" />
        </button>
      </div>
      {days ? (
        <DayPicker
          mode="single"
          required
          timeZone="UTC"
          weekStartsOn={1}
          labels={{
            labelDayButton: (date, modifiers) =>
              [modifiers.today && 'Today', fullDate.format(date), modifiers.selected && 'selected']
                .filter(Boolean)
                .join(', '),
          }}
          hideNavigation
          month={month}
          onMonthChange={setMonth}
          selected={selected}
          today={today}
          startMonth={start}
          endMonth={today}
          disabled={{ before: start, after: today }}
          onSelect={(date) => onValueChange(date.toISOString().slice(0, 10))}
          classNames={{
            month_caption: 'sr-only',
            month_grid: 'w-full table-fixed text-center',
            weekday: 'h-8 text-xs font-normal text-muted-foreground',
            day: 'h-11',
            day_button: control + ' size-8 max-w-full',
            today: '[&_button]:border [&_button]:border-foreground',
            selected: '[&_button]:bg-foreground [&_button]:text-surface [&_button:hover]:bg-primary-hover',
          }}
        />
      ) : (
        <div
          key={view}
          role="group"
          aria-label={years ? 'Choose year' : 'Choose month'}
          className="my-3 grid grid-cols-3 gap-x-2 gap-y-4"
        >
          {months.map((name, i) => {
            const y = years ? firstYear + i : year;
            const date = years ? inYear(y) : new Date(Date.UTC(year, i));
            const active = years ? y === year : i === index;
            return (
              <button
                key={i}
                type="button"
                aria-pressed={active}
                disabled={date < start || date > today}
                className={choice + ' h-10'}
                onClick={() => {
                  setMonth(date);
                  show(years ? 'month' : 'day');
                }}
                onKeyDown={(event) => {
                  const offsets: Record<string, number> = { ArrowUp: -3, ArrowDown: 3, ArrowLeft: -1, ArrowRight: 1 };
                  if (!(event.key in offsets)) return;
                  event.preventDefault();
                  const buttons = event.currentTarget.parentElement!.querySelectorAll('button');
                  buttons[i + offsets[event.key]]?.focus();
                }}
              >
                {years ? (
                  y
                ) : (
                  <>
                    <span aria-hidden="true">{name.slice(0, 3)}</span>
                    <span className="sr-only">{name}</span>
                  </>
                )}
              </button>
            );
          })}
        </div>
      )}
      <div className="mt-2 flex justify-between border-t border-border pt-2">
        {days ? (
          <>
            <button type="button" className={control + ' h-8 px-2'} onClick={() => onValueChange(null)}>
              <span aria-hidden="true">×</span> Clear
            </button>
            <button
              type="button"
              className={control + ' h-8 px-2'}
              onClick={() => {
                const now = new Date();
                setMonth(now);
                onValueChange(now.toISOString().slice(0, 10));
              }}
            >
              Today
            </button>
          </>
        ) : (
          <button type="button" className={control + ' h-8 px-2'} onClick={() => show('day')}>
            <span aria-hidden="true">←</span> Back to calendar
          </button>
        )}
      </div>
    </div>
  );
}
