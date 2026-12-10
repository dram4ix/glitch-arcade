import {dailyCoilRecordKey, isCoilDay, isMode, type Mode} from '../games/coilRules'
import type { GameId, GameResult } from './types'

export type Medal='bronze'|'silver'|'gold'
export type Quality='off'|'reduced'|'full'
export interface RecentSession {id:string;gameId:GameId;score:number;xpEarned:number;medal:Medal;endedAt:string;mode?:Mode}
export interface SavedProfile {
  schemaVersion:1;playerName:string;totalXp:number;completedSessions:number
  bestScores:Record<string,number>;unlockedAchievements:Record<string,string>;lastDailyBonusDate?:string
  recentSessions:RecentSession[]
  settings:{muted:boolean;volume:number;reducedMotion:boolean;quality:Quality}
  playedGames:GameId[];goldGames:GameId[];mazeWins:number;processedSessionIds:string[]
}
export const STORAGE_KEY='glitch-arcade:v1'
export const GAME_IDS:GameId[]=['target','arithmetic','colors','higher','rhythm','odd','reaction','type-or-die','memory','shift-maze','one-button-hero','dodge','bounce','blockworks','neon-coil']
const collectionGames=GAME_IDS.filter(id=>id!=='shift-maze'&&id!=='blockworks'&&id!=='neon-coil')
export const XP={bronze:15,silver:30,gold:45,achievement:50,daily:20} as const
export const THRESHOLDS={target:{silver:100,gold:200},arithmetic:{silver:100,gold:200},colors:{silver:100,gold:200},higher:{silver:100,gold:200},rhythm:{silver:100,gold:200},odd:{silver:100,gold:200},
  bounce:{silver:150,gold:400},reaction:{silver:300,gold:200},'type-or-die':{silver:400,gold:1200},memory:{silver:5,gold:10},
  'one-button-hero':{silver:200,gold:500},dodge:{silver:300,gold:1000},blockworks:{silver:2,gold:3},'neon-coil':{silver:50,gold:130},
  maze:{easy:{silver:30,gold:15},normal:{silver:60,gold:30},hard:{silver:90,gold:50}},speedrunner:30,
} as const
export const ACHIEVEMENTS=[
  {id:'first-boot',title:'FIRST BOOT',description:'Launch your first game.',secret:false},
  {id:'first-victory',title:'FIRST VICTORY',description:'Earn a silver or gold medal.',secret:false},
  {id:'lightning',title:'LIGHTNING',description:'Median reaction time below 250 ms.',secret:false},
  {id:'reflex-master',title:'REFLEX MASTER',description:'Median reaction time below 200 ms.',secret:true},
  {id:'keyboard-master',title:'KEYBOARD MASTER',description:'Reach 40 WPM with at least 90% accuracy.',secret:false},
  {id:'combo-machine',title:'COMBO MACHINE',description:'Type 10 words in a row without a mistake.',secret:false},
  {id:'memory-king',title:'MEMORY KING',description:'Complete 10 rounds of MEMORY CORRUPTED.',secret:false},
  {id:'no-mistakes',title:'NO MISTAKES',description:'Repeat seven sequences in one game.',secret:true},
  {id:'steady-platform',title:'STEADY PLATFORM',description:'Return the ball 15 times in one BOUNCE run.',secret:false},
  {id:'multiball',title:'DOUBLE SIGNAL',description:'Unlock the second ball in BOUNCE.',secret:false},
  {id:'maze-runner',title:'MAZE RUNNER',description:'Escape the maze five times.',secret:false},
  {id:'speedrunner',title:'SPEEDRUNNER',description:'Finish Normal in under 30 seconds.',secret:false},
  {id:'long-run',title:'LONG RUN',description:'Run 500 metres in ONE BUTTON HERO.',secret:false},
  {id:'survivor',title:'SURVIVOR',description:'Survive 60 seconds in DODGE.',secret:false},
  {id:'full-house',title:'FULL HOUSE',description:'Try all twelve games.',secret:false},
  {id:'arcade-legend',title:'ARCADE LEGEND',description:'Earn gold in all twelve games.',secret:true},
] as const

export function defaultProfile():SavedProfile {
  return {schemaVersion:1,playerName:'PLAYER_001',totalXp:0,completedSessions:0,bestScores:{},unlockedAchievements:{},recentSessions:[],
    settings:{muted:true,volume:.3,reducedMotion:false,quality:'full'},playedGames:[],goldGames:[],mazeWins:0,processedSessionIds:[]}
}
export function levelFor(totalXp:number){
  let current=Math.max(0,Number.isFinite(totalXp)?Math.floor(totalXp):0)
  const levels=Math.max(0,Math.floor((-75+Math.sqrt(5625+100*current))/50))
  let level=levels+1,required=100+50*levels
  current-=25*levels*levels+75*levels
  if(current>=required){current-=required;level++;required+=50}
  return {level,current,required}
}
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)
const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=0
const integer=(v:unknown):v is number=>finite(v)&&Number.isSafeInteger(v)
const game=(v:unknown):v is GameId=>typeof v==='string'&&GAME_IDS.includes(v as GameId)
const medalValue=(v:unknown):v is Medal=>v==='bronze'||v==='silver'||v==='gold'
const iso=(v:unknown):v is string=>typeof v==='string'&&Number.isFinite(Date.parse(v))
const games=(v:unknown):GameId[]=>Array.isArray(v)?[...new Set(v.filter(game))]:[]

/** Supports the initial draft schema, while refusing unknown future versions. */
export function migrateProfile(input:unknown):SavedProfile {
  if(!object(input))throw new Error('format')
  let raw=input
  if(raw.schemaVersion===0)raw={...raw,schemaVersion:1,playerName:raw.playerName??raw.name??'PLAYER_001',totalXp:raw.totalXp??raw.xp??0}
  if(raw.schemaVersion!==1||!integer(raw.totalXp)||!integer(raw.completedSessions))throw new Error('version or counters')
  const p=defaultProfile()
  p.playerName=typeof raw.playerName==='string'&&raw.playerName.trim()?raw.playerName.trim().slice(0,24):p.playerName
  p.totalXp=raw.totalXp;p.completedSessions=raw.completedSessions
  if(object(raw.bestScores)){
    for(const [k,v] of Object.entries(raw.bestScores))if((GAME_IDS.includes(k as GameId)||/^shift-maze:(easy|normal|hard)$/.test(k)||k.startsWith('neon-coil:')&&(isMode(k.slice(10))&&k!=='neon-coil:daily'||k.startsWith('neon-coil:daily:')&&isCoilDay(k.slice(16))))&&finite(v))p.bestScores[k]=v
    const aliases={reactionMs:'reaction',typeOrDieScore:'type-or-die',memoryRounds:'memory',oneButtonDistance:'one-button-hero',dodgeScore:'dodge'}
    for(const [old,key] of Object.entries(aliases)){const v=raw.bestScores[old];if(finite(v)&&p.bestScores[key]===undefined)p.bestScores[key]=v}
    const maze=raw.bestScores.mazeBestSeconds
    if(object(maze))for(const difficulty of ['easy','normal','hard'])if(finite(maze[difficulty]))p.bestScores[`shift-maze:${difficulty}`]=maze[difficulty] as number
  }
  if(object(raw.unlockedAchievements))for(const a of ACHIEVEMENTS){const when=raw.unlockedAchievements[a.id];if(iso(when))p.unlockedAchievements[a.id]=when}
  if(object(raw.settings))p.settings={muted:typeof raw.settings.muted==='boolean'?raw.settings.muted:true,volume:finite(raw.settings.volume)?Math.min(1,raw.settings.volume):.3,reducedMotion:raw.settings.reducedMotion===true,quality:['off','reduced','full'].includes(String(raw.settings.quality))?raw.settings.quality as Quality:'full'}
  p.playedGames=games(raw.playedGames);p.goldGames=games(raw.goldGames);p.mazeWins=integer(raw.mazeWins)?raw.mazeWins:0
  if(typeof raw.lastDailyBonusDate==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(raw.lastDailyBonusDate))p.lastDailyBonusDate=raw.lastDailyBonusDate
  if(Array.isArray(raw.recentSessions))p.recentSessions=raw.recentSessions.filter((v):v is RecentSession=>object(v)&&typeof v.id==='string'&&game(v.gameId)&&finite(v.score)&&integer(v.xpEarned)&&medalValue(v.medal)&&iso(v.endedAt)).slice(0,50)
  p.processedSessionIds=[...new Set([...(Array.isArray(raw.processedSessionIds)?raw.processedSessionIds.filter((v):v is string=>typeof v==='string'&&v.length>0&&v.length<=128):[]),...p.recentSessions.map(s=>s.id)])]
  return p
}
export function loadProfile(storage?:Pick<Storage,'getItem'>):{profile:SavedProfile;warning:string}{
  try{const raw=(storage??localStorage).getItem(STORAGE_KEY);return {profile:raw?migrateProfile(JSON.parse(raw)):defaultProfile(),warning:''}}
  catch{return {profile:defaultProfile(),warning:'Save data is unavailable or damaged. A new local profile has been opened. Original data is retained until the next successful save.'}}
}
export function saveProfile(profile:SavedProfile,storage?:Pick<Storage,'setItem'>):void {
  try{(storage??localStorage).setItem(STORAGE_KEY,JSON.stringify(migrateProfile(profile)))}
  catch{throw new Error('Unable to save progress. This session remains in memory; check browser storage and free space.')}
}
function copy(p:SavedProfile):SavedProfile{return {...p,bestScores:{...p.bestScores},unlockedAchievements:{...p.unlockedAchievements},settings:{...p.settings},recentSessions:[...p.recentSessions],playedGames:[...p.playedGames],goldGames:[...p.goldGames],processedSessionIds:[...p.processedSessionIds]}}
function award(p:SavedProfile,id:string,when:string):boolean{if(p.unlockedAchievements[id])return false;p.unlockedAchievements[id]=when;p.totalXp+=XP.achievement;return true}
export function startSession(profile:SavedProfile,gameId:GameId):SavedProfile {
  if(!GAME_IDS.includes(gameId))return profile
  const p=copy(profile),when=new Date().toISOString();award(p,'first-boot',when)
  if(!p.playedGames.includes(gameId))p.playedGames.push(gameId)
  if(collectionGames.every(id=>p.playedGames.includes(id)))award(p,'full-house',when)
  return p
}
export function localDay(timestamp:string):string{const d=new Date(timestamp);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
const metric=(r:GameResult,name:string)=>{const v=r.metrics[name];return finite(v)?v:0}
export function recordKey(r:GameResult):string{
 if(r.gameId==='neon-coil'){
  if(r.metrics.mode==='daily'&&isCoilDay(r.metrics.day))return dailyCoilRecordKey(r.metrics.day)
  return 'neon-coil:'+(isMode(r.metrics.mode)?r.metrics.mode:'classic')
 }
 return r.gameId==='shift-maze'?`shift-maze:${['easy','normal','hard'].includes(String(r.metrics.difficulty))?r.metrics.difficulty:'normal'}`:r.gameId}
export function isQualified(r:GameResult):boolean{
  if(!r.completed)return false
  if(r.gameId==='reaction')return metric(r,'attempts')===5&&metric(r,'score')>0
  if(r.gameId==='shift-maze')return metric(r,'won')===1&&metric(r,'score')>0
  if(r.gameId==='blockworks')return metric(r,'score')===3
  if(r.gameId==='neon-coil')return isMode(r.metrics.mode)&&(r.metrics.mode!=='daily'||isCoilDay(r.metrics.day))&&metric(r,'pickups')>=1&&metric(r,'score')>=10
  if(r.gameId==='memory')return metric(r,'rounds')>=2
  return r.duration>=10
}
export function medalFor(r:GameResult):Medal{
  if(!isQualified(r))return 'bronze'
  const score=metric(r,'score')
  if(r.gameId==='reaction')return score<THRESHOLDS.reaction.gold?'gold':score<THRESHOLDS.reaction.silver?'silver':'bronze'
  if(r.gameId==='shift-maze'){const threshold=THRESHOLDS.maze[String(r.metrics.difficulty) as keyof typeof THRESHOLDS.maze]??THRESHOLDS.maze.normal;return score<threshold.gold?'gold':score<threshold.silver?'silver':'bronze'}
  const threshold=r.gameId==='neon-coil'&&r.metrics.mode==='rush'?{silver:110,gold:280}:THRESHOLDS[r.gameId]
  return score>=threshold.gold?'gold':score>=threshold.silver?'silver':'bronze'
}
export interface SessionAward{profile:SavedProfile;medal:Medal;xpEarned:number;newRecord:boolean;unlocked:string[];qualified:boolean}
export function recordSession(profile:SavedProfile,r:GameResult,sessionId:string):SessionAward{
  if(!sessionId||sessionId.length>128||!game(r.gameId)||!finite(r.duration)||!finite(r.metrics.score)||!iso(r.timestamp))throw new Error('Invalid game session result.')
  const medal=medalFor(r),qualified=isQualified(r)
  if(profile.processedSessionIds.includes(sessionId))return {profile,medal,xpEarned:0,newRecord:false,unlocked:[],qualified}
  const p=copy(profile),oldXp=p.totalXp,oldAchievements=new Set(Object.keys(p.unlockedAchievements)),when=r.timestamp,score=metric(r,'score'),key=recordKey(r)
  p.processedSessionIds.push(sessionId);p.completedSessions++
  if(!p.playedGames.includes(r.gameId))p.playedGames.push(r.gameId)
  let newRecord=false
  const validRecord=r.gameId==='reaction'||r.gameId==='shift-maze'||r.gameId==='blockworks'||r.gameId==='neon-coil'?qualified:r.completed
  if(validRecord){const previous=p.bestScores[key],min=r.gameId==='reaction'||r.gameId==='shift-maze';if(previous===undefined||(min?score<previous:score>previous)){p.bestScores[key]=score;newRecord=true}}
  if(r.gameId==='shift-maze'&&qualified)p.mazeWins++
  if(qualified){
    p.totalXp+=XP[medal];const day=localDay(when)
    if(p.lastDailyBonusDate!==day){p.totalXp+=XP.daily;p.lastDailyBonusDate=day}
    if(medal==='gold'&&!p.goldGames.includes(r.gameId))p.goldGames.push(r.gameId)
    if(medal!=='bronze')award(p,'first-victory',when)
    if(r.gameId==='reaction'){if(score<250)award(p,'lightning',when);if(score<200)award(p,'reflex-master',when)}
    if(r.gameId==='type-or-die'){if(metric(r,'wpm')>=40&&metric(r,'accuracy')>=90)award(p,'keyboard-master',when);if(metric(r,'combo')>=10)award(p,'combo-machine',when)}
    if(r.gameId==='memory'){if(metric(r,'rounds')>=10)award(p,'memory-king',when);if(metric(r,'rounds')>=7)award(p,'no-mistakes',when)}
    if(r.gameId==='bounce'){if(metric(r,'hits')>=15)award(p,'steady-platform',when);if(metric(r,'multiball')===1)award(p,'multiball',when)}
    if(p.mazeWins>=5)award(p,'maze-runner',when)
    if(r.gameId==='shift-maze'&&r.metrics.difficulty==='normal'&&score<THRESHOLDS.speedrunner)award(p,'speedrunner',when)
    if(r.gameId==='one-button-hero'&&metric(r,'distance')>=500)award(p,'long-run',when)
    if(r.gameId==='dodge'&&r.duration>=60)award(p,'survivor',when)
    if(collectionGames.every(id=>p.goldGames.includes(id)))award(p,'arcade-legend',when)
  }
  if(collectionGames.every(id=>p.playedGames.includes(id)))award(p,'full-house',when)
  const xpEarned=p.totalXp-oldXp
  p.recentSessions=[{id:sessionId,gameId:r.gameId,score,xpEarned,medal,endedAt:when,...(r.gameId==='neon-coil'&&isMode(r.metrics.mode)?{mode:r.metrics.mode}:{})},...p.recentSessions].slice(0,50)
  return {profile:p,medal,xpEarned,newRecord,unlocked:Object.keys(p.unlockedAchievements).filter(id=>!oldAchievements.has(id)),qualified}
}
