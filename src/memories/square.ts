import * as T from 'three'
import { rng } from '../engine/assets'
import { cast, type Actor } from './actors'
import { plaza } from './squareSet'
import { greenery } from './squareTrees'
import { squarePlan } from './squarePlan'

/** The 9.54 s reference starts in mid-lunge. Early and late groups stand at
 * different times. A short new step at the end makes the action loop. */
function rhythm(advance: number, phase: number) {
  const smooth = T.MathUtils.smoothstep
  return (seconds: number) => {
    const t = (seconds + advance + 9.54) % 9.54
    const hold = 1 - smooth(t, 6.11, 7.32) + smooth(t, 8.17, 9.43)
    const press = 0.92 + 0.08 * Math.sin((Math.PI * 16 * t) / 9.54 + phase)
    // Add the small repeated pulses only once the two soles are planted.
    return hold * (0.92 + (press - 0.92) * smooth(hold, 0.89, 1))
  }
}

function lineup(low: boolean) {
  const rand = rng(614)
  const group: Actor[] = [
    { id: 53, x: 0.45, z: 5.62, yaw: Math.PI, action: 'stretch', lunge: rhythm(0.16, 0) },
  ]
  // First two pupils in the stage-side shot wear a dark-trimmed warm-up
  // jacket and a summer shirt with pale green stripes.
  const order = [
    [2, 9, 3, 19, 1, 15, 5],
    [18, 12, 17, 4, 0, 7, 16],
    [22, 10, 13, 6, 8, 11, 20],
    [23, 24, 29, 32, 27, 34, 25],
    [30, 21, 35, 33, 31, 26, 14],
    [37, 38, 39, 42, 36, 40, 28],
  ]
  for (const [r, ids] of order.entries()) {
    for (const [col, id] of ids.entries()) {
      const x = (col - 3) * 1.55 + (r % 2) * 0.41 + 0.2 * (rand() - 0.5)
      const z = 2.45 - 2.26 * r + 0.14 * (rand() - 0.5)
      const early = col <= 1
      const advance = (early ? 1.12 : -0.45) + 0.73 * (rand() - 0.5)
      const summer = [9, 18, 12, 22, 29, 32].includes(id)
      group.push({
        id,
        x,
        z,
        yaw: -x * 0.025 + (rand() - 0.5) * 0.26,
        action: 'stretch',
        outfit: summer ? 'polo' : [15, 5, 7, 16, 34].includes(id) ? 'blue' : 'jacket',
        longSleeve: summer ? id === 9 : true,
        lunge: rhythm(advance, rand() * 0.87),
      })
    }
    if (low && r === 3) break
  }
  return group
}

export function square(scene: T.Group, low: boolean) {
  plaza(scene, low)
  const breeze = greenery(scene, low)
  const walk = squarePlan(lineup(low))
  const players = new T.Group()
  scene.add(players)
  const animate = cast(players, walk.people, low)
  const shadows = castShadows(players, low, animate.roots)
  return {
    walk,
    update(t: number, _level: number, _eye: T.Vector3, camera: T.Camera) {
      breeze(t)
      animate(t, 0, undefined, camera)
      shadows(t)
    },
  }
}

// Project the animated joints onto one little alpha sheet. Merging the strokes
// before compositing avoids seams where the limbs and torso overlap.
function castShadows(players: T.Group, low: boolean, roots: T.Object3D[]) {
  const surface = document.createElement('canvas')
  const resolution = low ? 256 : 512
  surface.width = surface.height = resolution
  const c = surface.getContext('2d')!
  c.scale(resolution / 20, resolution / 20)
  c.translate(10, 11)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  const texture = new T.CanvasTexture(surface)
  texture.generateMipmaps = false
  texture.minFilter = T.LinearFilter
  const sheet = new T.Mesh(
    new T.PlaneGeometry(20, 20),
    new T.MeshBasicMaterial({
      map: texture,
      color: 0x243c6c,
      transparent: true,
      depthWrite: false,
      opacity: 0.32,
    })
  )
  sheet.rotation.x = -Math.PI / 2
  sheet.position.set(0, 0.002, -1)
  const strokes: { width: number; points: T.Object3D[] }[] = []
  for (const root of roots) {
    const spine = root.getObjectByName('Spine'),
      head = root.getObjectByName('Head')
    if (!spine || !head) continue
    strokes.push({ width: 0.39, points: [spine, head] })
    for (const parts of [
      ['Thigh', 'Knee', 'Shoe'],
      ['Sleeve', 'Elbow', 'Hand'],
    ]) {
      const bones = parts.map((name) => root.children.filter((b) => b.name === name))
      for (const side of [0, 1]) {
        const points = bones.map((pair) => pair[side])
        if (points.every(Boolean)) strokes.push({ width: parts[0] === 'Thigh' ? 0.174 : 0.135, points })
      }
    }
  }
  players.add(sheet)
  const p = new T.Vector3()
  let previous = -1
  return (time: number) => {
    if (Math.abs(time - previous) < (low ? 1 / 14 : 1 / 22)) return
    previous = time
    c.clearRect(-10, -11, 20, 20)
    c.strokeStyle = '#fff'
    for (const stroke of strokes) {
      c.beginPath()
      c.lineWidth = stroke.width
      for (const part of stroke.points) {
        p.setFromMatrixPosition(part.matrixWorld)
        c.lineTo(p.x + p.y * 0.58, p.z + p.y * 0.66)
      }
      c.stroke()
    }
    texture.needsUpdate = true
  }
}
