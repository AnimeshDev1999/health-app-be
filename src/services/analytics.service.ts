import { Habit } from '../models/Habit';
import { Measurement } from '../models/Measurement';
import { daysAgoStart, endOfDay, startOfWeek, endOfWeek, startOfDay } from '../utils/date';
import { dateKey, streakEndingToday, longestStreak } from '../utils/habitStats';

export interface PerDayPoint {
  date: string; // YYYY-MM-DD
  count: number;
  completed: number;
}

export interface HabitAnalytics {
  perDay: PerDayPoint[];
  completion: { completed: number; inProgress: number; pending: number };
  streak: { current: number; best: number };
  summary: {
    totalInRange: number;
    totalThisWeek: number;
    completedThisWeek: number;
    completionRateWeek: number;
  };
}

export async function getHabitAnalytics(userId: string, rangeDays = 7): Promise<HabitAnalytics> {
  const rangeDaysClamped = Math.min(Math.max(rangeDays, 1), 365);
  const allHabits = await Habit.find({ user: userId }).lean();

  const rangeStart = daysAgoStart(rangeDaysClamped - 1);
  const rangeEnd = endOfDay(new Date());

  // Per-day buckets across the range.
  const buckets = new Map<string, { count: number; completed: number }>();
  for (let i = 0; i < rangeDaysClamped; i += 1) {
    const d = new Date(rangeStart);
    d.setDate(rangeStart.getDate() + i);
    buckets.set(dateKey(d), { count: 0, completed: 0 });
  }
  for (const habit of allHabits) {
    const key = dateKey(new Date(habit.date));
    const bucket = buckets.get(key);
    if (bucket) {
      bucket.count += 1;
      if (habit.status === 'Completed') bucket.completed += 1;
    }
  }
  const perDay: PerDayPoint[] = [...buckets.entries()].map(([date, b]) => ({
    date,
    count: b.count,
    completed: b.completed,
  }));

  // Completion breakdown within the range.
  const inRange = allHabits.filter((h) => {
    const t = new Date(h.date).getTime();
    return t >= rangeStart.getTime() && t <= rangeEnd.getTime();
  });
  const completion = {
    completed: inRange.filter((h) => h.status === 'Completed').length,
    inProgress: inRange.filter((h) => h.status === 'In Progress').length,
    pending: inRange.filter((h) => h.status === 'Pending').length,
  };

  // Streaks across all-time completed days.
  const completedDays = new Set(
    allHabits.filter((h) => h.status === 'Completed').map((h) => dateKey(new Date(h.date))),
  );
  const streak = { current: streakEndingToday(completedDays), best: longestStreak(completedDays) };

  // Weekly summary.
  const weekStart = startOfWeek(new Date());
  const weekEnd = endOfWeek(new Date());
  const weekHabits = allHabits.filter((h) => {
    const t = new Date(h.date).getTime();
    return t >= weekStart.getTime() && t <= weekEnd.getTime();
  });
  const completedThisWeek = weekHabits.filter((h) => h.status === 'Completed').length;
  const completionRateWeek = weekHabits.length
    ? Math.round((completedThisWeek / weekHabits.length) * 100)
    : 0;

  return {
    perDay,
    completion,
    streak,
    summary: {
      totalInRange: inRange.length,
      totalThisWeek: weekHabits.length,
      completedThisWeek,
      completionRateWeek,
    },
  };
}

export interface MeasurementSeries {
  rangeDays: number;
  metrics: string[];
  series: Record<string, { date: string; value: number }[]>;
}

/** Resolves a metric value from a measurement doc — either a fixed field or a
 *  custom field matched by key (then label). */
function valueFor(doc: Record<string, unknown>, metric: string): number | undefined {
  const direct = doc[metric];
  if (typeof direct === 'number') return direct;
  const custom = (doc.customFields as { key: string; label: string; value: number }[] | undefined)?.find(
    (f) => f.key === metric || f.label.toLowerCase() === metric.toLowerCase(),
  );
  return custom?.value;
}

export async function getMeasurementAnalytics(
  userId: string,
  rangeDays = 30,
  metrics: string[] = ['weightKg'],
): Promise<MeasurementSeries> {
  const rangeDaysClamped = Math.min(Math.max(rangeDays, 1), 730);
  const start = daysAgoStart(rangeDaysClamped - 1);
  const docs = await Measurement.find({ user: userId, date: { $gte: start } })
    .sort({ date: 1 })
    .lean();

  const series: Record<string, { date: string; value: number }[]> = {};
  for (const metric of metrics) series[metric] = [];

  for (const doc of docs) {
    const date = dateKey(new Date(doc.date));
    for (const metric of metrics) {
      const value = valueFor(doc as Record<string, unknown>, metric);
      if (typeof value === 'number') series[metric].push({ date, value });
    }
  }

  return { rangeDays: rangeDaysClamped, metrics, series };
}

/** Convenience for suggestion rules: latest weight delta over the window. */
export async function getWeightTrend(
  userId: string,
  windowDays = 30,
): Promise<{ first?: number; last?: number; delta?: number } | null> {
  const start = daysAgoStart(windowDays - 1);
  const docs = await Measurement.find({ user: userId, date: { $gte: start } })
    .sort({ date: 1 })
    .lean();
  const withWeight = docs.filter((d) => typeof d.weightKg === 'number');
  if (withWeight.length < 2) return null;
  const first = withWeight[0].weightKg as number;
  const last = withWeight[withWeight.length - 1].weightKg as number;
  return { first, last, delta: Number((last - first).toFixed(1)) };
}
