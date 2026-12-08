<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import type { Exercise, WorkoutLanguage } from '~/composables/useWorkoutStorage'
import type { AchievementMedal } from '~/domain/achievements'
import { describeMedal, formatAchievementDate } from '~/utils/achievementPresentation'
import { createAchievementImage, shareAchievementImage } from '~/utils/achievementImage'
import { medalImage } from '~/utils/medalArtwork'

const props = defineProps<{ medals: AchievementMedal[]; catalog: Exercise[]; language: WorkoutLanguage }>()
const t = computed(() => ({
  en: {
    empty: 'Your medal shelf is ready for its first little champion.', hint: 'Improve a personal best, reach a streak milestone, or train on 80% of a month’s days.',
    view: 'View & share', earned: 'Earned', share: 'Share image', download: 'Download PNG', close: 'Close preview',
    preparing: 'Preparing your image...', error: 'The achievement image could not be created. Please try again.',
    shareError: 'Sharing failed. Try downloading the image instead.', retry: 'Try again', unlocked: 'Achievement unlocked!',
    shared: 'Image shared.', downloaded: 'Image download started.', cancelled: 'Sharing cancelled.',
    previous: 'Previous', next: 'Next', all: 'All medals', streaks: 'Streaks', records: 'Personal bests', consistency: 'Monthly medals',
    filter: 'Medal filter', preview: 'Achievement image preview', fallback: 'Uses native image sharing when supported; otherwise downloads a PNG.',
    noMatches: 'No medals in this category yet.'
  },
  de: {
    empty: 'Dein Medaillenregal wartet auf seinen ersten kleinen Champion.', hint: 'Verbessere eine Bestleistung, erreiche einen Serienmeilenstein oder trainiere an 80% der Tage eines Monats.',
    view: 'Ansehen & teilen', earned: 'Verdient am', share: 'Bild teilen', download: 'PNG herunterladen', close: 'Vorschau schließen',
    preparing: 'Dein Bild wird erstellt...', error: 'Das Erfolgsbild konnte nicht erstellt werden. Bitte versuche es erneut.',
    shareError: 'Teilen fehlgeschlagen. Versuche stattdessen, das Bild herunterzuladen.', retry: 'Erneut versuchen', unlocked: 'Medaille verdient!',
    shared: 'Bild geteilt.', downloaded: 'Bilddownload gestartet.', cancelled: 'Teilen abgebrochen.',
    previous: 'Zurück', next: 'Weiter', all: 'Alle Medaillen', streaks: 'Serien', records: 'Bestleistungen', consistency: 'Monatsmedaillen',
    filter: 'Medaillenfilter', preview: 'Vorschau des Erfolgsbildes', fallback: 'Nutzt das native Teilen von Bildern, wenn verfügbar; sonst wird ein PNG heruntergeladen.',
    noMatches: 'Noch keine Medaillen in dieser Kategorie.'
  }
}[props.language]))
const filter = ref<'all' | 'streaks' | 'records' | 'consistency'>('all')
const page = ref(0)
const selectedId = ref<string | null>(null)
const selected = computed(() => props.medals.find((medal) => medal.id === selectedId.value))
const filtered = computed(() => props.medals.filter((medal) => filter.value === 'all'
  || (filter.value === 'records' && 'exerciseId' in medal)
  || (filter.value === 'consistency' && medal.kind === 'consistency')
  || (filter.value === 'streaks' && ['daily', 'weekly', 'monthly'].includes(medal.kind))))
const pageCount = computed(() => Math.max(1, Math.ceil(filtered.value.length / 12)))
const visible = computed(() => filtered.value.slice(page.value * 12, (page.value + 1) * 12))
const describe = (medal: AchievementMedal) => describeMedal(medal, props.language, props.catalog)
const file = ref<File | null>(null)
const imageUrl = ref('')
const error = ref<'image' | 'share' | null>(null)
const status = ref<'shared' | 'downloaded' | 'cancelled' | null>(null)
const sharing = ref(false)
const attempt = ref(0)
const preview = ref<HTMLElement | null>(null)
const resetImage = () => {
  file.value = null
  if (imageUrl.value) URL.revokeObjectURL(imageUrl.value)
  imageUrl.value = ''
}
watch([filter, () => props.medals], () => { page.value = 0 })
watch(selectedId, async (id) => {
  if (!id) return
  await nextTick()
  preview.value?.scrollIntoView({ block: 'start' })
})
watch([selected, () => props.language, () => props.catalog, attempt], async ([medal], _, onCleanup) => {
  let cancelled = false
  onCleanup(() => { cancelled = true })
  resetImage()
  error.value = null
  status.value = null
  if (!medal) return
  try {
    const result = await createAchievementImage({
      kind: medal.kind, ...describe(medal),
      date: `${t.value.earned}: ${formatAchievementDate(medal.earnedOn, props.language)}`,
      heading: t.value.unlocked
    })
    if (cancelled) return
    file.value = result
    imageUrl.value = URL.createObjectURL(result)
  } catch (cause) {
    if (cancelled) return
    console.error('Achievement image generation failed', cause)
    error.value = 'image'
  }
})
onBeforeUnmount(resetImage)
const download = () => {
  const link = document.createElement('a')
  link.href = imageUrl.value
  link.download = file.value!.name
  document.body.append(link)
  link.click()
  link.remove()
  status.value = 'downloaded'
}
const share = async () => {
  if (!file.value || !selected.value || sharing.value) return
  sharing.value = true
  error.value = null
  status.value = null
  try {
    status.value = await shareAchievementImage(file.value, describe(selected.value).title, download)
  } catch (cause) {
    console.error('Achievement image sharing failed', cause)
    error.value = 'share'
  } finally {
    sharing.value = false
  }
}
</script>

<template>
  <div class="achievement-gallery">
    <div v-if="medals.length" class="medal-filters" role="group" :aria-label="t.filter">
      <button v-for="option in (['all', 'streaks', 'consistency', 'records'] as const)" :key="option" type="button" class="secondary-button" :class="{ chosen: filter === option }" :aria-pressed="filter === option" @click="filter = option">{{ t[option] }}</button>
    </div>
    <div v-if="!medals.length" class="medal-empty">
      <img :src="medalImage('consistency')" alt="" width="90" height="100" />
      <p><strong>{{ t.empty }}</strong></p><p>{{ t.hint }}</p>
    </div>
    <p v-else-if="!filtered.length">{{ t.noMatches }}</p>
    <div class="medal-grid">
      <article v-for="medal in visible" :key="medal.id" class="medal-card">
        <img :src="medalImage(medal.kind)" alt="" width="126" height="140" loading="lazy" />
        <h3>{{ describe(medal).title }}</h3>
        <p class="medal-subtitle">{{ describe(medal).subtitle }}</p>
        <p>{{ describe(medal).detail }}</p>
        <time :datetime="medal.earnedOn">{{ t.earned }}: {{ formatAchievementDate(medal.earnedOn, language) }}</time>
        <button type="button" class="secondary-button" :aria-label="`${t.view}: ${describe(medal).title}, ${describe(medal).subtitle}, ${medal.earnedOn}`" @click="selectedId = medal.id; status = null">{{ t.view }}</button>
      </article>
    </div>
    <div v-if="pageCount > 1" class="medal-pagination">
      <button class="secondary-button" type="button" :disabled="page === 0" @click="page--">{{ t.previous }}</button>
      <span>{{ page + 1 }} / {{ pageCount }}</span>
      <button class="secondary-button" type="button" :disabled="page + 1 >= pageCount" @click="page++">{{ t.next }}</button>
    </div>
    <section v-if="selected" ref="preview" class="share-preview" :aria-label="t.preview" aria-live="polite">
      <div class="share-heading"><h3>{{ describe(selected).title }} - {{ describe(selected).subtitle }}</h3><button class="secondary-button" type="button" @click="selectedId = null">{{ t.close }}</button></div>
      <img v-if="imageUrl" :src="imageUrl" :alt="`${describe(selected).title}: ${describe(selected).detail}`" class="share-image" width="1080" height="1350" />
      <p v-else-if="!error" role="status">{{ t.preparing }}</p>
      <p v-if="error" role="alert">{{ error === 'image' ? t.error : t.shareError }}</p>
      <button v-if="error === 'image'" type="button" class="secondary-button" @click="attempt++">{{ t.retry }}</button>
      <div class="share-actions">
        <button type="button" class="primary-button" :disabled="!file || sharing" @click="share">{{ t.share }}</button>
        <button type="button" class="secondary-button" :disabled="!file || sharing" @click="download">{{ t.download }}</button>
      </div>
      <p class="share-hint">{{ t.fallback }}</p>
      <p v-if="status" role="status">{{ t[status] }}</p>
    </section>
  </div>
</template>

<style scoped>
.medal-filters { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 1.2rem; }
.medal-filters .chosen { background: var(--color-primary); color: white; }
.medal-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 235px), 1fr)); gap: 1rem; }
.medal-card { display: flex; flex-direction: column; align-items: center; padding: 1.5rem; background: #fffcf6; border: 1px solid #eee6d8; border-radius: 20px; text-align: center; min-width: 0; overflow-wrap: anywhere; }
.medal-card h3 { margin: 0.8rem 0 0.4rem; font-size: 1.05rem; }
.medal-card p { color: var(--color-text-muted); font-size: 0.85rem; line-height: 1.6; margin: 0.3rem 0; }
.medal-card .medal-subtitle { color: var(--color-text); font-weight: 600; }
.medal-card time { font-size: 0.75rem; color: var(--color-text-muted); margin: auto 0 1rem; padding-top: 1rem; }
.medal-card button { width: 100%; }
.medal-empty { text-align: center; color: var(--color-text-muted); padding: 1.5rem; background: #f9f6ff; border: 1px dashed #c9b9ed; border-radius: 20px; }
.medal-empty img { opacity: 0.65; }
.medal-pagination { display: flex; justify-content: center; align-items: center; gap: 1rem; margin-top: 1rem; }
.share-preview { margin-top: 1.5rem; border: 2px solid var(--color-primary-soft); border-radius: 20px; padding: 1.25rem; background: white; overflow-wrap: anywhere; }
.share-heading { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 1rem; }
.share-heading h3 { margin: 0; }
.share-image { display: block; width: min(100%, 360px); height: auto; margin: 1.25rem auto; border-radius: 16px; box-shadow: var(--shadow-panel); }
.share-actions { display: flex; justify-content: center; flex-wrap: wrap; gap: 0.75rem; margin-top: 1rem; }
.share-hint { color: var(--color-text-muted); font-size: 0.8rem; text-align: center; line-height: 1.5; }
button:focus-visible { outline: 3px solid var(--color-primary); outline-offset: 3px; }
</style>
