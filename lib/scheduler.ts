import type { Progress } from './types';

/** SM-2 based intervals; failed recalls are repeated after ten minutes. */
export function schedule(previous: Pick<Progress, 'repetitions' | 'interval_days' | 'ease' | 'lapses'> | null, grade: 0 | 3 | 4 | 5, now: Date) {
  const repetitions = previous?.repetitions ?? 0;
  const oldEase = previous?.ease ?? 2.5;
  const ease = Math.max(1.3, oldEase + (0.1 - (5 - grade) * (0.08 + (5 - grade) * 0.02)));
  const nextRepetitions = grade < 3 ? 0 : repetitions + 1;
  const interval = grade < 3 ? 0 : nextRepetitions === 1 ? 1 : nextRepetitions === 2 ? 6 : Math.ceil((previous?.interval_days || 1) * ease);
  const due = new Date(now.getTime() + (grade < 3 ? 10 * 60_000 : interval * 86_400_000));
  return { repetitions: nextRepetitions, interval_days: interval, ease, lapses: (previous?.lapses ?? 0) + (grade < 3 ? 1 : 0), due_at: due.toISOString(), reviewed_at: now.toISOString() };
}
