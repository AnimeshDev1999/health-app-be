import { Habit } from '../models/Habit';
import { daysAgoStart, startOfWeek, endOfWeek } from '../utils/date';
import { dateKey, streakEndingToday } from '../utils/habitStats';
import { getWeightTrend } from './analytics.service';

export type SuggestionTone = 'good' | 'warn' | 'info';

export interface Suggestion {
  type: string;
  tone: SuggestionTone;
  message: string;
}

/** Rule-based insights. At least three rules always produce a meaningful message. */
export async function getSuggestions(userId: string): Promise<Suggestion[]> {
  const suggestions: Suggestion[] = [];

  const habits = await Habit.find({ user: userId }).lean();

  // Rule 1 — inactivity: nothing logged in the past 3 days.
  const threeDaysAgo = daysAgoStart(3);
  const recent = habits.filter((h) => new Date(h.date).getTime() >= threeDaysAgo.getTime());
  if (habits.length === 0 || recent.length === 0) {
    suggestions.push({
      type: 'inactivity',
      tone: 'warn',
      message: "You haven't logged any habits in the past 3 days. Stay consistent!",
    });
  }

  // Rule 2 — weekly completion praise / nudge.
  const weekStart = startOfWeek(new Date());
  const weekEnd = endOfWeek(new Date());
  const weekHabits = habits.filter((h) => {
    const t = new Date(h.date).getTime();
    return t >= weekStart.getTime() && t <= weekEnd.getTime();
  });
  if (weekHabits.length > 0) {
    const completed = weekHabits.filter((h) => h.status === 'Completed').length;
    const pct = Math.round((completed / weekHabits.length) * 100);
    suggestions.push({
      type: 'weekly_completion',
      tone: pct >= 50 ? 'good' : 'info',
      message: `Great job! You completed ${pct}% of your habits this week.`,
    });
  }

  // Rule 3 — weight trend over the last 30 days.
  const trend = await getWeightTrend(userId, 30);
  if (trend?.delta !== undefined && Math.abs(trend.delta) >= 0.5) {
    const increased = trend.delta > 0;
    suggestions.push({
      type: 'weight_trend',
      tone: increased ? 'warn' : 'good',
      message: `Your weight has ${increased ? 'increased' : 'decreased'} by ${Math.abs(
        trend.delta,
      )} kg in the last 30 days. Consider tracking your diet habits.`,
    });
  }

  // Rule 4 — streak praise.
  const completedDays = new Set(
    habits.filter((h) => h.status === 'Completed').map((h) => dateKey(new Date(h.date))),
  );
  const streak = streakEndingToday(completedDays);
  if (streak >= 2) {
    suggestions.push({
      type: 'streak',
      tone: 'good',
      message: `You're on a ${streak}-day streak — keep it up!`,
    });
  }

  if (suggestions.length === 0) {
    suggestions.push({
      type: 'welcome',
      tone: 'info',
      message: 'Log your first habit or measurement to start seeing personalized insights.',
    });
  }

  return suggestions;
}
