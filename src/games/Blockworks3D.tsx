import {useEffect,useRef,useState,type ReactNode} from 'react'
import {ArrowDown,ArrowLeft,ArrowUp,Blocks,Camera,Check,ChevronUp,Grid2X2,Layers,Minus,Pause,Redo2,Sun,Sunset,Undo2} from 'lucide-react'
import {Link} from 'react-router-dom'
import {blockAt,COLORS,edit,home,openStudio,replay,saveStudio,validColor,walk} from './voxelWorld'
import {createScene} from './voxelScene'
import {accountStorage} from '../core/localAccounts'
import './blockworks3d.css'

type Props={email:string|null;high:boolean;reduced:boolean;sound:(frequency?:number)=>void}
type Screen='intro'|'play'|'pause'|'palette'|'error'
type Tool='place'|'remove'|'sample'|'undo'|'redo'

export default function Blockworks3D({email,high,reduced,sound}:Props){
 const [world]=useState(()=>{try{return openStudio(accountStorage(localStorage,email))}catch{return openStudio(null)}})
 const host=useRef<HTMLDivElement>(null)
 const view=useRef<ReturnType<typeof createScene>|null>(null)
 const keys=useRef(new Set<string>())
 const screenRef=useRef<Screen>('intro')
 const [screen,setScreen]=useState<Screen>('intro')
 const [touch,setTouch]=useState(()=>matchMedia('(pointer:coarse)').matches)
 const [dusk,setDusk]=useState(world.dusk)
 const [flying,setFlying]=useState(world.flying)
 const [photo,setPhoto]=useState(false)
 const photoRef=useRef(false)
 const [safe,setSafe]=useState(true)
 const [editFlash,setEditFlash]=useState(0)
 const [notice,setNotice]=useState({text:'',id:0})
 const [,refresh]=useState(0)
 const action=useRef<(tool:Tool)=>void>(()=>{})
 const flightChanged=useRef(false)
 const statusId=useRef<number|undefined>(undefined)

 function tell(message:string){
  window.clearTimeout(statusId.current)
  setNotice(previous=>({text:message,id:previous.id+1}))
  statusId.current=window.setTimeout(()=>setNotice(previous=>({...previous,text:''})),1700)
 }
 function persist(){
  try{saveStudio(world,accountStorage(localStorage,email));setSafe(true)}
  catch{setSafe(false)}
 }
 function switchTo(next:Screen){
  screenRef.current=next;setScreen(next)
 }
 function stop(next:'pause'|'palette'){
  keys.current.clear()
  if(photoRef.current){photoRef.current=false;setPhoto(false)}
  switchTo(next);persist()
  if(document.pointerLockElement===host.current)document.exitPointerLock()
 }
 function start(){
  if(!view.current)return
  switchTo('play')
  const element=host.current
  if(element&&!matchMedia('(pointer:coarse)').matches&&element.requestPointerLock){
   try{void Promise.resolve(element.requestPointerLock()).catch(()=>{})}catch{/* Drag-to-look remains available. */}
  }
 }
 function choose(index:number){
  world.slot=index;refresh(n=>n+1);persist()
 }
 function pick(color:number){
  const index=world.belt.indexOf(color)
  if(index>=0)choose(index)
  else{world.belt[world.slot]=color;refresh(n=>n+1);persist()}
 }
 function toggleFlight(){
  world.flying=!world.flying;flightChanged.current=true
  setFlying(world.flying);persist()
 }
 function togglePhoto(){
  photoRef.current=!photoRef.current;setPhoto(photoRef.current)
 }
 function toggleDusk(){
  world.dusk=!world.dusk;setDusk(world.dusk);persist()
 }
 function returnHome(){
  const initial=home()
  // If the largest build covers the default position, use the protected perimeter.
  initial.position=[24.5,1.02,46.5]
  Object.assign(world,initial);flightChanged.current=true;setFlying(false);persist()
 }

 useEffect(()=>{
  const element=host.current
  if(!element)return
  let scene:ReturnType<typeof createScene>
  try{scene=createScene(element,world,high,reduced)}catch{switchTo('error');return}
  view.current=scene
  let frame=0,last=0,lastDrawn=0,elapsed=0,vertical=0,grounded=false,locked=false,lastSaved=0
  let drag:{id:number;x:number;y:number;distance:number;button:number}|null=null

  function look(dx:number,dy:number){
   world.yaw-=dx*.0027
   world.pitch=Math.max(-1.53,Math.min(1.53,world.pitch-dy*.0027))
  }
  function useTool(tool:Tool){
   if(screenRef.current!=='play'||photoRef.current)return
   let changed:[number,number,number]|null=null
   if(tool==='undo'||tool==='redo'){
    const result=replay(world,tool==='redo')
    if(!result.changed){if(result.blocked)tell('Step away from the block first.');return}
    changed=result.changed
   }else{
    const hit=scene.look()
    if(!hit)return
    if(tool==='sample'){if(validColor(hit.id))pick(hit.id);return}
    const place=tool==='place'
    const x=hit.x+(place?hit.face[0]:0),y=hit.y+(place?hit.face[1]:0),z=hit.z+(place?hit.face[2]:0)
    if(!edit(world,x,y,z,place?world.belt[world.slot]:0)){
     tell(place?'Build inside the marked grid.':'The terrace floor is protected.')
     return
    }
    changed=[x,y,z]
   }
   scene.edit(changed[0],changed[2]);setEditFlash(n=>n+1);refresh(n=>n+1);persist()
   sound(tool==='remove'?235:tool==='place'?420:360)
   if(tool==='undo'||tool==='redo')tell(tool==='undo'?'Change undone':'Change restored')
  }
  action.current=useTool

  function keyDown(e:KeyboardEvent){
   const current=screenRef.current
   if(current==='palette'&&(e.code==='KeyE'||e.key==='Escape')){
    e.preventDefault();if(!e.repeat)start();return
   }
   if(current!=='play')return
   if(e.key==='Escape'){e.preventDefault();stop('pause');return}
   const code=e.code
   if((e.metaKey||e.ctrlKey)&&(code==='KeyZ'||code==='KeyY')){
    e.preventDefault();if(!e.repeat)useTool(code==='KeyY'||e.shiftKey?'redo':'undo');return
   }
   if(!/^(Key[WASDEFRQHG]|Digit[1-8]|Arrow(Left|Right|Up|Down)|Space|Shift(Left|Right))$/.test(code))return
   if(code==='Space'&&(e.target instanceof HTMLButtonElement||e.target instanceof HTMLAnchorElement))return
   e.preventDefault();keys.current.add(code)
   if(e.repeat)return
   if(code.startsWith('Digit'))choose(Number(code.slice(-1))-1)
   if(code==='KeyE')stop('palette')
   if(code==='KeyF')toggleFlight()
   if(code==='KeyH')togglePhoto()
   if(code==='KeyG')toggleDusk()
   if(code==='KeyQ')useTool('remove')
   if(code==='KeyR')useTool('place')
  }
  const keyUp=(e:KeyboardEvent)=>{keys.current.delete(e.code)}
  const wheel=(e:WheelEvent)=>{
   if(screenRef.current!=='play'||!e.deltaY)return
   e.preventDefault();choose((world.slot+Math.sign(e.deltaY)+world.belt.length)%world.belt.length)
  }
  const mouseTool=(button:number)=>useTool(button===1?'sample':button===2?'place':'remove')
  const down=(e:PointerEvent)=>{
   if(screenRef.current!=='play')return
   if(locked){if(e.button>=0&&e.button<=2)mouseTool(e.button);return}
   if(e.pointerType==='touch')setTouch(true)
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,distance:0,button:e.button}
   element.setPointerCapture(e.pointerId)
  }
  const move=(e:PointerEvent)=>{
   if(screenRef.current!=='play'||locked||drag?.id!==e.pointerId)return
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y
   drag.x=e.clientX;drag.y=e.clientY;drag.distance+=Math.abs(dx)+Math.abs(dy)
   look(dx*1.6,dy*1.6)
  }
  const up=(e:PointerEvent)=>{
   if(drag?.id!==e.pointerId)return
   if(e.pointerType==='mouse'&&drag.distance<5&&drag.button>=0&&drag.button<=2)mouseTool(drag.button)
   drag=null
  }
  const cancel=()=>{drag=null}
  const context=(event:Event)=>event.preventDefault()
  const mouseMove=(e:MouseEvent)=>{if(locked&&screenRef.current==='play')look(e.movementX,e.movementY)}
  const lockChange=()=>{
   const next=document.pointerLockElement===element
   if(locked&&!next&&screenRef.current==='play')stop('pause')
   locked=next
  }
  const visibility=()=>{if(document.hidden&&screenRef.current==='play')stop('pause')}
  const blur=()=>keys.current.clear()
  const bindings:[EventTarget,string,EventListener][]=[
   [window,'keydown',keyDown as EventListener],[window,'keyup',keyUp as EventListener],
   [element,'pointerdown',down as EventListener],[element,'pointermove',move as EventListener],
   [element,'pointerup',up as EventListener],[element,'pointercancel',cancel],
   [element,'contextmenu',context],[window,'mousemove',mouseMove as EventListener],
   [document,'pointerlockchange',lockChange],[document,'visibilitychange',visibility],
   [window,'blur',blur],[window,'pagehide',persist],
  ]
  for(const [target,event,listener] of bindings)target.addEventListener(event,listener)
  element.addEventListener('wheel',wheel,{passive:false})
  const key=(code:string)=>Number(keys.current.has(code))
  function loop(now:number){
   frame=requestAnimationFrame(loop)
   const dt=Math.min(.05,(now-(last||now))/1000);last=now
   const active=screenRef.current==='play'
   if(document.hidden||!active&&now-lastDrawn<84)return
   lastDrawn=now;elapsed+=dt
   if(active){
    if(flightChanged.current){vertical=0;grounded=false;flightChanged.current=false}
    world.yaw+=(key('ArrowLeft')-key('ArrowRight'))*dt*1.9
    world.pitch=Math.max(-1.53,Math.min(1.53,world.pitch+(key('ArrowUp')-key('ArrowDown'))*dt*1.65))
    const forward=key('KeyW')-key('KeyS'),side=key('KeyD')-key('KeyA')
    const speed=(world.flying?8.4:5.05)/Math.max(1,Math.hypot(forward,side))
    const sine=Math.sin(world.yaw),cosine=Math.cos(world.yaw)
    if(world.flying)vertical=(key('Space')-Math.max(key('ShiftLeft'),key('ShiftRight')))*6.5
    else{
     if(grounded&&keys.current.delete('Space')){vertical=7.1;grounded=false}
     vertical=Math.max(-22,vertical-20*dt)
    }
    const collision=walk(world,(-sine*forward+cosine*side)*speed*dt,vertical*dt,(-cosine*forward-sine*side)*speed*dt)
    grounded=collision&&vertical<0
    if(collision)vertical=0
    if(now-lastSaved>3200){persist();lastSaved=now}
   }
   scene.draw(elapsed,active,!photoRef.current,world.belt[world.slot])
  }
  frame=requestAnimationFrame(loop)
  return()=>{
   cancelAnimationFrame(frame);window.clearTimeout(statusId.current)
   for(const [target,event,listener] of bindings)target.removeEventListener(event,listener)
   element.removeEventListener('wheel',wheel)
   if(document.pointerLockElement===element)document.exitPointerLock()
   try{saveStudio(world,accountStorage(localStorage,email))}catch{/* The HUD already shows the storage state. */}
   scene.dispose();view.current=null
  }
 },[world,high,reduced,sound])

 function motion(code:string,label:string,content:ReactNode){
  return <button type="button" aria-label={label}
   onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);keys.current.add(code)}}
   onLostPointerCapture={()=>keys.current.delete(code)}>{content}</button>
 }
 const selected=world.belt[world.slot]
 return <main className="studio-voxel" data-calm={reduced}>
  <div className="studio-view" ref={host}/>
  {!photo&&<header className="studio-head">
   <Link className="studio-icon studio-back" to="/#arcade" aria-label="Back to arcade"><ArrowLeft size={17}/><span>Arcade</span></Link>
   <div className="studio-mark"><Blocks size={19} aria-hidden="true"/><strong>Blockworks</strong></div>
   <div className="studio-top-tools">
    <button className="studio-icon" type="button" onClick={toggleDusk} title="Lighting (G)" aria-label={dusk?'Switch to daylight':'Switch to golden hour'}>{dusk?<Sun size={17}/>:<Sunset size={17}/>}</button>
    {screen==='play'&&<button className="studio-icon" type="button" onClick={()=>stop('pause')} aria-label="Pause"><Pause size={17}/></button>}
   </div>
  </header>}
  {screen==='play'&&!photo&&<>
   <div className="studio-info">
    <span className={safe?'safe':'unsaved'}>{safe?<Check size={12}/>:null}{safe?'Saved locally':'Storage unavailable'}</span>
    <span>{world.edits.size.toLocaleString('en-US')} {world.edits.size===1?'block':'blocks'}</span>
   </div>
   <div className="studio-reticle" key={editFlash} data-edited={editFlash>0} aria-hidden="true"/>
   <div className="studio-workbench">
    {notice.text&&<span key={notice.id} role="status" className="studio-notice">{notice.text}</span>}
    <div className="studio-material"><i style={{background:COLORS[selected-1].hex}}/>{COLORS[selected-1].name}<span>WOOL</span></div>
    <div className="studio-toolstrip">
     <div className="studio-history">
      <button className="studio-icon" type="button" title="Undo (⌘/Ctrl Z)" aria-label="Undo" disabled={!world.undo.length} onClick={()=>action.current('undo')}><Undo2 size={16}/></button>
      <button className="studio-icon" type="button" title="Redo (⌘/Ctrl Shift Z)" aria-label="Redo" disabled={!world.redo.length} onClick={()=>action.current('redo')}><Redo2 size={16}/></button>
     </div>
     <div className="studio-belt" aria-label="Wool hotbar">
      {world.belt.map((id,i)=><button type="button" key={i} onClick={()=>choose(i)} aria-pressed={i===world.slot} aria-label={COLORS[id-1].name} title={COLORS[id-1].name}><i style={{background:COLORS[id-1].hex}}/><small>{i+1}</small></button>)}
     </div>
     <button className="studio-icon studio-palette-button" type="button" onClick={()=>stop('palette')} aria-label="Open color palette"><Grid2X2 size={17}/><kbd>E</kbd></button>
    </div>
    <div className="studio-minitools">
     <button type="button" onClick={toggleFlight} aria-pressed={flying}><ChevronUp size={13}/>{flying?'Flying':'Walk'}<kbd>F</kbd></button>
     <button type="button" onClick={togglePhoto}><Camera size={13}/>Photo view<kbd>H</kbd></button>
    </div>
   </div>
   {touch&&<div className="studio-touch">
    <div className="studio-dpad">{motion('KeyW','Walk forward','↑')}{motion('KeyA','Walk left','←')}{motion('KeyS','Walk back','↓')}{motion('KeyD','Walk right','→')}</div>
    <div className="studio-actions">
     {motion('Space',flying?'Rise':'Jump',<ArrowUp size={18}/>)}
     {flying&&motion('ShiftLeft','Descend',<ArrowDown size={18}/>)}
     <button type="button" aria-label="Remove block" onClick={()=>action.current('remove')}><Minus size={18}/></button>
     <button type="button" aria-label="Place block" onClick={()=>action.current('place')}><Layers size={18}/></button>
    </div>
   </div>}
  </>}
  {photo&&touch&&<button className="studio-icon studio-exit-photo" type="button" onClick={togglePhoto}>Exit photo view</button>}
  {screen!=='play'&&<div className="studio-overlay" data-panel={screen}>
   {screen==='palette'?<section className="studio-card studio-collection">
    <span className="studio-label">MATERIALS · 24 COLORS</span><h1>Wool palette</h1>
    <p>Choose a color for the active slot.</p>
    <div className="studio-swatches">
     {COLORS.map((color,i)=><button type="button" key={color.name} onClick={()=>pick(i+1)} aria-pressed={selected===i+1}><i style={{background:color.hex}}/><span>{color.name}</span></button>)}
    </div>
    <button type="button" className="studio-primary" onClick={start}>Resume building</button>
   </section>:<section className="studio-card">
    <span className="studio-label"><Blocks size={15} aria-hidden="true"/> Blockworks Studio</span>
    <h1>{screen==='error'?'3D unavailable':screen==='pause'?'Studio paused':'The wool terrace'}</h1>
    {screen==='error'?<><p>Enable WebGL 2 or open the studio in another browser.</p><Link className="studio-primary" to="/#arcade">Back to arcade</Link></>:<>
     <p>Build anything on the terrace with unlimited colored wool.</p>
     <div className="studio-card-actions">
      <button type="button" className="studio-primary" onClick={start}>{screen==='pause'?'Resume building':'Enter studio'}</button>
      {screen==='pause'&&<button className="studio-secondary" type="button" onClick={returnHome}>Return to entrance</button>}
     </div>
     <div className="studio-keys">
      {touch?<span>Drag to look and use the on-screen tools.</span>:<>
       <span><kbd>WASD</kbd> Move <kbd>Space</kbd> Jump</span>
       <span>Left click removes · Right click places</span>
       <span><kbd>F</kbd> Fly <kbd>Space</kbd> Rise <kbd>Shift</kbd> Descend</span>
       <span><kbd>E</kbd> Palette <kbd>H</kbd> Photo view <kbd>Esc</kbd> Pause</span>
      </>}
     </div>
    </>}
   </section>}
  </div>}
 </main>
}
