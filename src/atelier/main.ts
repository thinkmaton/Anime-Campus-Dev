import * as T from 'three'
import './studio.css'
import { head } from './head'
import { lower } from './lower'
import { gameLower } from './gameLower'
import { gameOutfit } from './gameOutfit'
import { outfit } from './outfit'
import { lighting } from './light'
const get = (id: string) => document.getElementById(id)!
const canvas = get('portrait') as HTMLCanvasElement
const params = new URLSearchParams(location.search)
const studio = get('studio')
const clean = params.has('clean')
if (clean) {
  get('lettering').hidden = true
  studio.classList.add('clean')
}
const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
const scene = new T.Scene()
const model = new T.Group(),
  stand = new T.Group()
model.name = 'Student_Qinglan'
scene.add(stand)
stand.add(model)
const camera = new T.PerspectiveCamera(24, 1, 0.01, 30)
const sun = new T.DirectionalLight(0xfff2e7, 1.61)
sun.position.set(-2, 4, 3)
const rim = new T.DirectionalLight(0xffebb9, 1.8)
rim.position.set(2, 2, -4)
scene.add(sun, rim, new T.HemisphereLight(0xfff8ff, 0xffe8ee, 2.16))
const floor = document.createElement('canvas')
floor.width = floor.height = 256
const pen = floor.getContext('2d')!
const shadow = pen.createRadialGradient(128, 128, 0, 128, 128, 128)
for (const [v, c] of [
  [0, '#25456865'],
  [0.35, '#3257733f'],
  [0.72, '#48799412'],
  [1, '#46759400'],
] as const)
  shadow.addColorStop(v, c)
pen.fillStyle = shadow
pen.fillRect(0, 0, 256, 256)
const rug = new T.Mesh(
  new T.PlaneGeometry(1.24, 0.66),
  new T.MeshBasicMaterial({ map: new T.CanvasTexture(floor), transparent: true, depthWrite: false })
)
rug.rotation.x = -Math.PI / 2
stand.add(rug)
for (const [x, z, yaw] of [
  [-0.079, -0.001, -0.31],
  [0.119, 0.114, 0.093],
]) {
  const footprint = rug.clone()
  footprint.material = rug.material.clone()
  footprint.rotation.set(-Math.PI / 2, yaw, 0, 'YXZ')
  footprint.scale.set(0.21, 0.39, 1)
  footprint.position.set(x, 0.0003, z)
  stand.add(footprint)
}
const portrait = { face: [1.498, 0.408], half: [1.276, 0.93], full: [0.828, 1.94] } as const
type Shot = keyof typeof portrait
let shot: Shot = 'half',
  angle = -0.43,
  elevation = 0.032,
  height = 1,
  center = 1.25,
  spinning = false
const views = document.querySelectorAll<HTMLButtonElement>('[data-pose]')
const angles = document.querySelectorAll<HTMLButtonElement>('[data-angle]')
function refresh() {
  for (const b of views) b.setAttribute('aria-pressed', String(b.dataset.pose === shot))
  for (const b of angles)
    b.setAttribute(
      'aria-pressed',
      String(!spinning && Math.cos(T.MathUtils.degToRad(+b.dataset.angle!) - angle) > 0.9995)
    )
  get('spin').setAttribute('aria-pressed', String(spinning))
}
function draw() {
  const d = height / (2 * Math.tan(T.MathUtils.degToRad(camera.fov / 2)))
  camera.position.set(0, center + Math.sin(elevation) * d, d * Math.cos(elevation))
  camera.lookAt(0, center, 0)
  if (!clean && innerWidth > 960 && innerHeight > 620)
    camera.setViewOffset(innerWidth, innerHeight, -innerWidth * 0.046, 0, innerWidth, innerHeight)
  else camera.clearViewOffset()
  stand.rotation.y = angle
  renderer.render(scene, camera)
}
function frame(s: Shot, degrees?: number) {
  shot = s
  const mobile = innerWidth <= 620 && innerHeight > innerWidth && !clean
  const [cy, h] = portrait[s]
  center = cy - (mobile ? 0.051 : 0) * h
  height = Math.max(
    h * (mobile ? 1.34 : 1),
    (s === 'half' ? 0.68 : s === 'face' ? 0.4 : 0.84) / camera.aspect
  )
  elevation = s === 'full' ? 0.04 : 0.027
  if (degrees !== undefined) angle = T.MathUtils.degToRad(degrees)
  refresh()
  draw()
}
function resize() {
  renderer.setSize(innerWidth, innerHeight, false)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  frame(shot)
}
function spin(on: boolean) {
  spinning = on
  refresh()
  if (on) {
    let then = performance.now()
    renderer.setAnimationLoop((t) => {
      angle -= Math.min(t - then, 60) * 0.00043
      then = t
      draw()
    })
  } else renderer.setAnimationLoop(null)
}
for (const b of views) b.onclick = () => frame(b.dataset.pose as Shot)
for (const b of angles)
  b.onclick = () => {
    spin(false)
    frame(shot, +b.dataset.angle!)
  }
get('spin').onclick = () => spin(!spinning)
get('backdrop').onclick = () =>
  get('backdrop').setAttribute('aria-pressed', String(studio.classList.toggle('paper')))
const points = new Map<number, T.Vector2>()
function pinch() {
  const [a, b] = points.values()
  return a.distanceTo(b)
}
const zoom = (factor: number) => {
  height = T.MathUtils.clamp(height * factor, 0.19, 4)
  draw()
}
canvas.onpointerdown = (e) => {
  spin(false)
  canvas.setPointerCapture(e.pointerId)
  points.set(e.pointerId, new T.Vector2(e.clientX, e.clientY))
}
canvas.onlostpointercapture = (e) => points.delete(e.pointerId)
canvas.onpointermove = (e) => {
  const p = points.get(e.pointerId)
  if (!p) return
  if (points.size === 2) {
    const prev = pinch()
    p.set(e.clientX, e.clientY)
    if (prev > 0) zoom(prev / Math.max(1, pinch()))
    return
  }
  angle += (e.clientX - p.x) * 0.009
  const dy = e.clientY - p.y
  if (e.shiftKey || e.buttons === 2) center = T.MathUtils.clamp(center + (dy * height) / innerHeight, 0, 1.65)
  else elevation = T.MathUtils.clamp(elevation + dy * 0.006, -0.52, 0.73)
  p.set(e.clientX, e.clientY)
  refresh()
  draw()
}
canvas.oncontextmenu = (e) => e.preventDefault()
canvas.onwheel = (e) => {
  e.preventDefault()
  zoom(Math.exp(e.deltaY * 0.001))
}
window.addEventListener('resize', resize)
type Quality = 'original' | 'game'
const options = document.querySelectorAll<HTMLButtonElement>('[data-quality]')
// Keep one resident version. Swapping never constructs a dense source mesh
// for the game preset and does not change the current camera or turn angle.
function release() {
  const items = new Set<T.BufferGeometry | T.Material | T.Texture>()
  model.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    items.add(o.geometry)
    items.add(o.material)
    if (o.material.map) items.add(o.material.map)
  })
  model.clear()
  items.forEach((item) => item.dispose())
}
function select(quality: Quality) {
  if (model.userData.quality === quality) return
  release()
  const game = quality === 'game'
  head(model, game)
  if (game) {
    gameLower(model)
    gameOutfit(model)
  } else {
    lower(model)
    outfit(model)
  }
  if (!params.has('export')) lighting(model, renderer, sun, scene)
  model.userData.quality = quality
  let triangles = 0
  model.traverse((o) => {
    if (o instanceof T.Mesh) triangles += o.geometry.index!.count / 3
  })
  get('polycount').textContent = triangles.toLocaleString('en-US') + ' 个三角面'
  for (const b of options) b.setAttribute('aria-pressed', String(b.dataset.quality === quality))
  draw()
}
async function load() {
  for (const b of options) b.onclick = () => select(b.dataset.quality as Quality)
  select((params.get('quality') ?? document.documentElement.dataset.start) === 'game' ? 'game' : 'original')
  resize()
  const requested = params.get('view')
  frame(
    requested === 'full' || requested === 'face' ? requested : 'half',
    params.has('angle') ? Number(params.get('angle')) : -24
  )
  get('status').hidden = true
  Object.assign(window, { atelier: { model, frame, draw, select, renderer, camera, scene } })
}
load().catch((e) => {
  get('status').textContent = '人物载入失败，请刷新重试。'
  console.error(e)
})
