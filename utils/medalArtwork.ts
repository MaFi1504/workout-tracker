import type { MedalKind } from '../domain/achievements'

const colors: Record<MedalKind, [string, string, string]> = {
  daily: ['#ffb648', '#fff1be', '#dd7640'],
  weekly: ['#68c9ab', '#dbfff0', '#238475'],
  monthly: ['#b2a1ed', '#eee7ff', '#7963ba'],
  consistency: ['#f68eaf', '#ffe1eb', '#c65880'],
  weight: ['#f2bd50', '#fff1c8', '#b9862e'],
  volume: ['#7dbaf3', '#e3f3ff', '#3b83c6'],
  reps: ['#b5cb67', '#f1fad2', '#7a933b'],
  hold: ['#b4a1ef', '#f2eaff', '#7963ba']
}

export const medalSvg = (kind: MedalKind) => {
  const [main, light, dark] = colors[kind]
  const ears = kind === 'weekly' || kind === 'reps'
    ? `<ellipse cx="70" cy="48" rx="12" ry="25" fill="${light}"/><ellipse cx="110" cy="48" rx="12" ry="25" fill="${light}"/><path d="M70 31v21m40-21v21" stroke="${main}" stroke-width="7" stroke-linecap="round"/>`
    : kind === 'monthly'
      ? `<circle cx="56" cy="57" r="16" fill="${light}"/><circle cx="124" cy="57" r="16" fill="${light}"/><circle cx="56" cy="57" r="8" fill="${main}"/><circle cx="124" cy="57" r="8" fill="${main}"/>`
      : `<path d="m52 67 5-30 27 23m12 0 27-23 5 30" fill="${light}" stroke="${dark}" stroke-width="3" stroke-linejoin="round"/>`
  const crown = kind === 'weight' || kind === 'consistency'
    ? `<path d="m72 44-4-20 15 9 7-15 8 15 15-9-5 20z" fill="#ffe17b" stroke="${dark}" stroke-width="3" stroke-linejoin="round"/>`
    : ''
  const emblem = kind === 'consistency'
    ? '<path d="M90 128c-26-16-16-30-6-24l6 5 6-5c10-6 20 8-6 24" fill="#d64e7e"/>'
    : kind === 'weight' || kind === 'volume'
      ? `<path d="M69 121h42m-42-9v18m-6-15v12m48-15v18m6-15v12" fill="none" stroke="${dark}" stroke-width="6" stroke-linecap="round"/>`
      : `<path d="m90 111 4 8 9 1-7 6 2 9-8-4-8 4 2-9-7-6 9-1z" fill="${dark}"/>`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="200" viewBox="0 0 180 200">
    <path d="m49 118-14 66 27-10 18 20 12-64m36-12 17 66-28-10-17 20-13-64" fill="${dark}"/>
    <path d="m52 133-8 37 17-7 12 13 8-40m47-3 9 37-18-7-11 13-9-40" fill="${main}"/>
    <path d="m90 8 17 10 20 1 10 17 17 10 1 20 10 17-10 17-1 20-17 10-10 17-20 1-17 10-17-10-20-1-10-17-17-10-1-20-10-17 10-17 1-20 17-10 10-17 20-1z" fill="${main}" stroke="${dark}" stroke-width="3"/>
    <circle cx="90" cy="83" r="58" fill="${light}" stroke="${dark}" stroke-width="2"/>
    ${ears}<ellipse cx="90" cy="83" rx="43" ry="37" fill="${light}"/>
    ${crown}
    <circle cx="73" cy="81" r="4" fill="#382a42"/><circle cx="107" cy="81" r="4" fill="#382a42"/>
    <circle cx="62" cy="93" r="7" fill="#f3a5ab" opacity=".8"/><circle cx="118" cy="93" r="7" fill="#f3a5ab" opacity=".8"/>
    <path d="M81 93q9 12 18 0" fill="none" stroke="#382a42" stroke-width="3" stroke-linecap="round"/>
    ${emblem}
    <path d="m26 24 2 6 6 2-6 2-2 6-2-6-6-2 6-2zm127 109 2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="${dark}"/>
  </svg>`
}
export const medalImage = (kind: MedalKind) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(medalSvg(kind))}`
