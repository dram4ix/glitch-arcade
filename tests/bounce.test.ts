import {describe,it,expect} from 'vitest'
import {newBounce,stepBounce,PADDLE_Y,RADIUS} from '../src/games/bounceLogic'
import {defaultProfile,recordSession} from '../src/core/progress'
describe('BOUNCE survival',()=>{
 it('reflects a fast descending ball without tunnelling through the platform',()=>{const s=newBounce();s.balls=[{x:300,y:PADDLE_Y-RADIUS-2,vx:0,vy:700}];stepBounce(s,.05);expect(s.hits).toBe(1);expect(s.balls[0].vy).toBeLessThan(0)})
 it('does not reflect a missed ball and consumes exactly one life',()=>{const s=newBounce();s.balls=[{x:50,y:425,vx:0,vy:400}];stepBounce(s,.04);expect(s.lives).toBe(2);expect(s.hits).toBe(0);expect(s.balls).toHaveLength(1)})
 it('accelerates returns and introduces exactly one extra ball',()=>{const s=newBounce();s.hits=7;s.balls=[{x:300,y:PADDLE_Y-RADIUS-1,vx:0,vy:300}];stepBounce(s,.02);expect(s.hits).toBe(8);expect(s.balls).toHaveLength(2);expect(Math.hypot(s.balls[0].vx,s.balls[0].vy)).toBeGreaterThan(300);stepBounce(s,.02);expect(s.balls).toHaveLength(2)})
 it('stops the clock on zero dt and remains bounded after a suspended frame',()=>{const s=newBounce();stepBounce(s,0);expect(s.time).toBe(0);stepBounce(s,20);expect(s.time).toBeCloseTo(.05);expect(s.lives).toBe(3)})
 it('records a distinct score, XP and medal without touching old maze records',()=>{const p=defaultProfile();p.bestScores['shift-maze:easy']=12;const r=recordSession(p,{gameId:'bounce',duration:45,completed:true,timestamp:'2026-11-13T20:00:00.000Z',metrics:{score:400,hits:40}},'bounce-session');expect(r.profile.bestScores.bounce).toBe(400);expect(r.profile.bestScores['shift-maze:easy']).toBe(12);expect(r.medal).toBe('gold');expect(r.xpEarned).toBeGreaterThan(0)})
})
