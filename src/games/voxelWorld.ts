export const WIDTH=48
export const HEIGHT=49
export const CHUNK=12
export const SAVE_KEY='glitch-arcade:blockworks:studio:v1'
export const FLOOR=255
export const COLORS=[
 {name:'Chalk',hex:'#eee8d8'},{name:'Sand',hex:'#d4ba96'},{name:'Mushroom',hex:'#a49386'},{name:'Pewter',hex:'#818995'},
 {name:'Graphite',hex:'#414956'},{name:'Ink',hex:'#252e43'},{name:'Butter',hex:'#efd16a'},{name:'Saffron',hex:'#e7ab50'},
 {name:'Tangerine',hex:'#de8857'},{name:'Terracotta',hex:'#b86650'},{name:'Coral',hex:'#e27878'},{name:'Mulberry',hex:'#9f4869'},
 {name:'Blush',hex:'#eaaab2'},{name:'Orchid',hex:'#c986b1'},{name:'Lilac',hex:'#ac9acb'},{name:'Iris',hex:'#7468a5'},
 {name:'Periwinkle',hex:'#9eaee2'},{name:'Cobalt',hex:'#526db4'},{name:'Glacier',hex:'#8cd0e4'},{name:'Lagoon',hex:'#4e9eab'},
 {name:'Mint',hex:'#9dceb3'},{name:'Jade',hex:'#568c79'},{name:'Pear',hex:'#b9ca75'},{name:'Moss',hex:'#78834f'},
] as const
export const eyeHeight=1.62
const radius=.28,bodyHeight=1.76,volume=WIDTH*WIDTH*HEIGHT
const center=[24.5,1.02,39.5] as const
const defaultBelt=[1,8,11,13,15,18,20,23]
type Vec=[number,number,number]
export type Change={index:number;before:number;after:number}
export type Studio={
 blocks:Uint8Array; edits:Map<number,number>; position:Vec; yaw:number; pitch:number; flying:boolean
 belt:number[]; slot:number; dusk:boolean; undo:Change[]; redo:Change[]
}
export const indexOf=(x:number,y:number,z:number)=>(y*WIDTH+z)*WIDTH+x
export const coordinates=(index:number):Vec=>[index%WIDTH,Math.floor(index/(WIDTH*WIDTH)),Math.floor(index/WIDTH)%WIDTH]
export const within=(x:number,y:number,z:number)=>x>=0&&x<WIDTH&&y>=0&&y<HEIGHT&&z>=0&&z<WIDTH
export const buildable=(x:number,y:number,z:number)=>within(x,y,z)&&x>=2&&x<WIDTH-2&&z>=2&&z<WIDTH-2&&y>0
export const validColor=(id:number)=>Number.isInteger(id)&&id>0&&id<=COLORS.length
export const blockAt=(world:Studio,x:number,y:number,z:number)=>y===0&&within(x,y,z)?FLOOR:within(x,y,z)?world.blocks[indexOf(x,y,z)]:0
const clamp=(value:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,value))
export const home=():Pick<Studio,'position'|'yaw'|'pitch'|'flying'>=>({position:[...center],yaw:.35,pitch:-.24,flying:false})

export function openStudio(storage:Pick<Storage,'getItem'>|null):Studio {
 const world:Studio={...home(),blocks:new Uint8Array(volume),edits:new Map(),belt:[...defaultBelt],slot:0,dusk:false,undo:[],redo:[]}
 try{
  const saved=JSON.parse(storage?.getItem(SAVE_KEY)??'null')
  if(saved?.version!==1)return world
  if(Array.isArray(saved.cells))for(const cell of saved.cells.slice(0,WIDTH*WIDTH*(HEIGHT-1))){
   if(!Array.isArray(cell))continue
   const [index,id]=cell
   if(!Number.isInteger(index)||index<0||index>=volume||!validColor(id)||!buildable(...coordinates(index)))continue
   world.blocks[index]=id;world.edits.set(index,id)
  }
  if(Array.isArray(saved.belt)&&saved.belt.length===defaultBelt.length&&saved.belt.every(validColor)&&new Set(saved.belt).size===defaultBelt.length)world.belt=saved.belt
  if(Number.isInteger(saved.slot)&&saved.slot>=0&&saved.slot<world.belt.length)world.slot=saved.slot
  if(Array.isArray(saved.position)&&saved.position.length===3&&saved.position.every(Number.isFinite)){
   const [x,y,z]=saved.position
   if(x>=.32&&x<=WIDTH-.32&&z>=.32&&z<=WIDTH-.32&&y>=1&&y<=HEIGHT+6&&!collides(world,x,y,z))world.position=[x,y,z]
  }
  if(Number.isFinite(saved.yaw))world.yaw=saved.yaw%(Math.PI*2)
  if(Number.isFinite(saved.pitch))world.pitch=clamp(saved.pitch,-1.53,1.53)
  world.flying=saved.flying===true;world.dusk=saved.dusk===true
 }catch{/* A corrupt or unavailable save starts an empty plot. */}
 return world
}

export function saveStudio(world:Studio,storage:Pick<Storage,'setItem'>){
 storage.setItem(SAVE_KEY,JSON.stringify({
  version:1,cells:[...world.edits],position:world.position,yaw:world.yaw,pitch:world.pitch,
  belt:world.belt,slot:world.slot,flying:world.flying,dusk:world.dusk,
 }))
}

function apply(world:Studio,index:number,value:number){
 world.blocks[index]=value
 if(value===0)world.edits.delete(index)
 else world.edits.set(index,value)
}
export function edit(world:Studio,x:number,y:number,z:number,value:number){
 if(!buildable(x,y,z)||value!==0&&!validColor(value))return false
 const index=indexOf(x,y,z),before=world.blocks[index]
 if(before===value||value!==0&&(before!==0||occupies(...world.position,x,y,z)))return false
 apply(world,index,value)
 world.undo.push({index,before,after:value})
 if(world.undo.length>160)world.undo.shift()
 world.redo.length=0
 return true
}
export function replay(world:Studio,redo=false):{changed:Vec|null;blocked:boolean}{
 const from=redo?world.redo:world.undo,to=redo?world.undo:world.redo
 const change=from.at(-1)
 if(!change)return {changed:null,blocked:false}
 const next=redo?change.after:change.before
 const at=coordinates(change.index)
 if(next!==0&&occupies(...world.position,...at))return {changed:null,blocked:true}
 from.pop();to.push(change);apply(world,change.index,next)
 return {changed:at,blocked:false}
}

export function occupies(px:number,py:number,pz:number,x:number,y:number,z:number){
 return px+radius>x&&px-radius<x+1&&pz+radius>z&&pz-radius<z+1&&py+bodyHeight>y&&py<y+1
}
function collides(world:Studio,x:number,y:number,z:number){
 if(y<1)return true
 for(let by=Math.floor(y);by<=Math.floor(y+bodyHeight-.001);by++)
  for(let bz=Math.floor(z-radius);bz<=Math.floor(z+radius-.001);bz++)
   for(let bx=Math.floor(x-radius);bx<=Math.floor(x+radius-.001);bx++)
    if(blockAt(world,bx,by,bz))return true
 return false
}
export function walk(world:Studio,dx:number,dy:number,dz:number){
 const p=world.position
 const steps=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy),Math.abs(dz))/.15))
 let verticalHit=false
 for(let i=0;i<steps;i++){
  const x=clamp(p[0]+dx/steps,.32,WIDTH-.32)
  const z=clamp(p[2]+dz/steps,.32,WIDTH-.32)
  const y=clamp(p[1]+dy/steps,1,HEIGHT+6)
  if(!collides(world,x,p[1],p[2]))p[0]=x
  if(!collides(world,p[0],p[1],z))p[2]=z
  if(y===p[1]&&dy!==0||collides(world,p[0],y,p[2]))verticalHit=true
  else p[1]=y
 }
 return verticalHit
}

export function trace(world:Studio,dx:number,dy:number,dz:number){
 const [px,py,pz]=world.position
 const origin=[px,py+eyeHeight,pz],direction=[dx,dy,dz],cell=origin.map(Math.floor)
 const step=direction.map(Math.sign)
 const delta=direction.map(component=>component===0?Infinity:Math.abs(1/component))
 const next=origin.map((value,axis)=>step[axis]===0?Infinity:((step[axis]>0?cell[axis]+1:cell[axis])-value)/direction[axis])
 let distance=0
 let face:Vec=[0,0,0]
 while(distance<=12){
  const [x,y,z]=cell
  const id=blockAt(world,x,y,z)
  if(id)return {x,y,z,id,face}
  const axis=next[0]<=next[1]&&next[0]<=next[2]?0:next[1]<=next[2]?1:2
  distance=next[axis];next[axis]+=delta[axis];cell[axis]+=step[axis]
  face=[0,0,0];face[axis]=-step[axis]
 }
 return null
}
