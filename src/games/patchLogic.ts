export type Port={index:number;bit:number}
export type PatchPuzzle={size:number;input:Port;output:Port;tiles:number[];solution:number[];signature:string}
export const rotate=(v:number)=>((v<<1)&15)|(v>>3)
const shuffle=<T,>(a:T[])=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
export function connected(a:number[],size=3,input:Port={index:3,bit:8}){const seen=new Set<number>();if(!(a[input.index]&input.bit))return seen;const queue=[input.index];while(queue.length){const i=queue.shift()!;if(seen.has(i))continue;seen.add(i);for(const [delta,bit,opposite] of [[-size,1,4],[1,2,8],[size,4,1],[-1,8,2]]){const n=i+delta;if(n<0||n>=size*size||Math.abs(n%size-i%size)+Math.abs(Math.floor(n/size)-Math.floor(i/size))!==1||!(a[i]&bit)||!(a[n]&opposite))continue;if(!seen.has(n))queue.push(n)}}return seen}
export const solved=(p:PatchPuzzle,tiles=p.tiles)=>connected(tiles,p.size,p.input).has(p.output.index)&&Boolean(tiles[p.output.index]&p.output.bit)
export function generatePatch(size:number,previous=''):PatchPuzzle{
 for(let attempt=0;attempt<100;attempt++){
 const ports:Port[]=[];for(let k=0;k<size;k++)ports.push({index:k,bit:1},{index:(size-1)*size+k,bit:4},{index:k*size,bit:8},{index:k*size+size-1,bit:2})
 const input=ports[Math.floor(Math.random()*ports.length)],candidates=ports.filter(p=>Math.abs(p.index%size-input.index%size)+Math.abs(Math.floor(p.index/size)-Math.floor(input.index/size))>=size-1),output=candidates[Math.floor(Math.random()*candidates.length)]
 const old=previous.split('/').map(Number);if(old[0]===size&&((old[1]===input.index&&old[2]===input.bit)||(old[3]===output.index&&old[4]===output.bit)))continue
 const visited=new Set<number>(),path:number[]=[]
 const walk=(i:number):boolean=>{visited.add(i);path.push(i);if(i===output.index)return true;for(const n of shuffle([i-size,i+1,i+size,i-1]).filter(n=>n>=0&&n<size*size&&Math.abs(n%size-i%size)+Math.abs(Math.floor(n/size)-Math.floor(i/size))===1&&!visited.has(n)))if(walk(n))return true;path.pop();return false};walk(input.index)
 const solution=Array(size*size).fill(0) as number[];solution[input.index]|=input.bit;solution[output.index]|=output.bit
 for(let k=1;k<path.length;k++){const a=path[k-1],b=path[k],bit=b===a-size?1:b===a+1?2:b===a+size?4:8,opposite=bit===1?4:bit===2?8:bit===4?1:2;solution[a]|=bit;solution[b]|=opposite}
 const signature=size+'/'+input.index+'/'+input.bit+'/'+output.index+'/'+output.bit+'/'+path.join(',');if(signature===previous)continue
 const choices=[3,6,9,12,5,10,7,11,13,14];for(let i=0;i<solution.length;i++)if(!solution[i])solution[i]=choices[Math.floor(Math.random()*choices.length)]
 const tiles=solution.map(v=>{for(let k=Math.floor(Math.random()*4);k>0;k--)v=rotate(v);return v});while(tiles[input.index]&input.bit)tiles[input.index]=rotate(tiles[input.index]);return {size,input,output,tiles,solution,signature}
 }throw new Error('Unable to generate a fresh circuit')
}

export function signalRoute(p:PatchPuzzle,tiles=p.tiles):number[]{
 if(!solved(p,tiles))return []
 const queue=[p.input.index],previous=new Map<number,number>([[p.input.index,-1]])
 for(let k=0;k<queue.length;k++){const i=queue[k];if(i===p.output.index)break
  for(const [delta,bit,opposite] of [[-p.size,1,4],[1,2,8],[p.size,4,1],[-1,8,2]]){const n=i+delta;if(n<0||n>=tiles.length||Math.abs(n%p.size-i%p.size)+Math.abs(Math.floor(n/p.size)-Math.floor(i/p.size))!==1||!(tiles[i]&bit)||!(tiles[n]&opposite)||previous.has(n))continue;previous.set(n,i);queue.push(n)}
 }
 const route:number[]=[];for(let n=p.output.index;n!==-1;n=previous.get(n)??-1)route.unshift(n);return route
}
