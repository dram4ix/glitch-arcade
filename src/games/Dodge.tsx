import {useEffect,useRef,useState} from 'react'
import type {GameProps} from '../core/types'
import {ACTION_WIDTH as W,ACTION_HEIGHT as H,circlesTouch,frameSeconds,prepareCanvas} from './actionLogic'
import './games-action.css'
type Bullet={x:number;y:number;vx:number;vy:number;r:number}
type Bonus={x:number;y:number;r:number;type:'shield'|'points';life:number}
const fresh=()=>({active:false,done:false,time:0,x:W/2,y:H/2,lives:3,invulnerable:1.8,shield:0,score:0,bonusPoints:0,spawn:1,pattern:0,bonusTimer:7,bonus:null as Bonus|null,bullets:[] as Bullet[]})
export default function Dodge(props:GameProps){
 const model=useRef(fresh()),callbacks=useRef(props),canvasRef=useRef<HTMLCanvasElement>(null),keys=useRef(new Set<string>()),pointer=useRef<{x:number;y:number}|null>(null);callbacks.current=props
 const [running,setRunning]=useState(false),[hud,setHud]=useState({score:0,time:0,lives:3,shield:0}),[canvasError,setCanvasError]=useState(false)
 function start(){model.current={...fresh(),active:true};setRunning(true);callbacks.current.onStart()}
 useEffect(()=>{if(props.paused){keys.current.clear();pointer.current=null}},[props.paused])
 useEffect(()=>{if(!running||props.paused)return;const canvas=canvasRef.current;if(!canvas)return;const c=prepareCanvas(canvas);if(!c){setCanvasError(true);return}
  const wake:{x:number;y:number}[]=[]
  const impacts:{x:number;y:number;age:number;pickup?:string}[]=[]
  let animation=0,last=performance.now(),paint=0,lastDraw=0,wasPaused=false
  const controls=['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d']
  const down=(e:KeyboardEvent)=>{if(['INPUT','TEXTAREA','SELECT'].includes((e.target as HTMLElement)?.tagName))return;const k=e.key.toLowerCase();if(controls.includes(k)){e.preventDefault();keys.current.add(k)}}
  const up=(e:KeyboardEvent)=>keys.current.delete(e.key.toLowerCase())
  const blur=()=>{keys.current.clear();pointer.current=null}
  window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',blur)
  function finish(){const s=model.current;if(s.done)return;s.done=true;s.active=false;callbacks.current.onFinish({gameId:'dodge',duration:s.time,completed:true,timestamp:new Date().toISOString(),metrics:{score:s.score,survived:s.time}})}
  function fire(){const s=model.current,speed=85+Math.min(s.time*1.5,130);s.pattern++
   if(s.pattern%7===0){const gap=1+Math.floor(Math.random()*5);for(let i=0;i<8;i++){if(Math.abs(i-gap)<=1)continue;s.bullets.push({x:45+i*94,y:15,vx:Math.sin(i)*12,vy:speed*.8,r:6})}return}
   const edge=Math.floor(Math.random()*4);let x=edge===0?12:edge===1?W-12:25+Math.random()*(W-50),y=edge===2?12:edge===3?H-12:25+Math.random()*(H-50)
   if(Math.hypot(x-s.x,y-s.y)<140){x=W-x;y=H-y}
   const angle=Math.atan2(s.y-y,s.x-x),fan=s.pattern%3===0?[-.22,0,.22]:[0]
   for(const offset of fan)s.bullets.push({x,y,vx:Math.cos(angle+offset)*speed,vy:Math.sin(angle+offset)*speed,r:5})
  }
  function update(dt:number){for(const ring of impacts)ring.age+=dt;while(impacts[0]?.age>.55)impacts.shift();const s=model.current;s.time+=dt;s.spawn-=dt;s.invulnerable=Math.max(0,s.invulnerable-dt);s.shield=Math.max(0,s.shield-dt);s.bonusTimer-=dt
   let dx=(keys.current.has('d')||keys.current.has('arrowright')?1:0)-(keys.current.has('a')||keys.current.has('arrowleft')?1:0),dy=(keys.current.has('s')||keys.current.has('arrowdown')?1:0)-(keys.current.has('w')||keys.current.has('arrowup')?1:0)
   if(!dx&&!dy&&pointer.current){const tx=pointer.current.x-s.x,ty=pointer.current.y-s.y,dist=Math.hypot(tx,ty);if(dist>3){const step=Math.min(dist,220*dt);s.x+=tx/dist*step;s.y+=ty/dist*step}}
   else if(dx||dy){const len=Math.hypot(dx,dy);s.x+=dx/len*220*dt;s.y+=dy/len*220*dt}
   s.x=Math.max(22,Math.min(W-22,s.x));s.y=Math.max(22,Math.min(H-22,s.y))
   if(s.spawn<=0){fire();s.spawn=Math.max(.38,1.25-s.time*.012)}
   if(s.bonusTimer<=0){s.bonus={x:65+Math.random()*(W-130),y:55+Math.random()*(H-110),r:13,type:Math.floor(s.time/9)%2?'shield':'points',life:8};s.bonusTimer=10}
   if(s.bonus){s.bonus.life-=dt;if(circlesTouch({x:s.x,y:s.y,r:11},s.bonus)){if(s.bonus.type==='shield')s.shield=3;else s.bonusPoints+=50;
    if(!props.reducedMotion)impacts.push({x:s.bonus.x,y:s.bonus.y,age:0,pickup:s.bonus.type==='shield'?'SHIELD':'+50'})
    s.bonus=null;callbacks.current.sound(720)}else if(s.bonus.life<=0)s.bonus=null}
   const keep:Bullet[]=[]
   for(const b of s.bullets){b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.x<-15||b.x>W+15||b.y<-15||b.y>H+15)continue
    if(circlesTouch({x:s.x,y:s.y,r:8},b)){if(s.shield>0)continue;if(s.invulnerable<=0){s.lives--;s.invulnerable=2;if(!props.reducedMotion){impacts.push({x:s.x,y:s.y,age:0});if(impacts.length>3)impacts.shift()}callbacks.current.sound(140)}continue}keep.push(b)}
   s.bullets=keep;s.score=Math.floor(s.time*10)+s.bonusPoints;if(s.lives<=0)finish()
  }
  const backdrop=document.createElement('canvas')
  backdrop.width=W;backdrop.height=H
  const bc=backdrop.getContext('2d')!
  const radar=bc.createRadialGradient(W/2,H/2,10,W/2,H/2,W*.65)
  radar.addColorStop(0,'#2f3256');radar.addColorStop(1,'#0d1424')
  bc.fillStyle=radar;bc.fillRect(0,0,W,H)
  bc.strokeStyle='#c3caff25'
  for(const radius of [36,76,116,156,196,236]){
   bc.beginPath();bc.arc(W/2,H/2,radius,0,Math.PI*2);bc.stroke()
  }
  bc.setLineDash([3,7]);bc.beginPath()
  bc.moveTo(12,H/2);bc.lineTo(W-12,H/2);bc.moveTo(W/2,12);bc.lineTo(W/2,H-12);bc.stroke()
  bc.setLineDash([]);bc.strokeStyle='#c3caff54';bc.strokeRect(12,12,W-24,H-24)
  function draw(){if(!c)return;const s=model.current;c.drawImage(backdrop,0,0,W,H)
   if(!props.reducedMotion){
    const scan=s.time*.53-Math.PI/2
    c.save();c.beginPath();c.rect(13,13,W-26,H-26);c.clip()
    c.translate(W/2,H/2);c.rotate(scan)
    for(let i=0;i<5;i++){
     c.fillStyle='rgba(153,154,234,'+(.012+i*.009)+')';c.beginPath();c.moveTo(0,0)
     c.arc(0,0,W*.62,(i-5)*.09,(i-4)*.09);c.closePath();c.fill()
    }
    c.restore()
   }
   c.fillStyle='#e1d9ba';c.font='10px monospace';c.fillText('RADAR',25,29);c.textAlign='right';c.fillText(s.lives+' LIVES',W-25,29);c.textAlign='left'
   for(const b of s.bullets){c.strokeStyle='#ff9c9269';c.lineWidth=2;c.beginPath();c.moveTo(b.x-b.vx*(props.reducedMotion?.03:.22),b.y-b.vy*(props.reducedMotion?.03:.22));c.lineTo(b.x,b.y);c.stroke();c.fillStyle='#ffb3a0';c.beginPath();c.arc(b.x,b.y,b.r,0,Math.PI*2);c.fill()}
   for(const ring of impacts){
    c.globalAlpha=1-ring.age/.55
    c.strokeStyle=ring.pickup?'#a8eed9':'#f8aa92';c.lineWidth=2;c.beginPath()
    c.arc(ring.x,ring.y,12+ring.age*95,0,Math.PI*2);c.stroke()
    if(ring.pickup){
     c.font='bold 13px monospace';c.textAlign='center';c.fillStyle='#d5ffe6'
     c.fillText(ring.pickup,ring.x,ring.y-16-ring.age*18);c.textAlign='left'
    }else{
     c.lineWidth=1;c.beginPath();c.arc(ring.x,ring.y,18+ring.age*120,0,Math.PI*2);c.stroke()
    }
   }
   c.globalAlpha=1
   if(s.bonus){const b=s.bonus;c.strokeStyle=b.type==='shield'?'#a5d2cc':'#e7d28b';c.lineWidth=2;c.strokeRect(b.x-13,b.y-13,26,26);
    if(!props.reducedMotion){c.globalAlpha=.22+.16*Math.sin(b.life*5);c.strokeRect(b.x-17,b.y-17,34,34);c.globalAlpha=1}
    c.font='bold 15px monospace';c.fillStyle=c.strokeStyle;c.textAlign='center';c.fillText(b.type==='shield'?'S':'+',b.x,b.y+5);c.textAlign='left'}
   if(s.invulnerable>0||s.shield>0){c.strokeStyle=s.shield>0?'#b8dcd0':'#ebdac1';c.lineWidth=s.shield>0?2:1;c.setLineDash(s.shield>0?[]:[4,5]);c.beginPath();c.arc(s.x,s.y,20,0,Math.PI*2);c.stroke();c.setLineDash([])
    if(s.shield>0){const angle=props.reducedMotion?0:s.time*1.8;c.beginPath();c.lineWidth=3
     c.arc(s.x,s.y,24,angle,angle+Math.PI*.72);c.moveTo(s.x-Math.cos(angle)*24,s.y-Math.sin(angle)*24)
     c.arc(s.x,s.y,24,angle+Math.PI,angle+Math.PI*1.72);c.stroke()}
   }
   if(!props.reducedMotion){const previous=wake[wake.length-1];if(!previous||Math.hypot(previous.x-s.x,previous.y-s.y)>2)wake.push({x:s.x,y:s.y});if(wake.length>8||previous&&Math.hypot(previous.x-s.x,previous.y-s.y)<=2)wake.shift();wake.forEach((v,i)=>{c.globalAlpha=i/wake.length*.16;c.fillStyle='#9bcfc5';c.beginPath();c.arc(v.x,v.y,2+i/wake.length*3,0,Math.PI*2);c.fill()});c.globalAlpha=1}
   c.save();c.translate(s.x,s.y);c.rotate(Math.PI/4);c.fillStyle='#eee7ca';c.fillRect(-8,-8,16,16);c.fillStyle='#998afd';c.fillRect(-3,-3,6,6);c.restore()
  }
  const tick=(now:number)=>{const dt=frameSeconds(now,last,callbacks.current.paused||document.hidden);last=now;if(model.current.active&&dt)for(let rest=dt;rest>0&&!model.current.done;rest-=1/120)update(Math.min(rest,1/120));const paused=callbacks.current.paused||document.hidden;if((!paused&&now-lastDraw>=1000/60-1)||paused!==wasPaused||!lastDraw){draw();lastDraw=now}wasPaused=paused;paint+=dt;if(paint>.1){setHud({score:model.current.score,time:Math.floor(model.current.time),lives:model.current.lives,shield:model.current.shield});paint=0}if(!model.current.done)animation=requestAnimationFrame(tick)}
  animation=requestAnimationFrame(tick);return()=>{cancelAnimationFrame(animation);keys.current.clear();pointer.current=null;window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur)}
 },[running,props.paused,props.reducedMotion])
 function point(event:React.PointerEvent<HTMLCanvasElement>){if(props.paused||!running)return;const rect=event.currentTarget.getBoundingClientRect();pointer.current={x:(event.clientX-rect.left)/rect.width*W,y:(event.clientY-rect.top)/rect.height*H}}
 if(!running)return <section className="game-instructions action-instructions"><span className="action-tiny">SURVIVAL / THREE LIVES</span><h2>Avoid the obstacles</h2><p>Steer the diamond around incoming obstacles. Survive as long as you can. A hit costs one of your three lives and gives two seconds of protection.</p><p>WASD / arrows, drag on the radar, or use the direction pad. Pick up S for a 3-second shield and + for 50 points.</p><button className="button" onClick={start}>Start game</button></section>
 return <section className="dodge-game" data-impact={hud.lives<3&&model.current.invulnerable>1.6} data-shield={hud.shield>0}><div className="game-hud action-hud"><span>SCORE <b>{hud.score}</b></span><span>SURVIVED <b>{hud.time}s</b></span><span>LIVES <b>{hud.lives} / 3</b></span><span>SHIELD <b>{hud.shield>0?`${Math.ceil(hud.shield)}s`:'OFF'}</b></span></div>{canvasError?<p role="alert">Canvas is unavailable. Please return to the arcade and try another browser.</p>:<canvas ref={canvasRef} className="action-canvas dodge-canvas" width={W} height={H} tabIndex={0} aria-label="Dodge arena. Move with arrows, WASD, direction buttons, or drag on the screen." onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);point(e)}} onPointerMove={e=>{if(e.buttons)point(e)}} onPointerUp={()=>pointer.current=null} onPointerCancel={()=>pointer.current=null}/>}
 <div className="action-bottom"><span>WASD / ARROWS · DRAG TO STEER</span><div className="dodge-pad" aria-label="Direction pad">{[['↑','w','Move up'],['←','a','Move left'],['↓','s','Move down'],['→','d','Move right']].map(([symbol,key,label])=><button className={`pad-${key}`} key={key} aria-label={label} disabled={props.paused} onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);keys.current.add(key)}} onPointerUp={()=>keys.current.delete(key)} onPointerCancel={()=>keys.current.delete(key)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();keys.current.add(key)}}} onKeyUp={e=>{if(e.key==='Enter'||e.key===' ')keys.current.delete(key)}} onBlur={()=>keys.current.delete(key)}>{symbol}</button>)}</div></div></section>
}
