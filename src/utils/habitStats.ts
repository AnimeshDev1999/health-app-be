import { startOfDay } from './date';

/** Local-date key (YYYY-MM-DD) — matches the start-of-day normalization used for habits. */
export function dateKey(d: Date): string {
  const local = startOfDay(d);
  const y = local.getFullYear();
  const m = String(local.getMonth() + 1).padStart(2, '0');
  const day = String(local.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Consecutive days ending today (or yesterday if today has no completion yet). */
export function streakEndingToday(days: Set<string>): number {
  if (days.size === 0) return 0;
  let streak = 0;
  const cursor = startOfDay(new Date());
  if (!days.has(dateKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  while (days.has(dateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

/** Longest run of consecutive days present in the set. */
export function longestStreak(days: Set<string>): number {
  if (days.size === 0) return 0;
  const sorted = [...days].sort();
  let best = 1;
  let current = 1;
  for (let i = 1; i < sorted.length; i += 1) {
    const prev = new Date(`${sorted[i - 1]}T00:00:00`).getTime();
    const curr = new Date(`${sorted[i]}T00:00:00`).getTime();
    const diffDays = Math.round((curr - prev) / 86_400_000);
    if (diffDays === 1) {
      current += 1;
      best = Math.max(best, current);
    } else {
      current = 1;
    }
  }
  return best;
}
