import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'

// Work in linear color space for both the sky and its mirrored image.
function skyDome() {
  const material = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false,
    uniforms: { dusk: { value: 0 } },
    vertexShader: `varying vec3 v;
      void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 v; uniform float dusk;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec3 d=normalize(v);
        float h=max(0.,d.y);
        vec3 horizon=mix(vec3(1.14,.66,.4),vec3(.052,.052,.142),dusk);
        vec3 high=mix(vec3(.028,.265,.62),vec3(.004,.009,.048),dusk);
        vec3 c=mix(horizon, high,1.-exp(-4.5*h));
        vec2 u=d.xz/(h+.06)*vec2(1.8,5.);
        float clouds=noise(u)*.54+noise(u*2.6)*.26+noise(u*6.)*.14+noise(u*14.)*.06;
        c+=vec3(.41,.29,.22)*smoothstep(.43,.81,clouds)*smoothstep(.02,.22,h)*(1.-dusk*.91);
        float r=distance(d,normalize(vec3(-.445,.414,-1.)));
        c+=vec3(1.,.65,.37)*(pow(max(0.,1.-r),6.)*.8+.84*(1.-smoothstep(.061,.064,r)))*(1.-dusk*.67);
        vec2 st=(d.xz/(.39+h))*220.;
        c+=smoothstep(.994,1.,hash(floor(st)))*(1.-smoothstep(.02,.29,length(fract(st)-.5)))*dusk;
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  })
  return new T.Mesh(new T.SphereGeometry(311,48,24),material)
}

function basin(size:number) {
  const water = new Reflector(new T.PlaneGeometry(600,600),{
    textureWidth:size,textureHeight:size,multisample:0,clipBias:.001
  })
  water.position.y=-.5
  water.rotation.x=-Math.PI/2
  const m=water.material as T.ShaderMaterial
  m.uniforms.tide={value:0}
  m.uniforms.dusk={value:0}
  m.vertexShader='varying vec2 basin;\n'+m.vertexShader.replace('vUv =','basin=position.xy; vUv =')
  m.fragmentShader='varying vec2 basin; uniform float tide, dusk;\n'+m.fragmentShader
    .replace('vec4 base = texture2DProj( tDiffuse, vUv );',`
      float wave=sin(basin.x*2.+tide+sin(basin.y*3.))*sin(8.*basin.y+tide)
        +.56*sin(19.*basin.y+3.*sin(basin.x*1.2-tide)+tide);
      vec2 uv=vUv.xy/vUv.w+vec2(.0015,.004)*wave;
      vec4 base=texture2D(tDiffuse,uv);`)
    .replace('blendOverlay( base.rgb, color )',`mix(base.rgb*vec3(.54,.71,.72)
      +mix(vec3(.007,.16,.16),vec3(.002,.019,.045),dusk)*(1.+wave*.18),mix(vec3(1.14,.66,.4),vec3(.052,.052,.142),dusk),smoothstep(83.,149.,length(basin)))`)
  return water
}

export async function world(canvas: HTMLCanvasElement,progress:(n:number)=>void) {
  const phone=innerWidth<720
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.shadowMap.autoUpdate=false
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(58,1,.07,360)
  const sky=skyDome(), water=basin(phone?448:896)
  const haze=new T.FogExp2(0xffdec9,.009)
  scene.fog=haze
  const sun=new T.DirectionalLight(0xffe3ad,2.53)
  sun.position.set(-36,54,24)
  sun.castShadow=true
  sun.shadow.mapSize.setScalar(phone?1024:2048)
  Object.assign(sun.shadow.camera,{left:-48,right:48,bottom:-44,top:44,near:1,far:145})
  sun.shadow.normalBias=.057
  sun.shadow.bias=-.00026
  const fill=new T.HemisphereLight(0xd3ebff,0xffd5c2,1.21)
  const core=new T.PointLight(0xffae46,170,26)
  core.position.set(0,19,-12)
  scene.add(sky,water,sun,fill,core)
  const model=await new GLTFLoader().loadAsync(import.meta.env.BASE_URL+'astral.glb',
    e=>{ if(e.total) progress(Math.round(e.loaded/e.total*100)) })
  scene.add(model.scene)
  const finishes=new Map<string,T.MeshStandardMaterial>()
  model.scene.traverse(obj=>{
    if(!(obj instanceof T.Mesh))return
    const m=obj.material.clone() as T.MeshStandardMaterial
    obj.material=m
    finishes.set(m.name,m)
    obj.visible=m.name!=='water'
    m.side=T.DoubleSide
    if(['gold','brass','ink'].includes(m.name))m.metalness=.26
    if(['light','cyan','orbit','axis','star','flame'].includes(m.name)){
      m.emissive.copy(m.color)
      m.emissiveIntensity=m.name==='flame'?1.35:.78
    }else{
      obj.castShadow=true
      obj.receiveShadow=true
    }
  })
  const clock=model.scene.getObjectByName('ENV_orbit')!
  const pointer=model.scene.getObjectByName('ENV_axis')!
  // Soft disc to make the astronomical lamp readable against the sky.
  const disc=document.createElement('canvas')
  disc.width=disc.height=128
  const ctx=disc.getContext('2d')!, grad=ctx.createRadialGradient(64,64,0,64,64,64)
  grad.addColorStop(0,'#ffec9d')
  grad.addColorStop(.37,'#ffb53b71')
  grad.addColorStop(1,'#ff932100')
  ctx.fillStyle=grad
  ctx.fillRect(0,0,128,128)
  const halo=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(disc),
    depthWrite:false,blending:T.AdditiveBlending}))
  halo.position.copy(core.position)
  halo.scale.setScalar(13)
  scene.add(halo)
  const points=new Float32Array(420*3)
  for(let i=0;i<points.length;i+=3){
    points[i]=Math.sin(i*7.66)*32
    points[i+1]=.5+Math.pow(Math.cos(i*11.85),4)*14
    points[i+2]=Math.cos(i*17.61)*32
  }
  const dust=new T.Points(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(points,3)),
    new T.PointsMaterial({color:0xfff1ab,size:.115,map:halo.material.map,transparent:true,depthWrite:false}))
  scene.add(dust)
  function light(night:boolean) {
    const n=Number(night)
    sky.material.uniforms.dusk.value=n
    ;(water.material as T.ShaderMaterial).uniforms.dusk.value=n
    haze.color.set(night?0x293060:0xffdec9)
    sun.color.set(night?0x82aaff:0xffe3ad)
    sun.intensity=night?1.28:2.53
    fill.intensity=night?.8:1.21
    fill.color.set(night?0x80adff:0xd3ebff)
    fill.groundColor.set(night?0x9262ab:0xffd5c2)
    core.intensity=night?730:170
    for(const [key,m] of finishes) {
      if(['gold','brass','jade'].includes(key)) m.emissive.copy(m.color).multiplyScalar(night?.39:.055)
    }
  }
  function size(scale=1){
    const w=innerWidth,h=innerHeight
    camera.aspect=w/h
    camera.fov=Math.min(91,Math.max(58,2*Math.atan(.46/camera.aspect)*180/Math.PI))
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio,phone?1.45:1.6,Math.sqrt(2400000/(w*h)))*scale)
    renderer.setSize(w,h,false)
  }
  const signals:T.Line[]=[]
  const eastWest=[-22,22]
  for(const x of eastWest){
    const curve=new T.QuadraticBezierCurve3(new T.Vector3(x,12,6),
      new T.Vector3(.62*x,22,3),core.position)
    const ribbon=new T.Line(new T.BufferGeometry().setFromPoints(curve.getPoints(96)),
      new T.LineBasicMaterial({color:0xffefad,transparent:true,opacity:.85}))
    signals.push(ribbon)
    scene.add(ribbon)
  }
  let first=true
  function draw(t:number,alignment:number) {
    for (const signal of signals) signal.geometry.setDrawRange(0,Math.floor(alignment*97))
    clock.rotation.y=t*.045+alignment*Math.PI*.8
    pointer.rotation.y=-t*.027-alignment*Math.PI*.62
    halo.scale.setScalar(9+alignment*6)
    dust.position.y=Math.sin(t*.65)*.36
    dust.rotation.y=t*.011
    ;(water.material as T.ShaderMaterial).uniforms.tide.value=t
    sky.position.copy(camera.position)
    if(first){
      renderer.shadowMap.needsUpdate=true
      water.visible=false
      renderer.render(scene,camera)
      water.visible=true
      first=false
    }
    renderer.render(scene,camera)
  }
  function lantern(x:number){
    const lamp=new T.PointLight(0xffb452,72,11)
    lamp.position.set(x,3,6)
    const beacon=halo.clone()
    beacon.position.set(x,4.8,6)
    beacon.scale.setScalar(5)
    const glow=halo.clone()
    glow.position.set(x,11,6)
    glow.scale.setScalar(7)
    scene.add(lamp,beacon,glow)
  }
  return {camera,light,draw,size,lantern}
}
