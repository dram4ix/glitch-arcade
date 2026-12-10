import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity, ArrowDownUp, AudioLines, Award, Blocks, Calculator, CircleDot,
  Crosshair, Diamond, Gamepad2, Grid3X3, Keyboard, Palette, Play, RotateCcw, Route,
  Waves, Zap,
} from 'lucide-react'
import type { GameId, GameResult } from './core/types'
import { ACHIEVEMENTS, type SessionAward } from './core/progress'
import { endTitles, isCoilDay, isMode, MODES } from './games/coilRules'

const edition = {
  reaction: { color: '#ff9a8a', icon: Activity, controls: 'Tap or press Space' },
  'type-or-die': { color: '#84e6ca', icon: Keyboard, controls: 'Type a falling word' },
  memory: { color: '#f6d484', icon: Grid3X3, controls: 'Tap tiles or use 1–9' },
  bounce: { color: '#83dffc', icon: CircleDot, controls: 'Drag or use A / D' },
  'one-button-hero': { color: '#ffb79a', icon: Route, controls: 'Tap or hold Space to jump' },
  dodge: { color: '#c2b4ff', icon: Diamond, controls: 'Drag or use WASD' },
  target: { color: '#ff9b87', icon: Crosshair, controls: 'Tap or click the target' },
  arithmetic: { color: '#f0be8e', icon: Calculator, controls: 'Tap an answer or use 1–4' },
  colors: { color: '#d4ee99', icon: Palette, controls: 'Tap an ink color or use 1–4' },
  higher: { color: '#b5aeff', icon: ArrowDownUp, controls: 'Tap or press Space to flip' },
  rhythm: { color: '#94e6d4', icon: Zap, controls: 'Tap a tile to rotate it' },
  odd: { color: '#90d7fc', icon: AudioLines, controls: 'Tap tiles or use WASD' },
  blockworks: { color: '#ffd6a0', icon: Blocks, controls: 'Build with colored wool' },
  'neon-coil': { color: '#95efbe', icon: Waves, controls: 'Swipe or use WASD' },
  'shift-maze': { color: '#e0d1a0', icon: Gamepad2, controls: 'Use the arrow keys' },
} satisfies Record<GameId, { color: string; icon: typeof Gamepad2; controls: string }>

export function gameTheme(id: GameId) {
  return { '--game-accent': edition[id].color } as CSSProperties
}

export function GameMark({ id }: { id: GameId }) {
  const Icon = edition[id].icon
  return <div className="game-mark" aria-hidden="true"><Icon size={26} strokeWidth={1.45}/></div>
}

export function GameControls({ id }: { id: GameId }) {
  return <div className="game-controls">
    <span><Gamepad2 size={16} aria-hidden="true"/>{edition[id].controls}</span>
    <span><kbd>Esc</kbd> Pause</span>
  </div>
}

const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 })
const format = (value: number | string, unit = '') =>
  typeof value === 'number' && Number.isFinite(value) ? number.format(value) + unit : String(value)

function resultDetails(result: GameResult): [string, string][] {
  const m = result.metrics
  const details: [string, string][] = []
  const add = (label: string, key: string, unit = '') => {
    if (m[key] !== undefined) details.push([label, format(m[key], unit)])
  }
  switch (result.gameId) {
    case 'reaction':
      add('Fastest', 'bestMs', ' ms')
      add('False starts', 'falseStarts')
      add('Measurements (ms)', 'measurements')
      break
    case 'type-or-die':
      add('Speed', 'wpm', ' WPM')
      add('Accuracy', 'accuracy', '%')
      if (m.combo !== undefined) details.push(['Best combo', '×' + format(m.combo)])
      break
    case 'bounce':
      add('Returns', 'hits')
      if (m.multiball !== undefined) details.push(['Multiball', m.multiball ? 'Unlocked' : 'Not reached'])
      break
    case 'target':
    case 'arithmetic':
    case 'colors':
      add('Correct', 'hits')
      if (result.gameId !== 'target') add('Misses', 'misses')
      break
    case 'higher':
      details.push(['Gates passed', format(Number(m.score) / 10)])
      break
    case 'rhythm':
      details.push(['Circuits solved', format(Number(m.score) / 50)])
      break
    case 'odd':
      details.push(['Vaults cleared', format(Number(m.score) / 50)])
      break
    case 'neon-coil':
      if (isMode(m.mode)) details.push(['Mode', MODES[m.mode].label])
      if (m.mode === 'daily' && isCoilDay(m.day)) details.push(['Signal date (UTC)', m.day])
      add('Diamonds', 'pickups')
      add('Coil length', 'length')
      break
  }
  if (result.gameId !== 'reaction') details.push(['Time played', format(result.duration, ' s')])
  return details
}

export function GameResults({ result, receipt, unit, retry }: {
  result: GameResult; receipt: SessionAward; unit: string; retry: () => void
}) {
  const reason = result.metrics.reason
  const end = result.gameId === 'neon-coil' && typeof reason === 'string' && Object.hasOwn(endTitles, reason)
    ? endTitles[reason as keyof typeof endTitles] : null
  return <section className="result-ticket game-result" aria-labelledby="game-result-title">
    <header className="game-result-heading">
      <span className="eyebrow">{receipt.newRecord ? 'Personal best' : 'Round complete'}</span>
      <h2 id="game-result-title" tabIndex={-1} ref={element => { element?.focus({ preventScroll: true }) }}>
        {format(result.metrics.score)} <small>{unit}</small>
      </h2>
      {result.gameId === 'reaction' && <p>Median of five reactions</p>}
      {end && <p>{end}</p>}
    </header>
    <div className="game-earnings">
      {receipt.qualified && <span className={'earned-medal ' + receipt.medal}><Award size={18} aria-hidden="true"/>{receipt.medal}</span>}
      <span className="xp-earned">+{receipt.xpEarned} XP</span>
    </div>
    <dl className="game-result-metrics">{resultDetails(result).map(([label, value]) =>
      <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
    )}</dl>
    {receipt.unlocked.length > 0 && <p className="game-result-awards">
      <Award size={16} aria-hidden="true"/> {receipt.unlocked.map(id => ACHIEVEMENTS.find(a => a.id === id)?.title).join(', ')}
    </p>}
    <div className="result-actions">
      <button className="button" onClick={retry}><RotateCcw size={16}/>Try again</button>
      <Link to="/profile" className="button outline">My progress</Link>
    </div>
  </section>
}

export function GamePause({ title, resume }: { title: string; resume: () => void }) {
  return <section className="pause-overlay game-pause" role="dialog" aria-labelledby="game-pause-title">
    <div className="game-pause-card">
      <span className="eyebrow">{title}</span>
      <h2 id="game-pause-title">Paused</h2>
      <button type="button" className="button" autoFocus onClick={resume}><Play size={16} fill="currentColor"/> Resume game</button>
    </div>
  </section>
}
