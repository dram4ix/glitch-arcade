export const ACTION_WIDTH = 760
export const ACTION_HEIGHT = 380
export const frameSeconds = (now:number, previous:number, paused:boolean) => paused ? 0 : Math.max(0,Math.min((now-previous)/1000,.1))
export const wordPoints = (length:number,combo:number) => length*10+Math.min(combo,10)*5
export const wordsPerMinute = (characters:number,seconds:number) => seconds>0?Math.round(characters/5/(seconds/60)):0
export function overlaps(a:{x:number;y:number;w:number;h:number},b:{x:number;y:number;w:number;h:number}) {return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
export function circlesTouch(a:{x:number;y:number;r:number},b:{x:number;y:number;r:number}) {return (a.x-b.x)**2+(a.y-b.y)**2<=(a.r+b.r)**2}
export const RUNNER={gravity:1450,jumpVelocity:-495,shortJumpVelocity:-350,maxSpeed:355,jumpBuffer:.14,coyote:.10,minimumGapSeconds:1.85}
export function prepareCanvas(canvas:HTMLCanvasElement,width=ACTION_WIDTH,height=ACTION_HEIGHT){const dpr=window.devicePixelRatio||1;const ratio=Math.min(dpr,1.5,Math.max(1,(canvas.clientWidth||width)/width*dpr));canvas.width=width*ratio;canvas.height=height*ratio;const c=canvas.getContext('2d',{alpha:false});if(c)c.setTransform(ratio,0,0,ratio,0,0);return c}
export function drawBackdrop(c:CanvasRenderingContext2D,width=ACTION_WIDTH,height=ACTION_HEIGHT){c.fillStyle='#152527';c.fillRect(0,0,width,height);c.strokeStyle='#d2e1c70e';c.lineWidth=1;for(let x=0;x<width;x+=38){c.beginPath();c.moveTo(x,0);c.lineTo(x,height);c.stroke()}for(let y=0;y<height;y+=38){c.beginPath();c.moveTo(0,y);c.lineTo(width,y);c.stroke()}}
