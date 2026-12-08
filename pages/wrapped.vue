<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { availableReviewYears, buildYearReview } from '~/domain/workout-wrapped'
import { localDateIso } from '~/domain/workout-domain'

const { settings, workouts, seedExercises, customExercises } = useWorkoutStorage()
const today = new Date()
const year = ref(today.getFullYear())
const slide = ref(0)
const slideCount = 6
const catalog = computed(() => [...seedExercises.value, ...customExercises.value])
const years = computed(() => availableReviewYears(workouts.value, today))
const review = computed(() => buildYearReview(workouts.value, catalog.value, year.value, today))
const translations = {
  en: {
    title: 'Your year. Your effort.', intro: 'Every round tells a story. This one is yours.',
    year: 'Review year', through: 'Through', fullYear: 'January 1 – December 31',
    empty: 'Your story is still unwritten.', emptyText: 'No saved workouts for this year yet. Try another year or record your first workout.',
    start: 'Record a workout', back: 'Previous', next: 'Next', restart: 'Replay',
    story: 'Year in review', chapter: 'Chapter', of: 'of',
    opening: 'YOU SHOWED UP', workouts: 'workouts', activeDays: 'training days',
    effort: 'ONE ROUND AT A TIME', effortTitle: 'Small reps. Big energy.',
    rounds: 'rounds recorded', reps: 'reps, counting both sides', holds: 'seconds of timed holds',
    volume: 'YOU MOVED MOUNTAINS', volumeTitle: 'That is a lot of lifting.',
    kg: 'kg of total lifting volume', volumeNote: 'Load × reps, including paired weights and alternating sides. Timed holds are excluded.',
    favorites: 'ON REPEAT', favoritesTitle: 'Your training heavy hitters.',
    appearances: 'workouts featuring this exercise', unknown: 'Unknown exercise',
    rhythm: 'YOU FOUND YOUR RHYTHM', streak: 'consecutive training days at your best',
    busiest: 'Busiest month', monthly: 'Workouts by month', noExercises: 'No exercise rounds recorded.',
    finale: 'THAT WAS YOUR YEAR', finaleTitle: 'Every session counted.',
    unique: 'different exercises', duration: 'recorded training minutes',
    durationNote: 'Only workouts with a saved duration are included.',
    durationCoverage: 'Workouts with a saved duration', noDuration: 'Workout durations were not recorded.',
    closing: 'More than numbers. A year of making time for yourself.',
    local: 'Your workouts. Your device. No uploads.'
  },
  de: {
    title: 'Dein Jahr. Dein Einsatz.', intro: 'Jede Runde erzählt eine Geschichte. Das ist deine.',
    year: 'Jahr auswählen', through: 'Stand', fullYear: '1. Januar – 31. Dezember',
    empty: 'Deine Geschichte beginnt noch.', emptyText: 'Für dieses Jahr gibt es noch keine gespeicherten Trainings. Wähle ein anderes Jahr oder starte dein erstes Training.',
    start: 'Training aufzeichnen', back: 'Zurück', next: 'Weiter', restart: 'Nochmal ansehen',
    story: 'Jahresrückblick', chapter: 'Kapitel', of: 'von',
    opening: 'DU WARST DABEI', workouts: 'Trainingseinheiten', activeDays: 'Trainingstage',
    effort: 'RUNDE FÜR RUNDE', effortTitle: 'Kleine Schritte. Große Energie.',
    rounds: 'aufgezeichnete Runden', reps: 'Wiederholungen, beide Seiten gezählt', holds: 'Sekunden mit Zeitmessung',
    volume: 'DU HAST BERGE BEWEGT', volumeTitle: 'Ganz schön viel bewegt.',
    kg: 'kg gesamtes Trainingsvolumen', volumeNote: 'Last × Wiederholungen, inklusive beider Gewichte und abwechselnder Seiten. Zeitübungen zählen nicht zum Volumen.',
    favorites: 'IMMER WIEDER', favoritesTitle: 'Deine Trainingsfavoriten.',
    appearances: 'Trainings mit dieser Übung', unknown: 'Unbekannte Übung',
    rhythm: 'DEIN RHYTHMUS', streak: 'aufeinanderfolgende Trainingstage als längste Serie',
    busiest: 'Aktivster Monat', monthly: 'Trainings pro Monat', noExercises: 'Keine Übungsrunden aufgezeichnet.',
    finale: 'DAS WAR DEIN JAHR', finaleTitle: 'Jedes Training zählt.',
    unique: 'verschiedene Übungen', duration: 'aufgezeichnete Trainingsminuten',
    durationNote: 'Nur Trainings mit gespeicherter Dauer werden berücksichtigt.',
    durationCoverage: 'Trainings mit gespeicherter Dauer', noDuration: 'Es wurden keine Trainingszeiten aufgezeichnet.',
    closing: 'Mehr als Zahlen. Ein Jahr, in dem du dir Zeit für dich genommen hast.',
    local: 'Deine Trainings. Dein Gerät. Keine Uploads.'
  }
} as const
const t = computed(() => translations[settings.value.language])
const locale = computed(() => settings.value.language === 'de' ? 'de-DE' : 'en-US')
const number = (value: number) => new Intl.NumberFormat(locale.value, { maximumFractionDigits: 1 }).format(value)
const monthName = (index: number, short = false) => new Intl.DateTimeFormat(locale.value, { month: short ? 'short' : 'long' }).format(new Date(year.value, index, 1))
const endDate = computed(() => new Intl.DateTimeFormat(locale.value, { dateStyle: 'long' }).format(new Date(`${localDateIso(today)}T00:00:00`)))
const exerciseName = (id: string) => catalog.value.find((exercise) => exercise.id === id)?.name || t.value.unknown
const move = (offset: number) => { slide.value = Math.max(0, Math.min(slideCount - 1, slide.value + offset)) }
let touchStart: { x: number; y: number } | null = null
const onTouchStart = (event: TouchEvent) => {
  const touch = event.touches[0]
  touchStart = touch ? { x: touch.clientX, y: touch.clientY } : null
}
const onTouchEnd = (event: TouchEvent) => {
  const touch = event.changedTouches[0]
  if (touch && touchStart) {
    const dx = touch.clientX - touchStart.x
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(touch.clientY - touchStart.y)) move(dx < 0 ? 1 : -1)
  }
  touchStart = null
}
watch(year, () => { slide.value = 0 })
</script>

<template>
  <ClientOnly>
  <div>
    <AppHeader active-page="wrapped" />
    <main class="wrapped-page">
      <div class="wrapped-heading">
        <div>
          <h2>{{ t.title }}</h2>
          <p>{{ t.intro }}</p>
        </div>
        <label class="wrapped-year">
          {{ t.year }}
          <select v-model.number="year">
            <option v-for="option in years" :key="option" :value="option">{{ option }}</option>
          </select>
        </label>
      </div>
      <p class="wrapped-period">{{ year === today.getFullYear() ? `${t.through} ${endDate}` : t.fullYear }}</p>

      <section v-if="!review.workouts" class="wrapped-empty">
        <h3>{{ t.empty }}</h3>
        <p>{{ t.emptyText }}</p>
        <NuxtLink to="/" class="primary-button">{{ t.start }}</NuxtLink>
      </section>

      <section
        v-else
        class="wrapped-player"
        :aria-label="t.story"
        tabindex="0"
        @keydown.left.prevent="move(-1)"
        @keydown.right.prevent="move(1)"
        @touchstart.passive="onTouchStart"
        @touchend.passive="onTouchEnd"
        @touchcancel="touchStart = null"
      >
        <div class="wrapped-progress" role="group" :aria-label="t.chapter">
          <button
            v-for="index in slideCount" :key="index" type="button"
            :class="{ selected: slide === index - 1 }"
            :aria-label="`${t.chapter} ${index} ${t.of} ${slideCount}`"
            :aria-current="slide === index - 1 ? 'step' : undefined"
            @click="slide = index - 1"
          ><span /></button>
        </div>

        <div class="wrapped-story" :class="`wrapped-theme-${slide}`" aria-live="polite" aria-atomic="true">
          <div class="wrapped-art" aria-hidden="true" />
          <div class="wrapped-story-content">
            <p class="wrapped-brand">WORKOUT WRAPPED / {{ year }}</p>
            <template v-if="slide === 0">
              <p class="wrapped-eyebrow">{{ t.opening }}</p>
              <h3 class="wrapped-number">{{ number(review.workouts) }}</h3>
              <p class="wrapped-big-label">{{ t.workouts }}.</p>
              <p class="wrapped-callout">{{ number(review.activeDays) }} {{ t.activeDays }}.</p>
            </template>
            <template v-else-if="slide === 1">
              <p class="wrapped-eyebrow">{{ t.effort }}</p>
              <h3>{{ t.effortTitle }}</h3>
              <dl class="wrapped-stats">
                <div><dt>{{ t.rounds }}</dt><dd>{{ number(review.rounds) }}</dd></div>
                <div><dt>{{ t.reps }}</dt><dd>{{ number(review.reps) }}</dd></div>
                <div v-if="review.holdSeconds"><dt>{{ t.holds }}</dt><dd>{{ number(review.holdSeconds) }}</dd></div>
              </dl>
            </template>
            <template v-else-if="slide === 2">
              <p class="wrapped-eyebrow">{{ t.volume }}</p>
              <h3>{{ t.volumeTitle }}</h3>
              <p class="wrapped-number wrapped-volume">{{ number(review.volumeKg) }}</p>
              <p class="wrapped-big-label">{{ t.kg }}</p>
              <p class="wrapped-note">{{ t.volumeNote }}</p>
            </template>
            <template v-else-if="slide === 3">
              <p class="wrapped-eyebrow">{{ t.favorites }}</p>
              <h3>{{ t.favoritesTitle }}</h3>
              <ol v-if="review.topExercises.length" class="wrapped-ranking">
                <li v-for="(exercise, index) in review.topExercises" :key="exercise.id">
                  <span class="wrapped-rank">{{ index + 1 }}</span>
                  <span>{{ exerciseName(exercise.id) }}</span>
                  <strong :aria-label="`${exercise.count} ${t.appearances}`">{{ number(exercise.count) }}</strong>
                </li>
              </ol>
              <p v-else>{{ t.noExercises }}</p>
              <p class="wrapped-note">{{ t.appearances }}</p>
            </template>
            <template v-else-if="slide === 4">
              <p class="wrapped-eyebrow">{{ t.rhythm }}</p>
              <h3>{{ number(review.longestStreak) }}</h3>
              <p class="wrapped-big-label">{{ t.streak }}</p>
              <div class="wrapped-months" role="list" :aria-label="t.monthly">
                <div v-for="(count, index) in review.months" :key="index" role="listitem" :aria-label="`${monthName(index)}: ${count}`">
                  <span class="wrapped-bar-track" aria-hidden="true">
                    <span :style="{ height: `${count / Math.max(...review.months, 1) * 100}%` }" />
                  </span>
                  <span aria-hidden="true">{{ monthName(index, true) }}</span>
                </div>
              </div>
              <p v-if="review.busiestMonth !== null" class="wrapped-callout">{{ t.busiest }}: {{ monthName(review.busiestMonth) }}</p>
            </template>
            <template v-else>
              <p class="wrapped-eyebrow">{{ t.finale }}</p>
              <h3>{{ t.finaleTitle }}</h3>
              <dl class="wrapped-stats wrapped-summary">
                <div><dt>{{ t.workouts }}</dt><dd>{{ number(review.workouts) }}</dd></div>
                <div><dt>{{ t.unique }}</dt><dd>{{ number(review.uniqueExercises) }}</dd></div>
                <div v-if="review.workoutsWithDuration"><dt>{{ t.duration }}</dt><dd>{{ number(review.durationSeconds / 60) }}</dd></div>
              </dl>
              <p class="wrapped-note">
                {{ review.workoutsWithDuration ? t.durationNote : t.noDuration }}
                <template v-if="review.workoutsWithDuration">
                  {{ t.durationCoverage }}: {{ review.workoutsWithDuration }}/{{ review.workouts }}.
                </template>
              </p>
              <p class="wrapped-callout">{{ t.closing }}</p>
            </template>
          </div>
        </div>

        <div class="wrapped-controls">
          <button type="button" class="secondary-button" :disabled="slide === 0" @click="move(-1)">{{ t.back }}</button>
          <span>{{ slide + 1 }} / {{ slideCount }}</span>
          <button v-if="slide < slideCount - 1" type="button" class="primary-button" @click="move(1)">{{ t.next }}</button>
          <button v-else type="button" class="primary-button" @click="slide = 0">{{ t.restart }}</button>
        </div>
      </section>
      <p class="wrapped-local">{{ t.local }}</p>
    </main>
  </div>
    <template #fallback>
      <p class="wrapped-local" role="status">Workout Wrapped</p>
    </template>
  </ClientOnly>
</template>

<style scoped>
.wrapped-page { max-width: 960px; margin: 0 auto; padding: 2rem 1rem; }
.wrapped-heading { display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap; }
.wrapped-heading h2 { margin: 0; font-size: clamp(1.7rem, 4vw, 2.5rem); letter-spacing: -0.05em; }
.wrapped-heading p, .wrapped-period, .wrapped-local { color: var(--color-text-muted); }
.wrapped-year { display: grid; gap: 0.4rem; font-size: 0.85rem; font-weight: 600; }
.wrapped-year select { padding: 0.65rem 2rem 0.65rem 0.8rem; border: 1px solid var(--color-border); border-radius: 10px; background: white; color: var(--color-text); }
.wrapped-period { font-size: 0.85rem; }
.wrapped-player { overflow: hidden; border-radius: 24px; background: #171322; box-shadow: var(--shadow-panel); }
.wrapped-progress { display: flex; gap: 0.4rem; padding: 0.3rem 1.2rem; }
.wrapped-progress button { flex: 1; min-height: 44px; padding: 0; background: transparent; }
.wrapped-progress span { display: block; height: 4px; background: #625e6b; border-radius: 4px; }
.wrapped-progress .selected span { background: #c9ff63; }
.wrapped-story { position: relative; overflow: hidden; min-height: 530px; color: #171322; background: #c9ff63; }
.wrapped-story-content { position: relative; z-index: 1; padding: clamp(1.5rem, 5vw, 3rem); overflow-wrap: anywhere; }
.wrapped-art { position: absolute; width: 460px; height: 460px; right: -230px; bottom: -240px; border: 65px solid currentColor; border-radius: 50%; opacity: 0.12; pointer-events: none; }
.wrapped-brand { margin: 0 0 3rem; font-size: 0.75rem; letter-spacing: 0.15em; font-weight: 800; }
.wrapped-eyebrow { font-size: 0.8rem; letter-spacing: 0.16em; font-weight: 800; }
.wrapped-story h3 { margin: 1rem 0; max-width: 650px; font-size: clamp(2.2rem, 6vw, 4rem); line-height: 1.05; letter-spacing: -0.05em; }
.wrapped-story .wrapped-number { margin: 0; font-size: clamp(5rem, 16vw, 9rem); font-weight: 900; line-height: 1.05; letter-spacing: -0.07em; }
.wrapped-story .wrapped-volume { margin-top: 1.5rem; font-size: clamp(3rem, 10vw, 6.5rem); }
.wrapped-big-label { margin: 0.5rem 0 1.5rem; font-size: clamp(1.3rem, 3vw, 2rem); font-weight: 700; max-width: 600px; }
.wrapped-callout { font-size: 1.2rem; font-weight: 650; max-width: 550px; }
.wrapped-note { max-width: 580px; font-size: 0.85rem; line-height: 1.6; }
.wrapped-theme-1 { background: #c4b5fd; }
.wrapped-theme-2 { background: #ff9879; }
.wrapped-theme-3 { background: #171322; color: #c9ff63; }
.wrapped-theme-4 { background: #b6e4ff; }
.wrapped-theme-5 { background: #f9b9d1; }
.wrapped-stats { display: flex; flex-wrap: wrap; gap: 1.5rem 3rem; margin: 2rem 0; }
.wrapped-stats div { display: flex; flex-direction: column-reverse; gap: 0.4rem; max-width: 240px; }
.wrapped-stats dd { margin: 0; font-size: clamp(2.3rem, 6vw, 4rem); font-weight: 850; letter-spacing: -0.05em; }
.wrapped-stats dt { font-size: 0.9rem; }
.wrapped-ranking { list-style: none; padding: 0; margin: 2rem 0 1rem; }
.wrapped-ranking li { display: grid; grid-template-columns: 2rem 1fr auto; align-items: center; gap: 0.8rem; padding: 0.8rem 0; border-bottom: 1px solid #c9ff6340; font-size: clamp(1rem, 3vw, 1.4rem); }
.wrapped-rank { opacity: 0.6; }
.wrapped-months { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 0.5rem; margin: 2rem 0; }
.wrapped-months > div { min-width: 0; text-align: center; font-size: 0.65rem; }
.wrapped-months > div > span:last-child { display: block; overflow: hidden; margin-top: 0.5rem; }
.wrapped-bar-track { display: flex; align-items: end; height: 100px; border-bottom: 1px solid #17132250; }
.wrapped-bar-track > span { display: block; width: 100%; background: #171322; border-radius: 5px 5px 0 0; }
.wrapped-controls { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; padding: 1rem; color: white; }
.wrapped-controls > span { font-size: 0.85rem; white-space: nowrap; }
.wrapped-controls .primary-button { background: #c9ff63; color: #171322; }
.wrapped-controls .secondary-button { background: #373240; color: white; }
.wrapped-player:focus-visible, .wrapped-player button:focus-visible, .wrapped-year select:focus-visible { outline: 3px solid var(--color-primary); outline-offset: 3px; }
.wrapped-progress button:focus-visible { outline-color: #c9ff63; outline-offset: -3px; }
.wrapped-empty { padding: 3rem 1.5rem; border-radius: 24px; background: white; text-align: center; }
.wrapped-empty h3 { font-size: 1.8rem; }
.wrapped-empty p { line-height: 1.6; }
.wrapped-local { text-align: center; font-size: 0.8rem; margin-top: 1.5rem; }
@media (max-width: 480px) {
  .wrapped-story { min-height: 550px; }
  .wrapped-brand { margin-bottom: 2.5rem; }
  .wrapped-months { gap: 0.25rem; }
  .wrapped-stats { gap: 1.2rem; }
}
</style>
