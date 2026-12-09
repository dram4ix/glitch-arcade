import { useEffect, useRef, useState } from 'react'
import type { GameProps } from '../core/types'
import { generateMaze, MAZE_CONFIG, shiftMaze, type Difficulty, type MazeGrid, type Point } from './mazeLogic'
import './games-puzzles.css'

export default function Maze({paused,onStart,onFinish,sound}:GameProps){
  const [difficulty,setDifficulty]=useState<Difficulty>('easy'),[running,setRunning]=useState(false),[grid,setGrid]=useState<MazeGrid>([]),[player,setPlayer]=useState<Point>({x:1,y:1}),[time,setTime]=useState(0),[shifts,setShifts]=useState(0)
  const runRef=useRef(false),mapRef=useRef<MazeGrid>([]),playerRef=useRef<Point>({x:1,y:1}),elapsed=useRef(0),shiftsRef=useRef(0),finishRef=useRef(onFinish),soundRef=useRef(sound)
  finishRef.current=onFinish;soundRef.current=sound
  const config=MAZE_CONFIG[difficulty],exit={x:config.size-2,y:config.size-2},remaining=Math.max(0,config.seconds-time),untilShift=10-time%10
  function start(){mapRef.current=generateMaze(config.size);setGrid(mapRef.current);playerRef.current={x:1,y:1};setPlayer(playerRef.current);elapsed.current=0;shiftsRef.current=0;setTime(0);setShifts(0);runRef.current=true;setRunning(true);onStart()}
  function finish(won:boolean){if(!runRef.current)return;runRef.current=false;setRunning(false);finishRef.current({gameId:'shift-maze',duration:elapsed.current,completed:won,timestamp:new Date().toISOString(),metrics:{score:Math.round(elapsed.current*100)/100,difficulty,won:won?1:0}})}
  function move(dx:number,dy:number){
    if(!runRef.current||paused)return
    const next={x:playerRef.current.x+dx,y:playerRef.current.y+dy}
    if(mapRef.current[next.y]?.[next.x]!==0)return
    playerRef.current=next;setPlayer(next);soundRef.current(280)
    if(next.x===exit.x&&next.y===exit.y){soundRef.current(740);finish(true)}
  }
  useEffect(()=>{
    if(!running||paused)return
    let frame=0,last=0
    function tick(now:number){
      if(!runRef.current)return
      if(last)elapsed.current+=(now-last)/1000
      last=now;setTime(elapsed.current)
      if(elapsed.current>=config.seconds){finish(false);return}
      const count=Math.floor(elapsed.current/10)
      if(count>shiftsRef.current){mapRef.current=shiftMaze(mapRef.current,playerRef.current,exit);setGrid(mapRef.current);shiftsRef.current=count;setShifts(count);soundRef.current(160)}
      frame=requestAnimationFrame(tick)
    }
    frame=requestAnimationFrame(tick);return()=>cancelAnimationFrame(frame)
  },[running,paused,difficulty])
  useEffect(()=>{function key(e:KeyboardEvent){if(/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName))return;const directions:Record<string,[number,number]>={ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1],ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0]};const dir=directions[e.key]||directions[e.key.toLowerCase()];if(dir&&runRef.current){e.preventDefault();move(...dir)}}window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[paused,difficulty])
  return <div className="puzzle-game maze-game"><div className="game-instructions"><p>Reach the exit before time runs out. Walls shift every 10 seconds. A route always remains.</p><span>WASD / arrows / buttons below the map</span></div>
    {!running&&!grid.length?<div className="maze-intro"><fieldset><legend>Route difficulty</legend>{(Object.keys(MAZE_CONFIG) as Difficulty[]).map(d=><label key={d}><input type="radio" name="maze-difficulty" checked={difficulty===d} onChange={()=>setDifficulty(d)}/><b>{MAZE_CONFIG[d].label}</b><span>{MAZE_CONFIG[d].size} × {MAZE_CONFIG[d].size} / {MAZE_CONFIG[d].seconds} sec</span></label>)}</fieldset><button className="button" onClick={start}>Open route →</button></div>:<>
    <div className="game-hud"><span>TIME LEFT <b>{remaining.toFixed(1)} s</b></span><span>SHIFT <b>{shifts}</b></span><span>{config.label.toUpperCase()} <b>{config.size} × {config.size}</b></span></div>
    <div className={'maze-warning '+(untilShift<=2?'warning':'')} role="status">{paused?'PAUSED':untilShift<=2?'Warning: walls will shift soon':'Next shift: '+Math.ceil(untilShift)+' sec.'}</div>
    <div className="maze-grid" role="img" aria-label={'Maze map. Position '+player.x+', '+player.y+'. Exit '+exit.x+', '+exit.y} style={{gridTemplateColumns:'repeat('+config.size+',1fr)'}}>{grid.flatMap((row,y)=>row.map((cell,x)=><div key={x+','+y} className={'maze-cell '+(cell?'wall':'floor')+(player.x===x&&player.y===y?' player':'')+(exit.x===x&&exit.y===y?' exit':'')}>{exit.x===x&&exit.y===y?'×':''}</div>))}</div>
    <div className="maze-legend"><span><i/>YOU</span><span><i/>EXIT</span></div>
    <div className="maze-controls" aria-label="Maze controls"><button disabled={paused} aria-label="Up" onClick={()=>move(0,-1)}>↑</button><button disabled={paused} aria-label="Left" onClick={()=>move(-1,0)}>←</button><button disabled={paused} aria-label="Down" onClick={()=>move(0,1)}>↓</button><button disabled={paused} aria-label="Right" onClick={()=>move(1,0)}>→</button></div>
    </>}
  </div>
}
