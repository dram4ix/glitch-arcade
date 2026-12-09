
import {describe,it,expect} from 'vitest'
import {generatePatch,signalRoute} from '../src/games/patchLogic'
describe('visible signal route',()=>{
 it('traverses only reciprocal adjacent cables, from input to output at every board size',()=>{
  for(const size of [3,4,5])for(let k=0;k<30;k++){
   const p=generatePatch(size),r=signalRoute(p,p.solution)
   expect(r[0]).toBe(p.input.index);expect(r.at(-1)).toBe(p.output.index)
   expect(new Set(r).size).toBe(r.length)
   for(let j=1;j<r.length;j++){const a=r[j-1],b=r[j];expect(Math.abs(a%size-b%size)+Math.abs(Math.floor(a/size)-Math.floor(b/size))).toBe(1)
    const bit=b===a-size?1:b===a+1?2:b===a+size?4:8,opposite=bit===1?4:bit===2?8:bit===4?1:2
    expect(p.solution[a]&bit).toBeTruthy();expect(p.solution[b]&opposite).toBeTruthy()
   }
   expect(signalRoute(p)).toEqual([])
  }
 })
})
