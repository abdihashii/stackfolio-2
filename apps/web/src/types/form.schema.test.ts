import { expect, test } from 'bun:test';

import { acquisitionDateSchema, buySchema } from './form.schema';

test('the buy form omits blank amounts and preserves entered decimal text', () => {
  const amount = buySchema.shape.total_paid;
  expect(amount.parse('')).toBeUndefined();
  expect(amount.parse('   ')).toBeUndefined();
  expect(amount.parse('0')).toBe('0');
  expect(amount.parse(' 100.25 ')).toBe('100.25');
  expect(amount.parse('100000000000000.01')).toBe('100000000000000.01');
});

test.each(['-1', '12.345', '0x10', '1e-7'])('the buy form rejects %s', (raw) => {
  expect(buySchema.shape.total_paid.safeParse(raw).success).toBe(false);
});

test('purchase dates allow blank or a real date from 1900 through today UTC', () => {
  const date = acquisitionDateSchema;
  const now = new Date();
  for (const value of [null, '1900-01-01', '2000-02-29', now.toISOString().slice(0, 10)]) {
    expect(date.parse(value)).toBe(value);
  }
  now.setUTCDate(now.getUTCDate() + 1);
  for (const value of ['', '1899-12-31', '1900-02-29', now.toISOString().slice(0, 10)]) {
    expect(date.safeParse(value).success).toBe(false);
  }
});

test('US acquisition dates submit only complete, valid ISO dates or an intentional blank', () => {
  expect(buySchema.shape.acquisition_date.parse('')).toBeNull();
  expect(buySchema.shape.acquisition_date.parse('01/01/1900')).toBe('1900-01-01');
  expect(buySchema.shape.acquisition_date.parse('02/29/2000')).toBe('2000-02-29');
  for (const value of [' ', '02/29/', '2/9/2000', '02/29/1900', '12/31/1899', '01/01/2999', '2000-02-29']) {
    expect(buySchema.shape.acquisition_date.safeParse(value).success).toBe(false);
  }
});
