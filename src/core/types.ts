export type GameId='target'|'arithmetic'|'colors'|'higher'|'rhythm'|'odd'|'bounce'|'reaction'|'type-or-die'|'memory'|'shift-maze'|'one-button-hero'|'dodge'|'blockworks'|'neon-coil'
export interface GameResult {gameId:GameId; duration:number; metrics:Record<string,number|string>; completed:boolean; timestamp:string}
export interface GameProps {reducedMotion?:boolean;records?:Readonly<Record<string,number>>;paused:boolean;onStart:()=>void;onPause?:()=>void;onFinish:(result:GameResult)=>void;sound:(frequency?:number)=>void}
