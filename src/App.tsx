import {dailyCoilRecordKey,isMode,MODE_IDS,MODES,utcCoilDay} from './games/coilRules'
import './game-motion.css'
import * as Switch from '@radix-ui/react-switch'
import {lazy,Suspense,useState,useEffect,useRef,useCallback} from 'react'
import {Routes,Route,Link,NavLink,useLocation,useNavigate,useParams} from 'react-router-dom'
import {ArrowRight,ArrowLeft,Volume2,VolumeX,Menu,X,Pause,Play,RotateCcw,ChevronLeft,ChevronRight} from 'lucide-react'
import {GAMES} from './catalog'
import {DemoAccess} from './DemoAccess'
import {LocalProfileAccess} from './LocalProfileAccess'
import {AUTH_KEY, type DemoSession} from './core/demoAuth'
import {accountStorage, closeLocalPlayer, openLocalPlayer, playerKey, readLocalPlayer} from './core/localAccounts'
import {CRTMonitor} from './CRTMonitor'
import {SignalWord,ScrollCue} from './HeroSignal'
import {PosterArt} from './Posters'
import {GameControls, GameMark, GamePause, GameResults, gameTheme} from './GamePresentation'
import {ACHIEVEMENTS,defaultProfile,levelFor,saveProfile,STORAGE_KEY,startSession,recordSession} from './core/progress'
import type {SavedProfile} from './core/progress'
import type {GameResult,GameId} from './core/types'
const Computer=lazy(()=>import('./scenes/Computer'))
const Blockworks3D=lazy(()=>import('./games/Blockworks3D'))
const FilmDeck=lazy(()=>import('./scenes/FilmDeck'))
const modules={target:lazy(()=>import('./games/ExtraGames').then(m=>({default:m.G0}))),arithmetic:lazy(()=>import('./games/ExtraGames').then(m=>({default:m.G1}))),colors:lazy(()=>import('./games/ExtraGames').then(m=>({default:m.G2}))),higher:lazy(()=>import('./games/ExtraGames').then(m=>({default:m.G3}))),rhythm:lazy(()=>import('./games/ExtraGames').then(m=>({default:m.G4}))),odd:lazy(()=>import('./games/ExtraGames').then(m=>({default:m.G5}))),bounce:lazy(()=>import('./games/Bounce')),reaction:lazy(()=>import('./games/Reaction')),'type-or-die':lazy(()=>import('./games/Typing')),memory:lazy(()=>import('./games/Memory')),'shift-maze':lazy(()=>import('./games/Maze')),'one-button-hero':lazy(()=>import('./games/Runner')),dodge:lazy(()=>import('./games/Dodge')),'neon-coil':lazy(()=>import('./games/NeonCoil'))}
type ResultReceipt=ReturnType<typeof recordSession>
const fmt=(v:number|undefined,unit='')=>v===undefined?'—':new Intl.NumberFormat('en-US',{maximumFractionDigits:1}).format(v)+(unit?' '+unit:'')
function Logo(){return <span className="logo"><svg className="ga-emblem" viewBox="0 0 48 48" fill="none" aria-hidden="true"><rect x="4" y="4" width="40" height="40" rx="12"/><path d="M15 16h18v6H21v10h12v-5h-7M10 24h5m18 0h5"/></svg><span className="ga-wordmark">GLITCH<span>ARCADE</span></span></span>}
function XP({profile}:{profile:SavedProfile}){const l=levelFor(profile.totalXp);return <div className="xp"><div><span>LEVEL {String(l.level).padStart(2,'0')}</span><span>{l.current} / {l.required} XP</span></div><progress value={l.current} max={l.required} aria-label="Level progress"/></div>}
function Home({profile,replay}:{profile:SavedProfile;replay:number}){
 const filmGate=useRef<HTMLDivElement>(null),[filmReady,setFilmReady]=useState(false)
 useEffect(()=>{const el=filmGate.current;if(!el)return;const o=new IntersectionObserver(entries=>{if(entries.some(e=>e.intersectionRatio>.01)){setFilmReady(true);o.disconnect()}},{threshold:.01});o.observe(el);return()=>o.disconnect()},[])
 const [intro]=useState(()=>{try{return !sessionStorage.getItem('glitch-arcade:seen')}catch{return true}})
 const reduced=profile.settings.reducedMotion||matchMedia('(prefers-reduced-motion: reduce)').matches||profile.settings.quality==='off'
 const [done,setDone]=useState(reduced)
 const ready=useCallback(()=>{setDone(true);try{sessionStorage.setItem('glitch-arcade:seen','1')}catch{}},[])
 useEffect(()=>{const t=setTimeout(ready,4000);return()=>clearTimeout(t)},[ready])

 useEffect(()=>{
  const nodes=document.querySelectorAll('.home .cinema-reveal')
  if(reduced){nodes.forEach(n=>n.classList.add('is-revealed'));return}
  const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('is-revealed');observer.unobserve(e.target)}}),{threshold:.12})
  nodes.forEach(n=>observer.observe(n));return()=>observer.disconnect()
 },[reduced])

 return <main className={'home '+(done?'hero-ready':'booting')}>
  <section className="hero">{reduced ? <div className="computer-stage computer-still"><img src={import.meta.env.BASE_URL + 'studio-still.jpg'} alt="Retro computer and film reader"/></div> : <Suspense fallback={<div className="scene-placeholder" role="status" aria-label="Loading scene"><i/></div>}><Computer intro={intro} skip={false} reduced={false} quality={profile.settings.quality} onReady={ready}/></Suspense>}
   <div className="hero-copy editorial-copy"><h1><span className="hero-line"><span>Time to</span></span><span className="hero-line play-line"><span><SignalWord/></span></span></h1></div><ScrollCue/>

  </section>
  <div ref={filmGate}>{filmReady?<Suspense fallback={<section id="arcade" className="cinema-loading">Loading games…</section>}><FilmDeck reduced={reduced} quality={profile.settings.quality}/></Suspense>:<section id="arcade" className="film-placeholder" aria-label="Game collection"/>}</div>
 </main>
}
function GamePage({profile,commit,sound}:{profile:SavedProfile;commit:(p:SavedProfile)=>void;sound:(frequency?:number)=>void}){
 const {id=''}=useParams(),g=GAMES.find(g=>g.id===id),[attempt,setAttempt]=useState(0),[paused,setPaused]=useState(false),[running,setRunning]=useState(false),[receipt,setReceipt]=useState<ResultReceipt|null>(null),[result,setResult]=useState<GameResult|null>(null)
 const current=useRef(profile),session=useRef(crypto.randomUUID()),finished=useRef(false);current.current=profile
 const stage=useRef<HTMLDivElement>(null),lastControl=useRef<HTMLElement|null>(null)
 const pause=useCallback(()=>{
  const active=document.activeElement
  lastControl.current=active instanceof HTMLElement&&stage.current?.contains(active)?active:null
  setPaused(true)
 },[])
 const resume=useCallback(()=>{
  setPaused(false)
  requestAnimationFrame(()=>{
   if(lastControl.current?.isConnected&&!lastControl.current.matches(':disabled'))lastControl.current.focus({preventScroll:true})
   else stage.current?.focus({preventScroll:true})
  })
 },[])
 useEffect(()=>{
  if(!running)return
  const onBlur=()=>{if(!paused)pause()}
  const onVisibility=()=>{if(document.hidden)onBlur()}
  const onKey=(event:KeyboardEvent)=>{
   if(event.key==='Escape'&&!event.repeat){
    event.preventDefault()
    if(paused)resume()
    else pause()
   }
  }
  window.addEventListener('blur',onBlur)
  document.addEventListener('visibilitychange',onVisibility)
  window.addEventListener('keydown',onKey)
  return ()=>{
   window.removeEventListener('blur',onBlur)
   document.removeEventListener('visibilitychange',onVisibility)
   window.removeEventListener('keydown',onKey)
  }
 },[running,paused,pause,resume])
 if(!g||g.id==='blockworks')return <NotFound/>
 const Game=modules[g.id]
 const start=()=>{setRunning(true);setPaused(false);const p=startSession(current.current,g.id);current.current=p;commit(p);sound(440)}
 const finish=(r:GameResult)=>{if(finished.current)return;finished.current=true;setRunning(false);setPaused(false);const ticket=recordSession(current.current,r,session.current);commit(ticket.profile);setReceipt(ticket);setResult(r);sound(650)}
 const retry=()=>{finished.current=false;session.current=crypto.randomUUID();setReceipt(null);setResult(null);setPaused(false);setRunning(false);setAttempt(x=>x+1)}
 const reduced=profile.settings.reducedMotion||profile.settings.quality==='off'||matchMedia('(prefers-reduced-motion: reduce)').matches
 return <main data-game={g.id} style={gameTheme(g.id)} className={['game-page',paused?'games-paused':'',reduced?'calm-games':''].join(' ')}>
  <header className="game-page-top">
   <Link to="/#arcade" className="game-back"><ArrowLeft size={16}/> Arcade</Link>
   <div className="game-heading">
    <GameMark id={g.id}/>
    <div><span className="eyebrow">{g.genre}</span><h1>{g.title}</h1></div>
   </div>
   <div className="game-session-controls">
    <span className="game-status" data-state={running&&!paused?'playing':undefined}><i aria-hidden="true"/>{paused?'Paused':running?'In play':receipt?'Session ended':'Ready'}</span>
    <button className="game-pause-toggle" onClick={paused?resume:pause} disabled={!running}>
     {paused?<Play size={14}/>:<Pause size={14}/>} {paused?'Resume':'Pause'}
    </button>
   </div>
  </header>
  <CRTMonitor>
   {receipt&&result?<GameResults result={result} receipt={receipt} unit={g.unit} retry={retry}/>:<>
    <div className="game-stage" ref={stage} inert={paused} tabIndex={-1}>
     <Suspense fallback={<div className="game-loading" role="status">Loading game…</div>}>
      <Game key={attempt} records={current.current.bestScores} reducedMotion={reduced} paused={paused}
       onStart={start} onPause={pause} onFinish={finish} sound={sound}/>
     </Suspense>
    </div>
    {paused&&<GamePause title={g.title} resume={resume}/>}
   </>}
  </CRTMonitor>
  {!receipt&&<GameControls id={g.id}/>}
 </main>

}
function Profile({profile,session,commit,signIn,signOut}:{
 profile:SavedProfile;session:DemoSession|null
 commit:(p:SavedProfile,requireStorage?:boolean)=>void
 signIn:(email:string,nickname:string)=>void;signOut:()=>void
}){
 return <main className="document-page paper"><div className="section-cap"><span>PLAYER ARCHIVE / PERSONAL COPY</span><span>VOL. 01</span></div><h1>Your name.<br/><em>Your high scores.</em></h1>
 {import.meta.env.PROD
  ? <LocalProfileAccess key={session?.email??'guest'} session={session} signIn={signIn} signOut={signOut}/>
  : <DemoAccess key={session?.email??'guest'} session={session} playerName={profile.playerName} signIn={signIn} signOut={signOut} saveName={nickname=>commit({...profile,playerName:nickname},true)}/>}
 <div className="profile-layout"><section className="player-card"><h2>Progress</h2><XP profile={profile}/><div className="profile-numbers"><span>{profile.totalXp}<small>TOTAL XP</small></span><span>{profile.completedSessions}<small>COMPLETED SESSIONS</small></span></div></section><section className="score-ledger"><h2>Personal records</h2>{GAMES.map(g=><Link to={'/game/'+g.id} key={g.id}><span>{g.number} <b>{g.title}</b></span><strong>{g.id==='neon-coil'?MODE_IDS.map(mode=>MODES[mode].label+' '+fmt(profile.bestScores[mode==='daily'?dailyCoilRecordKey(utcCoilDay()):'neon-coil:'+mode])).join(' · '):g.id==='shift-maze'?['easy','normal','hard'].map(d=>d[0].toUpperCase()+': '+fmt(profile.bestScores['shift-maze:'+d],'s')).join(' / '):fmt(profile.bestScores[g.id],g.unit)}</strong></Link>)}</section></div><section className="history"><h2>Recent sessions</h2>{!profile.recentSessions.length?<p>Your session history will appear here. <Link to="/#arcade">Time to play →</Link></p>:profile.recentSessions.slice(0,10).map(s=><div key={s.id}><span>{new Date(s.endedAt).toLocaleDateString('en-US')}</span><b>{(GAMES.find(g=>g.id===s.gameId)?.title??'Archived maze session')}{s.gameId==='neon-coil'&&isMode(s.mode)?' · '+MODES[s.mode].label:''}</b><span>{s.medal.toUpperCase()}</span><span>+{s.xpEarned} XP</span></div>)}</section></main>
}
const visibleAwards=ACHIEVEMENTS.filter(a=>!['maze-runner','speedrunner'].includes(a.id))
function Achievements({profile}:{profile:SavedProfile}){return <main className="document-page paper"><div className="section-cap"><span>TROPHY CABINET</span><span>{visibleAwards.filter(a=>profile.unlockedAchievements[a.id]).length} / {visibleAwards.length} UNLOCKED</span></div><h1>Little victories.<br/><em>Keep them all.</em></h1><p className="document-intro">Every award marks a small victory. Unlock one for the first time to earn 50 XP.</p><div className="achievement-grid">{visibleAwards.map((a,i)=>{const unlocked=profile.unlockedAchievements[a.id];return <article className={'achievement '+(unlocked?'unlocked':'locked')} key={a.id}><div className="stamp">{unlocked?'✦':String(i+1).padStart(2,'0')}</div><span className="eyebrow">{unlocked?'VERIFIED / '+new Date(unlocked).toLocaleDateString('en-US'):'NOT YET DISCOVERED'}</span><h2>{a.secret&&!unlocked?'UNLISTED SIGNAL':a.title}</h2><p>{a.secret&&!unlocked?'A secret award. Its condition is revealed when unlocked.':a.description}</p></article>})}</div></main>}
function Settings({profile,commit,reboot,sound}:{profile:SavedProfile;commit:(p:SavedProfile)=>void;reboot:()=>void;sound:(n?:number)=>void}){
 const [reset,setReset]=useState(false),s=profile.settings
 const update=(changes:Partial<typeof s>)=>commit({...profile,settings:{...s,...changes}})
 return <main className="document-page paper settings-page"><div className="section-cap"><span>SYSTEM CONFIGURATION</span><span>PERSONAL PREFERENCES</span></div><h1>Make yourself<br/><em>comfortable.</em></h1><div className="settings-panel"><label><span>Sound<small>Short interaction sounds. No background music.</small></span><Switch.Root className="settings-switch" aria-label="Sound" checked={!s.muted} onCheckedChange={checked=>update({muted:!checked})}><Switch.Thumb className="settings-switch-thumb"/></Switch.Root></label><label><span>Volume<small>{Math.round(s.volume*100)}%</small></span><input aria-label="Volume" type="range" min="0" max="1" step=".05" value={s.volume} onChange={e=>update({volume:Number(e.target.value)})}/></label><button className="text-link sound-test" disabled={s.muted} onClick={()=>sound(520)}>Test sound <Volume2 size={16}/></button><label><span>Reduce motion<small>Calm transitions and a still scene.</small></span><Switch.Root className="settings-switch" aria-label="Reduce motion" checked={s.reducedMotion} onCheckedChange={checked=>update({reducedMotion:checked})}><Switch.Thumb className="settings-switch-thumb"/></Switch.Root></label><label><span>Graphics quality<small>Fewer effects reduce graphics load.</small></span><select value={s.quality} onChange={e=>update({quality:e.target.value as typeof s.quality})}><option value="full">High</option><option value="reduced">Medium</option><option value="off">Still</option></select></label><button className="button" onClick={reboot}><RotateCcw size={16}/>Replay scene intro</button><div className="reset-area"><h2>A fresh start</h2><p>Reset removes records, XP and achievements for the current profile.</p>{reset?<div className="reset-confirm" role="alert"><strong>Reset all progress?</strong><button className="button" onClick={()=>{commit({...defaultProfile(),playerName:profile.playerName,settings:profile.settings});setReset(false)}}>Yes, reset</button><button className="button outline" onClick={()=>setReset(false)}>Cancel</button></div>:<button className="text-link" onClick={()=>setReset(true)}>Reset progress →</button>}</div></div></main>
}
function NotFound(){return <main className="lost"><span className="eyebrow">ERROR 404 / SIGNAL LOST</span><h1>Wrong channel.</h1><p>This page does not exist. The arcade is still online.</p><Link className="button paper-button" to="/">Back home <ArrowRight size={16}/></Link></main>}
export default function App(){
 const [player,setPlayer]=useState(()=>{
  try{return readLocalPlayer(localStorage)}
  catch{return {session:null,profile:defaultProfile(),warning:'Browser storage is unavailable. Progress will stay in memory.'}}
 })
 const {session,profile,warning}=player,email=session?.email??null
 const [menu,setMenu]=useState(false),[replay,setReplay]=useState(0)
 const location=useLocation(),navigate=useNavigate(),audio=useRef<AudioContext|null>(null)
 const commit=useCallback((p:SavedProfile,requireStorage=false)=>{
  let message=''
  try{saveProfile(p,accountStorage(localStorage,email))}
  catch(e){
   if(requireStorage)throw e
   message='Unable to save progress. This session remains in memory.'
  }
  setPlayer(previous=>(previous.session?.email??null)===email?{...previous,profile:p,warning:message}:previous)
 },[email])
 const signIn=(address:string,nickname:string)=>setPlayer(openLocalPlayer(localStorage,address,nickname))
 const signOut=()=>setPlayer(closeLocalPlayer(localStorage))
 useEffect(()=>{
  const sync=(event:StorageEvent)=>{
   if(event.key!==AUTH_KEY&&event.key!==null&&event.key!==playerKey(STORAGE_KEY,email))return
   try{setPlayer(readLocalPlayer(localStorage))}catch{/* Keep the active profile if storage cannot be read. */}
  }
  window.addEventListener('storage',sync)
  return()=>window.removeEventListener('storage',sync)
 },[email])
 const settingsRef=useRef(profile.settings);settingsRef.current=profile.settings
 const sound=useCallback((frequency=440)=>{const s=settingsRef.current;if(s.muted)return;try{audio.current??=new AudioContext();const a=audio.current;void a.resume();const o=a.createOscillator(),gain=a.createGain();o.type='triangle';o.frequency.value=frequency;gain.gain.setValueAtTime(s.volume*.12,a.currentTime);gain.gain.exponentialRampToValueAtTime(.001,a.currentTime+.12);o.connect(gain);gain.connect(a.destination);o.start();o.stop(a.currentTime+.13)}catch{}},[])
 useEffect(()=>{setMenu(false);if(location.hash==='#arcade'){requestAnimationFrame(()=>document.getElementById('arcade')?.scrollIntoView())}else window.scrollTo(0,0)},[location.pathname,location.hash])
 useEffect(()=>()=>{void audio.current?.close()},[])
 const reboot=()=>{try{sessionStorage.removeItem('glitch-arcade:seen')}catch{}setReplay(r=>r+1);navigate('/')}
 if(location.pathname.replace(/\/$/,'').toLowerCase()==='/game/blockworks'){
  return <Suspense fallback={<main className="game-loading">Loading Blockworks…</main>}>
   <Blockworks3D key={email??'guest'} email={email} high={profile.settings.quality==='full'} reduced={profile.settings.reducedMotion||profile.settings.quality==='off'||matchMedia('(prefers-reduced-motion: reduce)').matches} sound={sound}/>
  </Suspense>
 }
 const light=['/profile','/achievements','/settings'].includes(location.pathname)
 return <div className={(profile.settings.reducedMotion?'reduce-motion ':'')+(light?'light-page':'dark-page')+(location.pathname==='/'?' studio-page':'')}><header className="site-nav"><Link to="/" aria-label="GLITCH ARCADE — home"><Logo/></Link><button className="mobile-menu" aria-controls="primary-navigation" aria-expanded={menu} aria-label={menu?'Close menu':'Open menu'} onClick={()=>setMenu(v=>!v)}>{menu?<X/>:<Menu/>}</button><nav id="primary-navigation" aria-label="Main navigation" className={menu?'expanded':''}><NavLink to="/#arcade">Arcade</NavLink><NavLink to="/profile">Player profile</NavLink><NavLink to="/achievements">Awards</NavLink><NavLink to="/settings">Settings</NavLink></nav><div className="nav-actions"><Link to="/profile" className="nav-level">LVL {String(levelFor(profile.totalXp).level).padStart(2,'0')}</Link></div></header>{warning&&<div className="storage-warning" role="alert">{warning}</div>}
 <Routes><Route path="/" element={<Home key={replay} replay={replay} profile={profile}/>}/><Route path="/game/:id" element={<GamePage key={location.pathname+'|'+(email??'guest')} profile={profile} commit={commit} sound={sound}/>}/><Route path="/profile" element={<Profile profile={profile} session={session} commit={commit} signIn={signIn} signOut={signOut}/>}/><Route path="/achievements" element={<Achievements profile={profile}/>}/><Route path="/settings" element={<Settings key={email??'guest'} profile={profile} commit={commit} reboot={reboot} sound={sound}/>}/><Route path="*" element={<NotFound/>}/></Routes>
 <footer className="site-footer"><Logo/><span>Browser arcade.<br/>LOCAL COLLECTION / 2026</span><Link to="/settings">SYSTEM SETTINGS ↗</Link><span>{GAMES.length} BROWSER GAMES</span></footer></div>
}
