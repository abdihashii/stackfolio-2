import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient, type UseQueryResult } from '@tanstack/react-query';
import { useRef } from 'react';
import { useForm } from 'react-hook-form';

import type { BuyFormInput, BuyFormValues } from '@/types/form.schema';
import type { ItemType } from '@/types/inventory.types';

import { PurchaseRejected, recordBuy } from '@/lib/apis';
import { buySchema } from '@/types/form.schema';

export const useBuyForm = () =>
  useForm<BuyFormInput, undefined, BuyFormValues>({
    resolver: zodResolver(buySchema),
    mode: 'onTouched',
    defaultValues: { item_type_id: '', quantity: 1, total_paid: '', acquisition_date: '' },
  });

export const usePurchaseItem = (
  itemTypes: ItemType[] | undefined,
  setPage: (page: number) => void,
  inventory: Pick<UseQueryResult, 'isSuccess' | 'fetchStatus'>,
) => {
  const queryClient = useQueryClient();

  const form = useBuyForm();
  const submitting = useRef(false);

  async function refreshStack() {
    await queryClient.cancelQueries({ queryKey: ['history'] });
    const results = await Promise.allSettled(
      ['inventory', 'valuation', 'itemTransactions', 'history'].map((key) =>
        queryClient.invalidateQueries({ queryKey: [key] }, { throwOnError: true }),
      ),
    );
    return results.every((result) => result.status === 'fulfilled');
  }

  const mutation = useMutation({
    retry: false,
    mutationFn: async (data: BuyFormValues) => {
      const name = itemTypes?.find((item) => item.id === data.item_type_id)?.name;
      await recordBuy(data);
      form.reset();
      setPage(1);
      const refreshed = await refreshStack();
      return refreshed
        ? `${data.quantity} × ${name} added to your stack.`
        : 'Purchase saved, but your stack could not refresh. Reload the page.';
    },
    onError: async (error) => {
      // A lost response can hide a committed purchase. Refresh before offering retry.
      if (!(error instanceof PurchaseRejected)) await refreshStack();
    },
    onSettled: () => {
      submitting.current = false;
    },
  });

  const failure: 'rejected' | 'unknown' | undefined = mutation.isError
    ? mutation.error instanceof PurchaseRejected
      ? 'rejected'
      : 'unknown'
    : undefined;
  // A paused invalidation resolves before the inventory request runs.
  const needsRefresh = failure === 'unknown' && (!inventory.isSuccess || inventory.fetchStatus !== 'idle');

  function onSubmit(data: BuyFormValues) {
    if (submitting.current || needsRefresh) return;
    submitting.current = true;
    mutation.mutate(data);
  }

  return {
    form,
    onSubmit,
    saving: mutation.isPending,
    needsRefresh,
    failure,
    confirmation: mutation.data,
    clearConfirmation: mutation.reset,
  };
};
