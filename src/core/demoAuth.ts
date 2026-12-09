// Local course prototype: accepts an email-shaped identifier, without server verification.
export const DEMO_EMAIL='player@example.com'
export const DEMO_PASSWORD='arcade-demo'
export const AUTH_KEY='glitch-arcade:demo-session:v1'
export type DemoSession={version:1;userId:'demo-player';email:string;signedInAt:string}
export const normalizeEmail=(email:string)=>email.trim().toLowerCase()
export const validEmail=(email:string)=>normalizeEmail(email).length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(email))
export function credentialsMatch(email:string,password:string){return validEmail(email)&&password.length>=6}
export function readDemoSession(storage:Pick<Storage,'getItem'>):DemoSession|null{try{const value=storage.getItem(AUTH_KEY);if(!value)return null;const s=JSON.parse(value);return s?.version===1&&s.userId==='demo-player'&&typeof s.email==='string'&&validEmail(s.email)&&typeof s.signedInAt==='string'&&Number.isFinite(Date.parse(s.signedInAt))?{...s,email:normalizeEmail(s.email)}:null}catch{return null}}
export function writeDemoSession(storage:Pick<Storage,'setItem'>,now=new Date().toISOString(),email=DEMO_EMAIL):DemoSession{if(!validEmail(email))throw new Error('Invalid email');const s:DemoSession={version:1,userId:'demo-player',email:normalizeEmail(email),signedInAt:now};storage.setItem(AUTH_KEY,JSON.stringify(s));return s}

export function normalizeNickname(value:string){
 const name=value.trim()
 return name.length>=1&&name.length<=24?name:null
}

export function createDemoProfile(
 storage:Pick<Storage,'getItem'|'setItem'|'removeItem'>,
 email:string,nickname:string,saveName:(name:string)=>void,
){
 const name=normalizeNickname(nickname)
 if(!name)throw new Error('Invalid nickname')
 const previous=storage.getItem(AUTH_KEY)
 const session=writeDemoSession(storage,undefined,email)
 try{saveName(name)}
 catch(error){
  if(previous===null)storage.removeItem(AUTH_KEY)
  else storage.setItem(AUTH_KEY,previous)
  throw error
 }
 return session
}
