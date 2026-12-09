import {COLS,DIRECTIONS,MODES,point,relays,ROWS,xOf,yOf,type Coil,type Mode} from './coilRules'

const UNIT=32
export const CANVAS_WIDTH=COLS*UNIT
export const CANVAS_HEIGHT=ROWS*UNIT
type C=CanvasRenderingContext2D
type Vertex=[number,number]
export type PickupFlash={cell:number;at:number;color:string;gain:number}

const center=(value:number)=>(value+.5)*UNIT
function circle(c:C,x:number,y:number,r:number,fill:string|CanvasGradient){
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill()
}
function rounded(c:C,x:number,y:number,w:number,h:number,r:number,fill:string|CanvasGradient){
 c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill()
}
function line(c:C,x:number,y:number,u:number,v:number){
 c.moveTo(x,y);c.lineTo(u,v)
}
function difference(old:number,next:number,count:number,wrap:boolean){
 const delta=next-old
 if(!wrap||Math.abs(delta)<count/2)return delta
 return delta-Math.sign(delta)*count
}
function lift(cell:number,old:number,t:number,wrap:boolean):Vertex{
 const x=xOf(old),y=yOf(old)
 return [center(x+difference(x,xOf(cell),COLS,wrap)*t),center(y+difference(y,yOf(cell),ROWS,wrap)*t)]
}

export function previewCoil(mode:Mode){
 const inner=mode==='circuit'
 const coordinates=inner?
  [[12,8],[11,8],[10,8],[9,8],[8,8],[7,8],[6,8],[6,7],[6,6],[7,6],[8,6],[9,6],[10,6]]:
  [[14,7],[13,7],[12,7],[11,7],[11,8],[11,9],[11,10],[10,10],[9,10],[8,10],[7,10],[6,10],[6,9],[6,8],[6,7],[6,6],[6,5],[7,5],[8,5],[9,5],[10,5]]
 return coordinates.map(([x,y])=>point(x,y))
}

export function paintBoard(c:C,mode:Mode){
 const {color}=MODES[mode]
 const bg=c.createRadialGradient(CANVAS_WIDTH*.53,CANVAS_HEIGHT*.47,36,CANVAS_WIDTH*.52,CANVAS_HEIGHT*.5,CANVAS_WIDTH*.72)
 bg.addColorStop(0,'#14252b');bg.addColorStop(.5,'#101b25');bg.addColorStop(1,'#090f19')
 c.fillStyle=bg;c.fillRect(0,0,CANVAS_WIDTH,CANVAS_HEIGHT)
 c.beginPath()
 for(let x=UNIT;x<CANVAS_WIDTH;x+=UNIT)line(c,x+.5,0,x+.5,CANVAS_HEIGHT)
 for(let y=UNIT;y<CANVAS_HEIGHT;y+=UNIT)line(c,0,y+.5,CANVAS_WIDTH,y+.5)
 c.strokeStyle='#90bbc51b';c.lineWidth=1;c.stroke()
 for(let x=0;x<COLS;x++)for(let y=0;y<ROWS;y++){
  c.fillStyle=(x+y)%5===0?'#9acacf31':'#66838a28'
  c.fillRect(x*UNIT+2,y*UNIT+2,1.5,1.5)
 }
 for(const tile of relays(mode)){
  const x=xOf(tile)*UNIT,y=yOf(tile)*UNIT
  rounded(c,x+2,y+2,28,28,5,'#302941')
  rounded(c,x+5,y+5,22,21,4,'#40334d')
  c.fillStyle=color+'7b';c.fillRect(x+8,y+10,16,1);c.fillRect(x+8,y+14,16,1)
  c.fillStyle=color+'a9';c.fillRect(x+21,y+21,3,3)
 }
 c.lineWidth=2;c.strokeStyle=color+'70';c.strokeRect(1,1,CANVAS_WIDTH-2,CANVAS_HEIGHT-2)
 if(mode==='loop'){
  c.beginPath()
  for(let y=16;y<CANVAS_HEIGHT;y+=32){line(c,2,y,9,y);line(c,CANVAS_WIDTH-2,y,CANVAS_WIDTH-9,y)}
  for(let x=16;x<CANVAS_WIDTH;x+=32){line(c,x,2,x,9);line(c,x,CANVAS_HEIGHT-2,x,CANVAS_HEIGHT-9)}
  c.strokeStyle=color+'95';c.stroke()
 }
}

function drawFood(c:C,cell:number,color:string,bonus:boolean,time:number){
 const x=center(xOf(cell)),y=center(yOf(cell))
 const halo=c.createRadialGradient(x,y,0,x,y,26)
 halo.addColorStop(0,color+'8a');halo.addColorStop(1,color+'00')
 circle(c,x,y,26,halo)
 c.save();c.translate(x,y);c.rotate(Math.PI/4+(bonus?Math.sin(time*.004)*.18:0))
 c.strokeStyle=color+'8f';c.lineWidth=1;c.strokeRect(-10,-10,20,20)
 c.fillStyle=color;c.fillRect(-5.4,-5.4,10.8,10.8)
 c.fillStyle='#fff4da';c.fillRect(-4.7,-4.7,3.4,3.4)
 c.restore()
 if(bonus){
  c.beginPath();c.arc(x,y,17,0,Math.PI*2);c.strokeStyle=color+'88';c.setLineDash([3,4]);c.stroke();c.setLineDash([])
 }
}

function drawCoil(c:C,game:Coil,last:number[],t:number){
 const {color}=MODES[game.mode],wrap=game.mode==='loop'
 const path=game.body.map((cell,i)=>lift(cell,last[i]??last.at(-1)??cell,t,wrap))
 const [hx,hy]=path[0]
 const short=(delta:number,length:number)=>wrap?delta-Math.round(delta/length)*length:delta
 const localX=wrap?(hx+CANVAS_WIDTH)%CANVAS_WIDTH:hx,localY=wrap?(hy+CANVAS_HEIGHT)%CANVAS_HEIGHT:hy
 const offsets=(x:number,y:number)=>{
  const dx=x<UNIT?[0,CANVAS_WIDTH]:x>CANVAS_WIDTH-UNIT?[0,-CANVAS_WIDTH]:[0]
  const dy=y<UNIT?[0,CANVAS_HEIGHT]:y>CANVAS_HEIGHT-UNIT?[0,-CANVAS_HEIGHT]:[0]
  return wrap?dx.flatMap(i=>dy.map(j=>[i,j])):[[0,0]]
 }
 for(let i=path.length-1;i>0;i--){
  const [rawX,rawY]=path[i],[u,v]=path[i-1]
  const x=wrap?(rawX+CANVAS_WIDTH)%CANVAS_WIDTH:rawX,y=wrap?(rawY+CANVAS_HEIGHT)%CANVAS_HEIGHT:rawY
  const fade=Math.max(0.30,1-i/Math.max(8,path.length)*.72)
  const near=Math.min(1,i/6)
  const radius=7.2+7*(1-near)+Math.max(0,fade-.38)*4.5
  c.lineCap='round';c.lineJoin='round'
  for(const [ox,oy] of offsets(x,y)){
   const x2=x+short(u-rawX,CANVAS_WIDTH),y2=y+short(v-rawY,CANVAS_HEIGHT)
   c.beginPath();line(c,x+ox,y+oy,x2+ox,y2+oy)
   c.globalAlpha=fade*.20;c.strokeStyle=color;c.lineWidth=radius+9;c.stroke()
   c.globalAlpha=fade;c.lineWidth=radius;c.stroke()
   c.globalAlpha=fade*.38;c.strokeStyle='#f4ffe9';c.lineWidth=2;c.stroke()
  }
 }
 c.globalAlpha=1
 const [dx,dy]=DIRECTIONS[game.direction]
 for(const [ox,oy] of offsets(localX,localY)){
  const x=localX+ox,y=localY+oy
  circle(c,x,y,13.5,color+'32')
  circle(c,x,y,10.5,color)
  circle(c,x-dx*1.7+dy*2,y-dy*1.7+dx*2,6,'#ffffff25')
  for(const side of [-1,1])circle(c,x+dx*3.8+dy*side*3.5,y+dy*3.8+dx*side*3.5,1.48,'#14212c')
 }
}

export function paintCoil(c:C,board:HTMLCanvasElement,game:Coil,last:number[],t:number,time:number,flash:PickupFlash|null){
 c.clearRect(0,0,CANVAS_WIDTH,CANVAS_HEIGHT);c.drawImage(board,0,0)
 if(game.food!==null)drawFood(c,game.food,game.bonusUntil===null?'#ff9672':'#ffe28e',game.bonusUntil!==null,time)
 drawCoil(c,game,last,t)
 if(!flash)return
 const elapsed=time-flash.at
 if(elapsed<0||elapsed>=560)return
 const x=center(xOf(flash.cell)),y=center(yOf(flash.cell)),p=elapsed/560
 c.globalAlpha=(1-p)*.78
 c.beginPath();c.arc(x,y,8+p*41,0,Math.PI*2);c.lineWidth=2;c.strokeStyle=flash.color;c.stroke()
 c.beginPath();c.arc(x,y,10+p*26,0,Math.PI*2);c.setLineDash([3,4]);c.stroke();c.setLineDash([])
 for(let i=0;i<6;i++){
  const angle=i*Math.PI/3,range=10+p*30
  circle(c,x+Math.cos(angle)*range,y+Math.sin(angle)*range,2-p,flash.color)
 }
 c.font='600 16px monospace';c.textAlign='center';c.fillStyle='#fff2c9'
 c.fillText('+'+flash.gain,x,y-16-p*16)
 c.globalAlpha=1
}
