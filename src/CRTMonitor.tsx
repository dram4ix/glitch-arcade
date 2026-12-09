import {useState,type ReactNode} from 'react'
import './crt-monitor.css'

export function CRTMonitor({children}:{children:ReactNode}){
 const [glass,setGlass]=useState(true)
 return <div className="crt-desk">
  <section className={'game-console crt-monitor '+(glass?'glass-enabled':'')} aria-label="GLITCH GA–80 game monitor">
   <div className="crt-case-vents" aria-hidden="true"><i/><i/><i/><i/><i/><i/><i/><i/></div>
   <div className="crt-fascia">
    <div className="console-label"><span>GLITCH ARCADE</span><span>GA–80</span></div>
    <div className="crt-tube"><div className="game-body">
     {children}<div className="crt-glass-layer" aria-hidden="true"/>
    </div></div>
    <div className="console-base"><div className="crt-nameplate"><strong>GA–80</strong><span>PERSONAL COMPUTER</span></div><div className="crt-hardware"><button className="crt-glass-switch" type="button" aria-label="Glass reflections" aria-pressed={glass} onClick={()=>setGlass(v=>!v)}><span className="crt-switch-cap" aria-hidden="true"/><span>GLASS</span></button><span className="crt-power"><i/>POWER</span></div></div>
   </div>
  </section>
  <div className="crt-plinth" aria-hidden="true"><span/><i/><span/></div>
 </div>
}
