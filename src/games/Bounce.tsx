import {useEffect,useRef,useState} from 'react'
import type {GameProps} from '../core/types'
import {type Ball,newBounce,stepBounce,WIDTH,HEIGHT,PADDLE_WIDTH,PADDLE_Y} from './bounceLogic'
import './bounce.css'
export default function Bounce({paused,reducedMotion,onStart,onFinish,sound}:GameProps){
 const canvas=useRef<HTMLCanvasElement>(null),state=useRef(newBounce()),keys=useRef(new Set<string>()),callbacks=useRef({onFinish,sound}),[running,setRunning]=useState(false),[hud,setHud]=useState({hits:0,lives:3,balls:1})
 callbacks.current={onFinish,sound}
 const move=(clientX:number)=>{if(paused)return;const r=canvas.current?.getBoundingClientRect();if(r)state.current.paddle=(clientX-r.left)/r.width*WIDTH}
 useEffect(()=>{keys.current.clear();const down=(e:KeyboardEvent)=>{if(/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName))return;if(['ArrowLeft','ArrowRight','a','d','A','D'].includes(e.key)){if(!running||paused)return;e.preventDefault();keys.current.add(e.key.toLowerCase())}};const up=(e:KeyboardEvent)=>keys.current.delete(e.key.toLowerCase());const clear=()=>keys.current.clear();window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',clear);return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear)}},[running,paused])
 useEffect(()=>{
  if(!running||paused)return
  let raf=0,last=0,painted=-1,lastDraw=0,kick=0,drop=0,contactX=0
  const trails=new Map<Ball,{x:number;y:number}[]>()
  const context=canvas.current?.getContext('2d')
  if(!context)return
  const backdrop=document.createElement('canvas');backdrop.width=WIDTH;backdrop.height=HEIGHT;const bg=backdrop.getContext('2d')!;const pool=bg.createRadialGradient(WIDTH/2,70,14,WIDTH/2,210,WIDTH*.65);pool.addColorStop(0,'#204867');pool.addColorStop(1,'#08131e');bg.fillStyle=pool;bg.fillRect(0,0,WIDTH,HEIGHT);bg.strokeStyle='#8ba7b014';bg.lineWidth=1;bg.beginPath();for(let x=0;x<WIDTH;x+=30){bg.moveTo(x,0);bg.lineTo(x,HEIGHT)}for(let y=0;y<HEIGHT;y+=30){bg.moveTo(0,y);bg.lineTo(WIDTH,y)}bg.stroke();bg.strokeStyle='#8fddf735';bg.beginPath();bg.moveTo(0,PADDLE_Y);bg.lineTo(WIDTH,PADDLE_Y);bg.stroke();const abyss=bg.createLinearGradient(0,350,0,420);abyss.addColorStop(0,'#ef776000');abyss.addColorStop(1,'#ef776044');bg.fillStyle=abyss;bg.fillRect(0,350,WIDTH,70)
  const ballSprites=['#79c6ff','#e59c60'].map(color=>{
   const sprite=document.createElement('canvas');sprite.width=36;sprite.height=36
   const brush=sprite.getContext('2d')!
   const halo=brush.createRadialGradient(18,18,5,18,18,18)
   halo.addColorStop(0,color+'90');halo.addColorStop(1,color+'00')
   brush.fillStyle=halo;brush.fillRect(0,0,36,36)
   const glass=brush.createRadialGradient(15,14,0,18,18,8)
   glass.addColorStop(0,'#fff5e6');glass.addColorStop(.5,color);glass.addColorStop(1,'#344762')
   brush.fillStyle=glass;brush.beginPath();brush.arc(18,18,8,0,Math.PI*2);brush.fill()
   return sprite
  })
  const tick=(now:number)=>{const dt=last?Math.min(.05,(now-last)/1000):0;last=now;const s=state.current
   if(keys.current.has('arrowleft')||keys.current.has('a'))s.paddle-=490*dt
   if(keys.current.has('arrowright')||keys.current.has('d'))s.paddle+=490*dt
   const beforeHits=s.hits,beforeLives=s.lives
   stepBounce(s,dt)
   if(s.hits>beforeHits){
    kick=1;contactX=s.balls.find(ball=>ball.vy<0&&ball.y>=PADDLE_Y-31)?.x??s.paddle
    callbacks.current.sound(380+s.hits*8)
   }
   if(s.lives<beforeLives){drop=1}
   kick=Math.max(0,kick-dt*3.8);drop=Math.max(0,drop-dt*2.5)
   const c=context
   if(now-lastDraw>=1000/60-1){
    lastDraw=now;c.drawImage(backdrop,0,0)
    if(!reducedMotion){
     for(const ball of trails.keys())if(!s.balls.includes(ball))trails.delete(ball)
     if(drop>0){c.fillStyle='rgba(255,128,105,'+(drop*.25)+')';c.fillRect(0,HEIGHT-6,WIDTH,6)}
     if(kick>0){
      c.globalAlpha=kick*.55;c.lineWidth=1.3;c.strokeStyle='#bef1ff';c.beginPath()
      c.ellipse(contactX,PADDLE_Y,8+(1-kick)*44,3+(1-kick)*10,0,0,2*Math.PI);c.stroke()
     }
     s.balls.forEach((ball,i)=>{
      const trail=trails.get(ball)??[]
      trails.set(ball,trail);trail.push({x:ball.x,y:ball.y})
      if(trail.length>8)trail.shift()
      c.strokeStyle=i?'#ffd2a2':'#a9dcff';c.lineCap='round'
      for(let j=1;j<trail.length;j++){
       c.globalAlpha=j/trail.length*.32;c.lineWidth=2+j*.65;c.beginPath()
       c.moveTo(trail[j-1].x,trail[j-1].y);c.lineTo(trail[j].x,trail[j].y);c.stroke()
      }
     })
    }
    c.globalAlpha=1
    const squash=reducedMotion?0:kick*kick,w=PADDLE_WIDTH+squash*8,x=s.paddle-w/2,y=PADDLE_Y+squash*2
    c.fillStyle='#5b9da9';c.beginPath();c.roundRect(x,y,w,10-squash*3,4);c.fill()
    c.fillStyle='#c8fff2';c.fillRect(x+6,y,w-12,2)
    s.balls.forEach((ball,i)=>c.drawImage(ballSprites[i],ball.x-18,ball.y-18))
   }
   const stamp=s.hits*100+s.lives*10+s.balls.length;if(stamp!==painted){painted=stamp;setHud({hits:s.hits,lives:s.lives,balls:s.balls.length})}
   if(s.lives===0){setRunning(false);callbacks.current.onFinish({gameId:'bounce',duration:s.time,completed:true,timestamp:new Date().toISOString(),metrics:{score:s.hits*10,hits:s.hits,multiball:s.split?1:0}});return}
   raf=requestAnimationFrame(tick)
  };raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf)
 },[running,paused,reducedMotion])
 return <div className="bounce-game"><div className="game-instructions"><p>Keep the balls above the bottom edge. Every return makes them faster. A second ball joins after 8 returns. Three misses end the run.</p><span>Move the mouse / drag · A / D or ← / →</span></div>{!running?<div className="bounce-intro"><div className="bounce-orbit">●<span>━━━━━━━━</span></div><h2>Keep the ball in play</h2><button className="button" onClick={()=>{state.current=newBounce();setHud({hits:0,lives:3,balls:1});onStart();setRunning(true)}}>Start game</button></div>:<><div className="game-hud"><span>RETURNS <b>{hud.hits}</b></span><span>LIVES <b>{hud.lives}</b></span><span>BALLS <b>{hud.balls}</b></span></div><canvas ref={canvas} width={WIDTH} height={HEIGHT} aria-label="Bounce arena. Keep every ball above the bottom edge." onPointerMove={e=>move(e.clientX)} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);move(e.clientX)}}/><div className="bounce-touch"><button aria-label="Move platform left" onPointerDown={()=>keys.current.add('a')} onPointerUp={()=>keys.current.delete('a')} onPointerCancel={()=>keys.current.clear()} onPointerLeave={()=>keys.current.clear()}>←</button>{hud.balls>1?<span className="multiball-label">MULTIBALL</span>:<span>{hud.hits<8?"SECOND BALL AT 8 RETURNS":"KEEP THE BALL IN PLAY"}</span>}<button aria-label="Move platform right" onPointerDown={()=>keys.current.add('d')} onPointerUp={()=>keys.current.delete('d')} onPointerCancel={()=>keys.current.clear()} onPointerLeave={()=>keys.current.clear()}>→</button></div></>}</div>
}
