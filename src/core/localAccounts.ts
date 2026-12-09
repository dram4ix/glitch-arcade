import { AUTH_KEY, createDemoProfile, normalizeEmail, readDemoSession, type DemoSession } from './demoAuth'
import { loadProfile, saveProfile, STORAGE_KEY } from './progress'

type BrowserStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

// The original save belongs to the account open at the first upgrade, or to the guest.
export const LEGACY_OWNER_KEY = 'glitch-arcade:legacy-owner:v1'

export function playerKey(key: string, email: string | null) {
  return key + (email === null ? ':guest' : ':player:' + normalizeEmail(email))
}

export function accountStorage(storage: BrowserStorage, email: string | null) {
  const account = email === null ? null : normalizeEmail(email)
  let legacyOwner = storage.getItem(LEGACY_OWNER_KEY)
  if (legacyOwner === null) {
    legacyOwner = JSON.stringify(readDemoSession(storage)?.email ?? null)
    storage.setItem(LEGACY_OWNER_KEY, legacyOwner)
  }

  return {
    getItem(key: string) {
      return storage.getItem(playerKey(key, account))
        ?? (legacyOwner === JSON.stringify(account) ? storage.getItem(key) : null)
    },
    setItem(key: string, value: string) {
      storage.setItem(playerKey(key, account), value)
    },
  }
}

export function readLocalPlayer(storage: BrowserStorage) {
  const session = readDemoSession(storage)
  return { session, ...loadProfile(accountStorage(storage, session?.email ?? null)) }
}

export function hasLocalPlayer(storage: BrowserStorage, email: string) {
  return accountStorage(storage, email).getItem(STORAGE_KEY) !== null
}

export function openLocalPlayer(storage: BrowserStorage, email: string, nickname: string) {
  const target = accountStorage(storage, email)
  const returning = target.getItem(STORAGE_KEY) !== null
  const loaded = loadProfile(target)
  const profile = returning ? loaded.profile : { ...loaded.profile, playerName: nickname.trim() }
  const session = createDemoProfile(storage, email, profile.playerName, () => {
    if (!returning) saveProfile(profile, target)
  })
  return { session, profile, warning: loaded.warning }
}

export function closeLocalPlayer(storage: BrowserStorage) {
  const loaded = loadProfile(accountStorage(storage, null))
  storage.removeItem(AUTH_KEY)
  return { session: null as DemoSession | null, ...loaded }
}
