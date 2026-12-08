<script setup lang="ts">
import { computed, ref } from 'vue'
import { useAchievements } from '~/composables/useAchievements'
import { achievementLocale, formatAchievementDate, formatRecordValue, recordMetricLabel } from '~/utils/achievementPresentation'
import { medalImage } from '~/utils/medalArtwork'

const { settings, workouts, seedExercises, customExercises } = useWorkoutStorage()
const catalog = computed(() => [...seedExercises.value, ...customExercises.value])
const { progress } = useAchievements(workouts, catalog)
const selectedMonth = ref('')
const attendance = computed(() => progress.value.months.find((month) => month.month === selectedMonth.value) || progress.value.currentMonth)
const exerciseName = (id: string) => catalog.value.find((exercise) => exercise.id === id)?.name || id
const records = computed(() => [...progress.value.records].sort((a, b) => exerciseName(a.exerciseId).localeCompare(exerciseName(b.exerciseId), achievementLocale(settings.value.language)) || a.metric.localeCompare(b.metric)))
const t = computed(() => ({
  en: {
    title: 'Your little hall of fame', intro: 'Streaks, firsts, and personal bests. Built one workout at a time.',
    attendance: 'Monthly attendance', month: 'Month', days: 'distinct workout days', target: 'Monthly medal target',
    goal: 'days (80% of the full calendar month)', collection: 'Your medal shelf', records: 'Personal bests',
    noRecords: 'Save a workout with completed rounds to establish your first personal bests.',
    exercise: 'Exercise', record: 'Record', best: 'Best', date: 'Set on', workout: 'View workout',
    rules: 'How medals and records work',
    explanation: 'Daily medals: 3, 7, 14 and 30 days. Weekly medals: 4, 8, 12, 26 and 52 weeks. Monthly medals: 3, 6 and 12 active months. Each streak milestone is earned once; the 80% attendance medal can be earned every month.',
    recordRules: 'Your first positive performance establishes a baseline. Later workouts earn a medal for strictly improving load, set volume, reps or timed holds. Only rounds with a positive rep/second count count. Paired weights use combined load; alternating reps count both sides. Timed exercises only compete for hold duration. Each workout can earn one medal per exercise and record type.',
    history: 'Achievements are calculated from saved history, including imports. Editing or deleting workouts, or changing exercise measurement units, recalculates records and medals. Future workouts and active drafts do not count. Equal performances do not earn another medal.'
  },
  de: {
    title: 'Deine kleine Ruhmeshalle', intro: 'Serien, Meilensteine und Bestleistungen. Training für Training.',
    attendance: 'Monatliche Aktivität', month: 'Monat', days: 'verschiedene Trainingstage', target: 'Ziel für die Monatsmedaille',
    goal: 'Tage (80% des ganzen Kalendermonats)', collection: 'Dein Medaillenregal', records: 'Persönliche Bestleistungen',
    noRecords: 'Speichere ein Training mit abgeschlossenen Runden für deine ersten Bestleistungen.',
    exercise: 'Übung', record: 'Rekord', best: 'Bestleistung', date: 'Erreicht am', workout: 'Training ansehen',
    rules: 'So funktionieren Medaillen und Rekorde',
    explanation: 'Tagesmedaillen: 3, 7, 14 und 30 Tage. Wochenmedaillen: 4, 8, 12, 26 und 52 Wochen. Monatsmedaillen: 3, 6 und 12 aktive Monate. Jeder Serienmeilenstein wird einmal verdient; die 80%-Monatsmedaille kann jeden Monat erreicht werden.',
    recordRules: 'Deine erste positive Leistung bildet die Ausgangsbasis. Spätere Trainings bringen Medaillen für höhere Last, höheres Satzvolumen, mehr Wiederholungen oder längere Haltedauer. Nur Runden mit positiven Wiederholungen/Sekunden zählen. Zwei Gewichte zählen als Gesamtlast, abwechselnde Wiederholungen zählen beide Seiten. Zeitübungen zählen nur für die Haltedauer. Pro Training gibt es höchstens eine Medaille je Übung und Rekordart.',
    history: 'Erfolge werden aus gespeicherten Trainings inklusive Importen berechnet. Bearbeiten, Löschen oder Ändern der Maßeinheit berechnet Rekorde und Medaillen neu. Zukünftige Trainings und aktive Entwürfe zählen nicht. Gleiche Leistungen bringen keine weitere Medaille.'
  }
}[settings.value.language]))
</script>

<template>
  <ClientOnly>
    <div>
      <AppHeader active-page="achievements" />
      <main class="achievements-page">
        <header class="achievements-heading"><p>WORKOUT TRACKER / {{ settings.language === 'de' ? 'ERFOLGE' : 'ACHIEVEMENTS' }}</p><h2>{{ t.title }}</h2><p>{{ t.intro }}</p></header>
        <AchievementSummary :progress="progress" :language="settings.language" full />
        <section class="achievement-panel">
          <div class="attendance-heading">
            <h2>{{ t.attendance }}</h2>
            <label>{{ t.month }}<select :value="attendance.month" @change="selectedMonth = ($event.target as HTMLSelectElement).value"><option v-for="month in progress.months" :key="month.month" :value="month.month">{{ formatAchievementDate(month.month, settings.language, true) }}</option></select></label>
          </div>
          <p><strong>{{ attendance.days }} / {{ attendance.totalDays }}</strong> {{ t.days }}</p>
          <progress :value="attendance.days" :max="attendance.totalDays" :aria-label="t.attendance" />
          <p class="muted">{{ t.target }}: {{ attendance.target }} {{ t.goal }}</p>
        </section>
        <section class="achievement-panel">
          <h2>{{ t.collection }}</h2>
          <AchievementGallery :medals="progress.medals" :catalog="catalog" :language="settings.language" />
        </section>
        <section class="achievement-panel">
          <h2>{{ t.records }}</h2>
          <p v-if="!records.length" class="muted">{{ t.noRecords }}</p>
          <div v-else class="record-list">
            <article v-for="record in records" :key="JSON.stringify([record.exerciseId, record.metric])" class="record-card">
              <img :src="medalImage(record.metric)" alt="" width="54" height="60" loading="lazy" />
              <div><h3>{{ exerciseName(record.exerciseId) }}</h3><p>{{ recordMetricLabel(record.metric, settings.language) }}</p></div>
              <strong>{{ formatRecordValue(record.metric, record.value, settings.language) }}</strong>
              <NuxtLink :to="`/workouts/${record.workoutId}`" :aria-label="`${t.workout}: ${exerciseName(record.exerciseId)}, ${recordMetricLabel(record.metric, settings.language)}`">{{ formatAchievementDate(record.date, settings.language) }}</NuxtLink>
            </article>
          </div>
        </section>
        <details class="achievement-panel"><summary>{{ t.rules }}</summary><p>{{ t.explanation }}</p><p>{{ t.recordRules }}</p><p>{{ t.history }}</p></details>
      </main>
    </div>
    <template #fallback><p>Workout Tracker</p></template>
  </ClientOnly>
</template>

<style scoped>
.achievements-page { max-width: 1200px; margin: 0 auto; padding: 2rem 1rem; display: grid; gap: 1.5rem; }
.achievements-heading { padding: 0.5rem 0; }
.achievements-heading > p:first-child { font-size: 0.75rem; font-weight: 800; letter-spacing: 0.12em; color: var(--color-primary); }
.achievements-heading h2 { font-size: clamp(2rem, 5vw, 3rem); margin: 0.8rem 0; letter-spacing: -0.055em; }
.achievements-heading p { color: var(--color-text-muted); line-height: 1.6; }
.achievement-panel { padding: 1.5rem; border: 1px solid var(--color-border); background: white; border-radius: 20px; min-width: 0; box-shadow: var(--shadow-panel); }
.achievement-panel h2 { font-size: 1.3rem; margin: 0 0 1.2rem; }
.attendance-heading { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; }
.attendance-heading h2 { margin: 0; }
.attendance-heading label { display: grid; gap: 0.3rem; font-size: 0.85rem; }
.attendance-heading select { padding: 0.7rem; border: 1px solid var(--color-border); border-radius: 10px; background: white; color: var(--color-text); max-width: 100%; }
.achievement-panel > progress { width: 100%; accent-color: var(--color-primary); }
.muted { color: var(--color-text-muted); font-size: 0.85rem; line-height: 1.6; }
.record-list { display: grid; gap: 0.75rem; }
.record-card { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 0.5rem 1rem; background: var(--color-surface-muted); border-radius: 14px; padding: 1rem; min-width: 0; overflow-wrap: anywhere; }
.record-card h3 { font-size: 1rem; margin: 0; }
.record-card p { margin: 0.35rem 0 0; font-size: 0.8rem; color: var(--color-text-muted); }
.record-card a { grid-column: 2 / -1; color: var(--color-primary); font-size: 0.8rem; }
.record-card strong { font-size: 1.15rem; }
details p { color: var(--color-text-muted); line-height: 1.7; font-size: 0.9rem; }
summary { cursor: pointer; font-weight: 600; }
@media (max-width: 560px) {
  .achievement-panel { padding: 1rem; }
  .record-card { grid-template-columns: auto minmax(0, 1fr); gap: 0.6rem; }
  .record-card strong { grid-column: 2; }
  .record-card img { grid-row: span 2; }
}
</style>
