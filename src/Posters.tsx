import {useEffect,useRef} from 'react'
import {COVER_HEIGHT,COVER_WIDTH,drawCover} from './scenes/coverArt'
export function PosterArt({index}:{index:number}){
 const ref=useRef<HTMLCanvasElement>(null)
 useEffect(()=>{let alive=true;const draw=()=>{const c=ref.current?.getContext('2d');if(alive&&c)drawCover(c,index)};draw();void document.fonts.ready.then(draw);return()=>{alive=false}},[index])
 return <canvas ref={ref} width={COVER_WIDTH} height={COVER_HEIGHT} className="poster-art" aria-hidden="true"/>
}
