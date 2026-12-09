import { describe, expect, it } from 'vitest'
import { generateMaze, MAZE_CONFIG, shiftMaze, shortestPath } from '../src/games/mazeLogic'

function seeded(seed:number){let n=seed;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
describe('maze reachability',()=>{
  it('finds a shortest path and rejects blocked endpoints',()=>{
    const grid=[[1,1,1,1,1],[1,0,0,0,1],[1,1,1,0,1],[1,0,0,0,1],[1,1,1,1,1]]
    expect(shortestPath(grid,{x:1,y:1},{x:1,y:3})).toHaveLength(7)
    expect(shortestPath(grid,{x:1,y:1},{x:2,y:2})).toBeNull()
    expect(shortestPath(grid,{x:0,y:0},{x:1,y:1})).toBeNull()
  })
  it('every difficulty is solvable through repeated changes around moving players',()=>{
    for(const {size} of Object.values(MAZE_CONFIG)){
      for(let seed=1;seed<=15;seed++){
        const random=seeded(seed);let grid=generateMaze(size,random),player={x:1,y:1};const exit={x:size-2,y:size-2}
        expect(shortestPath(grid,player,exit)).not.toBeNull()
        for(let shift=0;shift<25;shift++){
          const path=shortestPath(grid,player,exit)!
          player=path[Math.min(2,path.length-1)]
          grid=shiftMaze(grid,player,exit,random)
          expect(grid[player.y][player.x]).toBe(0)
          expect(grid[exit.y][exit.x]).toBe(0)
          expect(shortestPath(grid,player,exit)).not.toBeNull()
          expect(grid[0].every(n=>n===1)&&grid[size-1].every(n=>n===1)).toBe(true)
        }
      }
    }
  })
  it('does not mutate its input map',()=>{
    const map=generateMaze(9,seeded(17)),before=JSON.stringify(map)
    shiftMaze(map,{x:1,y:1},{x:7,y:7},seeded(48))
    expect(JSON.stringify(map)).toBe(before)
  })
  it('rejects unsupported map sizes',()=>{expect(()=>generateMaze(8)).toThrow();expect(()=>generateMaze(3)).toThrow()})
})
