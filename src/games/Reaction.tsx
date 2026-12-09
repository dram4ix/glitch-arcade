import { useEffect, useRef, useState } from 'react'
import type { GameProps } from '../core/types'
import './games-puzzles.css'

type Phase='idle'|'wait'|'go'|'next'|'false'|'paused'|'done'
export default function Reaction({paused,onStart,onFinish,sound}:GameProps){
  const [phase,setPhase]=useState<Phase>('idle'),[samples,setSamples]=useState<number[]>([]),[falseStarts,setFalseStarts]=useState(0)
  const phaseRef=useRef<Phase>('idle'),timer=useRef<ReturnType<typeof setTimeout>|null>(null),signal=useRef(0),started=useRef(false),duration=useRef(0),last=useRef(0),results=useRef<number[]>([]),falseRef=useRef(0)
  function transition(next:Phase){phaseRef.current=next;setPhase(next)}
  function clear(){if(timer.current)clearTimeout(timer.current)}
  function arm(){clear();transition('wait');timer.current=setTimeout(()=>{signal.current=performance.now();transition('go')},1500+Math.random()*3000)}
  useEffect(()=>{let frame=0;const tick=(now:number)=>{if(started.current&&!paused&&last.current)duration.current+=(now-last.current)/1000;last.current=now;frame=requestAnimationFrame(tick)};frame=requestAnimationFrame(tick);return()=>{cancelAnimationFrame(frame);last.current=0}},[paused])
  useEffect(()=>{if(!started.current)return;if(paused){clear();transition('paused')}else if(phaseRef.current==='paused')arm()},[paused])
  useEffect(()=>()=>clear(),[])
  function act(){
    if(paused||phaseRef.current==='done')return
    if(phaseRef.current==='idle'){started.current=true;onStart();arm();return}
    if(phaseRef.current==='wait'){clear();falseRef.current++;setFalseStarts(falseRef.current);sound(130);transition('false');return}
    if(phaseRef.current==='false'||phaseRef.current==='next'){arm();return}
    if(phaseRef.current!=='go')return
    const elapsed=Math.round(performance.now()-signal.current);sound(620)
    const next=[...results.current,elapsed];results.current=next;setSamples(next)
    if(next.length===5){
      transition('done');started.current=false
      const median=[...next].sort((a,b)=>a-b)[2]
      onFinish({gameId:'reaction',duration:duration.current,completed:true,timestamp:new Date().toISOString(),metrics:{score:median,medianMs:median,bestMs:Math.min(...next),falseStarts:falseRef.current,attempts:5,measurements:next.join(', ')}})
    }else transition('next')
  }
  const labels:Record<Phase,[string,string]>={idle:['Reaction test','Start test'],wait:['WAIT','Wait for the signal. Do not press yet.'],go:['CLICK!','Press now'],next:[samples.length?samples[samples.length-1]+' ms':'Recorded','Press for the next attempt'],false:['TOO SOON','False start. Press to try again.'],paused:['PAUSED','This attempt restarts when you resume.'],done:['TEST COMPLETE','Five measurements recorded.']}
  return <div className="puzzle-game reaction-game">
    <div className="game-instructions"><p>Five signals. Press when you see <strong>CLICK!</strong> Your record is the median of five attempts. Lower is better.</p><span>Click / tap / Enter / Space</span></div>
    <div className="game-hud"><span>ATTEMPT <b>{Math.min(samples.length+1,5)} / 5</b></span><span>FALSE STARTS <b>{falseStarts}</b></span></div>
    <button style={{transition:'none'}} className={'reaction-pad phase-'+phase} disabled={paused||phase==='done'} onClick={act} onKeyDown={e=>{if(e.repeat)e.preventDefault()}}>
      <span className="reaction-dial" aria-hidden="true"><i/></span><strong>{labels[phase][0]}</strong><span>{labels[phase][1]}</span>
    </button>
    <ol className="reaction-samples" aria-label="Attempt results">{Array.from({length:5},(_,i)=><li className={samples[i]===undefined?"":"sample-recorded"} key={i}><span>0{i+1}</span><b>{samples[i]===undefined?'—':samples[i]+' ms'}</b></li>)}</ol>
  </div>
}
