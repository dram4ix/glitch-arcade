import {describe,it,expect} from 'vitest'
import {CRT_PLATFORMS,crtRunnerPose} from '../src/scenes/crtRunnerMotion'
describe('CRT preview landing',()=>{
 it('never places the feet below the actual platform surface',()=>{for(let t=0;t<24;t+=.013){const p=crtRunnerPose(t);expect(p.feetY).toBeLessThanOrEqual(CRT_PLATFORMS[1].top);expect(p.bodyY+13).toBe(p.feetY);expect(p.x).toBeGreaterThanOrEqual(CRT_PLATFORMS[1].x);expect(p.x+11).toBeLessThanOrEqual(CRT_PLATFORMS[1].x+CRT_PLATFORMS[1].width)}})
 it('rests on the platform and reaches a visible jump apex',()=>{expect(crtRunnerPose(0).feetY).toBe(CRT_PLATFORMS[1].top);expect(crtRunnerPose(1.05).height).toBe(26);expect(crtRunnerPose(2.2).height).toBe(0)})
})
