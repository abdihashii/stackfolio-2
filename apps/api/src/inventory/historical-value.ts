import type { HistoricalSpotPrice } from '../spot-prices/spot-prices.service.js';
import type { Item } from './entities/item.entity.js';
import type { Transaction } from './entities/transaction.entity.js';

export function calculateHistoricalValue(
  transactions: Transaction[],
  date: string,
  prices: Partial<Record<'gold' | 'silver', number>>,
): number | null {
  let total = 0;
  const quantitiesByItem = new Map<string, { item: Item; quantity: number }>();
  const transactionTotalWeight: Record<'gold' | 'silver', number> = {
    gold: 0,
    silver: 0,
  };

  // Count how many of each item remain on this date. Adding buys and subtracting sales.
  for (const transaction of transactions) {
    const transactionType = transaction.type;
    const transactionQuantity = transaction.quantity;
    const transactionEffectiveDate = transaction.effective_date;
    const item = transaction.item;

    if (transactionEffectiveDate > date) continue;

    const quantity = quantitiesByItem.get(transaction.item.id)?.quantity ?? 0;
    quantitiesByItem.set(
      transaction.item.id,
      transactionType === 'buy'
        ? { item, quantity: quantity + transactionQuantity }
        : { item, quantity: quantity - transactionQuantity },
    );
  }

  // Calculate the remaining gold and silver weight in troy ounces.
  for (const { item, quantity } of quantitiesByItem.values()) {
    if (quantity === 0) continue;

    const { weight_unit: weightUnit, weight, metal } = item.item_type;

    const weightOzt = weightUnit === 'ozt' ? weight : weight / 31.1034768;
    const totalWeightOzt = quantity * weightOzt;

    transactionTotalWeight[metal] += totalWeightOzt;
  }

  // Calculate the total dollar value using the supplied prices.
  for (const metal of ['gold', 'silver'] as const) {
    const weight = transactionTotalWeight[metal];

    if (weight <= 0) continue;
    if (prices[metal] === undefined) return null;

    total += prices[metal] * weight;
  }

  return total;
}

export function calculateDailyStackValues(
  transactions: Transaction[],
  startDate: string,
  endDate: string,
  prices: HistoricalSpotPrice[],
): {
  date: string;
  totalValue: number | null;
  costBasis: string | null;
  quoteTimestamps: { gold?: number; silver?: number };
}[] {
  const currentDay = new Date(startDate);
  const endDay = new Date(endDate);

  // Read quotes from oldest to newest.
  const sortedQuotes = prices.toSorted((a, b) => a.ts - b.ts);
  let quoteIndex = 0;

  // Remember each metal's latest price and when it was quoted.
  const latestPrices: { gold?: number; silver?: number } = {};
  const quoteTimestamps: { gold?: number; silver?: number } = {};

  const dailyStackValues: {
    date: string;
    totalValue: number | null;
    costBasis: string | null;
    quoteTimestamps: { gold?: number; silver?: number };
  }[] = [];

  // Calculate each day, including the start and end dates.
  while (currentDay <= endDay) {
    const date = currentDay.toISOString().slice(0, 10);

    // Update prices using quotes on or before this day.
    while (quoteIndex < sortedQuotes.length) {
      const quoteDate = new Date(sortedQuotes[quoteIndex].ts * 1_000).toISOString().slice(0, 10);
      if (quoteDate > date) break;

      const quote = sortedQuotes[quoteIndex];

      if (quote.gold !== undefined) {
        latestPrices.gold = quote.gold;
        quoteTimestamps.gold = quote.ts;
      }

      if (quote.silver !== undefined) {
        latestPrices.silver = quote.silver;
        quoteTimestamps.silver = quote.ts;
      }

      quoteIndex++;
    }

    const totalValue = calculateHistoricalValue(transactions, date, latestPrices);
    const costBasis = transactions
      // Keep purchases made on or before this date.
      .filter((transaction) => transaction.type === 'buy' && transaction.effective_date <= date)
      // Convert each remaining purchase cost to cents, preserving unknown costs as null.
      .map((buy) => {
        const sales = transactions.filter(
          (sale) => sale.type === 'sell' && sale.buy?.id === buy.id && sale.effective_date <= date,
        );

        const remainingQuantity = sales.reduce((quantity, sale) => quantity - sale.quantity, buy.quantity);
        if (remainingQuantity <= 0) return 0n;

        if (buy.total_paid == null) return null;

        const [dollars, fraction = ''] = buy.total_paid.split('.');
        const cents = fraction.padEnd(2, '0');
        const totalPaidCents = BigInt(dollars + cents);
        const numerator = totalPaidCents * BigInt(remainingQuantity);
        const divisor = BigInt(buy.quantity);

        return (numerator + divisor / 2n) / divisor;
      })
      // Sum the cents, returning null if any remaining purchase cost is unknown.
      .reduce((total, currentBuy) => (total == null || currentBuy == null ? null : total + currentBuy), 0n);

    dailyStackValues.push({
      date,
      totalValue,
      costBasis: costBasis == null ? null : `${costBasis / 100n}.${String(costBasis % 100n).padStart(2, '0')}`,
      quoteTimestamps: { ...quoteTimestamps },
    });

    currentDay.setUTCDate(currentDay.getUTCDate() + 1);
  }

  return dailyStackValues;
}
