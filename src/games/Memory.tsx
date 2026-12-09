import { useEffect, useRef, useState } from 'react'
import type { GameProps } from '../core/types'
import './games-puzzles.css'

type Phase='idle'|'show'|'input'|'success'|'done'
export default function Memory({paused,onStart,onFinish,sound}:GameProps){
  const [sequence,setSequence]=useState<number[]>([]),[phase,setPhase]=useState<Phase>('idle'),[lit,setLit]=useState(-1),[position,setPosition]=useState(0),[rounds,setRounds]=useState(0)
  const phaseRef=useRef<Phase>('idle'),sequenceRef=useRef<number[]>([]),positionRef=useRef(0),roundsRef=useRef(0),elapsed=useRef(0),flash=useRef<ReturnType<typeof setTimeout>|null>(null)
  const soundRef=useRef(sound),finishRef=useRef(onFinish);soundRef.current=sound;finishRef.current=onFinish
  function transition(p:Phase){phaseRef.current=p;setPhase(p)}
  function newRound(){const next=[...sequenceRef.current,Math.floor(Math.random()*9)];sequenceRef.current=next;setSequence(next);positionRef.current=0;setPosition(0);transition('show')}
  useEffect(()=>{if(phase==='idle'||phase==='done'||paused)return;let raf=0,last=0;function tick(now:number){if(last)elapsed.current+=(now-last)/1000;last=now;raf=requestAnimationFrame(tick)}raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf)},[phase,paused])
  useEffect(()=>{
    if(paused){setLit(-1);return}
    if(phase==='success'){const next=setTimeout(newRound,900);return()=>clearTimeout(next)}
    if(phase!=='show')return
    const timers:ReturnType<typeof setTimeout>[]=[]
    sequence.forEach((tile,i)=>{
      timers.push(setTimeout(()=>{setLit(tile);soundRef.current(260+tile*55)},500+i*850))
      timers.push(setTimeout(()=>setLit(-1),1050+i*850))
    })
    timers.push(setTimeout(()=>{positionRef.current=0;setPosition(0);transition('input')},500+sequence.length*850))
    return()=>timers.forEach(clearTimeout)
  },[phase,sequence,paused])
  useEffect(()=>()=>{if(flash.current)clearTimeout(flash.current)},[])
  function start(){onStart();newRound()}
  function press(tile:number){
    if(paused||phaseRef.current!=='input')return
    if(flash.current)clearTimeout(flash.current)
    setLit(tile);flash.current=setTimeout(()=>setLit(-1),170)
    if(sequenceRef.current[positionRef.current]!==tile){
      transition('done');soundRef.current(120)
      finishRef.current({gameId:'memory',duration:elapsed.current,completed:true,timestamp:new Date().toISOString(),metrics:{score:roundsRef.current,rounds:roundsRef.current}});return
    }
    soundRef.current(260+tile*55);positionRef.current++;setPosition(positionRef.current)
    if(positionRef.current===sequenceRef.current.length){roundsRef.current++;setRounds(roundsRef.current);transition('success')}
  }
  useEffect(()=>{function key(e:KeyboardEvent){if(e.repeat||/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName))return;if(/^[1-9]$/.test(e.key)){e.preventDefault();press(Number(e.key)-1)}}window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[paused])
  return <div className={"puzzle-game memory-game memory-"+phase}><div className="game-instructions"><p>Watch the sequence and repeat it. Each round adds one button. One mistake ends the session.</p><span>Tap a button / keys 1–9</span></div>
    <div className="game-hud"><span>ROUND <b>{sequence.length||'—'}</b></span><span>COMPLETED <b>{rounds}</b></span><span>INPUT <b>{position} / {sequence.length}</b></span></div>
    <div className="memory-status" role="status">{paused?'PAUSED':phase==='show'?'Watch and remember':phase==='input'?'Your turn':phase==='success'?'Correct. Next sequence…':phase==='idle'?'Ready':'Sequence missed'}</div>
    <div className="memory-progress" aria-label="Sequence progress">{sequence.map((_,i)=><i key={i} className={i<position||phase==="success"?"complete":""}/>)}</div><div className="memory-panel">{Array.from({length:9},(_,i)=><button aria-label={'Button '+(i+1)} key={i} disabled={paused||phase!=='input'} className={lit===i?'lit':''} onClick={()=>press(i)}><span>{String(i+1).padStart(2,'0')}</span><i/></button>)}</div>
    {phase==='idle'&&<button className="button" onClick={start}>Start sequence →</button>}
  </div>
}
