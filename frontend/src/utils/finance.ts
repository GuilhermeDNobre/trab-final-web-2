import type { DailyAmounts } from '../types/Finance';
import { formatSaleDate } from './sales';

export interface RevenueBucket {
  key: string;
  label: string;
  shortLabel: string;
  soldCents: number;
  receivedCents: number;
}

const DAY_MS = 86_400_000;
const MAX_DAILY_BARS = 62;

export const shiftDate = (date: string, days: number) =>
  new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10);

// One bar group per day, or per month on long periods. Days without movement stay in the axis.
export function buildBuckets(daily: DailyAmounts[], from: string, to: string): RevenueBucket[] {
  const byMonth = (Date.parse(to) - Date.parse(from)) / DAY_MS + 1 > MAX_DAILY_BARS;
  const keyOf = (date: string) => (byMonth ? date.slice(0, 7) : date);
  const buckets = new Map<string, RevenueBucket>();

  for (let date = from; date <= to; date = shiftDate(date, 1)) {
    const key = keyOf(date);
    if (buckets.has(key)) continue;
    const label = byMonth ? key.split('-').reverse().join('/') : formatSaleDate(date);
    buckets.set(key, {
      key, label, shortLabel: byMonth ? label : label.slice(0, 5), soldCents: 0, receivedCents: 0,
    });
  }

  for (const { date, soldCents, receivedCents } of daily) {
    const bucket = buckets.get(keyOf(date));
    if (!bucket) continue;
    bucket.soldCents += soldCents;
    bucket.receivedCents += receivedCents;
  }

  return [...buckets.values()];
}
