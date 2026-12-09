import {describe,it,expect} from 'vitest'
import {frameSeconds,wordPoints,wordsPerMinute,overlaps,circlesTouch,RUNNER} from '../src/games/actionLogic'

describe('action game timing and scoring',()=>{
 it('freezes simulation while paused and caps a resumed frame',()=>{expect(frameSeconds(10000,0,true)).toBe(0);expect(frameSeconds(10000,0,false)).toBe(.1);expect(frameSeconds(1016,1000,false)).toBe(.016)})
 it('preserves ordinary low frame-rate time',()=>{expect(frameSeconds(1050,1000,false)).toBe(.05);expect(200*frameSeconds(50,0,false)).toBe(10);expect(RUNNER.shortJumpVelocity**2/(2*RUNNER.gravity)).toBeGreaterThan(35)})
 it('scores actual words and caps the combo multiplier',()=>{expect(wordPoints(5,1)).toBe(55);expect(wordPoints(5,10)).toBe(100);expect(wordPoints(5,100)).toBe(100);expect(wordsPerMinute(200,60)).toBe(40);expect(wordsPerMinute(0,0)).toBe(0)})
 it('detects contact without treating distant hazards as hits',()=>{expect(overlaps({x:0,y:0,w:20,h:20},{x:19,y:5,w:10,h:10})).toBe(true);expect(overlaps({x:0,y:0,w:20,h:20},{x:21,y:5,w:10,h:10})).toBe(false);expect(circlesTouch({x:0,y:0,r:9},{x:10,y:0,r:5})).toBe(true);expect(circlesTouch({x:0,y:0,r:9},{x:20,y:0,r:5})).toBe(false)})
 it('leaves a landing and reaction window between runner obstacles',()=>{const fullJump=2*Math.abs(RUNNER.jumpVelocity)/RUNNER.gravity;expect(RUNNER.minimumGapSeconds).toBeGreaterThan(fullJump+.5);expect((RUNNER.jumpVelocity**2)/(2*RUNNER.gravity)).toBeGreaterThan(47+15)})
})
