import {GAMES} from '../catalog'
import type {GameId} from '../core/types'

export const COVER_WIDTH=1400
export const COVER_HEIGHT=1000
type Context=CanvasRenderingContext2D
type Point=[number,number]
type Pigments=readonly [paper:string,ink:string,primary:string,secondary:string,highlight:string]
type InkArt=(c:Context,p:Pigments)=>void

function path(c:Context,points:Point[],close=false){
 c.beginPath()
 points.forEach(([x,y],index)=>index===0?c.moveTo(x,y):c.lineTo(x,y))
 if(close)c.closePath()
}
function polygon(c:Context,points:Point[],color:string){
 path(c,points,true);c.fillStyle=color;c.fill()
}
function stroke(c:Context,points:Point[],color:string,width=3){
 path(c,points);c.strokeStyle=color;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.stroke()
}
function disc(c:Context,x:number,y:number,r:number,color:string|CanvasGradient){
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill()
}
function ring(c:Context,x:number,y:number,r:number,color:string,width=3,start=0,end=Math.PI*2){
 c.beginPath();c.arc(x,y,r,start,end);c.strokeStyle=color;c.lineWidth=width;c.lineCap='butt';c.stroke()
}
function plate(c:Context,x:number,y:number,w:number,h:number,r:number,fill:string){
 c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill()
}
function mark(c:Context,x:number,y:number,r:number,color:string){
 polygon(c,[[x,y-r],[x+r,y],[x,y+r],[x-r,y]],color)
}
function ray(c:Context,x:number,y:number,angle:number,from:number,to:number,color:string,width:number){
 stroke(c,[[x+Math.cos(angle)*from,y+Math.sin(angle)*from],[x+Math.cos(angle)*to,y+Math.sin(angle)*to]],color,width)
}
function type(c:Context,label:string,x:number,y:number,size:number,color:string,font='IBM Plex Mono'){
 c.fillStyle=color;c.font='600 '+size+'px "'+font+'", monospace';c.textAlign='center';c.textBaseline='middle';c.fillText(label,x,y)
}
function lightDisc(c:Context,x:number,y:number,r:number,p:Pigments){
 const [,ink,a,b,h]=p
 disc(c,x+16,y+23,r,ink+'58')
 const field=c.createLinearGradient(x-r,y-r,x+r,y+r)
 field.addColorStop(0,h);field.addColorStop(.38,a);field.addColorStop(1,b)
 disc(c,x,y,r,field)
 ring(c,x,y,r*.89,h+'8b',2,3.4,5.4)
}
function bends(c:Context,from:Point,curves:number[][],color:string,width:number){
 c.beginPath();c.moveTo(...from)
 for(const [x1,y1,x2,y2,x,y] of curves)c.bezierCurveTo(x1,y1,x2,y2,x,y)
 c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke()
}

const reaction:InkArt=(c,p)=>{
 const [,ink,a,b,h]=p
 for(let i=0;i<42;i++)ray(c,715,415,i/42*Math.PI*2,197,i%4===0?276:221,ink+'5e',i%4===0?4:2)
 disc(c,735,438,186,ink+'2e')
 disc(c,715,414,184,b);ring(c,715,414,169,h,2)
 c.save();c.beginPath();c.arc(715,414,171,0,Math.PI*2);c.clip()
 for(let i=-4;i<17;i++)stroke(c,[[512+i*29,596],[690+i*29,229]],ink+'22',9)
 c.restore()
 const flash:Point[]=[[769,227],[569,435],[696,435],[640,612],[857,376],[727,376]]
 polygon(c,flash.map(([x,y])=>[x+14,y+17]),ink+'70')
 polygon(c,flash,h);stroke(c,[[769,227],[569,435],[696,435]],a,5)
 for(const x of [294,1095]){stroke(c,[[x-31,414],[x+31,414]],ink,2);stroke(c,[[x,383],[x,445]],ink,2);disc(c,x,414,5,a)}
}
const typing:InkArt=(c,[,ink,a,b,h])=>{
 const bands=[{x:584,y:255,text:'TYPE',angle:-.13,color:a},{x:755,y:409,text:'OR',angle:.12,color:h},{x:819,y:554,text:'DIE',angle:-.08,color:b}]
 for(const {x,y,text,angle,color} of bands){
  c.save();c.translate(x,y);c.rotate(angle)
  plate(c,-264,-60,574,132,5,ink+'37');plate(c,-286,-78,574,132,4,color)
  stroke(c,[[-264,32],[264,32]],ink+'51',2)
  for(let i=-239;i<258;i+=28)disc(c,i,-61,2.4,ink+'45')
  type(c,text,-64,-7,127,ink,'IBM Plex Mono')
  polygon(c,[[179,-34],[239,-34],[239,6],[209,6],[209,27],[174,-8],[209,-8],[209,-15],[179,-15]],ink)
  c.restore()
 }
}
const memory:InkArt=(c,[,ink,a,b,h])=>{
 for(let k=0;k<3;k++){
  const x=389+k*229,y=292+k*99
  const tile:Point[]=[[x-153,y+81],[x+43,y-51],[x+224,y+51],[x+24,y+193]]
  polygon(c,tile.map(([u,v])=>[u+17,v+32]),ink+'33')
  polygon(c,[tile[0],tile[3],[tile[3][0],tile[3][1]+24],[tile[0][0],tile[0][1]+24]],ink)
  polygon(c,[tile[3],tile[2],[tile[2][0],tile[2][1]+24],[tile[3][0],tile[3][1]+24]],b)
  polygon(c,tile,k===1?h:a)
  for(let i=1;i<9;i++)stroke(c,[[x-153+i*24,y+81-i*16],[x+24+i*24,y+193-i*16]],ink+'20',2)
  if(k===1){disc(c,x+36,y+71,47,ink);ring(c,x+36,y+71,28,h,3)}
  else{mark(c,x+36,y+71,42,h);mark(c,x+36,y+71,19,b)}
 }
}
const bounce:InkArt=(c,p)=>{
 const [,ink,a,b,h]=p
 bends(c,[248,511],[[330,180,480,185,568,474],[632,279,753,165,870,436],[957,220,1050,230,1159,372]],ink+'62',4)
 for(let i=0;i<14;i++)ray(c,856,307,(i/14)*Math.PI*2,91,111,h,2)
 lightDisc(c,372,319,80,p);lightDisc(c,615,464,49,[p[0],ink,b,a,h]);lightDisc(c,871,298,109,p)
 c.save();c.translate(819,583);c.rotate(-.13)
 plate(c,-254,8,520,42,21,ink);plate(c,-260,-10,520,42,21,a);stroke(c,[[-231,3],[231,3]],h,4)
 c.restore()
}
const hero:InkArt=(c,[,ink,a,b,h])=>{
 disc(c,743,372,241,b)
 for(let i=-7;i<8;i++){
  const y=377+i*28,half=Math.sqrt(Math.max(0,241**2-(i*28)**2))
  stroke(c,[[743-half,y],[743+half,y]],ink+'39',5)
 }
 for(const [x,y,w] of [[279,564,192],[592,519,176],[901,453,224]]){
  polygon(c,[[x,y],[x+w,y],[x+w,y+35],[x+28,y+35],[x+28,y+72],[x,y+72]],ink)
  plate(c,x,y,w,17,1,a)
 }
 c.save();c.setLineDash([10,17]);bends(c,[450,542],[[515,324,649,247,778,327],[865,386,896,386,992,393]],h,4);c.restore()
 c.save();c.translate(756,323);c.rotate(-.15)
 polygon(c,[[-46,-48],[31,-48],[31,-19],[58,-19],[58,14],[22,14],[22,48],[-15,48],[-15,18],[-47,18]],h)
 plate(c,-23,-36,32,7,1,ink);c.restore()
 mark(c,966,349,17,h);mark(c,1019,347,12,h)
}
const dodge:InkArt=(c,[,ink,a,b,h])=>{
 for(let i=0;i<14;i++)stroke(c,[[115+i*64,654],[408+i*65,207]],ink+'24',3)
 const shots=[[423,274,40],[1027,282,57],[928,528,47],[540,522,30],[738,215,22]]
 for(const [x,y,s] of shots){
  polygon(c,[[x-25,y-17],[x+160,y-107],[x+40,y+29]],b+'76')
  polygon(c,[[x-11,y-9],[x+82,y-54],[x+17,y+18]],b)
  disc(c,x,y,s,ink);disc(c,x-5,y-5,s*.72,a);ring(c,x-5,y-5,s*.49,h,2,3.18,5.17)
 }
 bends(c,[304,601],[[519,610,565,344,693,392],[831,463,860,242,1152,207]],h,5)
 mark(c,685,393,65,ink);mark(c,678,386,64,h);mark(c,678,386,25,b)
}
const target:InkArt=(c,[,ink,a,b,h])=>{
 const x=728,y=409
 disc(c,x+20,y+24,224,ink+'44')
 for(let i=0;i<9;i++){
  const r=224-i*24,start=i%2?.52:Math.PI+.52
  ring(c,x,y,r,i%2?h:b,i%3===0?21:13,start,start+Math.PI*.96)
 }
 c.save();c.setLineDash([11,14]);ring(c,x,y,246,ink+'99',3);c.restore()
 stroke(c,[[407,y],[630,y]],ink,3);stroke(c,[[831,y],[1062,y]],ink,3)
 stroke(c,[[x,155],[x,317]],ink,3);stroke(c,[[x,500],[x,664]],ink,3)
 disc(c,x,y,48,ink);disc(c,x,y,15,h)
 disc(c,903,252,24,a);ring(c,903,252,38,ink,3)
}
const arithmetic:InkArt=(c,[,ink,a,b,h])=>{
 const cards=[[-232,-104,-.10,'7',h],[0,-90,.06,'×',a],[232,-101,-.08,'4',b],[-113,101,.08,'=',b],[111,113,-.075,'28',h]] as const
 c.save();c.translate(706,405)
 for(const [x,y,angle,label,paper] of cards){
  c.save();c.translate(x,y);c.rotate(angle)
  plate(c,-93,-69,219,150,8,ink+'60');plate(c,-108,-86,220,151,8,paper)
  stroke(c,[[-87,43],[88,43]],ink+'66',2)
  type(c,label,1,-18,105,ink,'Cormorant Garamond')
  disc(c,-91,-67,4,ink);disc(c,92,-67,4,ink)
  c.restore()
 }
 c.restore()
}
const colors:InkArt=(c,[,ink,a,b,h])=>{
 c.save();c.translate(707,413)
 for(const [angle,fill] of [[-.44,a],[.01,h],[.45,b]] as const){
  c.save();c.rotate(angle);c.translate(0,-39)
  plate(c,-117,-176,250,397,10,ink+'50');plate(c,-127,-188,250,397,10,fill)
  c.save();c.beginPath();c.roundRect(-127,-188,250,397,10);c.clip()
  for(let y=-155;y<190;y+=18)for(let x=-104;x<115;x+=18)disc(c,x,y,x%3===1?3.8:2.4,ink+'33')
  c.restore()
  ring(c,0,-38,65,ink,3);stroke(c,[[-53,104],[53,104]],ink,3)
  c.restore()
 }
 disc(c,0,0,56,ink);disc(c,0,0,31,h);mark(c,0,0,17,b)
 c.restore()
}
const gravity:InkArt=(c,[,ink,a,b,h])=>{
 for(let i=0;i<7;i++){
  const x=383+i*96,y=564-i*47
  polygon(c,[[x-159,y],[x,y-82],[x+175,y-5],[x+14,y+85]],i%2?a:b)
  polygon(c,[[x-159,y],[x+14,y+85],[x+14,y+112],[x-159,y+30]],ink)
  polygon(c,[[x+14,y+85],[x+175,y-5],[x+175,y+25],[x+14,y+112]],h)
 }
 const arrow:Point[]=[[691,205],[591,319],[644,319],[644,402],[738,402],[738,319],[791,319]]
 polygon(c,arrow.map(([x,y])=>[x+15,y+18]),ink+'70');polygon(c,arrow,h)
 ring(c,694,398,245,ink+'75',2,.20,3.35)
}
const patch:InkArt=(c,[,ink,a,b,h])=>{
 const wires=[
  {from:[238,304] as Point,curve:[[490,304,408,563,614,563],[815,563,885,302,1162,302]],color:a},
  {from:[238,416] as Point,curve:[[485,416,422,261,627,261],[879,261,866,522,1162,522]],color:b},
  {from:[238,524] as Point,curve:[[527,524,467,398,660,398],[887,398,930,413,1162,413]],color:h},
 ]
 for(const {from,curve,color} of wires){
  bends(c,from,curve,ink+'72',58);bends(c,from,curve,color,36);bends(c,from,curve,h+'79',3)
 }
 for(const x of [212,1188]){
  plate(c,x-34,252,69,324,18,ink)
  for(const y of [304,413,524]){disc(c,x,y,23,h);disc(c,x,y,12,ink);disc(c,x,y,4,a)}
 }
 ring(c,678,396,199,ink+'55',2,.3,5.59)
}
const echo:InkArt=(c,[,ink,a,b,h])=>{
 const ridge:Point[]=[[282,538],[395,361],[494,384],[598,186],[726,323],[854,212],[1119,517],[993,590],[425,605]]
 polygon(c,ridge,ink)
 c.save();path(c,ridge,true);c.clip()
 for(let i=0;i<12;i++){
  const lift=659-i*38
  bends(c,[245,lift],[[412,lift-123,460,lift+34,628,lift-74],[769,lift-169,881,lift+40,1146,lift-184]],i%2?a:b,i%3===0?14:5)
 }
 c.restore()
 for(let i=0;i<4;i++)ring(c,708,451,59+i*47,h+'cb',3,-.53,Math.PI*1.29)
 mark(c,708,451,19,h)
}
const blocks:InkArt=(c,[,ink,a,b,h])=>{
 function cube(x:number,y:number,color:string){
  polygon(c,[[x,y-24],[x+48,y],[x,y+24],[x-48,y]],color)
  polygon(c,[[x-48,y],[x,y+24],[x,y+64],[x-48,y+40]],color)
  polygon(c,[[x-48,y],[x,y+24],[x,y+64],[x-48,y+40]],ink+'28')
  polygon(c,[[x,y+24],[x+48,y],[x+48,y+40],[x,y+64]],color)
  polygon(c,[[x,y+24],[x+48,y],[x+48,y+40],[x,y+64]],ink+'5c')
  stroke(c,[[x-44,y],[x,y-22],[x+44,y]],'#ffffff77',2)
 }
 const pigments=[a,h,b,'#d37867','#aaa4d9']
 const layers=[[1,1,2,3,4,4],[1,2,5,5,4,2],[1,2,4,4,1,1],[1,1,5,3,1,1],[1,2,2,2,1,1]]
 for(let diagonal=0;diagonal<10;diagonal++)for(let row=0;row<5;row++){
  const col=diagonal-row
  if(col<0||col>5)continue
  const x=701+(col-row)*48,y=377+(col+row)*24
  cube(x,y,h)
  const isArch=row===2&&(col===1||col===4)
  const height=isArch?5:row===2&&(col===2||col===3)?1:layers[row][col]
  for(let layer=1;layer<=height;layer++){
   const top=isArch&&layer===height
   cube(x,y-layer*40,pigments[top?2:(row+col+layer)%pigments.length])
  }
  if(row===2&&(col===2||col===3))cube(x,y-5*40,b)
 }
}
const coil:InkArt=(c,[,ink,a,b,h])=>{
 const ribbon:Point[]=[[328,577],[744,577],[828,520],[828,428],[754,377],[458,377],[399,321],[454,255],[847,255],[942,319],[942,435],[1007,481]]
 for(let i=0;i<15;i++)stroke(c,[[265+i*57,199],[265+i*57,618]],ink+'26',2)
 stroke(c,ribbon.map(([x,y])=>[x+14,y+16]),ink+'76',63)
 stroke(c,ribbon,ink,62);stroke(c,ribbon,a,43);stroke(c,ribbon,h,10)
 disc(c,1007,481,29,a);disc(c,1013,471,4,ink);disc(c,1016,486,4,ink)
 ring(c,1120,519,46,ink+'56',2);mark(c,1120,519,27,b);mark(c,1120,509,9,h)
}

const covers:Record<Exclude<GameId,'shift-maze'>,{ink:Pigments;draw:InkArt}>={
 reaction:{ink:['#d85e49','#3d221f','#f4865f','#993a36','#ffecb1'],draw:reaction},
 'type-or-die':{ink:['#cfaa77','#362b24','#ef7955','#789c86','#f0e3c1'],draw:typing},
 memory:{ink:['#bb86b5','#39273f','#e6a9dd','#79528b','#f6d5ed'],draw:memory},
 bounce:{ink:['#6489c9','#182745','#f6ba6c','#cc644f','#fff2bd'],draw:bounce},
 'one-button-hero':{ink:['#ef9c65','#372536','#f7d47d','#c35668','#ffefc7'],draw:hero},
 dodge:{ink:['#392942','#f3d8dd','#ed6483','#9e6586','#ffeab3'],draw:dodge},
 target:{ink:['#dfcb84','#28352d','#dd6a4f','#496b62','#f5ecbe'],draw:target},
 arithmetic:{ink:['#c76454','#30212b','#fc9e6b','#afd0b7','#ffe7b6'],draw:arithmetic},
 colors:{ink:['#9abb83','#23372e','#e07878','#9594ca','#f6d06e'],draw:colors},
 higher:{ink:['#8f89b9','#252941','#80a6ac','#555890','#f6d591'],draw:gravity},
 rhythm:{ink:['#497d77','#102729','#9cdbb4','#eb9b75','#ffe7bc'],draw:patch},
 odd:{ink:['#244858','#f4dab5','#8ac8be','#d7807d','#edaf7b'],draw:echo},
 blockworks:{ink:['#d8b7a6','#443a38','#8db29d','#8a8ac6','#f3d39e'],draw:blocks},
 'neon-coil':{ink:['#8dab61','#202c24','#c2ec89','#e58a63','#f7f1be'],draw:coil},
}

let grain:HTMLCanvasElement|undefined
function paperGrain(c:Context){
 if(!grain){
  grain=document.createElement('canvas');grain.width=192;grain.height=192
  const ctx=grain.getContext('2d')
  if(!ctx)return
  const pixels=ctx.createImageData(192,192)
  let seed=761
  for(let p=0;p<pixels.data.length;p+=4){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   const value=seed>>>31?255:0
   pixels.data[p]=value;pixels.data[p+1]=value;pixels.data[p+2]=value;pixels.data[p+3]=(seed>>>27)>>1
  }
  ctx.putImageData(pixels,0,0)
 }
 const texture=c.createPattern(grain,'repeat')
 if(texture){c.fillStyle=texture;c.fillRect(0,0,COVER_WIDTH,COVER_HEIGHT)}
}
export function drawCover(c:Context,index:number){
 const game=GAMES[index]
 if(!game||game.id==='shift-maze')return
 const {ink:pigments,draw}=covers[game.id]
 const [paper,ink,,,accent]=pigments
 c.save();c.clearRect(0,0,COVER_WIDTH,COVER_HEIGHT);c.fillStyle=paper;c.fillRect(0,0,COVER_WIDTH,COVER_HEIGHT)
 const light=c.createRadialGradient(735,415,54,735,415,760)
 light.addColorStop(0,'#ffffff18');light.addColorStop(1,'#2123300f')
 c.fillStyle=light;c.fillRect(0,0,COVER_WIDTH,COVER_HEIGHT)
 c.strokeStyle=ink+'65';c.lineWidth=2;c.strokeRect(31,31,1338,938)
 stroke(c,[[69,115],[1330,115]],ink+'61',2)
 for(let i=0;i<10;i++){
  const x=1062+i*22
  stroke(c,[[x,83],[x,83-(i%3===0?18:9)]],ink+'72',3)
 }
 c.save();c.beginPath();c.rect(59,137,1282,570);c.clip();draw(c,pigments);c.restore()
 stroke(c,[[69,715],[1330,715]],ink+'80',2)
 c.textAlign='left';c.textBaseline='alphabetic';c.fillStyle=ink;c.font='400 28px "IBM Plex Mono", monospace'
 c.fillText(game.genre,69,85)
 c.textAlign='right';c.fillText(game.number,1329,85);c.textAlign='left'
 let size=147
 do{c.font='600 '+size+'px "Cormorant Garamond", Georgia, serif';if(c.measureText(game.title).width<=1192||size<=50)break;size-=2}while(size>0)
 c.fillText(game.title,67,878)
 c.font='400 22px "IBM Plex Mono", monospace';c.fillText('GLITCH ARCADE',70,930)
 mark(c,1310,921,12,ink);mark(c,1310,921,5,accent)
 paperGrain(c);c.restore()
}
