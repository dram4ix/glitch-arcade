import * as T from 'three'

// Procedural studio haze. All layers share the scene's existing animation clock.
export function signalBackdrop(scene:T.Scene,reduced:boolean,quality='full',renderer?:T.WebGLRenderer,densityScale=1){
 const fragment=`
 varying vec2 hazeUv;varying float hazeWorldY;uniform float time;uniform float foreground;uniform float clearance;uniform float densityScale;uniform vec2 resolution;
 float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*0.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
 float fbm(vec2 p){float v=0.0,a=0.5;mat2 rot=mat2(0.8,-0.6,0.6,0.8);for(int i=0;i<OCTAVES;i++){v+=a*noise(p);p=rot*p*2.03+vec2(17.1,9.2);a*=0.5;}return v;}
 void main(){
 vec2 uv=foreground>0.5?hazeUv:gl_FragCoord.xy/resolution;
 float t=time*0.035;
 vec2 p=uv*mix(vec2(5.5,5.0),vec2(3.0,10.0),foreground);
 vec2 warp=vec2(fbm(p*0.75+vec2(t,-t*0.3)),fbm(p*0.7+vec2(-t*0.4,t*0.35)+4.1));
 float cloud=fbm(p+warp*1.5+vec2(-t*0.55,t*0.2));
 float detail=fbm(p*2.3+warp+vec2(t*0.4,-t*0.2));
 float folds=smoothstep(0.29,0.75,cloud*0.8+detail*0.2);
 float behind=exp(-dot((uv-vec2(0.61,0.52))*vec2(3.8,5.2),(uv-vec2(0.61,0.52))*vec2(3.8,5.2)));
 float low=exp(-pow((uv.y-0.25)/0.14,2.0));
 float edge=smoothstep(0.0,0.12,uv.x)*(1.0-smoothstep(0.88,1.0,uv.x))*smoothstep(0.0,0.12,uv.y)*(1.0-smoothstep(0.8,1.0,uv.y));
 float density=folds*(behind*0.65+low*0.18)*edge;density*=(1.0-clearance*exp(-pow((uv.y-0.45)/0.38,2.0)))*densityScale;
 vec3 mist=mix(vec3(0.18,0.135,0.20),vec3(0.22,0.215,0.20),uv.y);
 if(foreground>0.5){
 float soft=sin(uv.x*3.14159)*sin(uv.y*3.14159);
 gl_FragColor=vec4(vec3(0.22,0.165,0.25),density*soft*0.32);
 }else{
 vec3 base=vec3(0.0035,0.0033,0.0045);
 gl_FragColor=vec4(mist,density*0.16*smoothstep(0.1,2.0,hazeWorldY));
 }
 #include <colorspace_fragment>
 }`;
 const vertex=`varying vec2 hazeUv;varying float hazeWorldY;void main(){hazeUv=uv;hazeWorldY=(modelMatrix*vec4(position,1.0)).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`
 const resolution=new T.Vector2(1280,720);const uniforms={time:{value:0},foreground:{value:0},clearance:{value:0},densityScale:{value:densityScale},resolution:{value:resolution}}
 const material=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,defines:{OCTAVES:quality==='full'?3:2},transparent:true,depthWrite:false,toneMapped:false})
 const backdrop=new T.Mesh(new T.PlaneGeometry(70,40),material);backdrop.position.set(1.8,3.8,-5);backdrop.userData.studioHaze=true;scene.add(backdrop)
 const foregroundUniforms={time:{value:0},foreground:{value:1},clearance:{value:0},densityScale:{value:densityScale},resolution:{value:resolution}}
 const veilMaterial=new T.ShaderMaterial({uniforms:foregroundUniforms,vertexShader:vertex,fragmentShader:fragment,defines:{OCTAVES:quality==='full'?3:2},transparent:true,depthWrite:false,toneMapped:false})
 // Keep haze in the air; the floor remains a solid matte surface.
 const edgeMist=new T.Mesh(new T.PlaneGeometry(14,1.3),veilMaterial);edgeMist.position.set(2,.38,2.5);edgeMist.userData.studioHaze=true;if(densityScale<=1){scene.add(edgeMist)}else{edgeMist.geometry.dispose();veilMaterial.dispose()}
 let previousTime=0,dispersion=0
 return (t:number,speed=0)=>{const dt=Math.min(.05,Math.max(0,t-previousTime));previousTime=t;const target=reduced?0:Math.min(.55,Math.abs(speed)*.14);dispersion=T.MathUtils.lerp(dispersion,target,1-Math.exp(-dt*(target>dispersion?5:.8)));uniforms.clearance.value=foregroundUniforms.clearance.value=dispersion;renderer?.getDrawingBufferSize(resolution);uniforms.time.value=foregroundUniforms.time.value=reduced?0:t}
}
