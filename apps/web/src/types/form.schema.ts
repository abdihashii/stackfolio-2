import * as z from 'zod';

import { isReceiptAmount, itemCategories, metals, weightUnits } from './inventory.types';

export const schema = z.object({
  metal: z.enum(metals),
  weight_unit: z.enum(weightUnits),
  weight: z.number().positive(),
  purity: z.number().positive().max(1),
  quantity: z.number().int().positive().max(2147483647),
  item_type: z.enum(itemCategories).nullable(),
  acquisition_date: z.iso.date().nullable(),
});
export type FormValues = z.infer<typeof schema>;

export const earliestAcquisitionDate = '1900-01-01';
export const acquisitionDateSchema = z.iso
  .date()
  .nullable()
  .refine((date) => date === null || date >= earliestAcquisitionDate, {
    error: 'Acquisition date must be January 1, 1900 or later.',
  })
  .refine((date) => date === null || date <= new Date().toISOString().slice(0, 10), {
    error: 'Acquisition date cannot be in the future.',
  });
export type AcquisitionDate = z.infer<typeof acquisitionDateSchema>;

export const acquisitionDateTextSchema = z
  .string()
  .transform((text, ctx) => {
    if (text === '') return null;
    const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
    const iso = match && `${match[3]}-${match[1]}-${match[2]}`;
    if (!z.iso.date().safeParse(iso).success) {
      ctx.addIssue({ code: 'custom', message: 'Enter a valid date in MM/DD/YYYY format.' });
      return z.NEVER;
    }
    return iso;
  })
  .pipe(acquisitionDateSchema);

export const buySchema = z.object({
  item_type_id: z.uuid('Select an item type.'),
  quantity: z
    .number('Enter a quantity.')
    .int('Enter a whole number.')
    .min(1, 'Enter at least 1.')
    .max(2147483647, 'Enter at most 2,147,483,647.'),
  acquisition_date: acquisitionDateTextSchema,
  total_paid: z
    .string()
    .trim()
    .refine((raw) => raw === '' || isReceiptAmount(raw), {
      message: 'Enter a nonnegative USD amount with at most two decimal places.',
    })
    .transform((raw) => (raw === '' ? undefined : raw)),
});
export type BuyFormInput = z.input<typeof buySchema>;
export type BuyFormValues = z.infer<typeof buySchema>;
