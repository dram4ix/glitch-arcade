import {useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {useNavigate,Link} from 'react-router-dom'
import {ArrowLeft,ArrowRight,Play,X} from 'lucide-react'
import * as T from 'three'
import {GAMES} from '../catalog'
import {PosterArt} from '../Posters'
import './film-deck.css'
import {COVER_HEIGHT,COVER_WIDTH,drawCover} from './coverArt'
type Props={reduced:boolean;quality:string}
export default function FilmDeck({reduced,quality}:Props){
 const navigate=useNavigate(),section=useRef<HTMLElement>(null),host=useRef<HTMLDivElement>(null),controller=useRef({target:0,focus:false}),selectedRef=useRef(0),draggingRef=useRef(false),navigationTarget=useRef<number|null>(null),wakeScene=useRef<()=>void>(()=>{}),timer=useRef<ReturnType<typeof setTimeout>|null>(null)
 const [selected,setSelected]=useState(0),[focus,setFocus]=useState(false),[failed,setFailed]=useState(false),[launching,setLaunching]=useState(false)
 const simple=reduced||quality==='off'||failed
 const showIndex=(n:number)=>{if(selectedRef.current!==n){selectedRef.current=n;setSelected(n)}}
 const pick=(i:number)=>{if(timer.current)return;const n=((i%GAMES.length)+GAMES.length)%GAMES.length;navigationTarget.current=n;showIndex(n);setFocus(false);controller.current.focus=false;controller.current.target=n;wakeScene.current()
  const root=section.current;if(root&&!simple){const distance=root.offsetHeight-innerHeight;window.scrollTo({top:root.getBoundingClientRect().top+scrollY+n/(GAMES.length-1)*distance,behavior:reduced?'instant':'smooth'})}
 }
 const open=()=>{if(GAMES[selectedRef.current].id==='blockworks'){navigate('/game/blockworks');return}navigationTarget.current=null;const root=section.current;const top=root?root.getBoundingClientRect().top+scrollY+selectedRef.current/(GAMES.length-1)*(root.offsetHeight-innerHeight):scrollY;controller.current.target=selectedRef.current;controller.current.focus=true;window.scrollTo({top,behavior:'instant'});setFocus(true);wakeScene.current()}
 const close=()=>{controller.current.focus=false;setFocus(false);wakeScene.current()}
 const launch=()=>{if(timer.current)return;if(reduced){navigate('/game/'+GAMES[selectedRef.current].id);return}setLaunching(true);timer.current=setTimeout(()=>{timer.current=null;navigate('/game/'+GAMES[selectedRef.current].id)},1000)}
 useEffect(()=>{const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){if(timer.current){clearTimeout(timer.current);timer.current=null;setLaunching(false)}close()}};window.addEventListener('keydown',key);return()=>{window.removeEventListener('keydown',key);if(timer.current)clearTimeout(timer.current)}},[])
 useEffect(()=>{
  const el=host.current,root=section.current
  if(!el||!root||simple)return
  let renderer:T.WebGLRenderer
  try{renderer=new T.WebGLRenderer({alpha:true,powerPreference:'high-performance',antialias:false})}
  catch{setFailed(true);return}
  renderer.setClearColor(0,0)
  el.appendChild(renderer.domElement)
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1,.1,80)
  const ray=new T.Raycaster(),mouse=new T.Vector2()

  const cellWidth=Math.min(el.clientWidth<700?512:1024,Math.floor(renderer.capabilities.maxTextureSize/GAMES.length))
  const cellHeight=Math.round(cellWidth*.793)
  const atlas=document.createElement('canvas')
  atlas.width=cellWidth*GAMES.length;atlas.height=cellHeight
  const ac=atlas.getContext('2d')
  if(!ac||cellHeight<=112){
   renderer.dispose();renderer.domElement.remove();setFailed(true);return
  }
  const atlasTexture=new T.CanvasTexture(atlas)
  atlasTexture.colorSpace=T.SRGBColorSpace;atlasTexture.wrapS=T.RepeatWrapping
  atlasTexture.minFilter=T.LinearMipmapLinearFilter
  atlasTexture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
  const length=21.5,pitch=4.3,width=3.42,repeat=length/(pitch*GAMES.length)
  atlasTexture.repeat.set(repeat,1)
  function bake(){
   if(!ac)return
   const imageWidth=cellWidth-28,imageHeight=cellHeight-112
   const sheen=ac.createLinearGradient(0,0,0,cellHeight)
   sheen.addColorStop(0,'#a5abb530');sheen.addColorStop(.12,'#17191920')
   sheen.addColorStop(.88,'#17191920');sheen.addColorStop(1,'#a5abb530')
   for(let i=0;i<GAMES.length;i++){
    const x=i*cellWidth
    ac.fillStyle='#26282b';ac.fillRect(x,0,cellWidth,cellHeight)
    ac.fillStyle=sheen;ac.fillRect(x,0,cellWidth,cellHeight)
    ac.save();ac.globalCompositeOperation='destination-out';ac.fillStyle='#000'
    const count=22,spacing=cellWidth/count
    for(let n=0;n<count;n++)for(const y of [12,cellHeight-36]){
     ac.beginPath();ac.roundRect(x+n*spacing+spacing*.23,y,spacing*.54,23,4);ac.fill()
    }
    ac.restore()
    ac.fillStyle='#c6c8c9';ac.font='11px monospace'
    ac.fillText('GA  '+GAMES[i].number+'   ▸',x+16,cellHeight-42)
    ac.save();ac.translate(x+14,56);ac.scale(imageWidth/COVER_WIDTH,imageHeight/COVER_HEIGHT)
    drawCover(ac,i)
    ac.restore()
    ac.strokeStyle='#bcc7d033';ac.lineWidth=1
    ac.strokeRect(x+13.5,55.5,imageWidth+1,imageHeight+1)
   }
   atlasTexture.needsUpdate=true
  }

  const geometry=new T.PlaneGeometry(length,width,168,6)
  const verts=geometry.attributes.position,slope=.61,axis=new T.Vector3(-slope,1,0).normalize()
  for(let i=0;i<verts.count;i++){
   const s=verts.getX(i),cross=verts.getY(i),a=s/5.55
   verts.setXYZ(i,5.55*Math.sin(a)+axis.x*cross,slope*s+axis.y*cross,5.55*(Math.cos(a)-1)+Math.sin(a)*cross*.08)
  }
  geometry.computeVertexNormals()
  const material=new T.MeshBasicMaterial({map:atlasTexture,alphaTest:.3,side:T.DoubleSide,toneMapped:false})
  material.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec2 filmLight;\n'+shader.vertexShader
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',[
    '#include <begin_vertex>',
    'vec3 fn=normalize(normalMatrix*normal);',
    'float facing=abs(fn.z);',
    'float reflection=pow(max(dot(fn,normalize(vec3(-0.4,0.65,1.0))),0.0),28.0);',
    'filmLight=vec2(0.62+0.38*pow(facing,0.65),reflection*0.10+pow(1.0-facing,3.0)*0.04);'
   ].join('\n'))
   shader.fragmentShader='varying vec2 filmLight;\n'+shader.fragmentShader
   shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',[
    '#include <alphatest_fragment>',
    'diffuseColor.rgb=(diffuseColor.rgb*filmLight.x+filmLight.y)*(gl_FrontFacing?1.0:0.50);'
   ].join('\n'))
  }
  const ribbon=new T.Mesh(geometry,material);scene.add(ribbon)
  let alive=true,visible=false,ready=false,raf=0,last=0,widthPx=0,heightPx=0,mobile=false
  let resizeDirty=true,scrollDirty=true,redraw=true
  let position=controller.current.target,velocity=0,focusAmount=0
  let pointerX=0,pointerY=0,smoothX=0,smoothY=0
  let downX=0,downY=0,downTarget=0,dragged=false,lastHover=-Infinity
  let trackedPointer:PointerEvent|null=null,hoverPoint:[number,number]|null=null,settle:ReturnType<typeof setTimeout>|undefined

  // Inputs request one frame. The spring and parallax keep it running only until settled.
  const wake=()=>{
   if(alive&&visible&&ready&&!document.hidden&&!raf)raf=requestAnimationFrame(frame)
  }
  wakeScene.current=wake
  const scroll=()=>{scrollDirty=true;wake()}
  const resize=()=>{resizeDirty=true;scroll()}
  function alignToScroll(){
   if(timer.current||draggingRef.current||controller.current.focus)return
   const range=root!.offsetHeight-innerHeight
   if(range<=0)return
   const offset=-root!.getBoundingClientRect().top
   const destination=navigationTarget.current
   if(destination!==null){
    if(Math.abs(offset-destination/(GAMES.length-1)*range)>2)return
    navigationTarget.current=null
   }
   controller.current.target=T.MathUtils.clamp(offset/range,0,1)*(GAMES.length-1)
   clearTimeout(settle)
   if(controller.current.target>0&&controller.current.target<GAMES.length-1){
    settle=setTimeout(()=>{
     if(!controller.current.focus&&!draggingRef.current&&navigationTarget.current===null){
      controller.current.target=Math.round(controller.current.target);wake()
     }
    },180)
   }
  }
  function hit(x:number,y:number){
   const rect=el!.getBoundingClientRect()
   if(!rect.width||!rect.height)return undefined
   mouse.set((x-rect.left)/rect.width*2-1,-(y-rect.top)/rect.height*2+1)
   ray.setFromCamera(mouse,camera)
   const uv=ray.intersectObject(ribbon,false)[0]?.uv
   if(!uv||uv.y<.08||uv.y>.92)return undefined
   const u=T.MathUtils.euclideanModulo(uv.x*repeat+atlasTexture.offset.x,1)
   return Math.min(GAMES.length-1,Math.floor(u*GAMES.length))
  }
  function damp(value:number,goal:number,speed:number,dt:number){
   return Math.abs(value-goal)<.001?goal:T.MathUtils.lerp(value,goal,1-Math.exp(-dt*speed))
  }
  function frame(now:number){
   raf=0
   if(!alive||!visible||document.hidden){last=0;return}
   const dt=last?Math.min((now-last)/1000,.055):1/60
   last=now
   if(resizeDirty){
    resizeDirty=false
    const w=el!.clientWidth,h=el!.clientHeight
    if(w&&h&&(w!==widthPx||h!==heightPx)){
     widthPx=w;heightPx=h;mobile=w<700
     const budget=quality==='full'?1400000:850000
     renderer.setPixelRatio(Math.min(devicePixelRatio,quality==='full'?1.35:1,Math.sqrt(budget/(w*h))))
     renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix()
     ribbon.position.set(mobile?0:1,mobile?-.35:0,0);redraw=true
    }
   }
   if(scrollDirty){scrollDirty=false;alignToScroll()}
   if(trackedPointer){track(trackedPointer);trackedPointer=null}

   const previous=position,oldFocus=focusAmount,oldX=smoothX,oldY=smoothY
   const goal=controller.current.target
   if(Math.abs(goal-position)<.001&&Math.abs(velocity)<.015){position=goal;velocity=0}
   else{
    const steps=Math.max(1,Math.ceil(dt*120)),step=dt/steps
    for(let i=0;i<steps;i++){
     velocity+=((goal-position)*120-velocity*22)*step
     position+=velocity*step
    }
   }
   if(!controller.current.focus&&navigationTarget.current===null)showIndex(Math.round(T.MathUtils.clamp(position,0,GAMES.length-1)))
   const focusGoal=controller.current.focus?1:0
   focusAmount=damp(focusAmount,focusGoal,7,dt)
   smoothX=damp(smoothX,pointerX,6,dt);smoothY=damp(smoothY,pointerY,6,dt)
   if(redraw||position!==previous||focusAmount!==oldFocus||smoothX!==oldX||smoothY!==oldY){
    camera.position.set(smoothX*.18,smoothY*.08,T.MathUtils.lerp(mobile?19:13.8,mobile?14:10.6,focusAmount))
    camera.lookAt(mobile?0:.25,0,0)
    atlasTexture.offset.x=.5/GAMES.length-repeat*.5+position/GAMES.length
    renderer.render(scene,camera);redraw=false
   }
   if(hoverPoint&&now-lastHover>=75){
    el!.style.cursor=hit(...hoverPoint)===undefined?'grab':'pointer'
    lastHover=now;hoverPoint=null
   }
   if(position!==goal||velocity!==0||smoothX!==pointerX||smoothY!==pointerY||focusAmount!==focusGoal)wake()
   else last=0
  }
  function track(e:PointerEvent){
   const rect=el!.getBoundingClientRect()
   if(!rect.width||!rect.height)return
   if(e.pointerType==='mouse'){
    pointerX=(e.clientX-rect.left)/rect.width-.5;pointerY=.5-(e.clientY-rect.top)/rect.height
   }
   if(draggingRef.current){
    const dx=downX-e.clientX,dy=downY-e.clientY
    dragged=dragged||Math.hypot(dx,dy)>6
    if(dragged)controller.current.target=T.MathUtils.clamp(downTarget+dx/rect.width*2.3+dy/rect.height*3.1,0,GAMES.length-1)
   }else if(e.pointerType==='mouse')hoverPoint=[e.clientX,e.clientY]
  }
  const move=(e:PointerEvent)=>{trackedPointer=e;wake()}
  const leave=()=>{trackedPointer=null;hoverPoint=null;pointerX=0;pointerY=0;el.style.cursor='grab';wake()}
  const down=(e:PointerEvent)=>{
   if(timer.current||!ready||!e.isPrimary||e.button!==0)return
   navigationTarget.current=null;controller.current.focus=false;setFocus(false)
   draggingRef.current=true;dragged=false;trackedPointer=null;hoverPoint=null
   downX=e.clientX;downY=e.clientY;downTarget=controller.current.target
   el.setPointerCapture(e.pointerId);wake()
  }
  const up=(e:PointerEvent)=>{
   if(!draggingRef.current||!e.isPrimary)return
   track(e);trackedPointer=null;draggingRef.current=false
   if(dragged){pick(Math.round(controller.current.target));return}
   const i=hit(e.clientX,e.clientY)
   if(i===undefined)return
   if(GAMES[i].id==='blockworks'){navigate('/game/blockworks');return}
   if(i===selectedRef.current)open()
   else pick(i)
  }
  const cancel=()=>{if(draggingRef.current){draggingRef.current=false;pick(Math.round(controller.current.target))}}
  const release=()=>{navigationTarget.current=null}
  const wheel=()=>{
   release()
   if(controller.current.focus){controller.current.focus=false;setFocus(false);wake()}
  }
  const observer=new IntersectionObserver(entries=>{
   visible=entries[0].isIntersecting
   last=0
   if(visible){scrollDirty=true;wake()}
  })
  observer.observe(el)
  const ro=new ResizeObserver(resize);ro.observe(el);ro.observe(root)
  const onVisibility=()=>{last=0;wake()}
  el.addEventListener('pointerleave',leave);el.addEventListener('pointermove',move)
  el.addEventListener('pointerdown',down);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',cancel)
  window.addEventListener('wheel',wheel,{passive:true});window.addEventListener('touchstart',release,{passive:true})
  window.addEventListener('scroll',scroll,{passive:true});window.addEventListener('resize',resize)
  document.addEventListener('visibilitychange',onVisibility)
  const prepare=()=>{if(alive){bake();ready=true;wake()}}
  if(document.fonts.status==='loaded')prepare()
  else void document.fonts.ready.then(prepare)

  return()=>{
   alive=false;wakeScene.current=()=>{};cancelAnimationFrame(raf);clearTimeout(settle)
   observer.disconnect();ro.disconnect()
   el.removeEventListener('pointerleave',leave);el.removeEventListener('pointermove',move)
   el.removeEventListener('pointerdown',down);el.removeEventListener('pointerup',up);el.removeEventListener('pointercancel',cancel)
   window.removeEventListener('wheel',wheel);window.removeEventListener('touchstart',release)
   window.removeEventListener('scroll',scroll);window.removeEventListener('resize',resize)
   document.removeEventListener('visibilitychange',onVisibility);draggingRef.current=false
   atlasTexture.dispose();geometry.dispose();material.dispose();renderer.dispose();renderer.domElement.remove()
  }
 },[simple,quality])
 const g=GAMES[selected]
 return <section id="arcade" ref={section} className={'cinema-collection ribbon-edition '+(simple?'static-collection ':'')+(focus?'collection-focused':'')}>
 <div className="cinema-sticky">

  <div className="cinema-heading"><h2>Choose<br/><em>your game</em></h2></div>
  {simple?<div className="cinema-static">{GAMES.map((game,i)=><Link key={game.id} to={'/game/'+game.id}><PosterArt index={i}/><h3 className="cinema-poster-title">{game.title}</h3><span aria-hidden="true">PLAY ↗</span></Link>)}</div>:<>
   <div className="cinema-stage" role="region" aria-label="Continuous curved game filmstrip"><div className="film-aura"/><div ref={host} className="film-webgl" aria-hidden="true"/><div className="film-vignette"/></div>
   <div className={'film-detail '+(focus?'detail-open':'')} role="dialog" aria-label={g.title+' game details'} aria-hidden={!focus}>
    <button className="detail-close" aria-label="Back to filmstrip" onClick={close} tabIndex={focus?0:-1}><X size={18}/></button><div className="detail-meta"><span>{g.genre}</span><span>{g.number} / {GAMES.length}</span></div><h3>{g.title}</h3><p>{g.subtitle}</p><button className="game-launch" onClick={launch} tabIndex={focus?0:-1}><span>Play game</span><i><Play size={17} fill="currentColor"/></i></button>
   </div>
   <div className="cinema-controls">
    <button className="reel-arrow" aria-label="Previous game" onClick={()=>pick(selectedRef.current-1)}><ArrowLeft size={20}/></button>
    <div className="reel-selection" aria-live="polite"><button onClick={open} aria-label={(g.id==='blockworks'?'Play ':'More about ')+g.title}><span className="reel-title-motion" key={g.id}>{g.title}</span></button></div>
    <button className="reel-arrow" aria-label="Next game" onClick={()=>pick(selectedRef.current+1)}><ArrowRight size={20}/></button>
   </div>
   <div className="reel-index" aria-label="Choose a game">{GAMES.map((game,i)=><button key={game.id} aria-label={'Select '+game.title} aria-pressed={selected===i} onClick={()=>pick(i)}><span>{game.number}</span><i/></button>)}</div>
  </>}
 </div>
 {launching&&createPortal(<div className="program-transition" role="status"><div className="transition-scan"/><span className="eyebrow">LOADING GAME</span><strong>{g.title}</strong><div className="transition-bar"><i/></div><span className="eyebrow">Preparing your session</span><button onClick={()=>{if(timer.current)clearTimeout(timer.current);timer.current=null;setLaunching(false)}}>Cancel · ESC</button></div>,document.body)}
 </section>
}
