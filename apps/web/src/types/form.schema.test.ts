import { expect, test } from 'bun:test';

import { buySchema } from './form.schema';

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
  const date = buySchema.shape.acquisition_date;
  const now = new Date();
  for (const value of [null, '1900-01-01', '2000-02-29', now.toISOString().slice(0, 10)]) {
    expect(date.parse(value)).toBe(value);
  }
  now.setUTCDate(now.getUTCDate() + 1);
  for (const value of ['', '1899-12-31', '1900-02-29', now.toISOString().slice(0, 10)]) {
    expect(date.safeParse(value).success).toBe(false);
  }
});
