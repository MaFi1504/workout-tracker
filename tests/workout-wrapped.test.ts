import { describe, expect, it } from 'vitest'
import type { Workout, WorkoutExercise } from '../composables/useWorkoutStorage'
import { availableReviewYears, buildYearReview } from '../domain/workout-wrapped'

const today = new Date(2026, 11, 8)
const exercise = (id: string, overrides: Partial<WorkoutExercise> = {}): WorkoutExercise => ({
  id, exerciseId: id, order: 0, side: 'synchronized', notes: '',
  rounds: [{ id: `${id}-round`, round: 1, weightKg: 5, reps: 10, side: 'both' }],
  ...overrides
})
const workout = (date: string, overrides: Partial<Workout> = {}): Workout => ({
  id: date, date, title: 'Training', notes: '', exercises: [exercise('squat')], ...overrides
})

describe('year in review', () => {
  it('uses inclusive calendar-year boundaries, excludes future and invalid dates, and offers historical years', () => {
    const workouts = ['2025-12-31', '2026-01-01', '2026-12-08', '2026-12-09', '2027-01-01', '2026-02-30', 'bad-date'].map((date) => workout(date))
    expect(buildYearReview(workouts, [], 2026, today).workouts).toBe(2)
    expect(buildYearReview(workouts, [], 2025, today).workouts).toBe(1)
    expect(availableReviewYears(workouts, today)).toEqual([2026, 2025])
  })

  it('separates timed holds, doubles alternating reps, and reuses paired-weight volume rules', () => {
    const paired = exercise('squat', { rounds: [{ id: 'paired', round: 1, weightKg: 5, weightCount: 2, reps: 10, side: 'alternating' }] })
    const hold = exercise('plank', { rounds: [{ id: 'hold', round: 1, weightKg: 8, reps: 30, side: 'alternating' }] })
    const result = buildYearReview([workout('2026-01-01', { exercises: [paired, hold], durationSeconds: 125 }), workout('2026-01-02')], [{ id: 'plank', measurementUnit: 'seconds' }], 2026, today)
    expect(result).toMatchObject({ workouts: 2, rounds: 3, reps: 30, holdSeconds: 30, volumeKg: 250, durationSeconds: 125, workoutsWithDuration: 1 })
  })

  it('ranks exercises by distinct workout appearances, preserves unknown IDs, and breaks ties deterministically', () => {
    const entries = [
      workout('2026-01-01', { exercises: [exercise('squat'), exercise('squat'), exercise('removed')] }),
      workout('2026-02-01', { exercises: [exercise('squat'), exercise('bench'), exercise('empty', { rounds: [] })] })
    ]
    expect(buildYearReview(entries, [], 2026, today)).toMatchObject({
      uniqueExercises: 3,
      topExercises: [{ id: 'squat', count: 2 }, { id: 'bench', count: 1 }, { id: 'removed', count: 1 }]
    })
    const many = Array.from({ length: 7 }, (_, index) => exercise(`exercise-${index}`))
    expect(buildYearReview([workout('2026-01-01', { exercises: many })], [], 2026, today).topExercises).toHaveLength(5)
  })

  it('counts unique local training days and streaks across leap days, month changes, and daylight saving time', () => {
    const dates = ['2024-02-28', '2024-02-29', '2024-03-01', '2024-03-01', '2024-03-30', '2024-03-31', '2024-04-01']
    const result = buildYearReview(dates.reverse().map((date) => workout(date)), [], 2024, today)
    expect(result).toMatchObject({ workouts: 7, activeDays: 6, longestStreak: 3, busiestMonth: 2 })
    expect(result.months).toEqual([0, 2, 4, 1, 0, 0, 0, 0, 0, 0, 0, 0])
  })

  it('returns an honest empty review without invented highlights or duration', () => {
    const result = buildYearReview([], [], 2026, today)
    expect(result).toMatchObject({ workouts: 0, activeDays: 0, rounds: 0, reps: 0, volumeKg: 0, longestStreak: 0, busiestMonth: null, topExercises: [], workoutsWithDuration: 0 })
    expect(result.months).toEqual(Array(12).fill(0))
    expect(availableReviewYears([], today)).toEqual([2026])
  })
})
