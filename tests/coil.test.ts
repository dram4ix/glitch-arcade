import {describe,expect,it} from 'vitest'
import {advance,canTurn,COLS,isMode,point,relays,ROWS,RUSH_MS,startCoil,stepMs} from '../src/games/coilRules'
import {defaultProfile,migrateProfile,recordSession} from '../src/core/progress'
import type {GameResult} from '../src/core/types'

const chooseFirst=()=>0
describe('Neon Coil',()=>{
 it('rejects U-turns, grows on a pickup, and moves faster',()=>{
  const initial=startCoil('classic')
  expect(canTurn('right','left')).toBe(false)
  expect(canTurn('right','up')).toBe(true)
  let round=advance(initial,'left',150,chooseFirst)
  expect(round.body[0]).toBe(point(8,8))
  for(let i=2;i<=5;i++)round=advance(round,undefined,150*i,chooseFirst)
  expect(round.score).toBe(10)
  expect(round.body).toHaveLength(5)
  expect(round.body).not.toContain(round.food)
  expect(stepMs(round)).toBeLessThan(stepMs(initial))
 })
 it('wraps in Loop, ends Classic at walls, and ends Circuit at relays',()=>{
  const body=[point(COLS-1,8),point(COLS-2,8),point(COLS-3,8),point(COLS-4,8)]
  expect(advance({...startCoil('classic'),body},undefined,500).end).toBe('wall')
  expect(advance({...startCoil('loop'),body},undefined,500).body[0]).toBe(point(0,8))
  expect(advance({...startCoil('circuit'),body:[point(4,2)]},undefined,500).end).toBe('relay')
  const start=startCoil('circuit')
  expect(start.body.some(cell=>relays('circuit').has(cell))).toBe(false)
  const next=advance({...start,food:point(8,8)},undefined,500,chooseFirst)
  expect(relays('circuit').has(next.food!)).toBe(false)
 })
 it('can move into a tail that is leaving and detects a full board',()=>{
  const snake={...startCoil('classic'),body:[point(3,3),point(3,4),point(4,4),point(4,3)]}
  expect(advance(snake,undefined,100).end).toBeNull()
  expect(advance({...snake,food:point(4,3)},undefined,100).end).toBe('tail')
  const free=point(1,0)
  const body=Array.from({length:ROWS*COLS},(_,i)=>i).filter(cell=>cell!==free)
  const final=advance({...snake,body,food:free},undefined,900,chooseFirst)
  expect(final.end).toBe('filled')
  expect(final.food).toBeNull()
 })
 it('awards Rush combos, clears expired food and stops exactly at the time limit',()=>{
  const state={...startCoil('rush'),food:point(8,8),pickups:4,lastPickup:100,score:40}
  const pickup=advance(state,undefined,200,chooseFirst)
  expect(pickup).toMatchObject({score:60,combo:2,bonusUntil:4700})
  const expired=advance(pickup,undefined,4701,()=>.5)
  expect(expired.bonusUntil).toBeNull()
  expect(advance(pickup,undefined,RUSH_MS).end).toBe('time')
 })
 it('keeps records distinct and reloads both mode results from the profile',()=>{
  const result:GameResult={gameId:'neon-coil',duration:7,completed:true,timestamp:'2026-11-21T00:10:00Z',
   metrics:{score:30,mode:'loop',pickups:3}}
  const loop=recordSession(defaultProfile(),result,'loop-run')
  expect(loop.newRecord).toBe(true)
  const rush=recordSession(loop.profile,{...result,metrics:{score:110,mode:'rush',pickups:5}},'rush-run')
  const loaded=migrateProfile(rush.profile)
  expect(loaded.bestScores).toMatchObject({'neon-coil:loop':30,'neon-coil:rush':110})
  expect(loaded.recentSessions.map(session=>session.mode)).toEqual(['rush','loop'])
  expect(rush.medal).toBe('silver')
  expect(isMode('constructor')).toBe(false)
 })
})
