import {describe,it,expect} from 'vitest'
import {AUTH_KEY,DEMO_PASSWORD,createDemoProfile,credentialsMatch,readDemoSession,writeDemoSession} from '../src/core/demoAuth'
describe('mock sign-in',()=>{
 it('accepts arbitrary valid emails and requires six password characters',()=>{expect(credentialsMatch(' PLAYER@example.com ',DEMO_PASSWORD)).toBe(true);expect(credentialsMatch('another.person+games@sample.org','pretend123')).toBe(true);expect(credentialsMatch('bad-email','pretend123')).toBe(false);expect(credentialsMatch('player@example.com','short')).toBe(false)})
 it('persists a session without a password and restores it',()=>{const data=new Map<string,string>(),storage={setItem:(k:string,v:string)=>{data.set(k,v)},getItem:(k:string)=>data.get(k)??null};const s=writeDemoSession(storage,undefined,'  Another.Player@sample.org ');expect(s.email).toBe('another.player@sample.org');expect(readDemoSession(storage)).toEqual(s);expect(data.get(AUTH_KEY)).not.toContain(DEMO_PASSWORD);data.delete(AUTH_KEY);expect(readDemoSession(storage)).toBeNull()})
 it('restores the previous demo session for compatibility',()=>{expect(readDemoSession({getItem:()=>JSON.stringify({version:1,userId:'demo-player',email:'player@example.com',signedInAt:'2026-11-15T12:00:00.000Z'})})?.email).toBe('player@example.com')})
 it('ignores corrupt sessions and reports storage failure',()=>{expect(readDemoSession({getItem:()=>'{'})).toBeNull();expect(readDemoSession({getItem:()=>JSON.stringify({version:1,email:'other'})})).toBeNull();expect(()=>writeDemoSession({setItem:()=>{throw new Error('blocked')}})).toThrow('blocked')})
 it('saves a normalized email and nickname during the same submission',()=>{
  const data=new Map<string,string>()
  const storage={getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>{data.set(key,value)},removeItem:(key:string)=>{data.delete(key)}}
  const session=createDemoProfile(storage,' Test@Example.test ','  Nova  ',name=>storage.setItem('name',name))
  expect(session.email).toBe('test@example.test')
  expect(storage.getItem('name')).toBe('Nova')
  expect(readDemoSession(storage)).toEqual(session)
 })
 it('leaves the existing session intact if nickname validation or saving fails',()=>{
  const data=new Map<string,string>()
  const storage={getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>{data.set(key,value)},removeItem:(key:string)=>{data.delete(key)}}
  const previous=writeDemoSession(storage,undefined,'saved@example.test')
  expect(()=>createDemoProfile(storage,'next@example.test','   ',()=>{})).toThrow('Invalid nickname')
  expect(()=>createDemoProfile(storage,'next@example.test','Nova',()=>{throw Error('storage failure')})).toThrow('storage failure')
  expect(readDemoSession(storage)).toEqual(previous)
  storage.removeItem(AUTH_KEY)
  expect(()=>createDemoProfile(storage,'next@example.test','Nova',()=>{throw Error('storage failure')})).toThrow('storage failure')
  expect(readDemoSession(storage)).toBeNull()
 })
})
