export type Ball={x:number;y:number;vx:number;vy:number}
export type BounceState={balls:Ball[];paddle:number;hits:number;lives:number;time:number;split:boolean}
export const WIDTH=600,HEIGHT=420,PADDLE_WIDTH=100,PADDLE_Y=375,RADIUS=8
export function serve(direction=1):Ball{return {x:300,y:100,vx:125*direction,vy:250}}
export function newBounce():BounceState{return {balls:[serve()],paddle:300,hits:0,lives:3,time:0,split:false}}
export function stepBounce(s:BounceState,seconds:number){
 const dt=Math.min(.05,Math.max(0,seconds)),steps=Math.max(1,Math.ceil(dt*240)),h=dt/steps
 s.paddle=Math.max(PADDLE_WIDTH/2,Math.min(WIDTH-PADDLE_WIDTH/2,s.paddle))
 for(let n=0;n<steps&&s.lives>0;n++){
  s.time+=h
  for(const b of s.balls){
   const oldY=b.y;b.x+=b.vx*h;b.y+=b.vy*h
   if(b.x<RADIUS){b.x=RADIUS;b.vx=Math.abs(b.vx)}if(b.x>WIDTH-RADIUS){b.x=WIDTH-RADIUS;b.vx=-Math.abs(b.vx)}
   if(b.y<RADIUS){b.y=RADIUS;b.vy=Math.abs(b.vy)}
   if(b.vy>0&&oldY+RADIUS<=PADDLE_Y&&b.y+RADIUS>=PADDLE_Y&&Math.abs(b.x-s.paddle)<=PADDLE_WIDTH/2+RADIUS){
    s.hits++;const speed=Math.min(700,300+s.hits*12),angle=Math.max(-.95,Math.min(.95,(b.x-s.paddle)/(PADDLE_WIDTH/2)))*1.02
    b.y=PADDLE_Y-RADIUS;b.vx=Math.sin(angle)*speed;b.vy=-Math.cos(angle)*speed
   }
  }
  const remaining=s.balls.filter(b=>b.y<HEIGHT+RADIUS);s.lives=Math.max(0,s.lives-(s.balls.length-remaining.length));s.balls=remaining
  if(!s.split&&s.hits>=8){s.split=true;s.balls.push(serve(-1))}
  if(!s.balls.length&&s.lives>0)s.balls.push(serve(s.lives%2?1:-1))
 }
 return s
}
