export const chapters = []
export const lessons = []
export const cards = []
const repository = 'dinni-cong/video_learning_game'
const icons = [
  ['film', 'monitor', 'palette', 'folder', 'camera'],
  ['chip', 'book', 'layers', 'spark', 'film'],
  ['book', 'camera', 'monitor', 'layers', 'film'],
  ['folder', 'chip', 'dice', 'layers', 'spark'],
  ['layers', 'monitor', 'chip', 'folder', 'spark'],
  ['monitor', 'film', 'camera', 'book', 'trophy'],
]
const labs = { 0: 'frames', 1: 'fps', 2: 'size', 3: 'size', 5: 'rgb', 40: 'order', 59: 'project' }
export const pages = icons.map((_, i) => 'Chapter-' + String(i + 1).padStart(2, '0'))

// The printed numbers are stable IDs, including for progress saved by the original app.
function numberedTitle(line, id) {
  const match = line.match(/^(\d+)\. (.+)$/)
  if (!match || Number(match[1]) !== id + 1) throw new Error('Unexpected Wiki ID ' + (id + 1))
  return match[2]
}
function field(line, prefix) {
  if (!line?.startsWith(prefix) || !line.slice(prefix.length).trim()) {
    throw new Error('Missing field: ' + prefix)
  }
  return line.slice(prefix.length).trim()
}
function parseCard(block, ci, lid, id) {
  const lines = block
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
  const name = numberedTitle(lines[0], id)
  const en = lines[1]?.match(/^\*(.+)\*$/)?.[1]
  const text = lines[2]
  const example = field(lines[3], '> **예시** ')
  const question = field(lines[4], '**문제** ')
  const choices = [1, 2, 3].map((n) => field(lines[n + 4], n + '. '))
  const key = lines[10]?.match(/^\*\*정답\*\* ([123])$/)
  const why = lines.slice(11, -1).join(' ')
  if (
    !en ||
    !text ||
    new Set(choices).size !== 3 ||
    !key ||
    !why ||
    lines[8] !== '<details>' ||
    !lines[9]?.startsWith('<summary>') ||
    lines.at(-1) !== '</details>'
  ) {
    throw new Error('Invalid Wiki quiz ' + (id + 1))
  }
  // The quiz shuffles indices, storing index 0 for a correct answer across sessions.
  const [correct] = choices.splice(Number(key[1]) - 1, 1)
  choices.unshift(correct)
  return { id, ci, lid, name, en, text, example, question, choices, why, lab: labs[id] }
}
export function parseChapter(markdown, ci) {
  if (!markdown || markdown.length > 150000) throw new Error('Invalid chapter size')
  const [intro, ...blocks] = markdown.replace(/\r\n?/g, '\n').trim().split(/^## /m)
  const [heading, desc, practice] = intro
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
  const title = field(heading, '# ')
  const task = field(practice, '> **챕터 실습** ')
  if (!desc || blocks.length !== icons[ci].length) throw new Error('Incomplete chapter ' + (ci + 1))
  const lessons = blocks.map((block, i) => {
    const id = ci * 5 + i
    const [heading, ...concepts] = block.split(/^### /m)
    const title = numberedTitle(heading.split('\n')[0], id)
    if (concepts.length !== 2) throw new Error('Incomplete lesson ' + (id + 1))
    const cards = concepts.map((chunk, j) => parseCard(chunk, ci, id, id * 2 + j))
    return { id, ci, i, title, icon: icons[ci][i], minutes: id === 24 || id === 29 ? 4 : 3, cards }
  })
  return { title, desc, task, lessons, url: 'https://github.com/' + repository + '/wiki/' + pages[ci] }
}

async function readChapter(ci, bundled, online) {
  const file = pages[ci] + '.md'
  const key = 'frameup.wiki.v1.' + file
  if (online) {
    try {
      const response = await fetch('https://raw.githubusercontent.com/wiki/' + repository + '/' + file, {
        signal: AbortSignal.timeout(3000),
        cache: 'no-cache',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
      })
      if (!response.ok) throw new Error(String(response.status))
      const markdown = await response.text()
      const chapter = parseChapter(markdown, ci)
      try {
        localStorage.setItem(key, markdown)
      } catch {
        /* Session still has the validated content. */
      }
      return { ...chapter, source: 'wiki' }
    } catch {
      // Each chapter can recover independently if a Wiki edit is incomplete.
    }
  }
  try {
    const cached = localStorage.getItem(key)
    if (cached) return { ...parseChapter(cached, ci), source: 'cache' }
  } catch {
    /* Offline copies also work with storage disabled. */
  }
  return { ...parseChapter(bundled['../wiki/' + file], ci), source: 'bundle' }
}

// Freeze the selected materials for the whole session so a Wiki edit cannot change
// the answer while someone is taking a quiz.
export async function loadCourse(bundled, online) {
  const loaded = await Promise.all(pages.map((_, ci) => readChapter(ci, bundled, online)))
  chapters.splice(0, chapters.length, ...loaded)
  lessons.splice(0, lessons.length, ...chapters.flatMap((ch) => ch.lessons))
  cards.splice(0, cards.length, ...lessons.flatMap((l) => l.cards))
}
