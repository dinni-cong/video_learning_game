import React, { useEffect, useState } from 'react'
import {
  ArrowRight,
  ArrowLeft,
  Check,
  X,
  Bookmark,
  BookOpen,
  RotateCcw,
  Play,
  Pause,
  Lightbulb,
  Eye,
} from 'lucide-react'
import Art from './Art'
import { cards } from './course'
import { addXP, schedule, shuffle, nextLesson } from './progress'

function Frames() {
  const [frame, change] = useState(1),
    [playing, play] = useState(false)
  useEffect(() => {
    if (!playing) return
    const id = setInterval(() => change((f) => (f % 24) + 1), 100)
    return () => clearInterval(id)
  }, [playing])
  return (
    <div className="lab">
      <div className="sky" role="img" aria-label={'공의 움직임, ' + frame + '번째 프레임'}>
        <div
          className="ball"
          style={{
            left: 3 + frame * 3.7 + '%',
            bottom: 8 + Math.round(Math.abs(Math.sin(((frame - 1) * Math.PI) / 12)) * 55) + '%',
          }}
        />
      </div>
      <div className="lab-controls">
        <button
          className="subtle"
          onClick={() => play(!playing)}
          aria-label={playing ? '멈추기' : '재생하기'}
        >
          {playing ? <Pause size={20} /> : <Play size={20} fill="currentColor" />}
        </button>
        <input
          aria-label="프레임 이동"
          type="range"
          min="1"
          max="24"
          value={frame}
          onChange={(e) => {
            play(false)
            change(+e.target.value)
          }}
        />
        <b>{frame} / 24장</b>
      </div>
    </div>
  )
}
function FPS() {
  const [fps, setFPS] = useState(24),
    [frames, setFrames] = useState(48)
  return (
    <div className="lab">
      <label className="lab-controls">
        프레임{' '}
        <input
          aria-label="총 프레임 수"
          type="range"
          min="12"
          max="240"
          step="12"
          value={frames}
          onChange={(e) => setFrames(+e.target.value)}
        />
        <b>{frames}장</b>
      </label>
      <label className="lab-controls">
        FPS{' '}
        <input
          aria-label="초당 프레임 수"
          type="range"
          min="6"
          max="60"
          step="6"
          value={fps}
          onChange={(e) => setFPS(+e.target.value)}
        />
        <b>{fps} FPS</b>
      </label>
      <strong>
        {frames} ÷ {fps} = {+(frames / fps).toFixed(2)}초
      </strong>
    </div>
  )
}
function Size() {
  const [index, set] = useState(0)
  const [x, y] = [
    [1920, 1080],
    [1080, 1920],
    [1080, 1080],
    [3840, 2160],
  ][index]
  return (
    <div className="lab size-lab">
      <div
        className="screen"
        style={{ width: Math.min(x / y, 1) * 110, height: Math.min(y / x, 1) * 110 }}
      >
        <Art name="bot" size={36} />
      </div>
      <div>
        <div className="tabs">
          {['16:9', '9:16', '1:1', '16:9 UHD'].map((r, i) => (
            <button key={r} aria-pressed={index === i} onClick={() => set(i)}>
              {r}
            </button>
          ))}
        </div>
        <strong>
          {x} × {y} = {(x * y).toLocaleString()} 픽셀
        </strong>
      </div>
    </div>
  )
}
function RGB() {
  const [colors, set] = useState([255, 120, 85])
  return (
    <div className="lab rgb">
      <div className="swatch" style={{ background: 'rgb(' + colors.join(',') + ')' }} />
      <div>
        {colors.map((v, i) => (
          <label className="lab-controls" key={i}>
            {'RGB'[i]}
            <input
              type="range"
              max="255"
              value={v}
              onChange={(e) => set(colors.map((k, j) => (i === j ? +e.target.value : k)))}
            />
            <b>{v}</b>
          </label>
        ))}
      </div>
    </div>
  )
}
function Order() {
  const [ordered, set] = useState([])
  const steps = ['텍스트 조건 준비', '잠재 영상 생성', '프레임 복원', '영상 저장']
  return (
    <div className="lab">
      <b>
        {ordered.length < 4
          ? '올바른 순서대로 눌러 보세요.'
          : ordered.every((v, i) => v === i)
            ? '정확해요!'
            : '예시를 보고 다시 시도해 보세요.'}
      </b>
      <div className="order">
        {[2, 0, 3, 1].map((i) => (
          <button key={i} disabled={ordered.includes(i)} onClick={() => set([...ordered, i])}>
            {ordered.includes(i) ? ordered.indexOf(i) + 1 + '. ' : ''}
            {steps[i]}
          </button>
        ))}
        <button onClick={() => set([])} aria-label="다시 시도">
          <RotateCcw size={16} />
        </button>
      </div>
    </div>
  )
}
function Project() {
  const [list, set] = useState([])
  return (
    <div className="lab checks">
      <b>실전 과제 · 5초 영상 제작 점검표</b>
      {[
        '9:16 화면에 담을 한 가지 동작을 정했어요.',
        '입력 자료의 권리와 모델 이용 조건을 확인했어요.',
        '생성 설정을 적고 결과를 프레임별로 살폈어요.',
        '소리와 자막을 맞춘 뒤 실제 기기에서 재생했어요.',
      ].map((s, i) => (
        <label key={i}>
          <input
            type="checkbox"
            checked={list.includes(i)}
            onChange={() => set(list.includes(i) ? list.filter((k) => k !== i) : [...list, i])}
          />
          {s}
        </label>
      ))}
      {list.length === 4 && <b>점검 완료!</b>}
    </div>
  )
}
const labs = { frames: Frames, fps: FPS, size: Size, rgb: RGB, order: Order, project: Project }
const choices = () => shuffle([0, 1, 2])

export default function Study({ data, setData, session, exit, go, start, toggle, open }) {
  const { mode, lesson, list } = session
  const studying = mode === 'lesson',
    flash = mode === 'flash'
  const [state, setState] = useState(
    () =>
      (studying && data.resume[lesson.id]) || {
        idx: 0,
        queue: (studying ? lesson.cards : list).map((c) => c.id),
        picked: null,
        order: choices(),
        right: 0,
        miss: 0,
        reveal: false,
        finished: false,
      },
  )
  const { idx, queue, picked, order, finished, miss, right, reveal } = state
  const offset = studying ? 2 : 0
  const reading = idx < offset,
    answered = picked !== null,
    correct = picked === 0
  const c = cards[queue[reading ? idx : idx - offset]]
  const saved = c && data.stars.includes(c.id),
    Lab = c && labs[c.lab]
  const isLast = idx === queue.length + offset - 1
  const next = studying && nextLesson(data, lesson.id)
  useEffect(() => {
    const y = window.scrollY
    window.scrollTo(0, 0)
    return () => window.scrollTo(0, y)
  }, [])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [idx, finished])
  function update(patch, apply) {
    const s = { ...state, ...patch }
    setState(s)
    setData((old) => {
      let d = apply ? apply(old) : old
      if (!studying) return d
      const resume = { ...d.resume }
      if (s.finished) {
        delete resume[lesson.id]
        const done = d.done.includes(lesson.id) ? d.done : [...d.done, lesson.id]
        return addXP({ ...d, resume, done }, 10)
      }
      resume[lesson.id] = s
      return { ...d, resume }
    })
  }
  function answer(option) {
    if (answered) return
    const hit = option === 0
    update(
      {
        picked: option,
        miss: miss + Number(!hit),
        right: right + Number(hit),
        queue: studying && !hit ? [...queue, c.id] : queue,
      },
      (d) => {
        const changed = schedule(d, c.id, hit, !studying)
        return !studying && hit ? addXP(changed, 5, 1) : changed
      },
    )
  }
  function advance() {
    if (isLast && !reading) update({ finished: true })
    else update({ idx: idx + 1, picked: null, order: choices(), reveal: false })
  }
  function again() {
    setState({ ...state, queue: shuffle(queue), idx: 0, reveal: false, finished: false })
  }
  const label = studying ? lesson.title : flash ? '카드 학습' : '복습 퀴즈'
  const max = queue.length + offset
  return (
    <main className="study">
      <div className="study-head">
        <button className="subtle" onClick={exit} aria-label="학습 닫기">
          <X size={26} />
        </button>
        <b>{label}</b>
        <div className="meter">
          <span style={{ width: (finished ? 100 : ((idx + Number(answered)) / max) * 100) + '%' }} />
        </div>
        <span>
          {finished ? max : idx + 1} / {max}
        </span>
      </div>
      {finished ? (
        <div className="panel result">
          <Art name={flash ? 'book' : 'trophy'} size={95} />
          <h1>{flash ? '카드 학습 완료!' : studying ? '레슨 완료!' : '복습 완료!'}</h1>
          <p>
            {flash
              ? queue.length + '개의 용어를 살펴봤어요.'
              : studying
                ? lesson.title
                : right + ' / ' + queue.length + ' 문제를 맞혔어요.'}
          </p>
          {!flash && (
            <strong>
              <Art name="star" size={27} />+{studying ? 10 : right * 5} XP
            </strong>
          )}
          {!flash && (
            <p>
              {miss
                ? '틀린 문제는 복습하기에서 다시 만나요.'
                : studying
                  ? data.done.length === 30
                    ? '모든 레슨을 완료했어요!'
                    : '두 문제를 한 번에 맞혔어요!'
                  : '다음 복습 일정이 정해졌어요.'}
            </p>
          )}
          <div className="actions">
            <button className="small-btn" onClick={exit}>
              {studying ? '레슨 목록' : '목록으로'}
            </button>
            {studying && next ? (
              <button className="btn gold" onClick={() => start(next)}>
                다음 레슨
                <ArrowRight size={19} />
              </button>
            ) : flash ? (
              <button className="btn mint" onClick={again}>
                다시 보기
                <RotateCcw size={17} />
              </button>
            ) : (
              <button className="btn mint" onClick={() => go(studying ? 3 : 0)}>
                {studying ? '학습 기록' : '학습 홈'}
                <ArrowRight size={17} />
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="panel lesson-screen">
          <div className="between">
            <span className="eyebrow">
              {flash
                ? 'FLASH CARD'
                : reading
                  ? '개념 ' + (idx + 1) + ' / 2'
                  : studying && idx - offset >= 2
                    ? '다시 도전'
                    : studying
                      ? '퀴즈 ' + (idx - 1) + ' / 2'
                      : '복습 퀴즈'}
            </span>
            {(reading || answered || reveal) && (
              <button
                className="wiki-button"
                onClick={() => open({ type: 'wiki', ci: c.ci, lid: c.lid })}
              >
                <BookOpen size={16} />
                Wiki 자료
              </button>
            )}
            <button
              className={'bookmark ' + (saved ? 'saved' : '')}
              aria-label={saved ? '용어 저장 해제' : '용어 저장'}
              aria-pressed={saved}
              onClick={() => toggle(c.id)}
            >
              <Bookmark size={22} fill={saved ? '#ffda58' : 'none'} />
            </button>
          </div>
          {reading || flash ? (
            <div className="reading">
              <h1>{c.name}</h1>
              <div className="eng">{c.en}</div>
              {!flash || reveal ? (
                <>
                  <p>{c.text}</p>
                  <div className="example">
                    <Lightbulb size={21} />
                    <span>{c.example}</span>
                  </div>
                  {Lab && reading && <Lab key={c.id} />}
                </>
              ) : (
                <div className="recall">
                  <Art name="bot" size={69} />
                  <p>뜻을 떠올린 뒤 확인해 보세요.</p>
                </div>
              )}
            </div>
          ) : (
            <>
              <h1 className="question">{c.question}</h1>
              <div className="answers">
                {order.map((j, i) => (
                  <button
                    key={j}
                    aria-label={c.choices[j]}
                    disabled={answered}
                    className={answered ? (j === 0 ? 'correct' : j === picked ? 'wrong' : '') : ''}
                    onClick={() => answer(j)}
                  >
                    <span>{i + 1}</span>
                    {c.choices[j]}
                    {answered && (j === 0 ? <Check /> : j === picked ? <X /> : null)}
                  </button>
                ))}
              </div>
              {answered && (
                <div role="status" className={'feedback ' + (correct ? 'hit' : '')}>
                  <strong>
                    {correct
                      ? '정답이에요!'
                      : studying
                        ? '한 번 더 풀어 볼게요.'
                        : '다음에 다시 도전해 보세요.'}
                  </strong>
                  <div>{c.why}</div>
                </div>
              )}
            </>
          )}
          <div className="actions">
            {idx > 0 && !answered && (reading || flash || (studying && idx === 2)) && (
              <button className="small-btn" onClick={() => update({ idx: idx - 1, reveal: false })}>
                <ArrowLeft size={16} />
                이전
              </button>
            )}
            {flash && !reveal ? (
              <button className="btn mint" onClick={() => update({ reveal: true })}>
                <Eye size={19} />뜻 확인하기
              </button>
            ) : (
              (reading || answered || flash) && (
                <button className="btn gold" onClick={advance}>
                  {isLast ? '결과 보기' : reading && idx === 1 ? '퀴즈 풀기' : '다음'}
                  <ArrowRight size={19} />
                </button>
              )
            )}
          </div>
        </div>
      )}
    </main>
  )
}
