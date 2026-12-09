import {describe,it,expect} from 'vitest'
import {rotate,connected,vault} from '../src/games/CreativeGames'
import {generatePatch,solved} from '../src/games/patchLogic'
describe('creative game layouts',()=>{
 it('rotates all cable ends through a complete cycle',()=>{for(let mask=0;mask<16;mask++)expect(rotate(rotate(rotate(rotate(mask))))).toBe(mask)})
 it('requires a continuous path from input to output',()=>{const a=[0,6,12,10,9,3,0,0,0];expect(connected(a).has(5)).toBe(true);a[4]=3;expect(connected(a).has(5)).toBe(false)})
 it('always generates a reachable sonar exit',()=>{for(let run=0;run<100;run++){const a=vault(),seen=new Set([0]),queue=[0];while(queue.length){const i=queue.shift()!;for(const n of [i-7,i+7,i-1,i+1])if(n>=0&&n<49&&Math.abs(n%7-i%7)+Math.abs(Math.floor(n/7)-Math.floor(i/7))===1&&a[n]&&!seen.has(n)){seen.add(n);queue.push(n)}}expect(seen.has(48)).toBe(true)}})
 it('generates solvable scrambled circuits with movable boundary ports',()=>{for(const size of [3,4,5]){let previous='';const shapes=new Set<string>();for(let trial=0;trial<100;trial++){const p=generatePatch(size,previous);expect(p.tiles).toHaveLength(size*size);expect(solved(p,p.solution)).toBe(true);expect(solved(p)).toBe(false);expect(p.signature).not.toBe(previous);if(previous){const old=previous.split('/').map(Number);expect(p.input.index===old[1]&&p.input.bit===old[2]).toBe(false);expect(p.output.index===old[3]&&p.output.bit===old[4]).toBe(false)}for(let i=0;i<p.tiles.length;i++){let v=p.tiles[i];const options=[];for(let k=0;k<4;k++){options.push(v);v=rotate(v)}expect(options).toContain(p.solution[i])}shapes.add(p.signature);previous=p.signature}expect(shapes.size).toBeGreaterThan(80)}})
})
