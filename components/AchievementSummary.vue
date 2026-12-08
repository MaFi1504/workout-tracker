<script setup lang="ts">
import { computed } from 'vue'
import type { WorkoutLanguage } from '~/composables/useWorkoutStorage'
import type { buildAchievements } from '~/domain/achievements'
import { formatAchievementDate } from '~/utils/achievementPresentation'

const props = defineProps<{ progress: ReturnType<typeof buildAchievements>; language: WorkoutLanguage; full?: boolean }>()
const t = computed(() => ({
  en: {
    title: 'Little steps. Lasting wins.', intro: 'Your consistency, celebrated.',
    collection: 'Medals & personal bests', daily: 'Daily streak', weekly: 'Weekly streak', monthly: 'Monthly streak',
    current: 'Current', longest: 'Longest', dailyUnit: 'days', weeklyUnit: 'weeks', monthlyUnit: 'months',
    attendance: 'This month', days: 'training days', goal: 'days to earn the monthly medal',
    note: 'One workout makes a day count. Weeks start on Monday. Weekly and monthly streaks need at least one workout per period. Current streaks include the previous period while this one is still open.',
    best: 'Most active month', medals: 'earned medals', target: 'Monthly medal target',
    rest: 'Rest days are part of training, too. Streaks are a celebration, not an obligation.'
  },
  de: {
    title: 'Kleine Schritte. Große Erfolge.', intro: 'Deine Beständigkeit verdient Applaus.',
    collection: 'Medaillen & persönliche Bestleistungen', daily: 'Tägliche Serie', weekly: 'Wöchentliche Serie', monthly: 'Monatliche Serie',
    current: 'Aktuell', longest: 'Längste Serie', dailyUnit: 'Tage', weeklyUnit: 'Wochen', monthlyUnit: 'Monate',
    attendance: 'Dieser Monat', days: 'Trainingstage', goal: 'Tage bis zur Monatsmedaille',
    note: 'Ein Training zählt als aktiver Tag. Wochen beginnen montags. Für Wochen- und Monatsserien reicht ein Training pro Zeitraum. Aktuelle Serien zählen den vorherigen Zeitraum mit, solange der aktuelle noch offen ist.',
    best: 'Aktivster Monat', medals: 'verdiente Medaillen', target: 'Ziel für die Monatsmedaille',
    rest: 'Auch Ruhetage gehören zum Training. Serien sind ein Grund zur Freude, keine Pflicht.'
  }
}[props.language]))
const kinds = ['daily', 'weekly', 'monthly'] as const
const unit = (kind: typeof kinds[number], value: number) => value === 1
  ? { en: { daily: 'day', weekly: 'week', monthly: 'month' }, de: { daily: 'Tag', weekly: 'Woche', monthly: 'Monat' } }[props.language][kind]
  : t.value[`${kind}Unit`]
</script>

<template>
  <section class="achievement-summary" :aria-label="t.title">
    <div class="summary-heading">
      <div><h2>{{ t.title }}</h2><p>{{ t.intro }}</p></div>
      <NuxtLink v-if="!full" to="/achievements" class="secondary-button">{{ t.collection }} ({{ progress.medals.length }})</NuxtLink>
      <span v-else class="summary-count">{{ progress.medals.length }} {{ t.medals }}</span>
    </div>
    <div class="streak-grid">
      <article v-for="kind in kinds" :key="kind" class="streak-card" :class="`streak-${kind}`">
        <h3>{{ t[kind] }}</h3>
        <strong>{{ progress[kind].current }} <small>{{ unit(kind, progress[kind].current) }}</small></strong>
        <span>{{ t.current }}</span>
        <p>{{ t.longest }}: <b>{{ progress[kind].longest }}</b> {{ unit(kind, progress[kind].longest) }}</p>
      </article>
      <article class="streak-card streak-attendance">
        <h3>{{ t.attendance }}</h3>
        <strong>{{ progress.currentMonth.days }}<small> / {{ progress.currentMonth.totalDays }}</small></strong>
        <span>{{ t.days }}</span>
        <progress :value="progress.currentMonth.days" :max="progress.currentMonth.target" :aria-label="t.target" />
        <p>{{ Math.max(0, progress.currentMonth.target - progress.currentMonth.days) }} {{ t.goal }}</p>
      </article>
    </div>
    <p v-if="progress.bestMonth.days" class="summary-best">
      {{ t.best }}: {{ formatAchievementDate(progress.bestMonth.month, language, true) }}
      ({{ progress.bestMonth.days }}/{{ progress.bestMonth.totalDays }} {{ t.days }})
    </p>
    <details v-if="full"><summary>{{ language === 'de' ? 'So werden Serien gezählt' : 'How streaks are counted' }}</summary><p>{{ t.note }}</p></details>
    <p class="summary-rest">{{ t.rest }}</p>
  </section>
</template>

<style scoped>
.achievement-summary { padding: 1.5rem; border: 1px solid var(--color-border); border-radius: 20px; background: white; box-shadow: var(--shadow-panel); }
.summary-heading { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; margin-bottom: 1.25rem; }
.summary-heading h2 { margin: 0; font-size: 1.35rem; letter-spacing: -0.035em; }
.summary-heading p { color: var(--color-text-muted); margin: 0.4rem 0 0; }
.summary-count { font-weight: 700; color: var(--color-primary); }
.streak-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1rem; }
.streak-card { display: flex; flex-direction: column; border-radius: 16px; padding: 1.2rem; min-width: 0; }
.streak-card h3 { font-size: 0.85rem; margin: 0 0 0.9rem; }
.streak-card strong { font-size: 2.5rem; letter-spacing: -0.06em; }
.streak-card small { font-size: 0.95rem; letter-spacing: 0; font-weight: 500; }
.streak-card > span { font-size: 0.75rem; margin-top: 0.2rem; }
.streak-card p { margin: auto 0 0; padding-top: 1rem; font-size: 0.85rem; line-height: 1.5; }
.streak-daily { background: #fff1d2; color: #784b13; }
.streak-weekly { background: #def6eb; color: #245c4b; }
.streak-monthly { background: #eee7ff; color: #554184; }
.streak-attendance { background: #ffe8f0; color: #883e59; }
.streak-attendance progress { width: 100%; height: 0.5rem; margin-top: 0.9rem; accent-color: #b74873; }
.summary-best, details { font-size: 0.9rem; margin-top: 1rem; }
details p { max-width: 800px; line-height: 1.6; color: var(--color-text-muted); }
summary { cursor: pointer; }
.summary-rest { font-size: 0.8rem; color: var(--color-text-muted); margin: 1rem 0 0; line-height: 1.5; }
@media (max-width: 900px) { .streak-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 430px) { .achievement-summary { padding: 1rem; } .streak-grid { gap: 0.6rem; } .streak-card { padding: 0.9rem; } .streak-card strong { font-size: 2rem; } }
</style>
