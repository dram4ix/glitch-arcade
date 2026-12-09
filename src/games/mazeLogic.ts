export type Point = { x: number; y: number }
export type MazeGrid = number[][]
export type Difficulty = 'easy' | 'normal' | 'hard'
export const MAZE_CONFIG = {
  easy: { size: 9, seconds: 90, label: 'Easy' },
  normal: { size: 13, seconds: 120, label: 'Normal' },
  hard: { size: 17, seconds: 150, label: 'Hard' },
} as const
const directions = [[0,-1],[1,0],[0,1],[-1,0]]
export function shortestPath(grid: MazeGrid, start: Point, exit: Point): Point[] | null {
  const free = (p:Point) => grid[p.y]?.[p.x] === 0
  if (!free(start) || !free(exit)) return null
  const key = (p:Point) => p.x+','+p.y
  const queue=[start], seen=new Set([key(start)]), parent=new Map<string,Point>()
  for (let i=0;i<queue.length;i++) {
    const p=queue[i]
    if(p.x===exit.x && p.y===exit.y) {
      const path=[p]; let prev=p
      while(parent.has(key(prev))){prev=parent.get(key(prev))!;path.unshift(prev)}
      return path
    }
    for(const [dx,dy] of directions) {
      const n={x:p.x+dx,y:p.y+dy}
      if(free(n)&&!seen.has(key(n))){seen.add(key(n));parent.set(key(n),p);queue.push(n)}
    }
  }
  return null
}
export function generateMaze(size:number, random= Math.random): MazeGrid {
  if(size<5||size%2===0)throw new Error('Maze size must be odd and at least 5')
  const grid=Array.from({length:size},()=>Array<number>(size).fill(1))
  const stack:Point[]=[{x:1,y:1}];grid[1][1]=0
  while(stack.length){
    const p=stack[stack.length-1]
    const options=directions.map(([dx,dy])=>({x:p.x+dx*2,y:p.y+dy*2})).filter(n=>n.x>0&&n.y>0&&n.x<size-1&&n.y<size-1&&grid[n.y][n.x]===1)
    if(!options.length){stack.pop();continue}
    const next=options[Math.min(options.length-1,Math.floor(random()*options.length))]
    grid[(next.y+p.y)/2][(next.x+p.x)/2]=0;grid[next.y][next.x]=0;stack.push(next)
  }
  return grid
}
export function shiftMaze(grid:MazeGrid, player:Point, exit:Point, random=Math.random):MazeGrid {
  const next=grid.map(row=>[...row]);const size=next.length
  let accepted=0
  for(let tries=0;tries<60&&accepted<3;tries++){
    const x=1+Math.min(size-3,Math.floor(random()*(size-2))),y=1+Math.min(size-3,Math.floor(random()*(size-2)))
    if((x===player.x&&y===player.y)||(x===exit.x&&y===exit.y))continue
    const value=next[y][x];next[y][x]=value?0:1
    if(shortestPath(next,player,exit))accepted++;else next[y][x]=value
  }
  return next
}
