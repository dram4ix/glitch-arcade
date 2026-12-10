export const COLS=22
export const ROWS=16
export const MODES={
 classic:{label:'Classic',tag:'HARD WALLS',detail:'Start slow. Every pickup turns up the speed.',color:'#b5f497',rgb:'181 244 151',initialMs:154,minMs:68},
 loop:{label:'Loop',tag:'WRAPAROUND',detail:'Cross the edge and emerge on the opposite side.',color:'#7fe8e8',rgb:'127 232 232',initialMs:138,minMs:65},
 circuit:{label:'Circuit',tag:'RELAY BLOCKS',detail:'Thread tight gaps between fixed relays.',color:'#c8afff',rgb:'200 175 255',initialMs:155,minMs:73},
 rush:{label:'Rush',tag:'45 SECONDS',detail:'Race the clock. Fast pickups keep your combo alive.',color:'#ffc68a',rgb:'255 198 138',initialMs:114,minMs:70},
 daily:{label:'Daily Signal',tag:'DAILY CHALLENGE',detail:'A new board at midnight UTC. Replay today’s signal to beat your best.',color:'#ff9fc4',rgb:'255 159 196',initialMs:154,minMs:68},
} as const
export type Mode=keyof typeof MODES
export const MODE_IDS=Object.keys(MODES) as Mode[]
export function isMode(value:unknown):value is Mode{
 return typeof value==='string'&&Object.hasOwn(MODES,value)
}
export const endTitles={
 wall:'Hit the boundary',
 tail:'Crossed your own trail',
 relay:'Hit a relay',
 time:'Time is up',
 filled:'Every cell filled',
} as const
export type EndReason=keyof typeof endTitles
export const RUSH_MS=45000
export const COMBO_MS=3100
export const BONUS_MS=4500
export const point=(x:number,y:number)=>y*COLS+x
export const xOf=(cell:number)=>cell%COLS
export const yOf=(cell:number)=>Math.floor(cell/COLS)
export const DIRECTIONS={
 up:[0,-1],down:[0,1],left:[-1,0],right:[1,0],
} as const
export type Direction=keyof typeof DIRECTIONS
const walls=new Set<number>()
for(const x of [5,16])for(const y of [2,3,4,5,10,11,12,13])walls.add(point(x,y))
for(const y of [3,12])for(const x of [9,10,11,12])walls.add(point(x,y))
export function relays(mode:Mode):ReadonlySet<number>{return mode==='circuit'?walls:emptyRelays}
const emptyRelays=new Set<number>()

export type Coil={
 mode:Mode; body:number[]; direction:Direction; score:number; pickups:number
 food:number|null; bonusUntil:number|null; combo:number; lastPickup:number|null; end:EndReason|null
}

export function utcCoilDay(date = new Date()): string {
 return date.toISOString().slice(0,10)
}

export function isCoilDay(value: unknown): value is string {
 if(typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value))return false
 const date = new Date(value + 'T00:00:00Z')
 return Number.isFinite(date.getTime()) && utcCoilDay(date) === value
}

export const dailyCoilRecordKey = (day: string) => 'neon-coil:daily:' + day

export function dailyCoilRandom(day: string): () => number {
 // The date seeds a fresh deterministic sequence for each round.
 let seed = Math.imul(Number(day.replaceAll('-', '')), 0x9e3779b1)
 return () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 0x100000000
 }
}

export function startCoil(mode:Mode, day = utcCoilDay()):Coil{
 const firstDiamond = mode === 'daily' ? 10 + Math.floor(dailyCoilRandom(day)() * 10) : 12
 return {mode,body:[point(7,8),point(6,8),point(5,8),point(4,8)],direction:'right',
  score:0,pickups:0,food:point(firstDiamond,8),bonusUntil:null,combo:1,lastPickup:null,end:null}
}

export function canTurn(from:Direction,to:Direction){
 const [x,y]=DIRECTIONS[from], [u,v]=DIRECTIONS[to]
 return x*u+y*v===0
}

export function stepMs(state:Pick<Coil,'mode'|'pickups'>){
 const mode=MODES[state.mode]
 return Math.max(mode.minMs,mode.initialMs-state.pickups*(state.mode==='rush'?3:5))
}

function foodCell(mode:Mode,body:number[],random:()=>number){
 const occupied=new Set(body),obstacles=relays(mode),open:number[]=[]
 if(mode==='daily'){
  const first=Math.floor(random()*COLS*ROWS)
  for(let offset=0;offset<COLS*ROWS;offset++){
   const cell=(first+offset)%(COLS*ROWS)
   if(!occupied.has(cell))return cell
  }
  return null
 }
 for(let i=0;i<COLS*ROWS;i++)if(!occupied.has(i)&&!obstacles.has(i))open.push(i)
 return open.length?open[Math.min(open.length-1,Math.floor(random()*open.length))]:null
}

export function advance(state:Coil,requested:Direction|undefined,ms:number,random=Math.random):Coil{
 if(state.end)return state
 if(state.mode==='rush'&&ms>=RUSH_MS)return {...state,end:'time'}
 const direction=requested&&canTurn(state.direction,requested)?requested:state.direction
 const [dx,dy]=DIRECTIONS[direction]
 let x=xOf(state.body[0])+dx,y=yOf(state.body[0])+dy
 if(state.mode==='loop'){
  x=(x+COLS)%COLS
  y=(y+ROWS)%ROWS
 }else if(x<0||x>=COLS||y<0||y>=ROWS)return {...state,end:'wall'}
 const next=point(x,y)
 if(relays(state.mode).has(next))return {...state,end:'relay'}
 let food=state.food,bonusUntil=state.bonusUntil
 if(bonusUntil!==null&&ms>=bonusUntil){
  food=foodCell(state.mode,state.body,random)
  bonusUntil=null
 }
 const ate=next===food
 const tail=state.body.length-1
 if(state.body.some((cell,i)=>cell===next&&(ate||i!==tail)))return {...state,end:'tail'}
 const body=[next,...state.body]
 if(!ate){body.pop();return {...state,direction,body,food,bonusUntil}}
 const pickups=state.pickups+1
 const combo=state.mode==='rush'&&state.lastPickup!==null&&ms-state.lastPickup<=COMBO_MS
  ?Math.min(5,state.combo+1):1
 const score=state.score+(bonusUntil===null?10:30)*combo
 food=foodCell(state.mode,body,random)
 return {...state,body,direction,food,pickups,score,combo,lastPickup:ms,
  bonusUntil:food!==null&&pickups%5===0?ms+BONUS_MS:null,end:food===null?'filled':null}
}
