import {useState, type FormEvent} from 'react'
import {localProfileAddress, localProfileAlias} from './core/profileAlias'
import type {DemoSession} from './core/demoAuth'
import './demo-access.css'

type Props = {
  session: DemoSession | null
  signIn: (address: string, nickname: string) => void
  signOut: () => void
}

export function LocalProfileAccess({session, signIn, signOut}: Props) {
  const [alias, setAlias] = useState('')
  const [error, setError] = useState('')
  const active = session && localProfileAlias(session.email)

  function open(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const address = localProfileAddress(alias)
    if (!address) {
      setError('Use 3–24 letters (A–Z), digits, hyphens or underscores. Start and end with a letter or digit.')
      return
    }
    try {
      signIn(address, alias.trim().toLowerCase())
    } catch {
      setError('Your browser could not save the profile. Check your browser storage settings.')
    }
  }

  function leave() {
    try {
      signOut()
    } catch {
      setError('Your browser could not close the profile. Check your browser storage settings.')
    }
  }

  return <section className="demo-access" aria-labelledby="access-title">
    <div>
      <h2 id="access-title">Local player profile</h2>
      <p>Play as a guest or pick an alias. Progress stays in this browser. Anyone using this browser can open a profile by its alias.</p>
    </div>
    <div>
      {session ? <>
        <p className="demo-session">{active ? <>Playing as <strong>{active}</strong></> : 'Playing in a local profile'}</p>
        <button type="button" className="button outline" onClick={leave}>Continue as guest</button>
      </> : <form onSubmit={open}>
        <label htmlFor="player-alias">Player alias</label>
        <input id="player-alias" autoComplete="off" autoCapitalize="none" spellCheck={false}
          placeholder="e.g. pixel-fox" required maxLength={24} value={alias}
          onChange={event => { setAlias(event.target.value); setError('') }}/>
        <button type="submit" className="button">Open profile</button>
      </form>}
      {error && <p className="demo-error" role="alert">{error}</p>}
    </div>
  </section>
}
