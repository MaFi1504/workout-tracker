import { describe, expect, it } from 'vitest'
import type { Workout } from '../composables/useWorkoutStorage'
import { buildAchievements } from '../domain/achievements'

const today = new Date(2026, 11, 8)
const workout = (date: string, weight = 10, reps = 8, id = date): Workout => ({
  id, date, title: 'Training', notes: '', exercises: [{
    id: `${id}-exercise`, exerciseId: 'squat', order: 0, side: 'synchronized', notes: '',
    rounds: [{ id: `${id}-round`, round: 1, weightKg: weight, reps, side: 'both' }]
  }]
})
const dates = (start: string, count: number, step = 1) => Array.from({ length: count }, (_, index) => {
  const date = new Date(`${start}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + index * step)
  return workout(date.toISOString().slice(0, 10))
})

describe('calendar streaks', () => {
  it('counts distinct daily dates across leap days and DST, ignoring invalid/future entries', () => {
    const result = buildAchievements([
      ...dates('2024-02-27', 4), ...dates('2024-03-30', 3),
      workout('2024-03-31', 10, 8, 'duplicate'), workout('2024-02-30'), workout('2027-01-01')
    ], [], today)
    expect(result.daily).toEqual({ current: 0, longest: 4 })
    expect(result.medals.filter((medal) => medal.kind === 'daily')).toMatchObject([{ value: 3, earnedOn: '2024-02-29' }])
    expect(result.months.find((month) => month.month === '2024-03')?.days).toBe(3)
  })

  it('keeps current streaks alive during the unfinished period but expires missed periods', () => {
    const workouts = dates('2026-12-05', 3)
    expect(buildAchievements(workouts, [], new Date(2026, 11, 8)).daily.current).toBe(3)
    expect(buildAchievements(workouts, [], new Date(2026, 11, 9)).daily.current).toBe(0)
    expect(buildAchievements([workout('2026-11-30')], [], new Date(2026, 11, 13)).weekly.current).toBe(1)
    expect(buildAchievements([workout('2026-11-30')], [], new Date(2026, 11, 14)).weekly.current).toBe(0)
    expect(buildAchievements([workout('2026-11-01')], [], new Date(2026, 11, 31)).monthly.current).toBe(1)
    expect(buildAchievements([workout('2026-11-01')], [], new Date(2027, 0, 1)).monthly.current).toBe(0)
  })

  it('uses Monday weeks across years and does not inflate streaks with multiple workouts', () => {
    const result = buildAchievements([
      ...dates('2025-12-15', 6, 7), workout('2025-12-21'), workout('2026-02-09')
    ], [], today)
    expect(result.weekly.longest).toBe(6)
    expect(result.medals.filter((medal) => medal.kind === 'weekly')).toMatchObject([{ value: 4, earnedOn: '2026-01-05' }])
    expect(buildAchievements([workout('2026-01-04'), workout('2026-01-05')], [], today).weekly.longest).toBe(2)
    expect(buildAchievements([workout('2026-01-05'), workout('2026-01-11')], [], today).weekly.longest).toBe(1)
  })

  it('awards each daily milestone at its threshold and keeps the longest streak after a break', () => {
    const eighteen = buildAchievements(dates('2026-10-01', 18), [], today)
    expect(eighteen.daily.longest).toBe(18)
    expect(eighteen.medals.filter((medal) => medal.kind === 'daily').map((medal) => medal.value)).toEqual([14, 7, 3])
    const thirty = buildAchievements([...dates('2026-10-01', 30), ...dates('2026-11-02', 7)], [], today)
    expect(thirty.daily.longest).toBe(30)
    expect(thirty.medals.filter((medal) => medal.kind === 'daily').map((medal) => medal.value)).toEqual([30, 14, 7, 3])
  })

  it('tracks consecutive active months and awards each milestone once', () => {
    const workouts = ['2025-11-30', '2025-12-01', '2026-01-31', '2026-02-01', '2026-03-01', '2026-04-01', '2026-06-01', '2026-07-01', '2026-08-01'].map((date) => workout(date))
    const result = buildAchievements(workouts.reverse(), [], today)
    expect(result.monthly).toEqual({ current: 0, longest: 6 })
    expect(result.medals.filter((medal) => medal.kind === 'monthly').map((medal) => medal.value).sort()).toEqual([3, 6])
  })

  it('awards 80% monthly attendance using full-month length, including February', () => {
    for (const [start, threshold, daysInMonth] of [['2026-04-01', 24, 30], ['2026-01-01', 25, 31], ['2026-02-01', 23, 28], ['2024-02-01', 24, 29]] as const) {
      const entries = dates(start, threshold)
      expect(buildAchievements(entries.slice(0, -1), [], today).medals.some((medal) => medal.kind === 'consistency')).toBe(false)
      const result = buildAchievements([...entries, entries[0]!], [], today)
      expect(result.medals.filter((medal) => medal.kind === 'consistency')).toMatchObject([{ value: threshold, daysInMonth, earnedOn: entries.at(-1)!.date }])
      expect(result.months.find((month) => month.month === start.slice(0, 7))?.days).toBe(threshold)
    }
  })
})

describe('personal records and medals', () => {
  it('establishes a baseline, ignores ties, and awards improvements once per workout and metric', () => {
    const improved = workout('2026-01-03', 12, 10)
    improved.exercises[0]!.rounds.push({ id: 'later-round', round: 2, weightKg: 15, reps: 12, side: 'both' })
    const entries = [workout('2026-01-01'), workout('2026-01-02'), improved]
    const result = buildAchievements(entries.reverse(), [], today)
    expect(result.medals.filter((medal) => 'exerciseId' in medal)).toHaveLength(3)
    expect(result.records.map(({ metric, value }) => [metric, value])).toEqual([['reps', 12], ['volume', 180], ['weight', 15]])
    expect(buildAchievements([improved], [], today).medals).toEqual([])
  })

  it('handles paired weights, alternating reps, bodyweight, and timed holds separately', () => {
    const baseline = workout('2026-01-01')
    const paired = workout('2026-01-02', 6, 5)
    paired.exercises[0]!.rounds[0]!.weightCount = 2
    paired.exercises[0]!.rounds[0]!.side = 'alternating'
    expect(buildAchievements([baseline, paired], [], today).records.map(({ metric, value }) => [metric, value])).toEqual([['reps', 10], ['volume', 120], ['weight', 12]])
    const hold = buildAchievements([workout('2026-01-01', 0, 30), workout('2026-01-02', 0, 45)], [{ id: 'squat', measurementUnit: 'seconds' }], today)
    expect(hold.records).toMatchObject([{ metric: 'hold', value: 45 }])
    expect(hold.medals).toMatchObject([{ kind: 'hold', previousValue: 30, value: 45 }])
    const bodyweight = buildAchievements([workout('2026-01-01', 0, 10), workout('2026-01-02', 0, 12)], [], today)
    expect(bodyweight.medals).toMatchObject([{ kind: 'reps', value: 12 }])
  })

  it('ignores incomplete/invalid rounds, and orders same-day records by time then ID', () => {
    const first = { ...workout('2026-01-01', 10, 8, 'b'), createdAt: '2026-01-01T08:00:00Z' }
    const second = { ...workout('2026-01-01', 15, 8, 'a'), createdAt: '2026-01-01T10:00:00Z' }
    const result = buildAchievements([second, workout('2026-01-02', 100, 0), workout('2026-01-03', -1, 50), first], [], today)
    expect(result.records.find((record) => record.metric === 'weight')?.workoutId).toBe('a')
    expect(result.medals.filter((medal) => medal.kind === 'weight')).toMatchObject([{ previousValue: 10, value: 15 }])
  })

  it('recomputes medals and records after edits, deletions, or imports without changing history', () => {
    const entries = [workout('2026-01-01'), workout('2026-01-02', 20), workout('2026-01-03', 15)]
    const before = JSON.stringify(entries)
    expect(buildAchievements(entries, [], today).records.find((record) => record.metric === 'weight')?.value).toBe(20)
    const result = buildAchievements([entries[0]!, entries[2]!], [], today)
    expect(result.records.find((record) => record.metric === 'weight')?.value).toBe(15)
    expect(result.medals.find((medal) => medal.kind === 'weight')).toMatchObject({ workoutId: '2026-01-03', previousValue: 10 })
    expect(JSON.stringify(entries)).toBe(before)
  })

  it('returns empty progress without invented medals', () => {
    const result = buildAchievements([], [], today)
    expect(result.daily).toEqual({ current: 0, longest: 0 })
    expect(result.records).toEqual([])
    expect(result.medals).toEqual([])
    expect(result.currentMonth).toEqual({ month: '2026-12', days: 0, totalDays: 31, target: 25 })
  })
})
