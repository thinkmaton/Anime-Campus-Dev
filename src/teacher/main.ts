import { selector, type Mode } from './selector'
import type { Library } from './game'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import '../atelier/studio.css'
import './studio.css'
import { lighting } from '../atelier/light'
import { looks, tailor, type Look } from './model'

const get = (id: string) => document.getElementById(id)!
const $canvas = get('portrait') as HTMLCanvasElement
const params = new URLSearchParams(location.search)
const clean = params.has('clean')
get('lettering').hidden = clean
get('studio').classList.toggle('clean', clean)
const renderer = new T.WebGLRenderer({
  canvas: $canvas,
  antialias: true,
  alpha: true,
  preserveDrawingBuffer: true,
})
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(22, 1, 0.01, 50)
const sun = new T.DirectionalLight(0xfff1df, 1.58)
sun.position.set(-2, 4, 3)
const rim = new T.DirectionalLight(0xffe8cb, 1.56)
rim.position.set(2, 2, -4)
scene.add(sun, rim, new T.HemisphereLight(0xfff9ff, 0xffedeb, 2.19))
const floor = document.createElement('canvas')
floor.width = floor.height = 256
const g = floor.getContext('2d')!
const shade = g.createRadialGradient(128, 128, 0, 128, 128, 128)
shade.addColorStop(0, '#25456875')
shade.addColorStop(0.3, '#395f8052')
shade.addColorStop(1, '#416f8f00')
g.fillStyle = shade
g.fillRect(0, 0, 256, 256)
const rug = new T.Mesh(
  new T.PlaneGeometry(1, 1),
  new T.MeshBasicMaterial({ map: new T.CanvasTexture(floor), transparent: true, depthWrite: false })
)
rug.rotation.x = -Math.PI * 0.5
rug.scale.set(0.92, 0.57, 1)
scene.add(rug)
for (const d of [-1, 1]) {
  const pad = rug.clone()
  pad.rotation.set(-Math.PI / 2, d * 0.13, 0, 'YXZ')
  pad.position.set(0.081 * d, 0.0003, d > 0 ? 0.073 : -0.005)
  pad.scale.set(0.158, 0.341, 1)
  scene.add(pad)
}
const orbit = new OrbitControls(camera, $canvas)
orbit.minDistance = 0.424
orbit.maxDistance = 10.6
orbit.minPolarAngle = 0.76
orbit.maxPolarAngle = 2.35
orbit.autoRotateSpeed = 2.9
orbit.enableDamping = false
const fit = {
  full: [0.83, 1.94],
  half: [1.29, 0.81],
  face: [1.486, 0.37],
}
type Shot = keyof typeof fit
const labels = { blouse: '夏日合照', jacket: '课间手记', red: '学堂门前' }
let shot: Shot = 'half',
  angle = 0,
  model: T.Group,
  look: Look
const choices = document.querySelectorAll<HTMLButtonElement>('[data-look]')
const angles = document.querySelectorAll<HTMLButtonElement>('[data-angle]')
const sizes = document.querySelectorAll<HTMLButtonElement>('[data-pose]')
function refresh() {
  for (const b of angles)
    b.setAttribute(
      'aria-pressed',
      String(!orbit.autoRotate && Math.cos(angle - T.MathUtils.degToRad(+b.dataset.angle!)) > 0.9997)
    )
  for (const b of sizes) b.setAttribute('aria-pressed', String(b.dataset.pose === shot))
  for (const b of choices) b.setAttribute('aria-pressed', String(b.dataset.look === look))
  get('spin').setAttribute('aria-pressed', String(orbit.autoRotate))
}
const controls = selector(quality)
let library: Library | undefined
let selection = 0
let mode: Mode = 'original'
function updateTier(force = false) {
  if (mode === 'original' || !library) return
  const game = library
  // Convert the narrow portrait camera to the same projected subject size
  // at the 61-degree vertical FOV used by the campus.
  const d =
    (camera.position.distanceTo(orbit.target) * Math.tan(T.MathUtils.degToRad(camera.fov / 2))) /
    Math.tan(T.MathUtils.degToRad(30.5))
  const changed = mode === 'auto' ? game.update(look, d) : game.change(look, Number(mode))
  if (!changed && !force) return
  if (changed) renderer.shadowMap.needsUpdate = true
  const output = get('polycount')
  const label = 'LOD' + game.level + ' · ' + game.triangles.toLocaleString('en-US') + ' 个三角面'
  if (output.textContent !== label) output.textContent = label
}
function draw() {
  updateTier()
  angle = -orbit.getAzimuthalAngle()
  renderer.render(scene, camera)
}
orbit.addEventListener('change', draw)
orbit.addEventListener('end', refresh)
function frame(s: Shot, degrees?: number) {
  shot = s
  const wide = innerWidth > 960 && innerHeight > 620 && !clean
  const phone = innerWidth <= 620 && innerHeight > innerWidth && !clean
  if (wide) camera.setViewOffset(innerWidth, innerHeight, -0.053 * innerWidth, 0, innerWidth, innerHeight)
  else camera.clearViewOffset()
  const [cy, h] = s === 'half' && look === 'jacket' ? [1.262, 0.898] : fit[s]
  const expand = phone ? 1.46 : 1
  const width = s === 'full' ? (look === 'red' ? 1.93 : 0.85) : s === 'half' ? 0.711 : 0.383
  const size = Math.max(h * expand, width / (camera.aspect * (wide ? 0.62 : 1)))
  const distance = size / (2 * Math.tan(T.MathUtils.degToRad(camera.fov * 0.5)))
  const el = s === 'full' ? 0.045 : 0.023
  if (degrees !== undefined) angle = T.MathUtils.degToRad(degrees)
  orbit.target.set(0, cy - (phone ? 0.017 * size : 0), 0)
  camera.position.set(-Math.sin(angle) * Math.cos(el), Math.sin(el), Math.cos(angle) * Math.cos(el))
  camera.position.multiplyScalar(distance).add(orbit.target)
  orbit.update()
  refresh()
  draw()
}
function spin(on: boolean) {
  orbit.autoRotate = on
  refresh()
  let previous = performance.now()
  renderer.setAnimationLoop(
    on
      ? (t) => {
          orbit.update(Math.max(0, Math.min(0.05, (t - previous) * 0.001)))
          previous = t
        }
      : null
  )
}
orbit.addEventListener('start', () => spin(false))
function release() {
  if (!model) return
  if (model === library?.model) {
    model.removeFromParent()
    return
  }
  const used = new Set<T.BufferGeometry | T.Material | T.Texture>()
  model.traverse((m) => {
    if (!(m instanceof T.Mesh)) return
    used.add(m.geometry)
    used.add(m.material)
    if (m.material.map) used.add(m.material.map)
  })
  model.removeFromParent()
  used.forEach((resource) => resource.dispose())
}
function illuminate(model: T.Group) {
  if (params.has('export')) return
  lighting(model, renderer, sun, scene)
  model.traverse((m) => {
    if (m instanceof T.Mesh && m.material.transparent) m.castShadow = false
  })
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
}
function show() {
  release()
  if (mode === 'original') {
    model = tailor(look)
    illuminate(model)
  } else model = library!.model
  scene.add(model)
  renderer.shadowMap.needsUpdate = true
  get('title').textContent = labels[look]
  controls.refresh(mode)
  if (mode !== 'original') {
    updateTier(true)
    return
  }
  let triangles = 0
  model.traverse((o) => {
    if (o instanceof T.Mesh) triangles += o.geometry.index!.count / 3
  })
  get('polycount').textContent = triangles.toLocaleString('en-US') + ' 个三角面'
}
async function quality(next: Mode) {
  const current = ++selection
  const status = get('status')
  if (next !== 'original' && !library) {
    status.hidden = false
    status.textContent = '正在加载游戏版…'
    try {
      const result = await controls.library()
      if (current !== selection) return
      library = result
      illuminate(library.model)
      library.shareFace()
    } catch {
      if (current !== selection) return
      status.textContent = '游戏版未能载入，点击「游戏版」重试。'
      if (!model) {
        mode = 'original'
        show()
        resize()
      }
      return
    }
  }
  status.hidden = true
  if (mode === next && model) return
  mode = next
  show()
  draw()
}
function select(id: Look) {
  if (look === id) return
  look = id
  show()
  frame(shot)
}
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.setSize(innerWidth, innerHeight, false)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  frame(shot)
}
async function setup() {
  const request = params.get('quality')
  orbit.maxDistance = 88
  camera.far = 160
  const preset = params.get('look') as Look
  const view = params.get('view') as Shot
  if (view && Object.hasOwn(fit, view)) shot = view
  else if (preset === 'red') shot = 'full'
  const degrees = Number(params.get('angle'))
  angle = T.MathUtils.degToRad(Number.isFinite(degrees) ? degrees : 0)
  look = looks.includes(preset) ? preset : 'blouse'
  await quality(request && ['auto', '0', '1', '2', '3'].includes(request) ? (request as Mode) : 'original')
  resize()
  window.addEventListener('resize', resize)
  for (const b of choices)
    b.onclick = () => {
      const next = b.dataset.look as Look
      if (shot === 'half' && next === 'red') shot = 'full'
      select(next)
    }
  for (const b of sizes) b.onclick = () => frame(b.dataset.pose as Shot)
  for (const b of angles)
    b.onclick = () => {
      spin(false)
      frame(shot, +b.dataset.angle!)
    }
  get('spin').onclick = () => spin(!orbit.autoRotate)
  get('backdrop').onclick = () =>
    get('backdrop').setAttribute('aria-pressed', String(get('studio').classList.toggle('paper')))
  Object.assign(window, {
    atelier: {
      get model() {
        return model
      },
      frame,
      quality,
      get mode() {
        return mode
      },
      get level() {
        return mode === 'original' ? -1 : library!.level
      },
      draw,
      select,
      renderer,
      camera,
      scene,
    },
  })
}
setup().catch((e) => {
  get('status').textContent = '人物载入失败，请检查模型文件后刷新。'
  console.error(e)
})
