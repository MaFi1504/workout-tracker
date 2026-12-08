import type { Exercise, Workout } from '../composables/useWorkoutStorage'
import { calendarDayNumber as dayNumber, localDateIso, workoutVolume } from './workout-domain'

export const availableReviewYears = (workouts: Workout[], today = new Date()) => {
  const end = localDateIso(today)
  return [...new Set([today.getFullYear(), ...workouts
    .filter((workout) => dayNumber(workout.date) !== null && workout.date <= end)
    .map((workout) => Number(workout.date.slice(0, 4)))])]
    .sort((left, right) => right - left)
}

export const buildYearReview = (workouts: Workout[], catalog: Pick<Exercise, 'id' | 'measurementUnit'>[], year: number, today = new Date()) => {
  const end = localDateIso(today)
  const entries = workouts.filter((workout) =>
    Number(workout.date.slice(0, 4)) === year && workout.date <= end && dayNumber(workout.date) !== null)
  const units = new Map(catalog.map((exercise) => [exercise.id, exercise.measurementUnit]))
  const months = Array<number>(12).fill(0)
  const exerciseCounts = new Map<string, number>()
  let rounds = 0
  let reps = 0
  let holdSeconds = 0
  let durationSeconds = 0
  let workoutsWithDuration = 0

  for (const workout of entries) {
    months[Number(workout.date.slice(5, 7)) - 1]! += 1
    if (workout.durationSeconds !== undefined) {
      durationSeconds += workout.durationSeconds
      workoutsWithDuration += 1
    }
    const seen = new Set<string>()
    for (const exercise of workout.exercises) {
      if (!exercise.rounds.length) continue
      seen.add(exercise.exerciseId)
      rounds += exercise.rounds.length
      for (const round of exercise.rounds) {
        if (units.get(exercise.exerciseId) === 'seconds') holdSeconds += round.reps
        else reps += round.reps * (round.side === 'alternating' ? 2 : 1)
      }
    }
    for (const id of seen) exerciseCounts.set(id, (exerciseCounts.get(id) || 0) + 1)
  }

  const days = [...new Set(entries.map((workout) => dayNumber(workout.date)!))].sort((a, b) => a - b)
  let longestStreak = 0
  let streak = 0
  days.forEach((day, index) => {
    streak = index > 0 && day === days[index - 1]! + 1 ? streak + 1 : 1
    longestStreak = Math.max(longestStreak, streak)
  })

  return {
    workouts: entries.length,
    activeDays: days.length,
    rounds,
    reps,
    holdSeconds,
    durationSeconds,
    workoutsWithDuration,
    volumeKg: entries.reduce((total, workout) => total + workoutVolume(workout, catalog), 0),
    uniqueExercises: exerciseCounts.size,
    topExercises: [...exerciseCounts].map(([id, count]) => ({ id, count }))
      .sort((left, right) => right.count - left.count || left.id.localeCompare(right.id)).slice(0, 5),
    months,
    busiestMonth: entries.length ? months.indexOf(Math.max(...months)) : null,
    longestStreak
  }
}
