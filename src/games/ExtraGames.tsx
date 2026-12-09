import { Gravity, Patch, Echo } from './CreativeGames'
import { useEffect, useRef, useState } from 'react'
import type { GameProps } from '../core/types'
import './extras.css'

const rounds = {
  target: { title: 'Hit the target', instruction: 'Hit as many targets as you can in 30 seconds.' },
  arithmetic: { title: 'Solve the sum', instruction: 'Pick the correct answer or press 1–4. You have 30 seconds.' },
  colors: { title: 'Follow the ink', instruction: 'Choose the ink color or press 1–4. Ignore what the word says.' },
} as const
type Game = keyof typeof rounds
const seconds = 30
const colors = ['Coral', 'Mint', 'Gold', 'Blue']
const inks = ['#ff9e89', '#a8f0c0', '#ffda8c', '#89cafd']
const random = (limit: number) => Math.floor(Math.random() * limit)
function challenge() {
  const a = 1 + random(19), b = 1 + random(19), answer = random(4)
  return { a, b, answer, word: random(4), x: 12 + random(76), y: 12 + random(76),
    choices: Array.from({ length: 4 }, (_, index) => a + b + (index - answer) * 2) }
}

function Extra({ game, paused, onStart, onFinish, sound }: GameProps & { game: Game }) {
  const [active, setActive] = useState(false)
  const [question, setQuestion] = useState(challenge)
  const [score, setScore] = useState(0)
  const [time, setTime] = useState(seconds)
  const [response, setResponse] = useState<{ id: number; correct: boolean; x: number; y: number } | null>(null)
  const round = useRef({ points: 0, time: seconds, hits: 0, misses: 0 })
  const focusArea = useRef<HTMLDivElement>(null)
  const callbacks = useRef({ onFinish, sound })
  callbacks.current = { onFinish, sound }

  useEffect(() => {
    if (!active || paused) return
    let previous = performance.now()
    const timer = setInterval(() => {
      const now = performance.now()
      const state = round.current
      state.time -= (now - previous) / 1000
      previous = now
      setTime(Math.max(0, Math.ceil(state.time)))
      if (state.time > 0) return
      clearInterval(timer)
      setActive(false)
      callbacks.current.onFinish({
        gameId: game, duration: seconds, completed: true, timestamp: new Date().toISOString(),
        metrics: { score: state.points, hits: state.hits, misses: state.misses },
      })
    }, 33)
    return () => clearInterval(timer)
  }, [active, paused, game])

  function start() {
    round.current = { points: 0, time: seconds, hits: 0, misses: 0 }
    setQuestion(challenge())
    setScore(0)
    setTime(seconds)
    setResponse(null)
    setActive(true)
    onStart()
  }

  function answer(correct: boolean) {
    if (!active || paused || round.current.time <= 0) return
    const state = round.current
    if (correct) { state.points += 10; state.hits++ }
    else state.misses++
    setResponse(previous => ({ id: (previous?.id ?? 0) + 1, correct, x: question.x, y: question.y }))
    setScore(state.points)
    callbacks.current.sound(correct ? 540 : 170)
    setQuestion(challenge())
  }

  useEffect(() => {
    if (active) focusArea.current?.focus({ preventScroll: true })
  }, [active])

  const rules = rounds[game]
  const aiming = game === 'target'
  const options = game === 'arithmetic' ? question.choices : colors
  return <section className="extra-game">
    {!active ? <div className="game-instructions">
      <h2>{rules.title}</h2><p>{rules.instruction}</p><button className="button" onClick={start}>Start game</button>
    </div> : <>
      <div className="game-hud" data-time-low={time<=5}>
        <span className="hud-score">SCORE <b>{score}</b></span>
        <span className="game-timer"><progress aria-label="Time remaining" value={time} max={seconds}/>{time}s</span>
        <span className="extra-feedback" role="status">{response ? response.correct ? '+10' : 'Miss' : ''}</span>
      </div>
      <div className={'extra-field ' + (response ? response.correct ? 'answer-correct' : 'answer-miss' : '')}
        ref={focusArea} tabIndex={-1} onKeyDown={event => {
          if (aiming || event.repeat || !/^[1-4]$/.test(event.key)) return
          event.preventDefault()
          answer(Number(event.key) - 1 === question.answer)
        }}>
        {response && <span key={response.id} className={'answer-feedback ' + (aiming ? 'target-feedback' : '')}
          style={aiming ? { left: response.x + '%', top: response.y + '%' } : undefined} aria-hidden="true">
          <i/>{response.correct ? '+10' : '×'}
        </span>}
        {aiming ? <button className="aim-dot" aria-label="Target"
          style={{ left: question.x + '%', top: question.y + '%' }} onClick={() => answer(true)}>⊕</button> : <>
          <h2 key={response?.id} className={'challenge-question'+(game==='colors'?' ink-sample':'')} style={game === 'colors' ? { color: inks[question.answer] } : undefined}>
            {game === 'arithmetic' ? <>{question.a}{' '}<span className="math-operator">+</span>{' '}{question.b}</> : colors[question.word].toUpperCase()}
          </h2>
          <div className="extra-choices">{options.map((option, index) => <button type="button" key={index}
            aria-keyshortcuts={String(index + 1)} onClick={() => answer(index === question.answer)}>
            <kbd aria-hidden="true">{index + 1}</kbd>{option}
          </button>)}</div>
        </>}
      </div>
    </>}
  </section>
}

export const G0 = (props: GameProps) => <Extra {...props} game="target"/>
export const G1 = (props: GameProps) => <Extra {...props} game="arithmetic"/>
export const G2 = (props: GameProps) => <Extra {...props} game="colors"/>
export const G3 = (props: GameProps) => <Gravity {...props}/>
export const G4 = (props: GameProps) => <Patch {...props}/>
export const G5 = (props: GameProps) => <Echo {...props}/>
