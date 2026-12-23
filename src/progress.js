import { cards, lessons } from './course.js'
export const storageKey = 'frameup.study.v1'
export const initial = {
  name: '학습자',
  avatar: 'bot',
  goal: 30,
  ci: 0,
  done: [],
  stars: [],
  log: {},
  scheduled: {},
  resume: {},
  last: null,
}
export function load() {
  try {
    return { ...initial, ...JSON.parse(localStorage.getItem(storageKey) || '{}') }
  } catch {
    return initial
  }
}
const format = new Intl.DateTimeFormat('sv-SE', { year: 'numeric', month: '2-digit', day: '2-digit' })
export function dateKey(offset = 0) {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return format.format(d)
}
export function week() {
  const start = (new Date().getDay() + 6) % 7
  return Array.from({ length: 7 }, (_, i) => dateKey(i - start))
}
export function streak(data) {
  let n = 0,
    offset = data.log[dateKey()]?.xp ? 0 : -1
  while (data.log[dateKey(offset - n)]?.xp) n++
  return n
}
export function dueCards(data) {
  return cards
    .filter((c) => data.scheduled[c.id]?.due <= dateKey())
    .sort(
      (a, b) =>
        Number(data.scheduled[b.id].miss) - Number(data.scheduled[a.id].miss) ||
        data.scheduled[a.id].due.localeCompare(data.scheduled[b.id].due),
    )
}
export const currentLesson = (data, ci = data.ci) => {
  const list = lessons.filter((l) => l.ci === ci)
  return (
    list.find((l) => l.id === data.last && data.resume[l.id]) ||
    list.find((l) => data.resume[l.id]) ||
    list.find((l) => !data.done.includes(l.id)) ||
    list[0]
  )
}
export function nextLesson(data, id) {
  const inOrder = [...lessons.slice(id + 1), ...lessons.slice(0, id)]
  return inOrder.find((l) => !data.done.includes(l.id))
}
export function addXP(data, points, reviews = 0) {
  const today = dateKey(),
    prev = data.log[today] || { xp: 0, reviews: 0, sessions: 0 }
  return {
    ...data,
    log: {
      ...data.log,
      [today]: {
        xp: prev.xp + points,
        reviews: prev.reviews + reviews,
        sessions: prev.sessions + (reviews ? 0 : 1),
      },
    },
  }
}
export function schedule(data, id, correct, review) {
  const prev = data.scheduled[id]
  // An initial miss stays available for a dedicated review after lesson retries.
  if (correct && prev && (!review || prev.due > dateKey())) return data
  const step = correct ? Math.min((prev?.step ?? -1) + 1, 4) : -1
  const entry = { step, miss: !correct, due: dateKey(correct ? [1, 3, 7, 14, 30][step] : 0) }
  return { ...data, scheduled: { ...data.scheduled, [id]: entry } }
}
export function shuffle(list) {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}
