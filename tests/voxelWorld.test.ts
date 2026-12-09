import {describe,expect,it} from 'vitest'
import {blockAt,COLORS,edit,FLOOR,HEIGHT,openStudio,replay,SAVE_KEY,saveStudio,trace,walk,WIDTH} from '../src/games/voxelWorld'

describe('Blockworks Studio',()=>{
 it('opens an empty plot, protects the terrace, and keeps every palette color unlimited',()=>{
  const studio=openStudio(null)
  expect(studio.edits.size).toBe(0)
  expect(COLORS).toHaveLength(24)
  expect(blockAt(studio,10,0,10)).toBe(FLOOR)
  expect(edit(studio,10,0,10,0)).toBe(false)
  expect(edit(studio,1,1,10,1)).toBe(false)
  expect(edit(studio,10,HEIGHT,10,1)).toBe(false)
  for(let y=1;y<HEIGHT;y++)expect(edit(studio,10,y,10,24)).toBe(true)
  expect(studio.edits.size).toBe(HEIGHT-1)
 })
 it('undoes and redoes building and removing, and drops redo after a new action',()=>{
  const studio=openStudio(null)
  expect(edit(studio,10,1,10,10)).toBe(true)
  expect(edit(studio,10,1,10,0)).toBe(true)
  expect(replay(studio).changed).toEqual([10,1,10])
  expect(blockAt(studio,10,1,10)).toBe(10)
  expect(replay(studio,true).changed).toEqual([10,1,10])
  expect(blockAt(studio,10,1,10)).toBe(0)
  replay(studio)
  expect(edit(studio,11,1,10,4)).toBe(true)
  expect(replay(studio,true).changed).toBeNull()
 })
 it('targets the floor from eye height, blocks placement inside the player and keeps flight on the plot',()=>{
  const studio=openStudio(null)
  const target=trace(studio,0,-1,0)!
  expect(target.id).toBe(FLOOR)
  expect(target.face).toEqual([0,1,0])
  expect(edit(studio,target.x,target.y+1,target.z,1)).toBe(false)
  walk(studio,0,9,0);expect(studio.position[1]).toBeGreaterThan(9)
  walk(studio,99,0,0);expect(studio.position[0]).toBeLessThan(WIDTH)
  walk(studio,0,-20,0);expect(studio.position[1]).toBe(1)
 })
 it('round-trips constructions, the hotbar, light and flight under a new key',()=>{
  const studio=openStudio(null)
  edit(studio,14,6,20,21)
  studio.flying=true;studio.dusk=true;studio.belt[0]=24;studio.slot=2
  let serialized=''
  saveStudio(studio,{setItem:(key,value)=>{expect(key).toBe(SAVE_KEY);serialized=value}})
  const rebuilt=openStudio({getItem:()=>serialized})
  expect(blockAt(rebuilt,14,6,20)).toBe(21)
  expect(rebuilt.flying&&rebuilt.dusk).toBe(true)
  expect(rebuilt.belt[0]).toBe(24)
  expect(rebuilt.slot).toBe(2)
  expect(rebuilt.undo).toHaveLength(0)
 })
})
