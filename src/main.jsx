import React, { useEffect, useState, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Map,
  BookOpen,
  ChartNoAxesColumn,
  RotateCcw,
  ChevronDown,
  ChevronRight,
  Pencil,
  Check,
  Play,
  Clock3,
  X,
  Bookmark,
  Search,
  ArrowRight,
  Layers,
  Settings,
  ExternalLink,
} from 'lucide-react'
import '@fontsource-variable/pretendard'
import '@fontsource-variable/outfit'
import '@fontsource/press-start-2p/latin-400.css'
import './style.css'
import Art from './Art'
import Study from './Study'
import { chapters, lessons, cards, loadCourse } from './course'
import { load, storageKey, dateKey, week, streak, dueCards, currentLesson, shuffle } from './progress'

const pages = [
  ['학습하기', Map],
  ['복습하기', RotateCcw],
  ['용어사전', BookOpen],
  ['학습 기록', ChartNoAxesColumn],
]
const number = (i) => String(i + 1).padStart(2, '0')
const total = (data) => Object.values(data.log).reduce((s, v) => s + v.xp, 0)
function Header({ data, page, go, open }) {
  return (
    <header>
      <div className="header-inner page">
        <button className="brand" onClick={() => go(0)}>
          <Art name="logo" size={41} />
          FrameUp
        </button>
        <nav aria-label="주요 메뉴">
          {pages.map(([label, Icon], i) => (
            <button
              key={label}
              className={page === i ? 'selected' : ''}
              aria-current={page === i ? 'page' : undefined}
              onClick={() => go(i)}
            >
              <Icon size={21} strokeWidth={2.4} />
              {label}
              {i === 1 && dueCards(data).length > 0 && <i className="alert" />}
            </button>
          ))}
        </nav>
        <div className="user">
          <button aria-label={'연속 학습 ' + streak(data) + '일'} onClick={() => go(3)}>
            <Art name="fire" size={26} />
            {streak(data)}일
          </button>
          <button aria-label={'누적 경험치 ' + total(data) + ' XP'} onClick={() => go(3)}>
            <Art name="star" size={26} />
            {total(data).toLocaleString()} XP
          </button>
          <button className="me" onClick={() => open('profile')} aria-label="내 프로필 설정">
            <span className="avatar">
              <Art name={data.avatar} size={29} />
            </span>
            <ChevronDown size={16} strokeWidth={2.8} />
          </button>
        </div>
      </div>
    </header>
  )
}

function Week({ data }) {
  return (
    <div className="week">
      {week().map((date, i) => {
        const done = data.log[date]?.xp > 0
        return (
          <div
            key={date}
            className={(date === dateKey() ? 'today ' : '') + (done ? 'studied' : '')}
            title={date + ' · ' + (data.log[date]?.xp || 0) + ' XP'}
          >
            <span>{'월화수목금토일'[i]}</span>
            <div>{done ? <Check size={16} strokeWidth={3.4} /> : <span />}</div>
          </div>
        )
      })}
    </div>
  )
}
function Daily({ data, open }) {
  const xp = data.log[dateKey()]?.xp || 0
  const reach = xp >= data.goal
  return (
    <section className="panel daily">
      <div className="between">
        <h2>
          <Art name="target" size={29} />
          오늘의 목표
        </h2>
        <button className="subtle" aria-label="오늘의 목표 변경" onClick={() => open('goal')}>
          <Pencil size={18} strokeWidth={2.3} />
        </button>
      </div>
      <div className="xp-block">
        <div>
          <div className="xp">
            <b>{xp}</b> / {data.goal} XP {reach && <Check size={20} color="#008d53" strokeWidth={3} />}
          </div>
          <div className="meter">
            <span style={{ width: Math.min((xp / data.goal) * 100, 100) + '%' }} />
          </div>
        </div>
        <Art name={reach ? 'trophy' : 'chest'} size={59} />
      </div>
      <Week data={data} />
    </section>
  )
}
function Chapters({ data, select }) {
  return (
    <section className="panel chapters">
      <h2>
        <Art name="map" size={29} />
        챕터 목록
      </h2>
      <div className="chapter-list">
        {chapters.map((ch, i) => {
          const active = data.ci === i,
            done = ch.lessons.every((l) => data.done.includes(l.id))
          return (
            <button
              key={ch.title}
              className={active ? 'active' : ''}
              aria-current={active ? 'step' : undefined}
              onClick={() => select(i)}
            >
              <span className={'number ' + (done ? 'isdone' : '')}>
                {done ? <Check size={17} strokeWidth={3} /> : i + 1}
              </span>
              <span>{ch.title}</span>
              {active && <ChevronRight size={19} strokeWidth={3} />}
            </button>
          )
        })}
      </div>
    </section>
  )
}
function LessonRow({ l, data, active, start }) {
  const done = data.done.includes(l.id),
    resume = data.resume[l.id]
  return (
    <button
      className={'lesson ' + (active ? 'active ' : '') + (done ? 'complete' : '')}
      onClick={() => start(l)}
    >
      <span className="lesson-art">
        <Art name={l.icon} size={53} />
      </span>
      <span className="lesson-info">
        <span className="topic">{l.title}</span>
        <span className="lesson-meta">
          <Clock3 size={15} strokeWidth={2.4} />
          {l.minutes}분<i />
          <Art name="star" size={16} />
          10 XP
        </span>
      </span>
      {active && !done && <span className="state">{resume ? '학습 중' : '시작하기'}</span>}
      <span className="round-action">
        {done ? (
          <Check strokeWidth={3.5} size={21} />
        ) : active ? (
          <Play size={18} strokeWidth={2.8} fill="currentColor" />
        ) : (
          <ChevronRight size={22} strokeWidth={2.6} />
        )}
      </span>
    </button>
  )
}
function Home({ data, start, open, select }) {
  const chapter = chapters[data.ci],
    current = currentLesson(data)
  const count = chapter.lessons.filter((l) => data.done.includes(l.id)).length
  const finished = count === chapter.lessons.length
  const act = data.resume[current.id]
    ? '이어서 학습하기'
    : finished
      ? '다시 학습하기'
      : count
        ? '다음 레슨 시작'
        : '학습 시작하기'
  return (
    <div className="columns">
      <div className="course">
        <section className="hero">
          <div className="hero-copy">
            <span className="chapter-tag">CHAPTER {number(data.ci)}</span>
            <h1>{chapter.title}</h1>
            <p>{chapter.desc}</p>
            <button className="btn gold hero-cta" onClick={() => start(current)}>
              <Play fill="currentColor" size={18} strokeWidth={3} />
              {act}
            </button>
          </div>
        </section>
        <div className="mobile-chapter between">
          <button className="small-btn" onClick={() => open('chapters')}>
            <Art name="map" />
            챕터 목록
            <ChevronDown size={16} />
          </button>
          <button onClick={() => open('goal')}>
            <Art name="target" size={21} />
            오늘 {data.log[dateKey()]?.xp || 0} / {data.goal} XP
          </button>
        </div>
        <div className="section-title between">
          <h2>
            <Art name="book" size={32} />
            레슨 목록
          </h2>
          <button className="wiki-button" onClick={() => open({ type: 'wiki', ci: data.ci })}>
            <BookOpen size={16} /> Wiki 자료
          </button>
          <div className="completion">
            <strong>{count}</strong> / {chapter.lessons.length} 완료
            <div className="meter">
              <span style={{ width: (count / chapter.lessons.length) * 100 + '%' }} />
            </div>
          </div>
        </div>
        <div className="lessons">
          {chapter.lessons.map((l) => (
            <LessonRow
              key={l.id}
              {...{ l, data, start }}
              active={(!finished || data.resume[l.id]) && l.id === current.id}
            />
          ))}
        </div>
        <div className="next-chapter">
          {data.ci < 5 && (
            <button className="text-btn" onClick={() => select(data.ci + 1)}>
              다음 챕터 <ArrowRight size={17} />
            </button>
          )}
        </div>
      </div>
      <aside>
        <Daily {...{ data, open }} />
        <Chapters {...{ data, select }} />
      </aside>
    </div>
  )
}
function Head({ icon, title, desc }) {
  return (
    <div className="view-title">
      <h1>
        <Art name={icon} size={40} />
        {title}
      </h1>
      <p>{desc}</p>
    </div>
  )
}
function Tabs({ tabs, index, set }) {
  return (
    <div className="tabs">
      {tabs.map((tab, i) => (
        <button key={i} onClick={() => set(i)} aria-pressed={index === i}>
          {tab}
        </button>
      ))}
    </div>
  )
}
function Star({ id, data, toggle }) {
  const saved = data.stars.includes(id)
  return (
    <button
      className={'bookmark ' + (saved ? 'saved' : '')}
      aria-label={saved ? '저장 해제' : '용어 저장'}
      aria-pressed={saved}
      onClick={() => toggle(id)}
    >
      <Bookmark size={22} fill={saved ? '#ffda58' : 'none'} />
    </button>
  )
}
function Library({ data, toggle, showCard, practice }) {
  const [q, setQ] = useState(''),
    [ci, setCI] = useState(-1),
    [tab, setTab] = useState(0)
  const norm = (s) => s.toLowerCase().replace(/\s/g, '')
  const visible = cards.filter(
    (c) =>
      (ci === -1 || ci === c.ci) &&
      (!tab || data.stars.includes(c.id)) &&
      norm(c.name + c.en + c.text).includes(norm(q)),
  )
  return (
    <div className="library">
      <Head
        icon="book"
        title="용어사전"
        desc="헷갈리는 개념을 찾아보고, 저장한 용어를 카드로 외워 보세요."
      />
      <div className="filters">
        <label className="search">
          <Search size={21} />
          <input
            type="search"
            value={q}
            placeholder="한국어나 영어로 검색해 보세요"
            aria-label="용어 검색"
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
        <select aria-label="챕터 선택" value={ci} onChange={(e) => setCI(+e.target.value)}>
          <option value="-1">전체 챕터</option>
          {chapters.map((ch, i) => (
            <option key={i} value={i}>
              {i + 1}. {ch.title}
            </option>
          ))}
        </select>
      </div>
      <div className="between lib-menu">
        <Tabs tabs={['전체 용어', '저장한 용어 ' + data.stars.length]} index={tab} set={setTab} />
        <button
          className="btn mint compact"
          disabled={!visible.length}
          onClick={() => practice(visible)}
        >
          <Layers size={18} />
          카드 학습 {visible.length}
        </button>
      </div>
      {visible.length === 0 ? (
        <Empty
          text={
            tab && !data.stars.length
              ? '책갈피를 눌러 용어를 저장해 보세요.'
              : '검색 결과가 없어요. 다른 검색어나 챕터를 골라 보세요.'
          }
        />
      ) : (
        <div className="word-grid">
          {visible.map((c) => (
            <div className="word" key={c.id}>
              <button onClick={() => showCard(c)}>
                <span className="eyebrow">CHAPTER {number(c.ci)}</span>
                <b>{c.name}</b>
                <small>{c.en}</small>
              </button>
              <Star id={c.id} {...{ data, toggle }} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
function Empty({ text, children }) {
  return (
    <div className="empty panel">
      <Art name="bot" size={64} />
      <h3>{text}</h3>
      {children}
    </div>
  )
}
function Review({ data, review, showCard, go }) {
  const [filter, setFilter] = useState(0)
  const scheduled = cards.filter((c) => data.scheduled[c.id])
  const due = dueCards(data),
    wrong = due.filter((c) => data.scheduled[c.id].miss)
  const upcoming = scheduled
    .filter((c) => !due.includes(c))
    .sort((a, b) => data.scheduled[a.id].due.localeCompare(data.scheduled[b.id].due))
  const items = [due, wrong, upcoming][filter]
  return (
    <div className="narrow">
      <Head
        icon="chest"
        title="복습하기"
        desc="틀린 문제는 바로, 맞힌 문제는 1일, 3일, 7일, 14일, 30일 간격으로 다시 만나요."
      />
      <div className="review-top">
        <Tabs
          tabs={['오늘 복습 ' + due.length, '오답 ' + wrong.length, '복습 예정 ' + upcoming.length]}
          index={filter}
          set={setFilter}
        />
      </div>
      {items.length ? (
        <>
          <div className="between review-start">
            <b>{filter === 2 ? '다음 복습 일정' : '문제당 +5 XP'}</b>
            <button className="btn gold compact" onClick={() => review(items)}>
              {filter === 2 ? '미리 연습하기' : '복습 시작'}
              <ArrowRight size={17} />
            </button>
          </div>
          <div className="review-list">
            {items.map((c) => (
              <button
                className="review-row"
                key={c.id}
                onClick={() => (filter === 2 ? showCard(c) : review([c]))}
              >
                <span className="eyebrow">
                  {filter === 2
                    ? data.scheduled[c.id].due.slice(5).replace('-', ' / ')
                    : data.scheduled[c.id].miss
                      ? '오답'
                      : '오늘'}
                </span>
                <span>{filter === 2 ? c.name : c.question}</span>
                <ChevronRight size={20} />
              </button>
            ))}
          </div>
        </>
      ) : (
        <Empty
          text={
            filter === 1
              ? '다시 풀 오답이 없어요.'
              : filter === 2
                ? '예정된 복습이 없어요.'
                : scheduled.length
                  ? '오늘 복습을 모두 마쳤어요!'
                  : '첫 레슨을 마치면 복습할 문제가 쌓여요.'
          }
        >
          <button className="btn mint compact" onClick={() => go(0)}>
            레슨 보러 가기
            <ArrowRight size={17} />
          </button>
        </Empty>
      )}
    </div>
  )
}
function Stats({ data, open, select }) {
  const logs = Object.values(data.log)
  return (
    <div className="stats">
      <Head icon="trophy" title="학습 기록" desc={data.name + '님의 학습 현황을 확인해 보세요.'} />
      <div className="stat-cards">
        {[
          ['fire', '연속 학습', streak(data) + '일'],
          ['star', '누적 경험치', total(data).toLocaleString() + ' XP'],
          ['book', '완료 레슨', data.done.length + ' / 30'],
          ['chest', '복습 정답', logs.reduce((a, v) => a + v.reviews, 0) + '개'],
        ].map(([icon, title, n]) => (
          <div className="panel" key={icon}>
            <Art name={icon} size={38} />
            <div>
              {title}
              <b>{n}</b>
            </div>
          </div>
        ))}
      </div>
      <div className="columns">
        <section className="panel stat-list">
          <h2>
            <Art name="map" size={30} />
            챕터별 진도
          </h2>
          {chapters.map((ch, i) => {
            const count = ch.lessons.filter((l) => data.done.includes(l.id)).length
            return (
              <button key={i} onClick={() => select(i)}>
                <span>
                  {i + 1}. {ch.title}
                </span>
                <div className="meter">
                  <span style={{ width: count * 20 + '%' }} />
                </div>
                <span>{count} / 5</span>
                <ChevronRight size={17} />
              </button>
            )
          })}
        </section>
        <aside>
          <Daily {...{ data, open }} />
          <button className="small-btn" onClick={() => open('profile')}>
            <Settings size={19} />
            프로필 설정
          </button>
        </aside>
      </div>
    </div>
  )
}

function Modal({ close, children, title }) {
  const ref = useRef()
  useEffect(() => {
    const d = ref.current
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      className="panel modal"
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="modal-inner">
        <div className="between modal-header">
          <h2>{title}</h2>
          <button className="subtle" aria-label="닫기" onClick={close}>
            <X size={24} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
function SettingsForm({ data, save, profile }) {
  const [name, setName] = useState(data.name),
    [goal, setGoal] = useState(data.goal),
    [avatar, setAvatar] = useState(data.avatar)
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        save({ name: name.trim() || data.name, goal, avatar })
      }}
    >
      {profile && (
        <>
          <label className="input-label">
            닉네임
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={14} />
          </label>
          <div className="avatars">
            {['bot', 'camera', 'star', 'dice', 'chip'].map((a, i) => (
              <button
                type="button"
                key={a}
                aria-label={['로봇', '카메라', '별', '주사위', '칩'][i] + ' 아바타'}
                aria-pressed={a === avatar}
                onClick={() => setAvatar(a)}
              >
                <Art name={a} size={34} />
              </button>
            ))}
          </div>
        </>
      )}
      <h3>하루에 얼마나 공부할까요?</h3>
      <p>레슨 하나를 완료하면 10 XP를 받아요.</p>
      <div className="goals">
        {[10, 20, 30, 50].map((n) => (
          <button type="button" key={n} onClick={() => setGoal(n)} aria-pressed={goal === n}>
            <Art name="star" size={19} />
            {n} XP <small>레슨 {n / 10}개</small>
            {goal === n && <Check size={18} />}
          </button>
        ))}
      </div>
      <button type="submit" className="btn mint full">
        저장하기
      </button>
      {profile && <small className="local">학습 기록은 이 브라우저에 저장돼요.</small>}
    </form>
  )
}
function Materials({ selection, startLesson }) {
  const chapter = chapters[selection.ci]
  const source = {
    wiki: 'GitHub Wiki에서 불러옴',
    cache: '마지막으로 저장한 Wiki 자료',
    bundle: '앱에 포함된 Wiki 자료',
  }
  return (
    <section className="materials">
      <h3>{chapter.title}</h3>
      <div className="material-source">
        {source[chapter.source]}
        {chapter.source !== 'bundle' && (
          <a href={chapter.url} target="_blank" rel="noopener noreferrer">
            원문 보기 <ExternalLink size={15} />
          </a>
        )}
      </div>
      {chapter.lessons.map((l) => (
        <details key={l.id} open={selection.lid === l.id}>
          <summary>{l.title}</summary>
          {l.cards.map((c) => (
            <article key={c.id}>
              <b>{c.name}</b> <small>{c.en}</small>
              <p>{c.text}</p>
              <p className="material-example">{c.example}</p>
            </article>
          ))}
          {startLesson && (
            <button className="btn mint compact" onClick={() => startLesson(l)}>
              이 레슨 풀기 <ArrowRight size={16} />
            </button>
          )}
        </details>
      ))}
      <div className="assignment">
        <b>챕터 실습</b>
        <p>{chapter.task}</p>
      </div>
    </section>
  )
}

function App({ linkedLesson }) {
  const [data, setData] = useState(() => {
      const saved = load()
      return linkedLesson ? { ...saved, ci: linkedLesson.ci, last: linkedLesson.id } : saved
    }),
    [page, setPage] = useState(0),
    [modal, open] = useState(null),
    [session, setSession] = useState(
      linkedLesson ? { lesson: linkedLesson, mode: 'lesson', key: 'linked' } : null,
    )
  const [canSave, storageOK] = useState(true)
  const [, setDay] = useState(dateKey)
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(data))
      storageOK(true)
    } catch {
      storageOK(false)
    }
  }, [data])
  useEffect(() => {
    const timer = setInterval(() => setDay(dateKey()), 30000)
    return () => clearInterval(timer)
  }, [])
  const close = () => open(null)
  const go = (p) => {
    close()
    setPage(p)
    setSession(null)
    window.scrollTo(0, 0)
  }
  const select = (ci) => {
    setData((d) => ({ ...d, ci }))
    go(0)
  }
  const toggle = (id) =>
    setData((d) => ({
      ...d,
      stars: d.stars.includes(id) ? d.stars.filter((v) => v !== id) : [...d.stars, id],
    }))
  const start = (l) => {
    setData((d) => ({ ...d, ci: l.ci, last: l.id }))
    setSession({ lesson: l, mode: 'lesson', key: Date.now() })
  }
  const review = (items) => setSession({ list: shuffle(items), mode: 'review', key: Date.now() })
  const practice = (items) => setSession({ list: shuffle(items), mode: 'flash', key: Date.now() })
  const showCard = (c) => open(c)
  const props = { data, start, select, toggle, open, go, review, practice, showCard }
  const View = [Home, Review, Library, Stats][page]
  return (
    <>
      {!canSave && (
        <div role="alert" className="warning">
          브라우저 저장소를 사용할 수 없어 창을 닫으면 기록이 사라져요.
        </div>
      )}
      {session ? (
        <Study key={session.key} {...{ ...props, setData, session, exit: () => setSession(null) }} />
      ) : (
        <>
          <Header {...{ data, page, go, open }} />
          <main className="page">
            <View {...props} />
          </main>
        </>
      )}
      {modal && (
        <Modal
          close={close}
          title={
            modal.type === 'wiki'
              ? 'Wiki 학습 자료'
              : modal === 'profile'
                ? '프로필 설정'
                : modal === 'goal'
                  ? '오늘의 목표'
                  : modal === 'chapters'
                    ? '챕터 선택'
                    : '용어 카드'
          }
        >
          {modal.type === 'wiki' ? (
            <Materials
              selection={modal}
              startLesson={
                session
                  ? null
                  : (l) => {
                      close()
                      start(l)
                    }
              }
            />
          ) : modal === 'chapters' ? (
            <Chapters {...{ data, select }} />
          ) : typeof modal === 'object' ? (
            <div className="term">
              <div className="between">
                <h2>{modal.name}</h2>
                <Star id={modal.id} {...{ data, toggle }} />
              </div>
              <div className="eng">{modal.en}</div>
              <p>{modal.text}</p>
              <div className="example">{modal.example}</div>
              <button
                className="btn mint full"
                onClick={() => {
                  close()
                  go(0)
                  start(lessons[modal.lid])
                }}
              >
                관련 레슨 학습하기
                <ArrowRight size={19} />
              </button>
            </div>
          ) : (
            <SettingsForm
              data={data}
              profile={modal === 'profile'}
              save={(patch) => {
                setData((d) => ({ ...d, ...patch }))
                close()
              }}
            />
          )}
        </Modal>
      )}
    </>
  )
}
const root = createRoot(document.getElementById('root'))
const bundled = import.meta.glob('../wiki/Chapter-*.md', {
  eager: true,
  query: '?raw',
  import: 'default',
})
async function bootstrap() {
  const loading = setTimeout(
    () =>
      root.render(
        <div className="loading-course" role="status">
          <Art name="book" size={40} />
          학습 자료를 불러오고 있어요.
        </div>,
      ),
    200,
  )
  await loadCourse(bundled, location.protocol !== 'file:' && navigator.onLine)
  clearTimeout(loading)
  const url = new URL(location.href)
  const linkedLesson = lessons[Number(url.searchParams.get('lesson')) - 1]
  if (linkedLesson && location.protocol !== 'file:') {
    url.searchParams.delete('lesson')
    history.replaceState(null, '', url)
  }
  root.render(<App linkedLesson={linkedLesson} />)
}
bootstrap()
