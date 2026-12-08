import type { Exercise, Workout } from '../composables/useWorkoutStorage'
import { calendarDayNumber, localDateIso, roundVolume } from './workout-domain'

export type StreakKind = 'daily' | 'weekly' | 'monthly'
export type RecordMetric = 'weight' | 'volume' | 'reps' | 'hold'
export type MedalKind = StreakKind | 'consistency' | RecordMetric
interface EarnedMedal { id: string; earnedOn: string; value: number }
export interface StreakMedal extends EarnedMedal { kind: StreakKind }
export interface ConsistencyMedal extends EarnedMedal { kind: 'consistency'; month: string; daysInMonth: number }
export interface RecordMedal extends EarnedMedal {
  kind: RecordMetric
  exerciseId: string
  workoutId: string
  previousValue: number
}
export type AchievementMedal = StreakMedal | ConsistencyMedal | RecordMedal
export interface PersonalRecord {
  exerciseId: string
  metric: RecordMetric
  value: number
  date: string
  workoutId: string
}
export interface MonthAttendance { month: string; days: number; totalDays: number; target: number }

const milestones: Record<StreakKind, readonly number[]> = {
  daily: [3, 7, 14, 30],
  weekly: [4, 8, 12, 26, 52],
  monthly: [3, 6, 12]
}
const dateFromDay = (day: number) => new Date(day * 86400000).toISOString().slice(0, 10)
const mondayWeek = (day: number) => Math.floor((day + 3) / 7)
const monthNumber = (date: string) => Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7)) - 1
const monthAttendance = (month: string, days: number): MonthAttendance => {
  const [year = 0, index = 1] = month.split('-').map(Number)
  const totalDays = new Date(Date.UTC(year, index, 0)).getUTCDate()
  return { month, days, totalDays, target: Math.ceil(totalDays * 0.8) }
}
const timestamp = (workout: Workout) => {
  const value = Date.parse(workout.createdAt || `${workout.date}T00:00:00Z`)
  return Number.isFinite(value) ? value : 0
}

const summarizeStreak = (periods: Map<number, string>, currentPeriod: number, kind: StreakKind) => {
  let longest = 0
  let run = 0
  let last: number | undefined
  const medals: StreakMedal[] = []
  for (const [period, date] of [...periods].sort(([a], [b]) => a - b)) {
    run = last !== undefined && period === last + 1 ? run + 1 : 1
    longest = Math.max(longest, run)
    if (milestones[kind].includes(run) && !medals.some((medal) => medal.value === run)) {
      medals.push({ id: `${kind}-${run}`, kind, value: run, earnedOn: date })
    }
    last = period
  }
  return { current: last !== undefined && last >= currentPeriod - 1 ? run : 0, longest, medals }
}

export const buildAchievements = (workouts: Workout[], catalog: Pick<Exercise, 'id' | 'measurementUnit'>[], today = new Date()) => {
  const end = localDateIso(today)
  const todayNumber = calendarDayNumber(end)!
  const entries = workouts.filter((workout) => calendarDayNumber(workout.date) !== null && workout.date <= end)
    .sort((a, b) => a.date.localeCompare(b.date) || timestamp(a) - timestamp(b) || a.id.localeCompare(b.id))
  const units = new Map(catalog.map((exercise) => [exercise.id, exercise.measurementUnit]))
  const days = new Map<number, string>()
  const weeks = new Map<number, string>()
  const activeMonths = new Map<number, string>()
  const monthDays = new Map<string, Set<string>>()
  const records = new Map<string, PersonalRecord>()
  const medals: AchievementMedal[] = []

  for (const workout of entries) {
    const day = calendarDayNumber(workout.date)!
    days.set(day, workout.date)
    if (!weeks.has(mondayWeek(day))) weeks.set(mondayWeek(day), workout.date)
    if (!activeMonths.has(monthNumber(workout.date))) activeMonths.set(monthNumber(workout.date), workout.date)
    const month = workout.date.slice(0, 7)
    const attendance = monthDays.get(month) || new Set<string>()
    const previousDays = attendance.size
    attendance.add(workout.date)
    monthDays.set(month, attendance)
    const monthStats = monthAttendance(month, attendance.size)
    if (attendance.size !== previousDays && attendance.size === monthStats.target) {
      medals.push({ id: `consistency-${month}`, kind: 'consistency', earnedOn: workout.date, month, daysInMonth: monthStats.totalDays, value: monthStats.target })
    }

    // Compare each workout's best sets once, not its individual rounds against one another.
    const workoutRecords = new Map<string, PersonalRecord>()
    for (const exercise of workout.exercises) {
      const timed = units.get(exercise.exerciseId) === 'seconds'
      for (const round of exercise.rounds) {
        if (!Number.isFinite(round.reps) || round.reps <= 0 || !Number.isFinite(round.weightKg) || round.weightKg < 0) continue
        const values: Partial<Record<RecordMetric, number>> = timed
          ? { hold: round.reps }
          : {
              weight: round.weightKg * (round.weightCount || 1),
              volume: roundVolume(round),
              reps: round.reps * (round.side === 'alternating' ? 2 : 1)
            }
        for (const metric of ['weight', 'volume', 'reps', 'hold'] as const) {
          const value = values[metric]
          if (value === undefined || !Number.isFinite(value) || value <= 0) continue
          const key = JSON.stringify([exercise.exerciseId, metric])
          if (value > (workoutRecords.get(key)?.value ?? 0)) {
            workoutRecords.set(key, { exerciseId: exercise.exerciseId, metric, value, date: workout.date, workoutId: workout.id })
          }
        }
      }
    }
    for (const [key, record] of workoutRecords) {
      const previous = records.get(key)
      if (previous && record.value <= previous.value) continue
      records.set(key, record)
      if (previous) medals.push({
        id: JSON.stringify(['record', workout.id, record.exerciseId, record.metric]),
        kind: record.metric, exerciseId: record.exerciseId, workoutId: workout.id,
        earnedOn: workout.date, value: record.value, previousValue: previous.value
      })
    }
  }

  const daily = summarizeStreak(days, todayNumber, 'daily')
  const weekly = summarizeStreak(weeks, mondayWeek(todayNumber), 'weekly')
  const monthly = summarizeStreak(activeMonths, monthNumber(end), 'monthly')
  medals.push(...daily.medals, ...weekly.medals, ...monthly.medals)
  const currentMonth = end.slice(0, 7)
  if (!monthDays.has(currentMonth)) monthDays.set(currentMonth, new Set())
  const months = [...monthDays].map(([month, dates]) => monthAttendance(month, dates.size)).sort((a, b) => b.month.localeCompare(a.month))
  return {
    daily: { current: daily.current, longest: daily.longest },
    weekly: { current: weekly.current, longest: weekly.longest },
    monthly: { current: monthly.current, longest: monthly.longest },
    months,
    currentMonth: months.find((month) => month.month === currentMonth)!,
    bestMonth: [...months].sort((a, b) => b.days - a.days || a.month.localeCompare(b.month))[0]!,
    records: [...records.values()].sort((a, b) => a.exerciseId.localeCompare(b.exerciseId) || a.metric.localeCompare(b.metric)),
    medals: medals.sort((a, b) => b.earnedOn.localeCompare(a.earnedOn) || a.id.localeCompare(b.id))
  }
}
