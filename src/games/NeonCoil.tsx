import {useEffect,useRef,useState,type CSSProperties,type PointerEvent} from 'react'
import {ArrowDown,ArrowLeft,ArrowRight,ArrowUp,Box,CalendarDays,CircuitBoard,Infinity,Pause,Play,Timer} from 'lucide-react'
import type {GameProps} from '../core/types'
import {advance,canTurn,COMBO_MS,dailyCoilRandom,dailyCoilRecordKey,endTitles,isMode,MODE_IDS,MODES,RUSH_MS,startCoil,stepMs,utcCoilDay,type Coil,type Direction,type EndReason,type Mode} from './coilRules'
import {CANVAS_HEIGHT,CANVAS_WIDTH,paintBoard,paintCoil,previewCoil,type PickupFlash} from './coilDisplay'
import './neon-coil.css'

const MODE_KEY='glitch-arcade:coil:mode'
const modeIcons={classic:Box,loop:Infinity,circuit:CircuitBoard,rush:Timer,daily:CalendarDays}
const initialCount=1800
const keys:Record<string,Direction>={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right'}
const arrowIcons={up:ArrowUp,down:ArrowDown,left:ArrowLeft,right:ArrowRight}
const number=(score:number)=>String(score).padStart(3,'0')
type Run={
 game:Coil; last:number[]; inputs:Direction[]; time:number; countdown:number; carry:number
 flash:PickupFlash|null; finishAt:number; delivered:boolean; day?:string; random?:()=>number
}

function rememberedMode():Mode{
 try{const mode=sessionStorage.getItem(MODE_KEY);return isMode(mode)?mode:'classic'}
 catch{return 'classic'}
}

export default function NeonCoil({onStart,onFinish,onPause,paused,reducedMotion,sound,records}:GameProps){
 const [mode,setMode]=useState(rememberedMode)
 const [playing,setPlaying]=useState(false)
 const [countdown,setCountdown]=useState(0)
 const [score,setScore]=useState(0)
 const [seconds,setSeconds]=useState(45)
 const [length,setLength]=useState(4)
 const [combo,setCombo]=useState(1)
 const [bonus,setBonus]=useState(false)
 const [end,setEnd]=useState<EndReason|null>(null)
 const canvas=useRef<HTMLCanvasElement>(null)
 const hitArea=useRef<HTMLDivElement>(null)
 const run=useRef<Run|null>(null)
 const pausedRef=useRef(paused);pausedRef.current=paused
 const callback=useRef({sound,onFinish});callback.current={sound,onFinish}
 const touch=useRef<{id:number;x:number;y:number}|null>(null)
 const [touchControls,setTouchControls]=useState(()=>matchMedia('(pointer: coarse)').matches)
 const rules=MODES[mode]
 const theme={'--coil-accent':rules.color,'--coil-rgb':rules.rgb} as CSSProperties
 const [day,setDay]=useState(utcCoilDay)
 const personalBest=records?.[mode==='daily'?dailyCoilRecordKey(day):'neon-coil:'+mode]
 useEffect(()=>{
  if(mode!=='daily'||playing)return
  const refresh=()=>{
   const today=new Date()
   setDay(utcCoilDay(today))
   return Date.parse(utcCoilDay(today)+'T00:00:00Z')+86400000-today.getTime()
  }
  const timer=window.setTimeout(()=>setDay(utcCoilDay()),refresh())
  return()=>window.clearTimeout(timer)
 },[mode,playing,day])
 function select(next:Mode){
  setMode(next)
  try{sessionStorage.setItem(MODE_KEY,next)}catch{/* The current choice still applies. */}
 }
 function launch(){
  if(run.current)return
  const roundDay=mode==='daily'?utcCoilDay():undefined
  const game=startCoil(mode,roundDay)
  const random=roundDay?dailyCoilRandom(roundDay):undefined
  if(roundDay)setDay(roundDay)
  run.current={game,day:roundDay,random,last:game.body,inputs:[],time:0,countdown:initialCount,carry:0,flash:null,finishAt:0,delivered:false}
  setCountdown(2);setPlaying(true);onStart()
  hitArea.current?.scrollIntoView({block:'nearest',behavior:'instant'})
  hitArea.current?.focus({preventScroll:true})
 }
 function turn(dir:Direction){
  const state=run.current
  if(!state||state.game.end||pausedRef.current||state.inputs.length>=2)return
  const previous=state.inputs.at(-1)??state.game.direction
  if(canTurn(previous,dir))state.inputs.push(dir)
 }

 useEffect(()=>{
  if(!playing)return
  function keyDown(event:KeyboardEvent){
   const direction=keys[event.code]
   if(!direction||pausedRef.current||run.current?.game.end)return
   event.preventDefault()
   if(!event.repeat)turn(direction)
  }
  window.addEventListener('keydown',keyDown)
  return()=>window.removeEventListener('keydown',keyDown)
 },[playing])

 useEffect(()=>{
  const ctx=canvas.current?.getContext('2d')
  if(!ctx)return
  const background=document.createElement('canvas')
  background.width=CANVAS_WIDTH;background.height=CANVAS_HEIGHT
  const back=background.getContext('2d')
  if(!back)return
  paintBoard(back,mode)
  if(!playing){
   const preview={...startCoil(mode,day),body:previewCoil(mode)}
   if(mode!=='daily')preview.food=preview.body[0]+3
   paintCoil(ctx,background,preview,preview.body,1,0,null)
   return
  }
  const state=run.current
  if(!state)return
  if(paused){
   paintCoil(ctx,background,state.game,state.last,1,reducedMotion?0:state.time,null)
   return
  }
  let raf=0,previous=performance.now(),shownSeconds=-1,shownCountdown=-1,shownCombo=-1
  const tick=(now:number)=>{
   const elapsed=Math.min(175,Math.max(0,now-previous));previous=now
   if(state.countdown>0){
    state.countdown=Math.max(0,state.countdown-elapsed)
    const current=Math.ceil(state.countdown/1000)
    if(current!==shownCountdown){shownCountdown=current;setCountdown(current)}
   }else if(!state.game.end){
    state.time+=elapsed
    state.carry+=elapsed
    if(mode==='rush'&&state.time>=RUSH_MS)state.game={...state.game,end:'time'}
    while(!state.game.end&&state.carry>=stepMs(state.game)){
     state.carry-=stepMs(state.game)
     const before=state.game
     const stepTime=state.time-state.carry
     state.game=advance(before,state.inputs.shift(),stepTime,state.random)
     state.last=before.body
     if(state.game.score!==before.score){
      setScore(state.game.score);setLength(state.game.body.length)
      if(!reducedMotion&&before.food!==null)state.flash={cell:state.game.body[0],at:stepTime,color:rules.color,gain:state.game.score-before.score}
      callback.current.sound(before.bonusUntil===null?510+state.game.combo*48:820)
     }
     if(before.bonusUntil!==state.game.bonusUntil)setBonus(state.game.bonusUntil!==null)
    }
    if(mode==='rush'){
     const left=Math.max(0,Math.ceil((RUSH_MS-state.time)/1000))
     if(shownSeconds!==left){shownSeconds=left;setSeconds(left)}
     const multiplier=state.game.lastPickup!==null&&state.time-state.game.lastPickup<=COMBO_MS?state.game.combo:1
     if(shownCombo!==multiplier){shownCombo=multiplier;setCombo(multiplier)}
    }
   }
   if(state.game.end){
    if(state.finishAt===0){
     state.finishAt=now+(reducedMotion?120:540)
     setEnd(state.game.end)
     callback.current.sound(state.game.end==='filled'||state.game.end==='time'?520:170)
    }
    if(!state.delivered&&now>=state.finishAt){
     state.delivered=true
     callback.current.onFinish({gameId:'neon-coil',duration:state.time/1000,completed:true,
      metrics:{score:state.game.score,mode,...(state.day?{day:state.day}:{}),pickups:state.game.pickups,length:state.game.body.length,reason:state.game.end},
      timestamp:new Date().toISOString()})
     return
    }
   }
   const progress=state.game.end||reducedMotion?1:Math.min(1,state.carry/stepMs(state.game))
   paintCoil(ctx,background,state.game,state.last,progress,reducedMotion?0:state.time,reducedMotion?null:state.flash)
   raf=requestAnimationFrame(tick)
  }
  raf=requestAnimationFrame(tick)
  return()=>cancelAnimationFrame(raf)
 },[mode,playing,paused,reducedMotion,rules.color,day])

 function dragStart(event:PointerEvent<HTMLDivElement>){
  if(event.pointerType==='mouse'||!playing||paused)return
  setTouchControls(true)
  event.currentTarget.setPointerCapture(event.pointerId)
  touch.current={id:event.pointerId,x:event.clientX,y:event.clientY}
 }
 function dragMove(event:PointerEvent<HTMLDivElement>){
  const start=touch.current
  if(!start||start.id!==event.pointerId)return
  const dx=event.clientX-start.x,dy=event.clientY-start.y
  if(Math.max(Math.abs(dx),Math.abs(dy))<18)return
  turn(Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up')
  touch.current={id:event.pointerId,x:event.clientX,y:event.clientY}
 }

 return <section className="coil-game" style={theme} aria-label="Neon Coil">
  <div className="coil-screen">
   <div className="coil-screen-bar"><span><i/>{rules.label.toUpperCase()}</span>{playing&&onPause?<button type="button" onClick={onPause} aria-label="Pause Neon Coil"><Pause size={13}/></button>:<span>{rules.tag}</span>}</div>
   <div className={'coil-arena'+(playing?' coil-in-play':'')+(end?' coil-end':'')} ref={hitArea} tabIndex={-1}
    aria-label={playing?'Game board. Use arrow keys or WASD to steer.':'Game preview'}
    onPointerDown={dragStart} onPointerMove={dragMove} onPointerUp={()=>{touch.current=null}} onPointerCancel={()=>{touch.current=null}}>
    <canvas ref={canvas} width={CANVAS_WIDTH} height={CANVAS_HEIGHT}/>
    {countdown>0&&playing&&<div className="coil-callout" aria-hidden="true"><strong key={countdown}>{countdown}</strong></div>}
    {end&&<div className="coil-callout coil-finish" role="status">{endTitles[end]}</div>}
   </div>
   <div className="coil-screen-foot"><span>{bonus?'BONUS DIAMOND · 30 BASE PTS':playing?'DIAMONDS GROW YOUR COIL':'COLLECT DIAMONDS. KEEP MOVING.'}</span><span>22 × 16</span></div>
  </div>
  <div className="coil-side">
   {!playing?<div className="coil-menu">
    <h2>Choose a mode</h2>
    <div className="coil-mode-list" aria-label="Game mode">
     {MODE_IDS.map(id=>{
      const Icon=modeIcons[id], config=MODES[id]
      return <button type="button" key={id} data-mode={id} onClick={()=>select(id)} aria-pressed={mode===id} style={{'--mode-accent':config.color} as CSSProperties}>
       <Icon size={16} aria-hidden="true"/><strong>{config.label}</strong><small>{config.tag}</small>
      </button>
     })}
    </div>
    <p>{rules.detail}</p>
    {mode==='daily'&&<time className="coil-day" dateTime={day}>SIGNAL {day} UTC</time>}
    <button type="button" className="coil-start" onClick={launch}><Play size={16} fill="currentColor"/>Start {rules.label}</button>
    {personalBest!==undefined&&<span className="coil-best">{mode==='daily'?'Today’s best':'Personal best'} {personalBest}</span>}
   </div>:<div className="coil-stats">
    <div className="coil-score"><span>SCORE</span><strong key={score} data-scored={score>0}>{number(score)}</strong></div>
    <dl>
     <div><dt>Length</dt><dd>{length}</dd></div>
     {mode==='rush'?<><div><dt>Time left</dt><dd>{seconds}s</dd></div><div><dt>Combo</dt><dd>×{combo}</dd></div></>:
      <div><dt>Cells / second</dt><dd>{(1000/stepMs({mode,pickups:length-4})).toFixed(1)}</dd></div>}
     {personalBest!==undefined&&<div><dt>Best</dt><dd>{personalBest}</dd></div>}
    </dl>
   </div>}
   <p className="coil-controls">{touchControls?'Swipe on the board or use the arrows.':'Arrow keys or WASD to steer · Esc to pause'}</p>
   {playing&&touchControls&&<div className="coil-dpad" aria-label="Steering">
    {(['up','left','down','right'] as const).map(dir=>{const Icon=arrowIcons[dir];return <button type="button" key={dir} aria-label={'Steer '+dir} className={'coil-'+dir}
     onPointerDown={()=>turn(dir)} onClick={event=>{if(event.detail===0)turn(dir)}}><Icon size={18}/></button>})}
   </div>}
  </div>
 </section>
}
