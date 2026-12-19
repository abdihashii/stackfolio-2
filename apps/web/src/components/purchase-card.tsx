import { useEffect, useRef, useState } from 'react';
import { Controller } from 'react-hook-form';

import type { useBuyForm } from '@/hooks/use-purchase-item';
import type { BuyFormValues } from '@/types/form.schema';
import type { ItemType } from '@/types/inventory.types';

import { Button } from './ui/button';
import { Combobox } from './ui/combobox';
import { DatePicker } from './ui/date-picker';
import { FormField } from './ui/form-field';
import { H2 } from './ui/h2';
import { AddIcon, GoldIcon, RetryIcon, SilverIcon, SpinnerIcon } from './ui/icons';
import { InlineNotice } from './ui/inline-notice';
import { Input } from './ui/input';

type PurchaseCardProps = {
  form: ReturnType<typeof useBuyForm>;
  itemTypes?: ItemType[];
  catalogFailed?: boolean;
  retryCatalog: () => Promise<{ isSuccess: boolean }>;
  needsRefresh?: boolean;
  disabled?: boolean;
  saving?: boolean;
  failure?: 'unknown' | 'rejected';
  confirmation?: string;
  clearConfirmation: () => void;
  onSubmit: (data: BuyFormValues) => void;
};

export function PurchaseCard({
  form,
  itemTypes,
  catalogFailed,
  retryCatalog,
  needsRefresh,
  disabled,
  saving,
  failure,
  confirmation,
  clearConfirmation,
  onSubmit,
}: PurchaseCardProps) {
  const {
    register,
    control,
    handleSubmit,
    setFocus,
    formState: { errors },
  } = form;
  const [retrying, setRetrying] = useState(false);
  const focusAfterRetry = useRef(false);

  const unavailable = !itemTypes?.length;
  const blocked = unavailable || disabled || needsRefresh;
  const unknown = failure === 'unknown';
  const groups = (['gold', 'silver'] as const)
    .map((metal) => ({
      label: metal === 'gold' ? 'Gold' : 'Silver',
      icon: metal === 'gold' ? <GoldIcon /> : <SilverIcon />,
      items: (itemTypes ?? [])
        .filter((type) => type.metal === metal)
        .map(({ id, name }) => ({
          value: id,
          label: name,
          menuLabel: name.replace(', ', ' · '),
        })),
    }))
    .filter((group) => group.items.length);

  useEffect(() => {
    if (focusAfterRetry.current && itemTypes) {
      focusAfterRetry.current = false;
      if (itemTypes.length) setFocus('item_type_id');
    }
  }, [itemTypes, setFocus]);

  const submit = handleSubmit((data) => {
    if (saving || blocked) return;
    if (!itemTypes?.some((type) => type.id === data.item_type_id)) {
      form.setError('item_type_id', { message: 'Select an item type.' }, { shouldFocus: true });
      return;
    }
    return onSubmit(data);
  });
  function edited() {
    if (confirmation) clearConfirmation();
  }

  return (
    <form
      noValidate
      aria-label="Add to your stack"
      onSubmit={(event) => {
        event.preventDefault();
        if (!unknown && !blocked && !saving) void submit(event);
      }}
      className="flex w-full max-w-92 flex-col gap-6 rounded-xl border border-border bg-surface p-7 text-foreground"
    >
      <div className="space-y-2">
        <H2>Add to your stack</H2>
        <p className="text-sm/5 text-muted-foreground">Record a purchase from the item catalog.</p>
      </div>
      {confirmation && <InlineNotice variant="success" title="Purchase added" description={confirmation} />}
      {failure === 'rejected' && (
        <InlineNotice variant="error" title="Purchase not saved" description="Your entries are kept. Try again." />
      )}
      {unknown && (
        <InlineNotice
          variant="warning"
          title="Check before retrying"
          description={
            needsRefresh
              ? 'We couldn’t confirm whether this purchase saved. Wait for your inventory to refresh or retry loading it before checking your stack.'
              : 'We couldn’t confirm whether this purchase saved. Check your stack before adding it again.'
          }
        />
      )}
      {unavailable &&
        (catalogFailed || retrying ? (
          <InlineNotice
            variant="error"
            title="Couldn’t load item types"
            description="Your entries are kept. Reload the catalog to continue."
            action={
              <button
                type="button"
                aria-disabled={retrying}
                aria-busy={retrying}
                onBlur={() => {
                  focusAfterRetry.current = false;
                }}
                onClick={async (event) => {
                  if (retrying) return;
                  focusAfterRetry.current = document.activeElement === event.currentTarget;
                  setRetrying(true);
                  try {
                    const result = await retryCatalog();
                    if (!result.isSuccess) focusAfterRetry.current = false;
                  } finally {
                    setRetrying(false);
                  }
                }}
                className="flex h-11 w-fit cursor-pointer items-center gap-1.5 px-2 text-sm text-foreground underline focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:outline-hidden"
              >
                <RetryIcon />
                {retrying ? 'Retrying' : 'Retry catalog'}
              </button>
            }
          />
        ) : itemTypes ? (
          <InlineNotice
            variant="neutral"
            title="No item types available"
            description="There’s nothing to select yet. Check again later."
          />
        ) : (
          <span role="status" className="sr-only">
            Loading item types
          </span>
        ))}
      <div className="flex flex-col gap-4">
        <FormField label="Item type" reserveErrorSpace={false} error={errors.item_type_id?.message}>
          {(props) => (
            <Controller
              control={control}
              name="item_type_id"
              render={({ field }) => (
                <Combobox
                  {...props}
                  items={groups}
                  value={field.value || null}
                  ref={field.ref}
                  onBlur={field.onBlur}
                  placeholder={
                    catalogFailed || retrying
                      ? 'Item types unavailable'
                      : !itemTypes
                        ? 'Loading item types'
                        : unavailable
                          ? 'No item types available'
                          : undefined
                  }
                  disabled={saving || unavailable}
                  onValueChange={(value) => {
                    field.onChange(value ?? '');
                    edited();
                  }}
                />
              )}
            />
          )}
        </FormField>
        <FormField label="Quantity" reserveErrorSpace={false} error={errors.quantity?.message}>
          {(props) => (
            <Input
              {...props}
              type="number"
              inputMode="numeric"
              disabled={saving}
              {...register('quantity', { valueAsNumber: true, onChange: edited })}
            />
          )}
        </FormField>
        <FormField
          label="Total paid (USD, optional)"
          help="Enter the whole purchase total, including premiums, tax, and shipping."
          reserveErrorSpace={false}
          error={errors.total_paid?.message}
        >
          {(props) => (
            <Input {...props} inputMode="decimal" disabled={saving} {...register('total_paid', { onChange: edited })} />
          )}
        </FormField>
        <FormField
          label="Acquisition date (optional)"
          help="Leave blank to use today's date in UTC."
          reserveErrorSpace={false}
          error={errors.acquisition_date?.message}
        >
          {(props) => (
            <Controller
              control={control}
              name="acquisition_date"
              render={({ field }) => (
                <DatePicker
                  {...props}
                  value={field.value}
                  ref={field.ref}
                  disabled={saving}
                  onBlur={field.onBlur}
                  onValueChange={(value) => {
                    field.onChange(value);
                    edited();
                  }}
                />
              )}
            />
          )}
        </FormField>
      </div>
      <span className="sr-only" role="status">
        {saving ? 'Adding purchase.' : ''}
      </span>
      <Button
        type={unknown ? 'button' : 'submit'}
        variant={unknown ? 'secondary' : 'primary'}
        disabled={blocked && !saving}
        aria-disabled={saving || blocked}
        aria-busy={saving}
        onClick={unknown ? () => void submit() : undefined}
        icon={saving ? <SpinnerIcon /> : failure ? <RetryIcon /> : <AddIcon />}
      >
        {saving ? 'Adding' : unknown ? 'I’ve checked, retry purchase' : failure ? 'Retry' : 'Add item'}
      </Button>
    </form>
  );
}
