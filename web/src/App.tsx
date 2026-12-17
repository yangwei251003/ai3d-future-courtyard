import { Component, type ReactNode, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { Html, OrbitControls, useAnimations, useGLTF } from '@react-three/drei'
import { SkeletonUtils } from 'three/examples/jsm/Addons.js'
import * as THREE from 'three'

const clips = ['Idle_loop', 'Walk_loop', 'Run_loop', 'Jump'] as const
type ClipName = (typeof clips)[number]
type ThemeName = 'cyan' | 'orange'

function cloneAndTheme(source: THREE.Object3D, theme: ThemeName) {
  const clone = SkeletonUtils.clone(source)
  const accent = theme === 'cyan' ? new THREE.Color('#12d6c5') : new THREE.Color('#ff9a3d')
  const emission = theme === 'cyan' ? new THREE.Color('#ff3ea5') : new THREE.Color('#55ddff')
  clone.traverse((node) => {
    node.visible = !/-(colonly|navmesh)$/i.test(node.name)
    if (node instanceof THREE.Mesh) {
      const list = Array.isArray(node.material) ? node.material : [node.material]
      const cloned = list.map((material) => {
        const next = material.clone()
        if (next.name === 'MAT_Accent') next.color.copy(accent)
        if (next.name === 'MAT_Emission') {
          next.color.copy(emission)
          if ('emissive' in next) (next as THREE.MeshStandardMaterial).emissive.copy(emission)
        }
        return next
      })
      node.material = Array.isArray(node.material) ? cloned : cloned[0]
      node.castShadow = true
      node.receiveShadow = true
    }
  })
  return clone
}

function EnvironmentModel({ theme }: { theme: ThemeName }) {
  const gltf = useGLTF(`${import.meta.env.BASE_URL}future_courtyard_environment.glb`)
  const scene = useMemo(() => cloneAndTheme(gltf.scene, theme), [gltf.scene, theme])
  return <primitive object={scene} />
}

function CharacterModel({ clip, theme, reducedMotion }: { clip: ClipName; theme: ThemeName; reducedMotion: boolean }) {
  const group = useRef<THREE.Group>(null)
  const gltf = useGLTF(`${import.meta.env.BASE_URL}future_courtyard_character.glb`)
  const scene = useMemo(() => cloneAndTheme(gltf.scene, theme), [gltf.scene, theme])
  const { actions } = useAnimations(gltf.animations, group)

  useEffect(() => {
    Object.values(actions).forEach((action) => action?.stop())
    const active = actions[clip]
    if (!active || reducedMotion) return
    active.reset().fadeIn(0.15).play()
    active.setLoop(clip === 'Jump' ? THREE.LoopOnce : THREE.LoopRepeat, clip === 'Jump' ? 1 : Infinity)
    active.clampWhenFinished = clip === 'Jump'
    return () => { active.fadeOut(0.15) }
  }, [actions, clip, reducedMotion])

  return <group ref={group} position={[0, 0, 4]}><primitive object={scene} /></group>
}

function Loading() {
  return <Html center><div className="loading">载入规范 GLB…</div></Html>
}

function Scene({ clip, theme, night, reducedMotion, mobile }: { clip: ClipName; theme: ThemeName; night: boolean; reducedMotion: boolean; mobile: boolean }) {
  return (
    <>
      <color attach="background" args={[night ? '#050812' : '#18202a']} />
      <ambientLight intensity={night ? 0.25 : 0.75} />
      <directionalLight castShadow={!mobile} position={[7, 12, 8]} intensity={night ? 0.45 : 2.2} color={night ? '#7fa8ff' : '#fff2d4'} />
      <pointLight position={[0, 4, 0]} intensity={night ? 28 : 4} color={theme === 'cyan' ? '#ff3ea5' : '#55ddff'} distance={20} />
      <Suspense fallback={<Loading />}>
        <EnvironmentModel theme={theme} />
        <CharacterModel clip={clip} theme={theme} reducedMotion={reducedMotion} />
      </Suspense>
      <OrbitControls makeDefault target={[0, 1.2, 0]} minDistance={7} maxDistance={38} maxPolarAngle={Math.PI / 2.05} />
    </>
  )
}

class ModelBoundary extends Component<{ children: ReactNode; onFailure: () => void }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.onFailure() }
  render() { return this.state.failed ? null : this.props.children }
}

import godot from './godot.png'
import browser from './web.png'

function Comparison() {
  const [split, move] = useState(50)
  return <section className="compare" id="compare" aria-label="同机位对照">
    <p className="eyebrow">1280 × 720　/　垂直视角 42°</p>
    <h2>同一座庭院，两套渲染器</h2>
    <p>拖动分界线，先看喷泉和围墙是否对齐，再比较阴影与材质。两张图均为固定白昼视图。</p>
    <div className="plates">
      <img src={browser} alt="浏览器中的庭院" />
      <img src={godot} alt="Godot 中的庭院" style={{clipPath:`inset(0 ${100-split}% 0 0)`}} />
      <i style={{left:split+'%'}} />
      <input type="range" aria-label="左侧 Godot 占比" value={split} onChange={e=>move(+e.target.value)} />
    </div>
    <div className="modes">
      <button onClick={()=>move(100)}>只看 Godot</button>
      <button onClick={()=>move(50)}>居中</button>
      <button onClick={()=>move(0)}>只看浏览器</button>
    </div>
    <p>左 Godot {split}%　·　右 Web {100-split}%</p>
    <details><summary>核对相机与差异</summary>机位 (15, 12, 17)，目标 (0, 1.2, 0)。两端共用环境和角色 GLB。Godot 沿用场景照明，网页采用青色配色和独立灯光，地板与亮度有可见差异。此处仅对照构图，无法证明材质逐像素相同。</details>
  </section>
}

export function App() {
  const [compare, toggle] = useState(location.hash === '#compare')
  const forceFallback = new URLSearchParams(location.search).get('forceFallback') === '1'
  const [failed, setFailed] = useState(false)
  const isStatic = forceFallback || failed
  const [clip, setClip] = useState<ClipName>('Idle_loop')
  const [theme, setTheme] = useState<ThemeName>('cyan')
  const [night, setNight] = useState(false)
  const mobile = matchMedia('(max-width: 640px)').matches
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches

  return (
    <main>
      <header className="hero">
        <div>
          <p className="eyebrow">CODEX → BLENDER → GLB → GODOT / WEB</p>
          <h1>低多边形未来庭院</h1><a href="./">进入星潮庭院</a>
          <p className="subtitle">同一份规范资产，两个实时运行端。</p>
        </div>
        <button className="swap" onClick={()=>{
          history.replaceState(null,'',location.pathname+location.search+(compare?'':'#compare'))
          toggle(!compare)
        }}>{compare ? '返回查看器' : '同机位对照'}</button>
        <div className="status" role="status">{compare ? '双端静帧' : <><span />{isStatic ? '静态预览' : '实时三维模式'}</>}</div>
      </header>
      {compare ? <Comparison /> : <section className="viewer" aria-label="三维庭院查看器">
        {isStatic ? (
          <img className="fallback" src={`${import.meta.env.BASE_URL}future_courtyard_poster.png`} alt="未来庭院静态预览" />
        ) : (
          <ModelBoundary onFailure={() => setFailed(true)}>
          <Canvas shadows={!mobile} dpr={mobile ? 1 : [1, 1.5]} camera={{ position: [15, 12, 17], fov: 42 }} gl={{ antialias: !mobile, powerPreference: 'high-performance' }}>
            <Scene clip={clip} theme={theme} night={night} reducedMotion={reducedMotion} mobile={mobile} />
          </Canvas>
          </ModelBoundary>
        )}
        {!isStatic && <div className="controls" aria-label="查看器控制">
          <div className="control-group">
            <span>动画</span>
            <div className="button-row">
              {clips.map((name) => <button key={name} className={clip === name ? 'active' : ''} onClick={() => setClip(name)}>{name.replace('_loop', '')}</button>)}
            </div>
          </div>
          <div className="control-group compact">
            <button onClick={() => setTheme(theme === 'cyan' ? 'orange' : 'cyan')}>配色：{theme === 'cyan' ? '青色' : '橙色'}</button>
            <button onClick={() => setNight(!night)}>{night ? '切换白昼' : '切换夜景'}</button>
          </div>
        </div>}
      </section>}
      <footer>
        <span>{compare ? '拖动或使用方向键移动分界线' : isStatic ? (failed ? '三维资源加载失败，已显示静态海报。请刷新重试。' : '静态海报不支持动画、配色或旋转。') : '鼠标拖动旋转 · 滚轮缩放'}</span>
        <span>资产预算：≤3 MiB · ≤25k 三角面</span>
      </footer>
    </main>
  )
}
