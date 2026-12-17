import './tour.css'
import {world} from './world'
import {walkable} from './walk'

const root=document.getElementById('root')!
const stops=[
  ['长桥',0,2.35,37,0,.222],
  ['日晷',0,1.8,10,0,.52],
  ['金桂阁',-19,1.8,8,-1.07,.24],
  ['绯樱阁',19,1.8,8,1.07,.24],
  ['星核',0,1.8,-5.65,0,1.07],
  ['云端',34,32,51,.58,-.49]
] as const
const classic='./?classic=1'
function fallback(reason:string){
  root.innerHTML=`<section id="poster"><h1>星潮庭院</h1><p>${reason}</p><a href="./">重新进入</a>
    <a href="${classic}#compare">旧版双引擎对照</a></section>`
}

async function visit(){
  root.innerHTML=`<canvas tabindex="0" aria-label="星潮庭院三维漫游，WASD 移动，方向键转向"></canvas>
    <aside id="load" role="status">正在打开星潮庭院</aside>
    <section id="panel" hidden>
    <header><div class="brand"><small>ASTRAL  /  02</small><h1>星潮庭院</h1></div>
      <div class="actions"><button id="night">入夜</button><button id="pause">暂停光影</button>
      <button id="guide">操作指南</button></div></header>
    <div class="prompt"><span role="status" id="hint"></span><button id="tune" hidden></button></div>
    <button id="pad" aria-label="按住摇杆拖动行走"><i></i></button>
    <nav aria-label="快速抵达">${stops.map(([name],i)=>`<button data-stop="${i}">${name}</button>`).join('')}</nav>
    </section>
    <dialog aria-labelledby="about"><h2 id="about">漫游星潮庭院</h2>
    <p>沿长桥到日晷，分别到两座花阁点亮星灯，再到塔下的星核让双环共鸣。</p>
    <p>用 WASD 行走，按住 Shift 加速。拖动画面或用方向键环顾。手机用左下摇杆移动，另一只手转向。</p>
    <p>底部可直达各处。云端可拖动环绕，滚轮或上下键调距离。返回长桥重置视角。按 E 触发附近机关，按 H 隐藏或恢复界面。</p>
    <a href="${classic}">参观初代庭院 ↗</a><form method="dialog"><button>继续游览</button></form></dialog>`
  const get=(s:string)=>root.querySelector<HTMLElement>(s)!
  const canvas=root.querySelector('canvas')!, panel=get('#panel'), hint=get('#hint')
  const dialog=root.querySelector('dialog')!, pad=get('#pad'), tune=get('#tune')
  const scene=await world(canvas,n=>get('#load').textContent='正在装载庭院 · '+n+'%')
  const camera=scene.camera
  camera.rotation.order='YXZ'
  let yaw=0,pitch=0,air=false,radius=69,night=false,dirty=true,live=true
  let frozen=matchMedia('(prefers-reduced-motion: reduce)').matches
  let t=0,previous=0,scale=1,slow=0,alignment=0,joined=false
  let sx=0,sy=0,look=-1,stick=-1,lx=0,ly=0,zone=-1
  const keys=new Set<string>(), lit=new Set<number>()
  const tabs=Array.from(root.querySelectorAll<HTMLButtonElement>('[data-stop]'))
  const clamp=(x:number,a:number,b:number)=>Math.min(b,Math.max(a,x))
  function check(){
    const {x,z}=camera.position
    const next=air?5:Math.hypot(x,z+12)<8?4:Math.hypot(Math.abs(x)-22,z-6)<6.8?
      (x<0?2:3):Math.hypot(x,z-6)<8?1:z>14?0:-1
    if(zone===next)return
    zone=next
    tabs.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===zone)))
    pad.hidden=air
    tune.hidden=true
    hint.textContent=air?'环绕俯瞰 · 拖动转向':zone===0?'沿桥前行 · 拖动画面环顾':
      joined?'双星共鸣 · 试试入夜后的庭院':`双阁星灯  ${lit.size} / 2  ·  ${lit.size===2?'前往星核':lit.has(2)?'前往绯樱阁':lit.has(3)?'前往金桂阁':'探访两座花阁'}`
    if((zone===2||zone===3)&&!lit.has(zone)){
      tune.hidden=false
      tune.textContent='点亮'+stops[zone][0]+' · E'
    }else if(zone===4&&lit.size===2){
      tune.hidden=false
      tune.textContent=joined?'复位星环 · E':'唤醒星环 · E'
    }
  }
  function jump(i:number){
    const [,x,y,z,a,b]=stops[i]
    camera.position.set(x,y,z)
    air=i===5
    yaw=a;pitch=b;radius=69;dirty=true
    clear()
    check()
  }
  tabs.forEach((el,i)=>el.onclick=()=>jump(i))
  tune.onclick=()=>{
    if(zone===4)joined=!joined
    else if(zone===2||zone===3){
      lit.add(zone)
      scene.lantern(zone===2?-22:22)
    }
    zone=-2;dirty=true;check()
  }
  get('#night').onclick=()=>{
    night=!night;scene.light(night);dirty=true
    get('#night').textContent=night?'白昼':'入夜'
  }
  const pause=get('#pause')
  const label=()=>pause.textContent=frozen?'恢复光影':'暂停光影'
  pause.onclick=()=>{frozen=!frozen;label();dirty=true}
  label()
  function clear(){
    keys.clear();look=stick=-1;sx=sy=0
    get('#pad i').style.transform=''
  }
  get('#guide').onclick=()=>{clear();dialog.showModal()}
  addEventListener('blur',clear)
  addEventListener('keydown',e=>{
    if(dialog.open||e.altKey||e.metaKey||e.ctrlKey)return
    const k=e.key.toLowerCase()
    if(k==='e'&&!e.repeat&&!tune.hidden)tune.click()
    if(k==='h'&&!e.repeat)panel.hidden=!panel.hidden
    if(k.startsWith('arrow'))e.preventDefault()
    keys.add(k)
  })
  addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()))
  canvas.onpointerdown=e=>{
    if(look!==-1)return
    look=e.pointerId;lx=e.clientX;ly=e.clientY
    canvas.setPointerCapture(look)
  }
  canvas.onpointermove=e=>{
    if(e.pointerId!==look)return
    yaw-=(e.clientX-lx)*.005
    pitch-=(e.clientY-ly)*.005
    lx=e.clientX;ly=e.clientY;dirty=true
  }
  canvas.onlostpointercapture=e=>{if(look===e.pointerId)look=-1}
  canvas.onwheel=e=>{if(air){radius=clamp(radius+e.deltaY*.04,35,98);dirty=true}}
  function axis(e:PointerEvent){
    if(e.pointerId!==stick)return
    const rect=pad.getBoundingClientRect()
    const x=e.clientX-rect.left-rect.width/2,y=e.clientY-rect.top-rect.height/2
    const l=Math.max(32,Math.hypot(x,y))
    sx=x/l;sy=y/l
    get('#pad i').style.transform=`translate(${sx*30}px,${sy*30}px)`
  }
  pad.onpointerdown=e=>{stick=e.pointerId;pad.setPointerCapture(stick);axis(e)}
  pad.onpointermove=axis
  pad.onlostpointercapture=e=>{if(stick===e.pointerId){sx=sy=0;stick=-1;get('#pad i').style.transform=''}}
  const held=(k:string)=>Number(keys.has(k))
  function frame(now:number){
    if(!live)return
    requestAnimationFrame(frame)
    const elapsed=now-previous
    previous=now
    if(frozen&&!dirty&&!keys.size&&!sx&&!sy)return
    if(!frozen&&elapsed>72&&++slow===9){scale=.72;scene.size(scale)}
    const dt=Math.min(.09,elapsed/1000)
    if(!frozen)t+=dt
    yaw+=(held('arrowleft')-held('arrowright'))*dt*1.64
    const dy=held('arrowup')-held('arrowdown')
    if(air){
      radius=clamp(radius-dy*dt*22,35,98)
      pitch=clamp(pitch,-1.39,-.08)
      camera.position.set(Math.sin(yaw)*radius*Math.cos(pitch),8-radius*Math.sin(pitch),
        Math.cos(yaw)*radius*Math.cos(pitch))
    }else{
      pitch=clamp(pitch+dy*dt*1.1,-1.42,1.51)
      const u=held('d')-held('a')+sx,v=held('s')-held('w')+sy
      if(u||v){
        const step=dt*(keys.has('shift')?9:4.6)/Math.max(1,Math.hypot(u,v))
        const p=camera.position
        const dx=step*(Math.cos(yaw)*u+Math.sin(yaw)*v)
        const dz=step*(Math.cos(yaw)*v-Math.sin(yaw)*u)
        if(walkable(p.x+dx,p.z))p.x+=dx
        if(walkable(p.x,p.z+dz))p.z+=dz
        p.y=1.8+.55*clamp((p.z-27)/10,0,1)
      }
    }
    camera.rotation.set(pitch,yaw,0,'YXZ')
    check()
    const target=Number(joined)
    alignment=frozen?target:alignment+clamp(target-alignment,-dt*.44,dt*.44)
    canvas.dataset.eye=camera.position.toArray().map(v=>v.toFixed(2)).join(',')
    scene.draw(t,alignment)
    dirty=false
  }
  addEventListener('resize',()=>{scene.size(scale);dirty=true})
  canvas.addEventListener('webglcontextlost',()=>{live=false;fallback('图形上下文中断，已切到实景预览。')})
  scene.size();scene.light(false);jump(0)
  frame(performance.now())
  get('#load').remove()
  panel.hidden=false
}

if(location.search.includes('still=1')) fallback('静态实景预览')
else visit().catch(error=>{console.warn(error);fallback('场景未能加载，已切到实景预览。')})
