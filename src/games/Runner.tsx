import {useEffect,useRef,useState} from 'react'
import type {GameProps} from '../core/types'
import {ACTION_WIDTH as W,ACTION_HEIGHT as H,RUNNER,frameSeconds,overlaps,prepareCanvas} from './actionLogic'
import './games-action.css'
type Obstacle={x:number;w:number;h:number;kind:'crate'|'gap'}
const FLOOR=304, PLAYER_X=137
const fresh=()=>({active:false,done:false,time:0,distance:0,y:FLOOR-32,vy:0,grounded:true,coyote:RUNNER.coyote,buffer:0,speed:205,spawn:W-20,obstacles:[] as Obstacle[]})
export default function Runner(props:GameProps){
 const callbacks=useRef(props),canvasRef=useRef<HTMLCanvasElement>(null),model=useRef(fresh()),holding=useRef(false);callbacks.current=props
 const [running,setRunning]=useState(false),[hud,setHud]=useState({distance:0,time:0,speed:205}),[canvasError,setCanvasError]=useState(false)
 function start(){model.current={...fresh(),active:true};setRunning(true);callbacks.current.onStart()}
 function jump(){if(!model.current.active||callbacks.current.paused||holding.current)return;holding.current=true;model.current.buffer=RUNNER.jumpBuffer}
 function release(){holding.current=false;if(model.current.vy<0)model.current.vy=Math.max(model.current.vy,RUNNER.shortJumpVelocity)}
 useEffect(()=>{if(props.paused)holding.current=false},[props.paused])
 useEffect(()=>{if(!running||props.paused)return
  const canvas=canvasRef.current;if(!canvas)return;const c=prepareCanvas(canvas);if(!c){setCanvasError(true);return}
  let squash=0
  const dust:{x:number;y:number;vx:number;vy:number;life:number}[]=[]
  const puff=(count:number)=>{if(props.reducedMotion)return;for(let i=0;i<count;i++)dust.push({x:PLAYER_X+16,y:FLOOR-2,vx:-30-Math.random()*65,vy:-10-Math.random()*40,life:.35+Math.random()*.2});if(dust.length>18)dust.splice(0,dust.length-18)}
  let animation=0,last=performance.now(),paint=0,lastDraw=0,wasPaused=false
  const keydown=(e:KeyboardEvent)=>{if(['INPUT','TEXTAREA','SELECT'].includes((e.target as HTMLElement)?.tagName))return;if((e.code==='Space'||e.code==='ArrowUp')&&!e.repeat){e.preventDefault();jump()}}
  const keyup=(e:KeyboardEvent)=>{if(e.code==='Space'||e.code==='ArrowUp')release()}
  const blur=()=>{holding.current=false}
  window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',blur)
  function finish(){const s=model.current;if(s.done)return;s.done=true;s.active=false;callbacks.current.sound(110);callbacks.current.onFinish({gameId:'one-button-hero',duration:s.time,completed:true,timestamp:new Date().toISOString(),metrics:{score:Math.floor(s.distance/10),distance:Math.floor(s.distance/10)}})}
  function update(dt:number){squash=Math.max(0,squash-dt*6);for(const d of dust){d.life-=dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.vy+=90*dt}while(dust[0]?.life<=0)dust.shift();const s=model.current;s.time+=dt;s.speed=Math.min(RUNNER.maxSpeed,205+s.time*1.8);s.distance+=s.speed*dt;s.spawn-=s.speed*dt;s.buffer=Math.max(0,s.buffer-dt)
   if(s.spawn<=0){const gap=s.time>12&&Math.random()<.28;s.obstacles.push({x:W+40,w:gap?Math.min(105,s.speed*.31):s.time>20?38:29,h:gap?0:s.time>16&&Math.random()<.5?47:29,kind:gap?'gap':'crate'});s.spawn=s.speed*(RUNNER.minimumGapSeconds+Math.random()*.55)}
   for(const o of s.obstacles)o.x-=s.speed*dt;s.obstacles=s.obstacles.filter(o=>o.x+o.w>-40)
   const overGap=s.obstacles.some(o=>o.kind==='gap'&&PLAYER_X+16>o.x&&PLAYER_X+16<o.x+o.w)
   if(s.grounded&&!overGap)s.coyote=RUNNER.coyote;else{s.coyote=Math.max(0,s.coyote-dt);s.grounded=false}
   if(s.buffer>0&&s.coyote>0){s.vy=holding.current?RUNNER.jumpVelocity:RUNNER.shortJumpVelocity;s.buffer=0;s.coyote=0;s.grounded=false;puff(4);callbacks.current.sound(360)}
   const oldFeet=s.y+32;s.vy+=RUNNER.gravity*dt;s.y+=s.vy*dt
   if(!overGap&&s.vy>=0&&s.y+32>=FLOOR&&oldFeet<=FLOOR+12){if(!s.grounded){squash=1;puff(7)}s.y=FLOOR-32;s.vy=0;s.grounded=true}
   const player={x:PLAYER_X+5,y:s.y+3,w:22,h:27}
   if(s.obstacles.some(o=>o.kind==='crate'&&overlaps(player,{x:o.x+2,y:FLOOR-o.h,w:o.w-4,h:o.h}))||s.y>H+30)finish()
  }
  const backdrop=document.createElement('canvas')
  backdrop.width=W;backdrop.height=H
  const sky=backdrop.getContext('2d')
  if(sky){
   const dusk=sky.createLinearGradient(0,0,0,FLOOR)
   dusk.addColorStop(0,'#172035');dusk.addColorStop(.6,'#443c60');dusk.addColorStop(1,'#ae7373')
   sky.fillStyle=dusk;sky.fillRect(0,0,W,H)
   const halo=sky.createRadialGradient(624,78,15,624,78,89)
   halo.addColorStop(0,'#f9d0a078');halo.addColorStop(1,'#d797a200')
   sky.fillStyle=halo;sky.fillRect(530,0,200,170)
   sky.fillStyle='#f4d2b7';sky.beginPath();sky.arc(624,78,28,0,Math.PI*2);sky.fill()
   for(let i=0;i<47;i++){
    sky.globalAlpha=.16+(i%5)*.08
    sky.fillRect((i*137+43)%W,18+(i*37)%142,i%7===0?2:1,i%7===0?2:1)
   }
   sky.globalAlpha=1
  }
  function draw(){if(!c)return;const s=model.current;c.drawImage(backdrop,0,0,W,H)
   const scenery=props.reducedMotion?0:s.distance
   c.strokeStyle='#d3c1d329';c.lineWidth=1
   for(let i=0;i<9;i++){const x=((i*117-scenery*.12)%980+980)%980-100;const y=50+(i%3)*43;c.beginPath();c.moveTo(x,y);c.lineTo(x+40,y);c.stroke()}
   for(let layer=0;layer<2;layer++){c.fillStyle=layer?'#263d4b':'#4a455d';c.beginPath();c.moveTo(0,FLOOR);for(let x=-80;x<W+100;x+=30){const top=222+layer*29+Math.sin((x+scenery*(.12+layer*.08))/84)*21+Math.cos(x/38)*8;c.lineTo(x,top)}c.lineTo(W,FLOOR);c.closePath();c.fill()}
   for(let i=0;i<10;i++){
    const x=((i*118-scenery*.46)%1180+1180)%1180-60
    const height=12+(i*13)%28
    c.fillStyle='#152a38';c.fillRect(x,FLOOR-height,3,height)
    c.fillStyle='#becdd56b';c.fillRect(x-3,FLOOR-height-3,9,3)
   }
   c.fillStyle='#91a69a';c.fillRect(0,FLOOR,W,6);c.fillStyle='#374b43';c.fillRect(0,FLOOR+6,W,H-FLOOR)
   c.strokeStyle='#a9bbb024';for(let x=-(s.distance%32);x<W;x+=32){c.beginPath();c.moveTo(x,FLOOR+6);c.lineTo(x-24,H);c.stroke()}
   for(const o of s.obstacles){if(o.kind==='gap'){c.fillStyle='#0b191e';c.fillRect(o.x,FLOOR,o.w,H-FLOOR);c.strokeStyle='#b87855';c.beginPath();c.moveTo(o.x,FLOOR+2);c.lineTo(o.x,FLOOR+14);c.moveTo(o.x+o.w,FLOOR+2);c.lineTo(o.x+o.w,FLOOR+14);c.stroke()}else{c.fillStyle='#c48c65';c.fillRect(o.x,FLOOR-o.h,o.w,o.h);c.fillStyle='#f0cba3';c.fillRect(o.x,FLOOR-o.h,o.w,5);c.strokeStyle='#623f33';c.strokeRect(o.x+4,FLOOR-o.h+7,o.w-8,o.h-11);c.beginPath();c.moveTo(o.x+4,FLOOR-o.h+7);c.lineTo(o.x+o.w-4,FLOOR-4);c.stroke()}}
   if(!props.reducedMotion){c.fillStyle='#0a1c204d';c.beginPath();c.ellipse(PLAYER_X+16,FLOOR+2,Math.max(6,19-(FLOOR-s.y-32)*.06),3,0,0,Math.PI*2);c.fill();for(const d of dust){if(d.life<=0)continue;c.globalAlpha=Math.min(1,d.life*2);c.fillStyle='#c7cbb0';c.fillRect(d.x,d.y,3,2)}c.globalAlpha=1}
   c.save();const compression=props.reducedMotion?0:squash*.13;c.translate(PLAYER_X+16,s.y+32);c.scale(1+compression,1-compression);c.translate(-PLAYER_X-16,-s.y-32)
   c.fillStyle='#ede8ce';c.fillRect(PLAYER_X,s.y,32,28);c.fillStyle='#203737';c.fillRect(PLAYER_X+20,s.y+7,5,5);c.fillStyle='#cf7f68'
   c.beginPath();c.moveTo(PLAYER_X+7,s.y+17)
   const fold=props.reducedMotion?0:Math.sin(s.time*18)*3+s.vy*.011
   c.lineTo(PLAYER_X-13,s.y+17+fold);c.lineTo(PLAYER_X-10,s.y+22+fold);c.lineTo(PLAYER_X+7,s.y+22);c.closePath();c.fill()
   c.fillStyle='#e6ddbc';const leg=s.grounded&&!props.reducedMotion?Math.sin(s.time*23)*3:0;c.fillRect(PLAYER_X+4,s.y+28,7,5+leg);c.fillRect(PLAYER_X+22,s.y+28,7,5-leg)
   c.restore()
   c.font='11px monospace';c.fillStyle='#d9dfd3';c.fillText('DUSK TRACK',20,25);c.fillText('HOLD TO JUMP HIGHER',W-174,25)
  }
  const tick=(now:number)=>{const dt=frameSeconds(now,last,callbacks.current.paused||document.hidden);last=now;if(model.current.active&&dt)for(let rest=dt;rest>0&&!model.current.done;rest-=1/120)update(Math.min(rest,1/120));const paused=callbacks.current.paused||document.hidden;if((!paused&&now-lastDraw>=1000/60-1)||paused!==wasPaused||!lastDraw){draw();lastDraw=now}wasPaused=paused;paint+=dt;if(paint>.1){setHud({distance:Math.floor(model.current.distance/10),time:Math.floor(model.current.time),speed:Math.round(model.current.speed)});paint=0}if(!model.current.done)animation=requestAnimationFrame(tick)}
  animation=requestAnimationFrame(tick);return()=>{cancelAnimationFrame(animation);holding.current=false;window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',blur)}
 },[running,props.paused,props.reducedMotion])
 if(!running)return <section className="game-instructions action-instructions"><span className="action-tiny">PLATFORMER / ONE BUTTON</span><h2>Jump over obstacles</h2><p>Jump over crates and gaps. Hold for a higher jump; release early for a small hop. The track gets faster as you go.</p><p>Use Space, ↑, or press the game screen. You can queue a jump just before landing.</p><button className="button" onClick={start}>Start game</button></section>
 return <section className="runner-game"><div className="game-hud action-hud"><span>DISTANCE <b>{hud.distance} m</b></span><span>TIME <b>{hud.time}s</b></span><span>SPEED <b>{Math.round(hud.speed/10)} m/s</b></span></div>{canvasError?<p role="alert">Canvas is unavailable in this browser. Please return to the arcade and try another browser.</p>:<canvas ref={canvasRef} className="action-canvas runner-canvas" width={W} height={H} tabIndex={0} aria-label="Runner game. Hold Space, Up, or touch to jump; release for a shorter jump." onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);jump()}} onPointerUp={release} onPointerCancel={release}/>}<div className="action-bottom"><span>SHORT PRESS → LOW HOP · HOLD → HIGH JUMP</span><button className="button runner-jump" disabled={props.paused} onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);jump()}} onPointerUp={release} onPointerCancel={release} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();jump()}}} onKeyUp={e=>{if(e.key==='Enter')release()}}>Hold to jump ↑</button></div></section>
}
