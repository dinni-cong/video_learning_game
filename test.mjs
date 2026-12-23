import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chapters, cards, lessons, pages, parseChapter, loadCourse } from './src/course.js'
import {
  initial,
  addXP,
  schedule,
  streak,
  dueCards,
  dateKey,
  currentLesson,
  nextLesson,
} from './src/progress.js'

const bundled = Object.fromEntries(
  pages.map((page) => [
    '../wiki/' + page + '.md',
    readFileSync(new URL('./wiki/' + page + '.md', import.meta.url), 'utf8'),
  ]),
)
await loadCourse(bundled, false)

test('30 lessons pair distinct, complete concepts with quizzes', () => {
  assert.equal(chapters.length, 6)
  assert.equal(lessons.length, 30)
  assert.equal(cards.length, 60)
  for (const [i, c] of cards.entries()) {
    assert.equal(c.id, i)
    assert.ok(c.name && c.en && c.question && c.text && c.why && c.example)
    assert.equal(new Set(c.choices).size, 3)
    assert.ok(lessons[c.lid].cards.includes(c))
  }
})
test('missed concepts stay due through lesson retry and reset after review', () => {
  const missed = schedule(initial, 3, false, false)
  const retried = schedule(missed, 3, true, false)
  assert.deepEqual(dueCards(retried), [cards[3]])
  const done = schedule(retried, 3, true, true)
  assert.equal(done.scheduled[3].due, dateKey(1))
  assert.deepEqual(dueCards(done), [])
  const early = schedule(done, 3, true, true)
  assert.deepEqual(early, done)
  const repeatMiss = schedule(early, 3, false, true)
  assert.equal(repeatMiss.scheduled[3].step, -1)
})
test('spaced reviews follow daily intervals and remain capped at 30 days', () => {
  let d = initial
  for (const n of [1, 3, 7, 14, 30, 30]) {
    d = schedule(d, 12, true, true)
    assert.equal(d.scheduled[12].due, dateKey(n))
    d = { ...d, scheduled: { 12: { ...d.scheduled[12], due: dateKey() } } }
  }
})
test('streak includes yesterday until today is over and ignores earlier gaps', () => {
  const d = { ...initial, log: { [dateKey(-3)]: { xp: 10 }, [dateKey(-1)]: { xp: 15 } } }
  assert.equal(streak(d), 1)
  const today = addXP(addXP(d, 10), 5, 1)
  assert.equal(streak(today), 2)
  assert.equal(today.log[dateKey()].xp, 15)
  assert.equal(today.log[dateKey()].reviews, 1)
  assert.equal(today.log[dateKey()].sessions, 1)
})
test('chapter jumps, partial lessons and wrap around', () => {
  assert.equal(currentLesson(initial).id, 0)
  assert.equal(currentLesson({ ...initial, ci: 2, resume: { 13: { idx: 1 } } }).id, 13)
  assert.equal(nextLesson({ ...initial, done: [0, 1, 29] }, 29).id, 2)
  assert.equal(nextLesson({ ...initial, done: lessons.map((l) => l.id) }, 29), undefined)
})

test('Wiki choices and answer key control grading, including CRLF edits', () => {
  const edited = bundled['../wiki/Chapter-01.md']
    .replace('**정답** 2', '**정답** 3')
    .replace('3. 화면 비율', '3. 새 정답')
    .replaceAll('\n', '\r\n')
  const chapter = parseChapter(edited, 0)
  assert.equal(chapter.lessons[0].cards[0].choices[0], '새 정답')
  assert.throws(() => parseChapter(edited.replace('**정답** 3', '**정답** 4'), 0))
  assert.throws(() => parseChapter(edited.replace('### 02.', '### 01.'), 0))
  assert.throws(() => parseChapter(edited.slice(0, 900), 0))
})
