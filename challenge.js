// Everyone flying on the same UTC date receives the same arena and draft.
export const day = new Date().toISOString().slice(0, 10)
const number = Math.floor(Date.parse(day) / 86400000)
export const dailyRegion = number % 6
export const dailyRule = ['Crosswind', 'Hot pursuit', 'Glass cannon'][
  Math.floor(number / 6) % 3
]
export const rules = {
  Crosswind: 'Faster strafing enemies',
  'Hot pursuit': 'Faster enemy volleys',
  'Glass cannon': 'Both sides deal 50% more damage',
}
export function seededRandom(wave) {
  let state = (number * 37 + wave * 197) >>> 0
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
}
export function recordKey(daily) {
  return daily ? 'echo-daily-' + day : 'echo-best'
}
