import { describe, expect, it } from 'vitest'
import { AUTH_KEY, writeDemoSession } from '../src/core/demoAuth'
import { accountStorage, closeLocalPlayer, hasLocalPlayer, openLocalPlayer, readLocalPlayer } from '../src/core/localAccounts'
import { defaultProfile, saveProfile, STORAGE_KEY } from '../src/core/progress'
import { blockAt, edit, openStudio, saveStudio, SAVE_KEY } from '../src/games/voxelWorld'

function memoryStorage() {
  const values = new Map<string, string>()
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value) },
    removeItem: (key: string) => { values.delete(key) },
  }
}

describe('browser profiles', () => {
  it('keeps records, XP, settings and nicknames separate by normalized email', () => {
    const storage = memoryStorage()
    const { profile } = openLocalPlayer(storage, ' First@Example.org ', 'Pilot A')
    saveProfile({ ...profile, bestScores: { dodge: 120 }, totalXp: 70,
      settings: { ...profile.settings, muted: false } }, accountStorage(storage, 'first@example.org'))

    expect(closeLocalPlayer(storage).profile).toEqual(defaultProfile())
    expect(openLocalPlayer(storage, 'second@example.org', 'Pilot B').profile).toMatchObject({
      playerName: 'Pilot B', totalXp: 0, bestScores: {}, settings: { muted: true },
    })
    expect(hasLocalPlayer(storage, 'FIRST@example.org')).toBe(true)
    expect(openLocalPlayer(storage, 'FIRST@example.org', '').profile).toMatchObject({
      playerName: 'Pilot A', totalXp: 70, bestScores: { dodge: 120 }, settings: { muted: false },
    })
    expect(readLocalPlayer(storage).session?.email).toBe('first@example.org')
    expect(readLocalPlayer(storage).profile.bestScores.dodge).toBe(120)
    expect(storage.getItem(AUTH_KEY)).not.toContain('password')
  })

  it('assigns earlier data only to the signed-in legacy account and keeps the original', () => {
    const storage = memoryStorage()
    const legacy = { ...defaultProfile(), playerName: 'Legacy pilot', totalXp: 95 }
    saveProfile(legacy, storage)
    const world = openStudio(storage)
    edit(world, 10, 1, 10, 3)
    saveStudio(world, storage)
    writeDemoSession(storage, undefined, 'legacy@example.org')

    expect(readLocalPlayer(storage).profile.totalXp).toBe(95)
    expect(closeLocalPlayer(storage).profile.totalXp).toBe(0)
    expect(openLocalPlayer(storage, 'new@example.org', 'Nova').profile.totalXp).toBe(0)
    expect(blockAt(openStudio(accountStorage(storage, 'new@example.org')), 10, 1, 10)).toBe(0)
    expect(blockAt(openStudio(accountStorage(storage, 'legacy@example.org')), 10, 1, 10)).toBe(3)
    expect(storage.getItem(STORAGE_KEY)).not.toBeNull()
    expect(storage.getItem(SAVE_KEY)).not.toBeNull()
  })

  it('keeps unassigned legacy data as guest progress and isolates new worlds', () => {
    const storage = memoryStorage()
    saveProfile({ ...defaultProfile(), bestScores: { target: 80 } }, storage)
    openLocalPlayer(storage, 'first@example.org', 'First')
    expect(readLocalPlayer(storage).profile.bestScores).toEqual({})
    const first = accountStorage(storage, 'first@example.org')
    const world = openStudio(first)
    edit(world, 10, 1, 10, 5)
    saveStudio(world, first)

    openLocalPlayer(storage, 'second@example.org', 'Second')
    expect(blockAt(openStudio(accountStorage(storage, 'second@example.org')), 10, 1, 10)).toBe(0)
    expect(blockAt(openStudio(first), 10, 1, 10)).toBe(5)
    expect(closeLocalPlayer(storage).profile.bestScores.target).toBe(80)
  })

  it('does not change the active account when creating a new profile fails', () => {
    const storage = memoryStorage()
    openLocalPlayer(storage, 'first@example.org', 'First')
    const noProfileWrites = { ...storage, setItem: (key: string, value: string) => {
      if (key.startsWith(STORAGE_KEY + ':')) throw new Error('Quota')
      storage.setItem(key, value)
    } }
    expect(() => openLocalPlayer(noProfileWrites, 'second@example.org', 'Second')).toThrow()
    expect(readLocalPlayer(storage).session?.email).toBe('first@example.org')
    expect(hasLocalPlayer(storage, 'second@example.org')).toBe(false)
  })
})
