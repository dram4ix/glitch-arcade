import {useEffect,useRef,useState,type FormEvent} from 'react'
import {credentialsMatch,normalizeNickname,validEmail,type DemoSession} from './core/demoAuth'
import {hasLocalPlayer} from './core/localAccounts'
import './demo-access.css'

type Props={
 session:DemoSession|null;playerName:string;saveName:(nickname:string)=>void
 signIn:(email:string,nickname:string)=>void;signOut:()=>void
}

export function DemoAccess({session,playerName,saveName,signIn,signOut}:Props){
 const [email,setEmail]=useState('')
 const [nickname,setNickname]=useState(session?playerName:'')
 const [returning,setReturning]=useState(false)
 const [password,setPassword]=useState('')
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 const [notice,setNotice]=useState('')
 const pending=useRef<ReturnType<typeof setTimeout>|null>(null)
 const openProfile=useRef(signIn);openProfile.current=signIn
 useEffect(()=>()=>{if(pending.current!==null)clearTimeout(pending.current)},[])

 function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault()
  if(pending.current!==null)return
  setError('');setNotice('')
  const name=normalizeNickname(nickname)
  if((session||!returning)&&!name){setError('Enter a nickname of up to 24 characters.');return}
  if(session){
   try{
    if(!name)return
    saveName(name);setNickname(name);setNotice('Nickname saved.')
   }catch{setError('Your browser could not save your nickname.')}
   return
  }
  if(!credentialsMatch(email,password)){
   setError('Enter a valid email and a demo password of at least 6 characters.')
   return
  }
  setBusy(true)
  pending.current=setTimeout(()=>{
   pending.current=null
   try{
    openProfile.current(email,name??'');setPassword('')
   }catch{setError('Your browser could not save the local profile. Allow browser storage and try again.')}
   finally{setBusy(false)}
  },450)
 }

 function updateEmail(value:string){
  setEmail(value)
  try{setReturning(validEmail(value)&&hasLocalPlayer(localStorage,value))}
  catch{setReturning(false)}
 }
 function leave(){
  try{signOut()}
  catch{setError('Unable to remove the saved session. Check browser storage settings.')}
 }

 return <section className="demo-access" aria-labelledby="access-title">
  <div>
   <h2 id="access-title">{session?'Your local profile':'Open your local profile'}</h2>
   <p>{session?'Your nickname and game records are saved for this email in this browser.':'Each email has its own progress in this browser. Use a made-up password. No email is sent.'}</p>
  </div>
  <div>
   {session&&<p className="demo-session">Signed in as <strong>{session.email}</strong></p>}
   <form onSubmit={submit} aria-busy={busy}>
    {!session&&<><label htmlFor="demo-email">Email</label>
     <input id="demo-email" type="email" autoComplete="email" required maxLength={254}
      value={email} disabled={busy} onChange={event=>updateEmail(event.target.value)}/></>}
    {(session||!returning)&&<><label htmlFor="nickname">Nickname</label>
    <input id="nickname" autoComplete="nickname" required maxLength={24}
     value={nickname} disabled={busy} onChange={event=>{setNickname(event.target.value);setNotice('')}}/></>}
    {!session&&<><label htmlFor="demo-password">Demo password (6+ characters)</label>
     <input id="demo-password" type="password" autoComplete="off" required minLength={6}
      value={password} disabled={busy} onChange={event=>setPassword(event.target.value)}/></>}
    <div className="demo-actions">
     <button type="submit" className="button" disabled={busy}>
      {busy?'Saving…':session?'Save nickname':returning?'Sign in':'Create local profile'}
     </button>
     {session&&<button type="button" className="button outline" onClick={leave}>Sign out</button>}
    </div>
   </form>
   {notice&&<p role="status">{notice}</p>}
   {error&&<p className="demo-error" role="alert">{error}</p>}
  </div>
 </section>
}
