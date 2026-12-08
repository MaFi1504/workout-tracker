import type { Exercise, WorkoutLanguage } from '../composables/useWorkoutStorage'
import type { AchievementMedal, RecordMetric } from '../domain/achievements'

export const achievementLocale = (language: WorkoutLanguage) => language === 'de' ? 'de-DE' : 'en-US'
export const recordMetricLabel = (metric: RecordMetric, language: WorkoutLanguage) => ({
  en: { weight: 'Heaviest set', volume: 'Best set volume', reps: 'Most reps in a set', hold: 'Longest timed hold' },
  de: { weight: 'Schwerster Satz', volume: 'Bestes Satzvolumen', reps: 'Meiste Wiederholungen im Satz', hold: 'Längste Haltedauer' }
}[language][metric])
export const formatRecordValue = (metric: RecordMetric, value: number, language: WorkoutLanguage) => {
  const unit = metric === 'hold' ? 's' : metric === 'reps' ? (language === 'de' ? 'Wdh.' : 'reps') : 'kg'
  return `${new Intl.NumberFormat(achievementLocale(language), { maximumFractionDigits: 2 }).format(value)} ${unit}`
}
export const formatAchievementDate = (date: string, language: WorkoutLanguage, month = false) =>
  new Intl.DateTimeFormat(achievementLocale(language), month ? { month: 'long', year: 'numeric' } : { dateStyle: 'medium' })
    .format(new Date(`${month ? `${date}-01` : date}T00:00:00`))

export const describeMedal = (medal: AchievementMedal, language: WorkoutLanguage, catalog: Pick<Exercise, 'id' | 'name'>[]) => {
  const german = language === 'de'
  if ('exerciseId' in medal) return {
    title: recordMetricLabel(medal.kind, language),
    subtitle: catalog.find((exercise) => exercise.id === medal.exerciseId)?.name || medal.exerciseId,
    detail: `${formatRecordValue(medal.kind, medal.value, language)} (${german ? 'zuvor' : 'previously'} ${formatRecordValue(medal.kind, medal.previousValue, language)})`
  }
  if (medal.kind === 'consistency') return {
    title: german ? 'Monatsheld' : 'Monthly superstar',
    subtitle: formatAchievementDate(medal.month, language, true),
    detail: german ? `An ${medal.value} von ${medal.daysInMonth} Tagen trainiert - 80%-Ziel erreicht!` : `Trained on ${medal.value} of ${medal.daysInMonth} days - 80% goal reached!`
  }
  const units = {
    en: { daily: 'days', weekly: 'weeks', monthly: 'months' },
    de: { daily: 'Tage', weekly: 'Wochen', monthly: 'Monate' }
  }[language]
  return {
    title: german ? `${medal.value} ${units[medal.kind]} in Folge` : `${medal.value} ${units[medal.kind]} in a row`,
    subtitle: german ? 'Dein Einsatz zählt.' : 'A little effort, a lasting habit.',
    detail: medal.kind === 'daily'
      ? (german ? 'An jedem Kalendertag mindestens ein Training.' : 'At least one workout on each consecutive calendar day.')
      : (german ? `Mindestens ein Training pro ${medal.kind === 'weekly' ? 'Woche (ab Montag)' : 'Kalendermonat'}.` : `At least one workout per ${medal.kind === 'weekly' ? 'Monday-based week' : 'calendar month'}.`)
  }
}
