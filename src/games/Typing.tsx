import {useEffect,useRef,useState} from 'react'
import type {GameProps} from '../core/types'
import {frameSeconds,wordPoints,wordsPerMinute} from './actionLogic'
import './games-action.css'
type ClearWord={id:number;text:string;lane:number;y:number;until:number}
type Word={id:number;text:string;lane:number;y:number}
const WORDS=['arc','bit','key','sun','fox','ink','map','joy','loop','wave','moon','star','play','coin','glow','echo','tape','pixel','orbit','signal','screen','memory','ribbon','button','arcade','rewind','circuit','cassette','keyboard','midnight']
const initial=()=>({active:false,done:false,time:0,lives:3,score:0,combo:0,bestCombo:0,accepted:0,correct:0,strokes:0,spawn:.2,nextId:1,words:[] as Word[],clears:[] as ClearWord[],target:null as number|null,input:''})
export default function Typing(props:GameProps){
 const model=useRef(initial()),callbacks=useRef(props),inputRef=useRef<HTMLInputElement>(null);callbacks.current=props
 const [state,setState]=useState({...model.current}),[invalid,setInvalid]=useState(false)
 useEffect(()=>{if(!props.paused&&state.active)inputRef.current?.focus()},[props.paused,state.active])
 function publish(){setState({...model.current,words:[...model.current.words]})}
 function finish(){const s=model.current;if(s.done)return;s.done=true;s.active=false;callbacks.current.onFinish({gameId:'type-or-die',duration:s.time,completed:true,timestamp:new Date().toISOString(),metrics:{score:s.score,wpm:wordsPerMinute(s.accepted,s.time),accuracy:s.strokes?Math.round(s.correct/s.strokes*100):0,combo:s.bestCombo}})}
 function start(){model.current={...initial(),active:true};setInvalid(false);publish();callbacks.current.onStart();requestAnimationFrame(()=>inputRef.current?.focus())}
 useEffect(()=>{let frame=0,last=performance.now(),paint=0
  const tick=(now:number)=>{const s=model.current,dt=frameSeconds(now,last,callbacks.current.paused||document.hidden);last=now
   if(s.active&&dt){s.time+=dt;s.clears=s.clears.filter(w=>w.until>s.time);s.spawn-=dt;const speed=5.2+Math.min(s.time*.065,7.5);s.words=s.words.map(w=>({...w,y:w.y+dt*speed}))
    const missed=s.words.filter(w=>w.y>=91)
    if(missed.length){s.lives=Math.max(0,s.lives-missed.length);s.combo=0;s.words=s.words.filter(w=>w.y<91);if(missed.some(w=>w.id===s.target)){s.target=null;s.input=''}callbacks.current.sound(130)}
    if(s.lives<=0){finish();publish()}else if(s.spawn<=0){const lanes=[0,1,2,3].filter(lane=>!s.words.some(w=>w.lane===lane&&w.y<29));if(lanes.length&&s.words.length<7){const pool=WORDS.slice(0,Math.min(WORDS.length,14+Math.floor(s.time/5)));const unique=pool.filter(text=>!s.words.some(w=>w.text===text));const text=unique[Math.floor(Math.random()*unique.length)]||'pixel';s.words.push({id:s.nextId++,text,lane:lanes[Math.floor(Math.random()*lanes.length)],y:4})}s.spawn=Math.max(1.1,3.4-s.time*.025)}
    paint+=dt;if(paint>.05){publish();paint=0}}
   frame=requestAnimationFrame(tick)}
  frame=requestAnimationFrame(tick);return()=>cancelAnimationFrame(frame)
 },[])
 function type(value:string){const s=model.current;if(!s.active||callbacks.current.paused)return;value=value.toLowerCase().replace(/[^a-z]/g,'');let common=0;while(common<value.length&&common<s.input.length&&value[common]===s.input[common])common++
  const inserted=value.slice(common),candidates=s.words.filter(w=>w.text.startsWith(value)).sort((a,b)=>b.y-a.y),previous=s.words.find(w=>w.id===s.target),target=previous?.text.startsWith(value)?previous:candidates[0]
  for(let i=0;i<inserted.length;i++){s.strokes++;const prefix=value.slice(0,common+i+1);if(s.words.some(w=>w.text.startsWith(prefix)))s.correct++;else s.combo=0}
  s.input=value;s.target=value&&target?target.id:null;setInvalid(Boolean(value&&!target))
  if(value&&target?.text===value){s.combo++;s.bestCombo=Math.max(s.bestCombo,s.combo);s.score+=wordPoints(value.length,s.combo);s.accepted+=value.length;if(!props.reducedMotion)s.clears=[...s.clears.slice(-3),{...target,until:s.time+.55}];s.words=s.words.filter(w=>w.id!==target.id);s.input='';s.target=null;setInvalid(false);callbacks.current.sound(580)}publish()
 }
 if(!state.active&&!state.done)return <section className="game-instructions action-instructions"><span className="action-tiny">TYPING / THREE LIVES</span><h2>Type the falling words</h2><p>Type each English word before it reaches the bottom. Words disappear as soon as you finish them. Three misses end the game.</p><p>Keep a clean streak for bonus points. Backspace works normally; a wrong character breaks the combo.</p><button className="button" onClick={start}>Start game</button><span className="action-tiny">KEYBOARD OR YOUR PHONE’S NORMAL TEXT INPUT</span></section>
 return <section className="typing-game"><div className="game-hud action-hud"><span>SCORE <b>{state.score}</b></span><span>LIVES <b>{state.lives} / 3</b></span><span>COMBO <b>×{state.combo}</b></span><span>TIME <b>{Math.floor(state.time)}s</b></span></div><div className="typing-field game-field" aria-label="Falling word field" data-danger={state.words.some(word=>word.y>79)}><div className="typing-lanes" aria-hidden="true"><i/><i/><i/></div>{state.words.map(w=><span className={`falling-word ${w.id===state.target?'target':''}`} style={{left:`${w.lane*25+12.5}%`,top:`${w.y}%`}} key={w.id}>{w.id===state.target?<><mark>{w.text.slice(0,state.input.length)}</mark>{w.text.slice(state.input.length)}</>:w.text}</span>)}{state.clears.map(w=><span key={w.id} className="word-clear" aria-hidden="true" style={{left:(w.lane*25+12.5)+"%",top:w.y+"%"}}>{w.text}<i/></span>)}<span className="typing-deadline">DEADLINE</span></div><label className="typing-input-label" htmlFor="typing-input">TYPE A WORD <span>{wordsPerMinute(state.accepted,state.time)} WPM · {state.strokes?Math.round(state.correct/state.strokes*100):100}% accuracy</span></label><input ref={inputRef} id="typing-input" className={`typing-input ${invalid?'invalid':''}`} value={state.input} onChange={e=>type(e.target.value)} disabled={props.paused||state.done} autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} inputMode="text" placeholder="Start with any falling word…" aria-describedby="typing-feedback"/><p id="typing-feedback" className="typing-feedback">{invalid?'No matching word. Use Backspace to correct it.':'Complete a word to clear it. No Enter key needed.'}</p></section>
}
