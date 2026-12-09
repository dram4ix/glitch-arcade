import * as T from 'three'
import {blockAt,buildable,CHUNK,COLORS,eyeHeight,HEIGHT,occupies,trace,type Studio,WIDTH} from './voxelWorld'

type Vec=[number,number,number]
const faces:{n:Vec;u:Vec;v:Vec;shade:number}[]=[
 {n:[1,0,0],u:[0,0,-1],v:[0,1,0],shade:.87},
 {n:[-1,0,0],u:[0,0,1],v:[0,1,0],shade:.78},
 {n:[0,1,0],u:[1,0,0],v:[0,0,-1],shade:1},
 {n:[0,-1,0],u:[1,0,0],v:[0,0,1],shade:.61},
 {n:[0,0,1],u:[1,0,0],v:[0,1,0],shade:.83},
 {n:[0,0,-1],u:[-1,0,0],v:[0,1,0],shade:.94},
]
const corners=[[-1,-1],[1,-1],[1,1],[-1,1]]
const palette=COLORS.map(({hex})=>new T.Color(hex))

function coloredGeometry(world:Studio,cx:number,cz:number){
 const positions:number[]=[],normals:number[]=[],colors:number[]=[],uv:number[]=[]
 for(let y=1;y<HEIGHT;y++)for(let z=cz*CHUNK;z<(cz+1)*CHUNK;z++)for(let x=cx*CHUNK;x<(cx+1)*CHUNK;x++){
  const id=blockAt(world,x,y,z)
  if(!id)continue
  for(const {n,u,v,shade} of faces){
   const [ax,ay,az]=n,nx=x+ax,ny=y+ay,nz=z+az
   if(blockAt(world,nx,ny,nz))continue
   const levels=corners.map(([a,b])=>{
    const left=!!blockAt(world,nx+a*u[0],ny+a*u[1],nz+a*u[2])
    const right=!!blockAt(world,nx+b*v[0],ny+b*v[1],nz+b*v[2])
    const corner=!!blockAt(world,nx+a*u[0]+b*v[0],ny+a*u[1]+b*v[1],nz+a*u[2]+b*v[2])
    return (left&&right?.57:1-.128*(Number(left)+Number(right)+Number(corner)))*shade
   })
   const diagonal=levels[0]+levels[2]>levels[1]+levels[3]?[0,1,3,1,2,3]:[0,1,2,0,2,3]
   for(const corner of diagonal){
    const [a,b]=corners[corner],tone=levels[corner],color=palette[id-1]
    positions.push(x+.5+(ax+a*u[0]+b*v[0])*.5,y+.5+(ay+a*u[1]+b*v[1])*.5,z+.5+(az+a*u[2]+b*v[2])*.5)
    normals.push(ax,ay,az);colors.push(color.r*tone,color.g*tone,color.b*tone)
    uv.push((a+1)*.5,(b+1)*.5)
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 return geo
}

function pixelTexture(wool:boolean){
 const canvas=document.createElement('canvas')
 canvas.width=wool?32:64;canvas.height=canvas.width
 const ctx=canvas.getContext('2d')!,size=canvas.width
 const data=ctx.createImageData(size,size)
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const n=(y*size+x)*4
  const fleck=(x*31+y*117+x*y*63)%17
  const strand=(x+((y>>2)%2)*2)%4
  const seam=x===0||y===0
  const v=wool?230+fleck-(strand===0?18:0)+(y%4===0?7:0):seam?184:234+fleck*.67
  data.data[n]=v;data.data[n+1]=v;data.data[n+2]=v;data.data[n+3]=255
 }
 ctx.putImageData(data,0,0)
 const tex=new T.CanvasTexture(canvas)
 tex.colorSpace=T.SRGBColorSpace
 tex.magFilter=wool?T.NearestFilter:T.LinearFilter
 tex.minFilter=T.LinearMipmapLinearFilter
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 return tex
}

function setDressing(scene:T.Scene){
 const cube=new T.BoxGeometry(1,1,1)
 const solids:T.Material[]=[]
 const mat=(color:string)=>{const value=new T.MeshLambertMaterial({color});solids.push(value);return value}
 const dark=mat('#2b4149'),bronze=mat('#a98161'),pale=mat('#b9a383'),green=mat('#6d8d79'),low=mat('#425f59')
 const paint=mat('#d9a974')
 const shell=[mat('#cca863'),mat('#c87d78'),mat('#8e82b0'),mat('#79a5a1')]
 const ash=mat('#cfc1a6')
 function box(x:number,y:number,z:number,dx:number,dy:number,dz:number,material:T.Material){
  const mesh=new T.Mesh(cube,material)
  mesh.position.set(x,y,z);mesh.scale.set(dx,dy,dz);scene.add(mesh)
  mesh.castShadow=true;mesh.receiveShadow=true
 }
 box(24,-.04,24,49.2,1.75,49.2,dark)
 box(24,-.99,24,46.8,.18,46.8,bronze)
 box(24,-2.1,24,44.2,2.1,44.2,low)
 box(24,-3.43,24,36,1,36,dark)
 for(const x of [-2.75,50.75])for(const z of [5,23,42]){
  box(x,-.75,z,4.6,1.2,8.8,dark)
  box(x,-.08,z,4.25,.26,8.3,bronze)
  box(x,.26,z,3.7,.58,7.6,green)
  const side=x<0?-1:1
  box(x,.71,z,1.5,.44,3.2,low)
  box(x+side*.55,1.18,z+.16,.6,.76,.55,pale)
  box(x+side*.55,1.82,z+.16,1.35,.54,1.5,green)
  box(x+side*.61,2.19,z-.12,.89,.36,.96,green)
 }
 // A colored sculpture on the lower deck previews the palette and leaves the grid empty.
 box(19,-.18,-7.4,15,1.08,9.6,dark)
 box(19,.44,-7.4,14.7,.22,9.4,bronze)
 box(19,.61,-7.4,13.2,.21,8.2,ash)
 for(let band=0;band<4;band++){
  const step=band*.66
  for(let i=0;i<6;i++){
   const rise=i<4?i+1:4
   const x=14.6+i*1.35+step
   const z=-6.5-step-i*.32
   box(x,.73+rise*.59,z,1.38,1.18,1.12,shell[band])
  }
 }
 for(const x of [1,47])for(let z=1;z<WIDTH;z+=4){
  box(x,1.011,z,.70,.015,.09,paint)
  box(z,1.011,x,.09,.015,.70,paint)
 }
 // A gallery colonnade beyond the grid frames the ocean without taking up build space.
 for(const x of [7,41]){
  box(x,-.3,-4.2,7.8,1.2,5.3,dark)
  box(x,.37,-4.2,7.2,.36,4.8,bronze)
  for(const [dx,h] of [[-2.2,6],[0,8.5],[2.2,6]]){
   box(x+dx,h/2,-4.4,.67,h,1.15,pale)
   box(x+dx,h+.02,-4.4,.83,.19,1.35,paint)
  }
  box(x,5.15,-4.4,5.8,.40,1.14,bronze)
 }
 const land=new T.InstancedMesh(cube,mat('#b8b5a3'),118)
 const matrix=new T.Matrix4(),color=new T.Color()
 const elevations=[[-39,-39,18],[75,-52,24],[-40,47,14],[94,38,18],[97,-6,9],[-62,-3,23]]
 for(let i=0;i<118;i++){
  const [cx,cz,height]=elevations[i%elevations.length],tier=Math.floor(i/elevations.length)
  const angle=tier*2.399+i%6
  const spread=Math.sqrt(tier)*3.5
  const x=cx+Math.cos(angle)*spread,z=cz+Math.sin(angle)*spread
  const h=Math.max(1,height-tier*.81+Math.sin(i*1.14)*3)
  matrix.makeScale(6+i%4*2,h,5+(i*7)%6)
  matrix.setPosition(x,-11+h*.5,z)
  color.set(tier<7?'#91aaa3':tier%3?'#76978f':'#b0a389')
  land.setMatrixAt(i,matrix);land.setColorAt(i,color)
 }
 scene.add(land)
 return ()=>{cube.dispose();solids.forEach(m=>m.dispose());land.dispose()}
}

export function createScene(host:HTMLDivElement,world:Studio,high:boolean,reduced:boolean){
 const renderer=new T.WebGLRenderer({antialias:high,powerPreference:'high-performance'})
 renderer.outputColorSpace=T.SRGBColorSpace
 renderer.shadowMap.enabled=high
 renderer.shadowMap.type=T.PCFShadowMap
 renderer.shadowMap.autoUpdate=false
 renderer.domElement.setAttribute('aria-label','Blockworks Studio 3D view')
 host.append(renderer.domElement)
 const scene=new T.Scene()
 const fog=new T.FogExp2('#abcbd3',.0082)
 scene.fog=fog
 const camera=new T.PerspectiveCamera(69,1,.065,240)
 camera.rotation.order='YXZ'
 const direction=new T.Vector3()
 const skyGeometry=new T.SphereGeometry(210,28,16)
 const sky=new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{grade:{value:0}},
  vertexShader:'varying vec3 dome; void main(){dome=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:`varying vec3 dome;uniform float grade;
   void main(){
    vec3 d=normalize(dome);
    vec3 sun=normalize(mix(vec3(-.77,.54,-.39),vec3(-.88,.12,-.43),grade));
    vec3 rim=mix(vec3(.79,.86,.86),vec3(.98,.73,.58),grade);
    vec3 zenith=mix(vec3(.32,.59,.71),vec3(.32,.40,.62),grade);
    vec3 color=mix(rim,zenith,smoothstep(-.08,.68,d.y));
    float flare=max(dot(d,sun),0.);
    color=mix(color,vec3(1.,.92,.72),pow(flare,30.)*(.24+.34*grade));
    color=mix(color,vec3(1.,.95,.82),smoothstep(.9987,.9990,flare)*.95);
    gl_FragColor=vec4(color,1.);
   }`,
 })
 const dome=new T.Mesh(skyGeometry,sky);dome.frustumCulled=false;dome.renderOrder=-10;scene.add(dome)
 const ambient=new T.HemisphereLight('#e2f0f2','#8e6c53',1.45)
 const sun=new T.DirectionalLight('#fff1d4',1.36)
 sun.castShadow=high;sun.shadow.mapSize.set(1536,1536)
 Object.assign(sun.shadow.camera,{left:-46,right:46,top:56,bottom:-56,near:.5,far:156})
 sun.shadow.normalBias=.035;sun.shadow.bias=-.00018
 sun.target.position.set(24,10,24)
 scene.add(ambient,sun,sun.target)
 const dressing=setDressing(scene)
 const seaGeo=new T.PlaneGeometry(550,550)
 const seaMat=new T.ShaderMaterial({
  uniforms:{time:{value:0},grade:{value:0}},
  vertexShader:'varying vec3 p; void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:`varying vec3 p;uniform float time;uniform float grade;
   void main(){
    float depth=length(p-cameraPosition);
    vec3 teal=mix(vec3(.28,.53,.57),vec3(.41,.45,.56),grade);
    vec2 pix=floor(p.xz*5.)/5.;
    float a=sin(pix.y*.33+pix.x*.059+sin(pix.x*.19)*.45-time*.38);
    float b=sin(pix.x*.29-pix.y*.27+time*.27);
    float ripple=smoothstep(.88,1.30,a+b*.33);
    float warm=exp(-abs(p.x+p.z*.45+12.)*.066)*grade;
    vec3 sea=teal+ripple*vec3(.075,.11,.11)+warm*vec3(.15,.06,.025);
    vec3 horizon=mix(vec3(.79,.86,.86),vec3(.98,.73,.58),grade);
    gl_FragColor=vec4(mix(sea,horizon,smoothstep(25.,168.,depth)),1.);
   }`,
 })
 const sea=new T.Mesh(seaGeo,seaMat)
 sea.rotation.x=-Math.PI/2;sea.position.set(24,-11,24);scene.add(sea)
 const floorMap=pixelTexture(false)
 floorMap.repeat.set(WIDTH,WIDTH);floorMap.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
 const floorGeo=new T.PlaneGeometry(WIDTH,WIDTH),floorMat=new T.MeshLambertMaterial({color:'#e6d6b9',map:floorMap,emissive:'#b69876',emissiveIntensity:.14})
 const floor=new T.Mesh(floorGeo,floorMat)
 floor.rotation.x=-Math.PI/2;floor.position.set(WIDTH/2,1,WIDTH/2);floor.receiveShadow=high;scene.add(floor)
 const grid:number[]=[]
 for(let i=2;i<=WIDTH-2;i+=4){
  grid.push(i,1.002,2,i,1.002,WIDTH-2,2,1.002,i,WIDTH-2,1.002,i)
 }
 const gridGeo=new T.BufferGeometry()
 gridGeo.setAttribute('position',new T.Float32BufferAttribute(grid,3))
 const gridMat=new T.LineBasicMaterial({color:'#63533c',transparent:true,opacity:.16})
 scene.add(new T.LineSegments(gridGeo,gridMat))
 const cloth=pixelTexture(true)
 const voxelMat=new T.MeshLambertMaterial({vertexColors:true,map:cloth})
 const chunks=new Map<string,T.Mesh>()
 let shadowsDirty=true
 function rebuild(cx:number,cz:number){
  if(cx<0||cz<0||cx>=WIDTH/CHUNK||cz>=WIDTH/CHUNK)return
  const key=cx+':'+cz,previous=chunks.get(key)
  if(previous){previous.geometry.dispose();scene.remove(previous);chunks.delete(key)}
  const geo=coloredGeometry(world,cx,cz)
  if(!geo.attributes.position.count){geo.dispose();return}
  const mesh=new T.Mesh(geo,voxelMat)
  mesh.castShadow=high;mesh.receiveShadow=high
  chunks.set(key,mesh);scene.add(mesh)
 }
 const occupied=new Set<string>()
 for(const i of world.edits.keys()){
  const x=Math.floor(i%WIDTH/CHUNK),z=Math.floor((Math.floor(i/WIDTH)%WIDTH)/CHUNK)
  occupied.add(x+':'+z)
 }
 for(const key of occupied){const [x,z]=key.split(':').map(Number);rebuild(x,z)}
 const cube=new T.BoxGeometry(.997,.997,.997)
 const edges=new T.EdgesGeometry(cube)
 const edgeMaterial=new T.LineBasicMaterial({color:'#fdf8e7',transparent:true,opacity:.88})
 const edge=new T.LineSegments(edges,edgeMaterial);scene.add(edge)
 const ghostMat=new T.MeshBasicMaterial({color:'#ffffff',transparent:true,depthWrite:false,opacity:.29})
 const ghost=new T.Mesh(cube,ghostMat);ghost.renderOrder=5;scene.add(ghost)
 const resize=()=>{
  const width=Math.max(host.clientWidth,1),height=Math.max(host.clientHeight,1)
  renderer.setPixelRatio(Math.min(devicePixelRatio,high?1.55:1,Math.sqrt(2050000/(width*height))))
  renderer.setSize(width,height);camera.aspect=width/height
  camera.fov=camera.aspect<.72?Math.min(98,69+(.72-camera.aspect)*78):69
  camera.updateProjectionMatrix()
 }
 const observer=new ResizeObserver(resize);observer.observe(host);resize()
 function look(){
  const [x,y,z]=world.position
  camera.position.set(x,y+eyeHeight,z);camera.rotation.set(world.pitch,world.yaw,0,'YXZ')
  camera.getWorldDirection(direction)
  return trace(world,direction.x,direction.y,direction.z)
 }
 const noon=new T.Color('#bacfd1'),dusk=new T.Color('#d8afa0')
 let grade=world.dusk?1:0,previousGrade=-1
 return {
  look,
  edit(x:number,z:number){
   for(let cx=Math.floor((x-1)/CHUNK);cx<=Math.floor((x+1)/CHUNK);cx++)
    for(let cz=Math.floor((z-1)/CHUNK);cz<=Math.floor((z+1)/CHUNK);cz++)rebuild(cx,cz)
   shadowsDirty=true
  },
  draw(time:number,active:boolean,showGhost:boolean,selected:number){
   const hit=look()
   edge.visible=Boolean(active&&showGhost&&hit)
   ghost.visible=false
   if(hit&&edge.visible){
    edge.position.set(hit.x+.5,hit.y+.5,hit.z+.5)
    const x=hit.x+hit.face[0],y=hit.y+hit.face[1],z=hit.z+hit.face[2]
    if(buildable(x,y,z)&&!blockAt(world,x,y,z)&&!occupies(...world.position,x,y,z)){
     ghost.position.set(x+.5,y+.5,z+.5);ghost.visible=true
     ghostMat.color.copy(palette[selected-1])
    }
   }
   const next=world.dusk?1:0
   grade=reduced?next:T.MathUtils.lerp(grade,next,.09)
   fog.color.copy(noon).lerp(dusk,grade)
   sky.uniforms.grade.value=grade;seaMat.uniforms.grade.value=grade;seaMat.uniforms.time.value=reduced?0:time
   sun.position.set(-24,54-grade*23,-14);sun.color.set(grade>.5?'#ffd6b3':'#fff1da')
   sun.intensity=1.38+grade*.19;ambient.intensity=1.42-grade*.29
   if(high&&(shadowsDirty||Math.abs(previousGrade-grade)>.12)){
    renderer.shadowMap.needsUpdate=true;previousGrade=grade;shadowsDirty=false
   }
   dome.position.copy(camera.position)
   renderer.render(scene,camera)
  },
  dispose(){
   observer.disconnect()
   for(const mesh of chunks.values())mesh.geometry.dispose()
   dressing();skyGeometry.dispose();sky.dispose();seaGeo.dispose();seaMat.dispose()
   floorMap.dispose();floorGeo.dispose();floorMat.dispose();gridGeo.dispose();gridMat.dispose()
   cloth.dispose();voxelMat.dispose();cube.dispose();edges.dispose();edgeMaterial.dispose();ghostMat.dispose()
   sun.shadow.dispose();renderer.dispose();renderer.domElement.remove()
  },
 }
}
