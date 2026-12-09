export const CRT_PLATFORMS=Array.from({length:4},(_,i)=>({x:13+i*62,top:130-(i%3)*14,width:44}))
export function crtRunnerPose(seconds:number){
 const platform=CRT_PLATFORMS[1],cycle=(Number.isFinite(seconds)?Math.max(0,seconds):0)%2.4
 const phase=Math.max(0,Math.min(1,(cycle-.3)/1.5)),height=Math.round(4*26*phase*(1-phase))
 const feetY=platform.top-height
 return {x:90,bodyY:feetY-13,feetY,height}
}
