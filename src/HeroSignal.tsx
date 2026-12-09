import {Link,useLocation} from 'react-router-dom'
import './hero-signal.css'

export function SignalWord(){
 return <em className="signal-word"><span className="signal-letters">play</span></em>
}

export function ScrollCue(){
 const location=useLocation()
 return <Link className="explore-cue film-cue" to="/#arcade" onClick={()=>{if(location.hash==='#arcade')document.getElementById('arcade')?.scrollIntoView()}} aria-label="Scroll to games"><span className="cue-film" aria-hidden="true"><span className="cue-film-track"><i/><i/><i/><i/><i/><i/></span><span className="cue-playhead"/></span><span className="cue-label">Explore the collection<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 4v16m-6-6 6 6 6-6"/></svg></span></Link>
}
