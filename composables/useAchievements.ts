import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { Ref } from 'vue'
import type { Exercise, Workout } from './useWorkoutStorage'
import { buildAchievements } from '../domain/achievements'
import { localDateIso } from '../domain/workout-domain'

export const useAchievements = (workouts: Ref<Workout[]>, catalog: Ref<Exercise[]>) => {
  const now = ref(new Date())
  const refresh = () => {
    const next = new Date()
    if (localDateIso(next) !== localDateIso(now.value)) now.value = next
  }
  const progress = computed(() => buildAchievements(workouts.value, catalog.value, now.value))
  let timer: ReturnType<typeof setInterval> | undefined
  onMounted(() => {
    refresh()
    timer = setInterval(refresh, 60000)
    window.addEventListener('focus', refresh)
  })
  onBeforeUnmount(() => {
    clearInterval(timer)
    window.removeEventListener('focus', refresh)
  })
  return { progress, refresh }
}
