import {describe, expect, it} from 'vitest'
import {advance, dailyCoilRandom, dailyCoilRecordKey, isCoilDay, startCoil, utcCoilDay} from '../src/games/coilRules'
import {defaultProfile, migrateProfile, recordSession} from '../src/core/progress'
import type {GameResult} from '../src/core/types'

const day = '2026-12-10'

function dailyRound(date: string) {
 let state = startCoil('daily', date)
 const random = dailyCoilRandom(date)
 const diamonds = [state.food]
 for(let step = 1; step <= 14; step++) {
  const next = advance(state, undefined, step * 154, random)
  if(next.pickups !== state.pickups)diamonds.push(next.food)
  state = next
 }
 return {state, diamonds}
}

describe('Daily Signal', () => {
 it('replays the same diamond sequence for the same day and changes it the next day', () => {
  const first = dailyRound(day)
  expect(first.diamonds.length).toBeGreaterThan(1)
  expect(first.state.score).toBeGreaterThanOrEqual(10)
  expect(dailyRound(day)).toEqual(first)
  expect(dailyRound('2026-12-11').diamonds).not.toEqual(first.diamonds)
 })

 it('uses the UTC date and rejects dates that would silently roll into the next month', () => {
  expect(utcCoilDay(new Date('2026-12-11T00:15:00+03:00'))).toBe(day)
  expect(isCoilDay('2026-02-29')).toBe(false)
  expect(isCoilDay('2028-02-29')).toBe(true)
 })

 it('keeps the original challenge date across midnight and reloads distinct records', () => {
  const result: GameResult = {gameId:'neon-coil',completed:true,duration:12,
   timestamp:'2026-12-11T00:00:02Z',metrics:{score:20,mode:'daily',day,pickups:2}}
  const classic = recordSession(defaultProfile(), {...result,metrics:{score:40,mode:'classic',pickups:4}}, 'classic')
  const yesterday = recordSession(classic.profile, result, 'across-midnight')
  const lower = recordSession(yesterday.profile,{...result,metrics:{...result.metrics,score:10,pickups:1}},'lower')
  const today = recordSession(lower.profile, {...result,metrics:{...result.metrics,score:10,day:'2026-12-11',pickups:1}}, 'tomorrow')
  const broken = recordSession(today.profile,{...result,metrics:{...result.metrics,day:'2026-11-31'}},'invalid-day')
  const restored = migrateProfile(JSON.parse(JSON.stringify(broken.profile)))
  expect(restored.bestScores).toMatchObject({
   'neon-coil:classic':40,
   [dailyCoilRecordKey(day)]:20,
   [dailyCoilRecordKey('2026-12-11')]:10,
  })
  expect(broken.qualified).toBe(false)
  expect(restored.bestScores[dailyCoilRecordKey('2026-11-31')]).toBeUndefined()
 })
})
