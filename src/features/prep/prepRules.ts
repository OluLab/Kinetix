import type { PrepBatch } from '../../types';
import { addDays, daysBetween, today } from '../../lib/format';

/**
 * Conservative fridge times based on UK food-safety guidance:
 * most cooked leftovers within 2 days, cooked rice within 1 day (unless frozen).
 */
export function suggestConsumeBy(prepDate: string, text: string) {
  const rice = /\brice\b|jollof/i.test(text);
  return addDays(prepDate, rice ? 1 : 2);
}

export const remaining = (b: PrepBatch) => Math.max(0, b.portions - b.eaten - b.discarded);

export type Freshness = 'ok' | 'soon' | 'today' | 'expired';
export function freshness(b: PrepBatch): Freshness {
  const d = daysBetween(today(), b.consumeBy);
  if (d < 0) return 'expired';
  if (d === 0) return 'today';
  if (d === 1) return 'soon';
  return 'ok';
}

export const freshnessText: Record<Freshness, string> = {
  ok: '',
  soon: 'Eat by tomorrow',
  today: 'Eat today',
  expired: 'Past consume-by — bin it, don’t risk it',
};
