import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest'
import {ACHIEVEMENTS,defaultProfile,GAME_IDS,isQualified,levelFor,loadProfile,localDay,medalFor,migrateProfile,recordSession,saveProfile,startSession,STORAGE_KEY} from '../src/core/progress'
import type {GameId,GameResult} from '../src/core/types'

const time='2026-11-11T12:00:00.000Z'
const result=(gameId:GameId,score:number,metrics:Record<string,number|string>={},duration=20,completed=true):GameResult=>({gameId,duration,metrics:{score,...metrics},completed,timestamp:time})
let saved=new Map<string,string>()
beforeEach(()=>{saved=new Map();vi.stubGlobal('localStorage',{getItem:(key:string)=>saved.get(key)??null,setItem:(key:string,value:string)=>saved.set(key,value)})})
afterEach(()=>vi.unstubAllGlobals())

describe('levels and qualification',()=>{
  it('carries XP across thresholds and multiple levels deterministically',()=>{
    expect(levelFor(0)).toEqual({level:1,current:0,required:100})
    expect(levelFor(99)).toEqual({level:1,current:99,required:100})
    expect(levelFor(100)).toEqual({level:2,current:0,required:150})
    expect(levelFor(499)).toEqual({level:4,current:49,required:250})
    expect(levelFor(-1)).toEqual(levelFor(0))
    expect(levelFor(NaN)).toEqual(levelFor(0))
  })
  it('refuses XP for instant losses and incomplete reaction samples',()=>{
    expect(isQualified(result('reaction',250,{attempts:4}))).toBe(false)
    expect(isQualified(result('reaction',250,{attempts:5}))).toBe(true)
    expect(isQualified(result('memory',1,{rounds:1}))).toBe(false)
    expect(isQualified(result('memory',2,{rounds:2}))).toBe(true)
    for(const id of ['type-or-die','one-button-hero','dodge'] as GameId[]){
      expect(isQualified(result(id,99,{},9.99))).toBe(false)
      expect(isQualified(result(id,99,{},10))).toBe(true)
    }
    const outcome=recordSession(defaultProfile(),result('dodge',99,{},1),'quick-loss')
    expect(outcome.xpEarned).toBe(0)
    expect(outcome.profile.completedSessions).toBe(1)
  })
})

describe('records and rewards',()=>{
  it('records a completed Blockworks survey and restores its record',()=>{
    const profile=defaultProfile()
    expect(isQualified(result('blockworks',2))).toBe(false)
    const outcome=recordSession(profile,result('blockworks',3),'blockworks-survey')
    expect(outcome.medal).toBe('gold')
    expect(outcome.profile.recentSessions[0].gameId).toBe('blockworks')
    saveProfile(outcome.profile)
    expect(loadProfile().profile.bestScores.blockworks).toBe(3)
  })

  it('minimizes reaction, partitions maze difficulties, and ignores lost maze runs',()=>{
    let p=defaultProfile()
    p=recordSession(p,result('reaction',280,{attempts:5}),'r1').profile
    p=recordSession(p,result('reaction',330,{attempts:5}),'r2').profile
    expect(p.bestScores.reaction).toBe(280)
    p=recordSession(p,result('reaction',220,{attempts:5}),'r3').profile
    expect(p.bestScores.reaction).toBe(220)
    p=recordSession(p,result('shift-maze',40,{difficulty:'normal',won:1}),'m1').profile
    p=recordSession(p,result('shift-maze',12,{difficulty:'easy',won:1}),'m2').profile
    p=recordSession(p,result('shift-maze',4,{difficulty:'normal',won:0},4,false),'m3').profile
    expect(p.bestScores['shift-maze:normal']).toBe(40)
    expect(p.bestScores['shift-maze:easy']).toBe(12)
    expect(p.mazeWins).toBe(2)
  })
  it.each(['type-or-die','memory','one-button-hero','dodge'] as GameId[])('maximizes %s records',id=>{
    let p=recordSession(defaultProfile(),result(id,20,{rounds:20}),'a').profile
    p=recordSession(p,result(id,10,{rounds:10}),'b').profile
    expect(p.bestScores[id]).toBe(20)
    p=recordSession(p,result(id,30,{rounds:30}),'c').profile
    expect(p.bestScores[id]).toBe(30)
  })
  it('awards achievements once and deduplicates the same event after reload',()=>{
    let p=startSession(defaultProfile(),'reaction')
    expect(p.totalXp).toBe(50)
    p=startSession(p,'reaction');expect(p.totalXp).toBe(50)
    const r=result('reaction',180,{attempts:5})
    const first=recordSession(p,r,'immutable-event-id')
    expect(first.medal).toBe('gold')
    expect(first.xpEarned).toBe(45+20+150)
    expect(first.unlocked).toEqual(expect.arrayContaining(['first-victory','lightning','reflex-master']))
    saveProfile(first.profile)
    const replay=recordSession(loadProfile().profile,r,'immutable-event-id')
    expect(replay.xpEarned).toBe(0)
    expect(replay.profile.totalXp).toBe(first.profile.totalXp)
    expect(replay.profile.completedSessions).toBe(1)
    const again=recordSession(replay.profile,r,'second-real-session')
    expect(again.xpEarned).toBe(45)
    expect(again.unlocked).toEqual([])
  })
  it('awards the daily bonus once on the local date',()=>{
    const first=recordSession(defaultProfile(),result('dodge',10),'day-one')
    expect(first.xpEarned).toBe(35)
    const sameDay=recordSession(first.profile,result('dodge',10),'day-one-again')
    expect(sameDay.xpEarned).toBe(15)
    const tomorrow={...result('dodge',10),timestamp:'2026-11-12T12:00:00.000Z'}
    expect(recordSession(sameDay.profile,tomorrow,'day-two').xpEarned).toBe(35)
    expect(localDay(time)).toMatch(/^2026-11-11$/)
  })
  it('opens all-game achievements from actual played/gold sets',()=>{
    let p=defaultProfile()
    for(const id of GAME_IDS)p=startSession(p,id)
    expect(Object.keys(p.unlockedAchievements)).toContain('full-house')
    const runs=[result('reaction',180,{attempts:5}),result('type-or-die',1500,{wpm:50,accuracy:95,combo:11}),result('memory',10,{rounds:10}),result('bounce',400,{hits:40,multiball:1}),result('one-button-hero',600,{distance:600}),result('dodge',1100,{survived:61},61)]
    for(const id of GAME_IDS.filter(id=>['target','arithmetic','colors','higher','rhythm','odd'].includes(id)))runs.push(result(id,250))
    runs.forEach((r,i)=>p=recordSession(p,r,'gold-'+i).profile)
    expect(p.goldGames).toHaveLength(12)
    expect(p.unlockedAchievements['arcade-legend']).toBe(time)
    expect(ACHIEVEMENTS).toHaveLength(16)
  })
  it('bounds visible history without forgetting old processed event IDs',()=>{
    let p=defaultProfile()
    for(let i=0;i<60;i++)p=recordSession(p,result('dodge',i),'session-'+i).profile
    expect(p.recentSessions).toHaveLength(50)
    expect(p.recentSessions[0].id).toBe('session-59')
    saveProfile(p)
    const duplicate=recordSession(loadProfile().profile,result('dodge',0),'session-0')
    expect(duplicate.profile.completedSessions).toBe(60)
    expect(duplicate.xpEarned).toBe(0)
  })
  it('does not mutate the input state and rejects non-finite scores',()=>{
    const p=defaultProfile(),before=JSON.stringify(p)
    recordSession(p,result('dodge',50),'finite')
    expect(JSON.stringify(p)).toBe(before)
    expect(()=>recordSession(p,result('dodge',Infinity),'invalid')).toThrow()
  })
  it('uses explicit and reproducible medal thresholds',()=>{
    expect(medalFor(result('reaction',199,{attempts:5}))).toBe('gold')
    expect(medalFor(result('reaction',200,{attempts:5}))).toBe('silver')
    expect(medalFor(result('reaction',300,{attempts:5}))).toBe('bronze')
    expect(medalFor(result('type-or-die',1200))).toBe('gold')
  })
})

describe('storage recovery and migration',()=>{
  it('returns safe defaults for absent, corrupt and future-version data without deleting original',()=>{
    expect(loadProfile().warning).toBe('')
    saved.set(STORAGE_KEY,'{bad JSON')
    expect(loadProfile().profile).toEqual(defaultProfile())
    expect(loadProfile().warning).not.toBe('')
    expect(saved.get(STORAGE_KEY)).toBe('{bad JSON')
    saved.set(STORAGE_KEY,JSON.stringify({...defaultProfile(),schemaVersion:99}))
    expect(loadProfile().warning).not.toBe('')
  })
  it('migrates known draft fields and sanitizes settings',()=>{
    const p=migrateProfile({schemaVersion:0,name:'  PLAYER_002  ',xp:250,completedSessions:2,bestScores:{reactionMs:221,mazeBestSeconds:{easy:14}},settings:{muted:false,volume:5,quality:'unknown'}})
    expect(p.playerName).toBe('PLAYER_002')
    expect(p.totalXp).toBe(250)
    expect(p.bestScores).toEqual({reaction:221,'shift-maze:easy':14})
    expect(p.settings.volume).toBe(1)
    expect(p.settings.quality).toBe('full')
  })
  it('reports write errors instead of claiming persistence',()=>{
    vi.stubGlobal('localStorage',{setItem:()=>{throw new Error('quota')},getItem:()=>{throw new Error('denied')}})
    expect(()=>saveProfile(defaultProfile())).toThrow('Unable to save progress')
    expect(loadProfile().warning).not.toBe('')
  })
})
