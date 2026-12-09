import {CRT_PLATFORMS,crtRunnerPose} from './crtRunnerMotion'
import {useEffect,useRef,useState} from 'react'
import * as T from 'three'
import {signalBackdrop} from './signalBackdrop'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js'
import {SSAOPass} from 'three/examples/jsm/postprocessing/SSAOPass.js'
import {RectAreaLightUniformsLib} from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js'
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

export default function Computer({intro,skip,reduced,quality,onReady}:{intro:boolean;skip:boolean;reduced:boolean;quality:string;onReady:()=>void}){
 const host=useRef<HTMLDivElement>(null),skipRef=useRef(skip),ready=useRef(onReady),[failed,setFailed]=useState(false)
 skipRef.current=skip;ready.current=onReady
 useEffect(()=>{
  if(!host.current)return
  let renderer:T.WebGLRenderer
  try{renderer=new T.WebGLRenderer({antialias:quality==='full',alpha:true})}catch{setFailed(true);ready.current();return}
  const el=host.current,scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.1,100)
  renderer.setPixelRatio(Math.min(devicePixelRatio,quality==='full'?1.5:1,Math.sqrt(1800000/Math.max(1,host.current.clientWidth*host.current.clientHeight))))
  renderer.shadowMap.enabled=quality==='full';renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;renderer.setClearColor('#1b1919',1)
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;el.appendChild(renderer.domElement)
  scene.background=new T.Color('#101014');scene.fog=new T.Fog('#101014',18,50)
  const room=new RoomEnvironment(),pmrem=new T.PMREMGenerator(renderer),environment=pmrem.fromScene(room,.04);room.dispose();pmrem.dispose();scene.environment=environment.texture;scene.environmentIntensity=.55
  const model=new T.Group();model.position.x=2.15;scene.add(model)
  const mat=(color:string,roughness=.7)=>new T.MeshStandardMaterial({color,roughness})
  const grainCanvas=document.createElement('canvas');grainCanvas.width=grainCanvas.height=128
  const grainCtx=grainCanvas.getContext('2d')!;for(let i=0;i<16384;i++){const v=140+(i*73%90);grainCtx.fillStyle='rgb('+v+','+v+','+v+')';grainCtx.fillRect(i%128,Math.floor(i/128),1,1)}
  const grainTex=new T.CanvasTexture(grainCanvas);grainTex.wrapS=grainTex.wrapT=T.RepeatWrapping;grainTex.repeat.set(4,4)
  const shell=new T.MeshPhysicalMaterial({color:'#b5a193',roughness:.64,clearcoat:.16,clearcoatRoughness:.42}),dark=mat('#171b1c',.8),keys=new T.MeshPhysicalMaterial({color:'#17191b',roughness:.38,clearcoat:.18}),metal=new T.MeshStandardMaterial({color:'#716b60',metalness:.78,roughness:.32})
  const surface=document.createElement('canvas');surface.width=surface.height=512;const sc=surface.getContext('2d')!;const pixels=sc.createImageData(512,512);let seed=71;for(let y=0;y<512;y++)for(let x=0;x<512;x++){seed=(seed*1664525+1013904223)>>>0;const n=(seed>>>24)/255;const v=188+Math.sin(x*.021)*5+Math.sin(y*.017+x*.008)*4+n*30;const k=(y*512+x)*4;pixels.data[k]=pixels.data[k+1]=pixels.data[k+2]=v;pixels.data[k+3]=255}sc.putImageData(pixels,0,0);const plasticTex=new T.CanvasTexture(surface);plasticTex.wrapS=plasticTex.wrapT=T.RepeatWrapping;plasticTex.repeat.set(3,3);plasticTex.anisotropy=4
  shell.roughnessMap=plasticTex;shell.bumpMap=plasticTex;shell.bumpScale=.009;keys.bumpMap=plasticTex;keys.bumpScale=.004
  
  const box=(w:number,h:number,d:number,x:number,y:number,z:number,m:T.Material,parent:T.Object3D=model,r=.05)=>{
   const mesh=new T.Mesh(new RoundedBoxGeometry(w,h,d,4,r),m);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh
  }
  const housing=box(4.05,3.25,3.0,0,2.78,-.4,shell,model,.105)
  const hp=housing.geometry.attributes.position
  for(let i=0;i<hp.count;i++){const d=T.MathUtils.clamp((1.5-hp.getZ(i))/3,0,1),y=hp.getY(i)/1.625;hp.setX(i,hp.getX(i)*(1-d*.16-y*.045));hp.setY(i,hp.getY(i)*(1-d*.06));hp.setZ(i,hp.getZ(i)-y*.10)}housing.geometry.computeVertexNormals()
  const bezel=new T.MeshPhysicalMaterial({color:'#242324',roughness:.42,clearcoat:.14})
  function roundedOutline(w:number,h:number,r:number){const q=new T.Shape();q.moveTo(-w/2+r,-h/2);q.lineTo(w/2-r,-h/2);q.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);q.lineTo(w/2,h/2-r);q.quadraticCurveTo(w/2,h/2,w/2-r,h/2);q.lineTo(-w/2+r,h/2);q.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);q.lineTo(-w/2,-h/2+r);q.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);return q}
  const frameShape=roundedOutline(3.75,2.99,.07);frameShape.holes.push(new T.Path(roundedOutline(2.99,2.57,.22).getPoints(32).reverse()))
  const frameGeometry=new T.ExtrudeGeometry(frameShape,{depth:.20,bevelEnabled:true,bevelThickness:.035,bevelSize:.035,bevelSegments:3,curveSegments:16});frameGeometry.translate(0,0,-.10)
  const frameMesh=new T.Mesh(frameGeometry,bezel);frameMesh.position.set(0,2.78,1.39);frameMesh.castShadow=true;frameMesh.receiveShadow=true;model.add(frameMesh)
  box(3.13,2.65,.12,0,2.78,1.22,dark,model,.14)
  // Wide cast shell: the upper deck slopes down towards the player.
  const base=box(5.8,.8,3.7,0,0,.95,shell,model,.075),bp=base.geometry.attributes.position
  for(let i=0;i<bp.count;i++){const z=bp.getZ(i),u=T.MathUtils.clamp((bp.getY(i)+.4)/.8,0,1);bp.setY(i,.105+u*(.93-(z+1.85)/3.7*.48))}base.geometry.computeVertexNormals()
  box(3.1,.18,1.4,0,1.08,-.65,shell,model,.035)
  const keyboard=new T.Group();keyboard.position.set(0,.66,1.80);keyboard.rotation.x=.129;model.add(keyboard)
  box(5.32,.055,1.84,0,0,0,dark,keyboard,.035)
  const keyGeometry=new RoundedBoxGeometry(.245,.12,.24,3,.025),kp=keyGeometry.attributes.position
  for(let i=0;i<kp.count;i++)if(kp.getY(i)>.04){const x=kp.getX(i)/.1225,z=kp.getZ(i)/.12;kp.setY(i,kp.getY(i)-.012*Math.max(0,1-x*x)*Math.max(0,1-z*z))}keyGeometry.computeVertexNormals()
  const keyData:{x:number;z:number;w:number;d:number;label:string}[]=[]
  const rows=['ESC 1 2 3 4 5 6 7 8 9 0 - =','TAB Q W E R T Y U I O P [ ] BACK','CTRL A S D F G H J K L ; ENTER','SHIFT Z X C V B N M , . / SHIFT','CTRL ALT CMD']
  for(let row=0;row<5;row++){const labels=rows[row].split(' ');for(let col=0;col<labels.length;col++)keyData.push({x:-2.48+col*.278,z:-.60+row*.3,w:1,d:1,label:labels[col]})}
  keyData.push({x:-.25,z:.60,w:6.3,d:1,label:'SPACE'},{x:1.08,z:.60,w:1,d:1,label:'ALT'})
  const num=['NUM / * -','7 8 9 +','4 5 6 +','1 2 3 ENT','0 . = ENT']
  for(let row=0;row<5;row++)num[row].split(' ').forEach((label,col)=>keyData.push({x:1.60+col*.276,z:-.60+row*.3,w:1,d:1,label}))
  const keyInstances=new T.InstancedMesh(keyGeometry,keys,keyData.length),dummy=new T.Object3D()
  keyData.forEach((k,i)=>{dummy.position.set(k.x,.088,k.z);dummy.scale.set(k.w,1,k.d);dummy.updateMatrix();keyInstances.setMatrixAt(i,dummy.matrix)})
  keyInstances.castShadow=true;keyInstances.receiveShadow=true;keyboard.add(keyInstances)
  const legends=document.createElement('canvas');legends.width=2048;legends.height=768;const lc=legends.getContext('2d')!;lc.fillStyle='#d8ceb9';lc.textAlign='center';lc.textBaseline='middle'
  for(const k of keyData){lc.font=(k.label.length>3?'18':'27')+'px monospace';lc.fillText(k.label,(k.x/5.32+.5)*2048,(k.z/1.84+.5)*768)}
  const legendTex=new T.CanvasTexture(legends);legendTex.anisotropy=8
  const legendPlane=new T.Mesh(new T.PlaneGeometry(5.32,1.84),new T.MeshBasicMaterial({map:legendTex,transparent:true,opacity:.78,depthWrite:false}));legendPlane.rotation.x=-Math.PI/2;legendPlane.position.y=.154;keyboard.add(legendPlane)
  box(5.30,.30,.25,0,.90,1.00,dark,model,.024)
  const labelCanvas=document.createElement('canvas');labelCanvas.width=1536;labelCanvas.height=96;const label=labelCanvas.getContext('2d')!;label.fillStyle='#151718';label.fillRect(0,0,1536,96);label.fillStyle='#c4c1b5';label.font='bold 35px monospace';label.fillText('GLITCH ARCADE',35,60);label.font='23px monospace';label.fillStyle='#9b9a91';label.fillText('GA—80   PERSONAL COMPUTER',740,60)
  const labelTex=new T.CanvasTexture(labelCanvas);labelTex.colorSpace=T.SRGBColorSpace;const labelMesh=new T.Mesh(new T.PlaneGeometry(5.12,.20),new T.MeshBasicMaterial({map:labelTex}));labelMesh.position.set(0,.94,1.136);model.add(labelMesh)
  for(let i=0;i<3;i++)box(.045,.032,.015,2.18+i*.13,.94,1.146,new T.MeshBasicMaterial({color:['#b9c89c','#d3a763','#927b70'][i]}),model,.005)
  for(let i=0;i<14;i++)box(.018,.43,.04,1.86,2.14,-1.48+i*.12,dark,model,.006)
  box(3.85,.015,2.5,0,2.4,-.70,dark,model,.005)
  for(const x of [-1.83,1.83])for(const y of [1.43,4.11]){const screw=new T.Mesh(new T.CylinderGeometry(.028,.028,.018,12),metal);screw.rotation.x=Math.PI/2;screw.position.set(x,y,1.12);model.add(screw)}
  const screenCanvas=document.createElement('canvas');screenCanvas.width=960;screenCanvas.height=720
  const ctx=screenCanvas.getContext('2d')!,texture=new T.CanvasTexture(screenCanvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8
  const screenGeo=new T.PlaneGeometry(2.84,2.37,48,40),pos=screenGeo.attributes.position
  for(let i=0;i<pos.count;i++){let x=pos.getX(i)/1.42,y=pos.getY(i)/1.185;const dx=Math.max(0,Math.abs(x)-.85),dy=Math.max(0,Math.abs(y)-.82),d=Math.hypot(dx/.15,dy/.18);if(d>1){x=Math.sign(x)*(.85+dx/d);y=Math.sign(y)*(.82+dy/d);pos.setX(i,x*1.42);pos.setY(i,y*1.185)}pos.setZ(i,.145*(1-x*x)*(1-y*y))}screenGeo.computeVertexNormals()
  const screen=new T.Mesh(screenGeo,new T.MeshBasicMaterial({map:texture,transparent:true,toneMapped:false,color:new T.Color(1.35,1.4,1.35)}));screen.position.set(0,2.78,1.30);model.add(screen)
  const glassMaterial=new T.MeshPhysicalMaterial({color:'#aab9b3',metalness:.08,roughness:.055,clearcoat:1,clearcoatRoughness:.04,transparent:true,opacity:.045,envMapIntensity:1.1,depthWrite:false})
  const glassMesh=new T.Mesh(screenGeo,glassMaterial);glassMesh.position.copy(screen.position);glassMesh.position.z+=.014;model.add(glassMesh)
  const pixelCanvas=document.createElement('canvas');pixelCanvas.width=240;pixelCanvas.height=180;const pc=pixelCanvas.getContext('2d')!
  // A continuous floor / quarter-circle cove / rear wall, with no slab edges.
  const floorMaterial=new T.MeshStandardMaterial({color:'#101015',roughness:.92,metalness:0,bumpMap:plasticTex,bumpScale:.002,envMapIntensity:.10})
  const profile:{z:number;y:number}[]=[{z:45,y:.05},{z:-5,y:.05}]
  for(let j=1;j<=48;j++){const a=j/48*Math.PI/2;profile.push({z:-5-8*Math.sin(a),y:.05+8*(1-Math.cos(a))})}
  profile.push({z:-13,y:35})
  const floorPositions:number[]=[],floorUvs:number[]=[],floorIndices:number[]=[]
  for(let j=0;j<profile.length;j++){for(const x of [-60,60]){floorPositions.push(x,profile[j].y,profile[j].z);floorUvs.push(x/24,j/12)}if(j){const a=(j-1)*2;floorIndices.push(a,a+1,a+2,a+1,a+3,a+2)}}
  const floorGeometry=new T.BufferGeometry();floorGeometry.setAttribute('position',new T.Float32BufferAttribute(floorPositions,3));floorGeometry.setAttribute('uv',new T.Float32BufferAttribute(floorUvs,2));floorGeometry.setIndex(floorIndices);floorGeometry.computeVertexNormals()
  const cove=new T.Mesh(floorGeometry,floorMaterial);cove.receiveShadow=true;scene.add(cove)
  const contactCanvas=document.createElement('canvas');contactCanvas.width=contactCanvas.height=256;const cx=contactCanvas.getContext('2d')!,cg=cx.createRadialGradient(128,128,15,128,128,126);cg.addColorStop(0,'#000b');cg.addColorStop(.55,'#0007');cg.addColorStop(1,'#0000');cx.fillStyle=cg;cx.fillRect(0,0,256,256);const contactTexture=new T.CanvasTexture(contactCanvas);const contact=new T.Mesh(new T.PlaneGeometry(6.8,5),new T.MeshBasicMaterial({map:contactTexture,transparent:true,depthWrite:false}));contact.rotation.x=-Math.PI/2;contact.position.set(2.15,.058,.25);scene.add(contact)
  const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=128;const gc=glowCanvas.getContext('2d')!,gg=gc.createRadialGradient(64,64,0,64,64,64);gg.addColorStop(0,'#967eb977');gg.addColorStop(1,'#967eb900');gc.fillStyle=gg;gc.fillRect(0,0,128,128)
  const glowTex=new T.CanvasTexture(glowCanvas),glowPlane=new T.Mesh(new T.PlaneGeometry(12,8),new T.MeshBasicMaterial({map:glowTex,transparent:true,opacity:.3,depthWrite:false,blending:T.AdditiveBlending}));glowPlane.rotation.x=-Math.PI/2;glowPlane.position.set(2,.067,.5);scene.add(glowPlane)
  // Compact physical film reader: static geometry, shared studio materials.
  const reader=new T.Group();reader.position.set(3.8,0,.05);reader.rotation.y=-.08;model.add(reader)
  box(1.45,.72,1.85,0,.48,0,shell,reader,.08)
  box(1.33,.12,1.72,0,.12,0,dark,reader,.035)
  box(1.24,.49,.13,0,.49,.93,bezel,reader,.035)
  box(1.02,.085,.035,0,.55,1.008,dark,reader,.015)
  box(1.08,.025,.05,0,.61,1.026,metal,reader,.01)
  box(1.08,.025,.05,0,.49,1.026,metal,reader,.01)
  for(let k=0;k<7;k++)box(.045,.014,.53,-.39+k*.13,.848,-.22,dark,reader,.004)
  const dial=new T.Mesh(new T.CylinderGeometry(.09,.09,.065,20),metal);dial.rotation.x=Math.PI/2;dial.position.set(.43,.35,1.035);reader.add(dial)
  box(.035,.065,.008,.43,.37,1.071,new T.MeshBasicMaterial({color:'#d7c09a'}),reader,.003)
  box(.042,.025,.012,-.45,.35,1.01,new T.MeshBasicMaterial({color:'#aec59b'}),reader,.004)
  const readerLabel=document.createElement('canvas');readerLabel.width=512;readerLabel.height=64;const rl=readerLabel.getContext('2d')!;rl.fillStyle='#d7c9b0';rl.font='24px monospace';rl.fillText('GA / FILM READER',10,40);const readerLabelTexture=new T.CanvasTexture(readerLabel);readerLabelTexture.colorSpace=T.SRGBColorSpace
  const badge=new T.Mesh(new T.PlaneGeometry(.78,.098),new T.MeshBasicMaterial({map:readerLabelTexture,transparent:true}));badge.position.set(-.13,.36,1.012);reader.add(badge)
  const stock=document.createElement('canvas');stock.width=256;stock.height=1024;const ink=stock.getContext('2d')!;ink.fillStyle='#534a36';ink.fillRect(0,0,256,1024)
  const palettes=['#405e59','#725d7b','#a07853'];for(let k=0;k<3;k++){ink.fillStyle=palettes[k];ink.fillRect(24,k*340+12,208,312);ink.strokeStyle='#e3d4af66';ink.strokeRect(35,k*340+23,186,290);ink.fillStyle='#e7d8b9';ink.font='22px Georgia';ink.fillText(['GLITCH','PLAY','ARCADE'][k],48,k*340+85);ink.beginPath();ink.arc(128,k*340+195,45,0,Math.PI*2);ink.stroke()}
  for(let y=8;y<1024;y+=28){ink.fillStyle='#10141a';ink.fillRect(5,y,12,16);ink.fillRect(239,y,12,16)}const readerFilmTexture=new T.CanvasTexture(stock);readerFilmTexture.colorSpace=T.SRGBColorSpace;readerFilmTexture.anisotropy=4
  const stripGeo=new T.PlaneGeometry(.82,2.35,1,40),sp=stripGeo.attributes.position;for(let i=0;i<sp.count;i++){const t=(sp.getY(i)+1.175)/2.35;sp.setXYZ(i,sp.getX(i),.54-.45*Math.sin(t*Math.PI/2),1.02+t*2.0)}stripGeo.computeVertexNormals();const leader=new T.Mesh(stripGeo,new T.MeshStandardMaterial({map:readerFilmTexture,side:T.DoubleSide,roughness:.37,metalness:.12}));leader.receiveShadow=true;reader.add(leader)
  scene.add(new T.HemisphereLight('#d7d2c1','#191821',.45))
  const key=new T.DirectionalLight('#ffe6c5',.95);key.position.set(-3,8,5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-8;key.shadow.camera.right=8;key.shadow.camera.top=8;key.shadow.camera.bottom=-8;key.shadow.normalBias=.012;key.shadow.radius=3;scene.add(key)
  const rim=new T.DirectionalLight('#c7b4ce',1.35);rim.position.set(5,5,-5);scene.add(rim)
  const light=new T.PointLight('#a2ddce',12,6);light.position.set(2.1,2.7,2.3);scene.add(light)
  RectAreaLightUniformsLib.init();const softbox=new T.RectAreaLight('#ffe4ca',3.7,5,4);softbox.position.set(-2,7,6);softbox.lookAt(2,2,0);scene.add(softbox);const fill=new T.RectAreaLight('#a8bfd0',1.5,3,3);fill.position.set(7,4,2);fill.lookAt(2,2,0);scene.add(fill)
  const pool=new T.SpotLight('#e9c79e',12,18,.7,1,2);pool.position.set(-1,5,5);pool.target.position.set(2,.05,1.8);scene.add(pool,pool.target)
  let previousFrame=performance.now();const updateSignal=signalBackdrop(scene,reduced,quality,renderer)
  let lastRender=0;let raf=0,notified=false,alive=true,lastDraw=0,visible=true,px=0,py=0,mx=0,my=0;const start=performance.now(),anim= intro&&!reduced
  function draw(t:number){
   ctx.clearRect(0,0,960,720);ctx.save();ctx.beginPath();ctx.roundRect(0,0,960,720,55);ctx.clip()
   const bg=ctx.createLinearGradient(0,0,960,720);bg.addColorStop(0,'#142c38');bg.addColorStop(1,'#07151d');ctx.fillStyle=bg;ctx.fillRect(0,0,960,720)
   ctx.textAlign='center'
    const sky=pc.createLinearGradient(0,0,0,180);sky.addColorStop(0,'#364779');sky.addColorStop(1,'#d6a29b');pc.fillStyle=sky;pc.fillRect(0,0,240,180)
    pc.fillStyle='#f4db8b';pc.fillRect(174,27,29,24);pc.fillRect(179,22,19,34)
    for(let i=0;i<4;i++){const x=((i*79-t*2)%320+320)%320-40;pc.fillStyle='#e6cfc0';pc.fillRect(x,33+i%2*16,27,7);pc.fillRect(x+7,28+i%2*16,14,8)}
    pc.fillStyle='#7c7892';pc.beginPath();pc.moveTo(0,124);for(let x=0;x<=240;x+=15)pc.lineTo(x,83+Math.sin(x*.03)*20+Math.cos(x*.09)*8);pc.lineTo(240,180);pc.lineTo(0,180);pc.fill()
    pc.fillStyle='#3f655f';pc.beginPath();pc.moveTo(0,142);for(let x=0;x<=240;x+=9)pc.lineTo(x,112+Math.sin(x*.045+1)*13);pc.lineTo(240,180);pc.lineTo(0,180);pc.fill()
    for(let i=0;i<14;i++){const x=i*21-13,y=115+Math.sin(i*.9)*8;pc.fillStyle='#203f43';pc.fillRect(x,y,3,32);pc.fillRect(x-8,y+5,18,7);pc.fillRect(x-5,y-3,12,9)}
    pc.fillStyle='#786253';pc.fillRect(0,151,240,29);pc.fillStyle='#b68b64';for(let i=0;i<30;i++)pc.fillRect(i*11,157+i%3*6,7,2)
    for(const platform of CRT_PLATFORMS){const {x,top,width}=platform;pc.fillStyle='#212d35';pc.fillRect(x,top+3,width,8);pc.fillStyle='#b5ca8a';pc.fillRect(x,top,width,4);pc.fillStyle='#7b9e69';pc.fillRect(x,top+4,width,2)}
    const {x:playerX,bodyY:playerY}=crtRunnerPose(t);pc.fillStyle='#f2d89e';pc.fillRect(playerX+2,playerY-8,7,7);pc.fillStyle='#bd665a';pc.fillRect(playerX,playerY,11,9);pc.fillStyle='#e7dbb8';pc.fillRect(playerX,playerY+9,4,4);pc.fillRect(playerX+7,playerY+9,4,4)
    for(let i=0;i<4;i++){pc.fillStyle='#f4d275';pc.fillRect(139+i*11,91+Math.sin(t*2+i)*2,4,5)}
    pc.fillStyle='#fff0cd';pc.font='7px monospace';pc.textAlign='left';pc.fillText('GLITCH RUNNER',10,14);pc.textAlign='right';pc.fillText('00840',229,14);pc.textAlign='left';pc.fillText('01  /  FREE PLAY',10,171)
    ctx.imageSmoothingEnabled=false;ctx.drawImage(pixelCanvas,0,0,960,720)
   ctx.fillStyle='#0207112a';for(let y=0;y<720;y+=3)ctx.fillRect(0,y,960,1)
   if(!reduced){ctx.fillStyle='#bfdbeb08';ctx.fillRect(0,(t*43)%920-120,960,100)}
   const glass=ctx.createLinearGradient(0,0,960,720);glass.addColorStop(0,'#e6f3ff0a');glass.addColorStop(.35,'#e6f3ff02');glass.addColorStop(.36,'#ffffff08');glass.addColorStop(.55,'#ffffff00');ctx.fillStyle=glass;ctx.fillRect(0,0,960,720)
   const vignette=ctx.createRadialGradient(480,360,230,480,360,610);vignette.addColorStop(0,'#0000');vignette.addColorStop(1,'#020710b3');ctx.fillStyle=vignette;ctx.fillRect(0,0,960,720)
   ctx.restore();texture.needsUpdate=true
  }
  const enhanced=false;const composer=enhanced?new EffectComposer(renderer,new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:4})):null;const ao=enhanced?new SSAOPass(scene,camera,512,512,12):null;const output=enhanced?new OutputPass():null;const bloom=enhanced?new UnrealBloomPass(new T.Vector2(512,512),.2,.55,1.05):null;if(composer&&ao&&output){composer.addPass(new RenderPass(scene,camera));ao.kernelRadius=9;ao.minDistance=.003;ao.maxDistance=.12;composer.addPass(ao);if(bloom)composer.addPass(bloom);composer.addPass(output)}
  if(ao){const renderAO=ao.render.bind(ao);ao.render=(...args:Parameters<typeof ao.render>)=>{const hidden:T.Object3D[]=[];scene.traverse(o=>{if(o.userData.studioHaze&&o.visible){hidden.push(o);o.visible=false}});try{renderAO(...args)}finally{hidden.forEach(o=>o.visible=true)}}}
  const resize=()=>{const w=el.clientWidth,h=el.clientHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.fov=w<720?46:34;camera.updateProjectionMatrix();composer?.setSize(w,h);ao?.setSize(Math.floor(w*.7),Math.floor(h*.7))}
  const observer=new ResizeObserver(resize);observer.observe(el);resize()
  const io=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible&&!raf&&alive)raf=requestAnimationFrame(frame)},{rootMargin:'0px'});io.observe(el)
  const pointer=(e:PointerEvent)=>{const r=el.getBoundingClientRect();mx=(e.clientX-r.left)/r.width-.5;my=(e.clientY-r.top)/r.height-.5}
  const leave=()=>{mx=my=0}
  const wake=()=>{if(!document.hidden&&visible&&!raf&&alive)raf=requestAnimationFrame(frame)}
  const scrollScene=()=>{const root=el.closest('.hero');if(!root)return;const r=root.getBoundingClientRect();const v=T.MathUtils.clamp((-r.top/r.height-.05)/1.05,0,1);el.style.opacity=String(1-v*v*v*(v*(v*6-15)+10))};window.addEventListener('scroll',scrollScene,{passive:true});scrollScene()
  el.addEventListener('pointermove',pointer);el.addEventListener('pointerleave',leave);document.addEventListener('visibilitychange',wake)
  function frame(now:number){
   raf=0;if(!alive||!visible||document.hidden)return
   if(now-lastRender<1000/60-1){raf=requestAnimationFrame(frame);return}lastRender=now
   const delta=Math.min((now-previousFrame)/1000,.05);previousFrame=now;const elapsed=(now-start)/1000,skipNow=skipRef.current||!anim,raw=skipNow?1:Math.max(0,Math.min(1,elapsed/1.35)),ease=raw*raw*(3-2*raw)
   const mobile=el.clientWidth<720
   camera.position.lerpVectors(mobile?new T.Vector3(6.6,5.25,15.45):new T.Vector3(7.7,5.45,15.25),mobile?new T.Vector3(6.4,5.1,15.1):new T.Vector3(7.5,5.3,14.8),ease)
   if(raw===1&&!reduced){px+=(mx-px)*(1-Math.exp(-delta*4));py+=(my-py)*(1-Math.exp(-delta*4));camera.position.x+=px*.5;camera.position.y-=py*.25}
   camera.lookAt(mobile?new T.Vector3(2.6,1.1,.3):new T.Vector3(.1,1.8,0))
   if(now-lastDraw>(quality==='full'?60:130)){draw(reduced?0:elapsed);lastDraw=now}
   updateSignal(elapsed);if(composer)composer.render();else renderer.render(scene,camera)
   if(!notified){notified=true;ready.current()}
   if(!document.hidden)raf=requestAnimationFrame(frame);else raf=window.setTimeout(()=>frame(performance.now()),250)
  }
  raf=requestAnimationFrame(frame)
  return()=>{alive=false;window.removeEventListener('scroll',scrollScene);cancelAnimationFrame(raf);clearTimeout(raf);observer.disconnect();io.disconnect();el.removeEventListener('pointermove',pointer);el.removeEventListener('pointerleave',leave);document.removeEventListener('visibilitychange',wake);keyInstances.dispose();ao?.dispose();bloom?.dispose();output?.dispose();composer?.dispose();key.shadow.dispose();plasticTex.dispose();contactTexture.dispose();environment.dispose();grainTex.dispose();legendTex.dispose();glowTex.dispose();scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose()}});texture.dispose();labelTex.dispose();readerLabelTexture.dispose();readerFilmTexture.dispose();renderer.dispose();renderer.domElement.remove()}
 },[intro,reduced,quality])
 return <div className="computer-stage" ref={host} aria-label="3D vintage computer with a live display">{failed&&<div className="computer-fallback"><div className="fallback-screen"><span>GLITCH<br/>ARCADE</span><small>SYSTEM READY</small></div><div className="fallback-keyboard"/></div>}</div>
}
