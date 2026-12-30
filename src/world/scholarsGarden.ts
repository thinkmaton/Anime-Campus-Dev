import * as T from 'three'
import type { Box } from '../player/physics'
import { Batch, paint, type Point } from './outdoorsGeometry'
import { pave } from './outdoorsPaving'
import { poolMaterial } from './outdoorsAquatics'
import { ripple } from '../shaders/materials'
import { readingRoom } from './scholarsGardenStudy'
import { pavilions, bronze } from './scholarsGardenPavilions'
import { planting } from './scholarsGardenPlanting'

const ivory = 0xfff2d8,
  granite = 0xc6bfb1
const center = { x: -258, z: 222 }

function gardenParts() {
  const group = new T.Group()
  group.name = 'ENV_ScholarsGarden'
  group.position.set(center.x, 0, center.z)
  const boxes: Box[] = [],
    seats: { x: number; y: number; z: number; yaw: number }[] = []
  const solid = new Batch()
  function block(x: number, z: number, w: number, d: number, h: number, base = 0) {
    boxes.push({ x: center.x + x, z: center.z + z, y: base + h / 2, w, d, h })
  }
  function seat(x: number, y: number, z: number, yaw: number) {
    seats.push({ x: center.x + x, y, z: center.z + z, yaw })
  }
  function mesh(name: string, geo: T.BufferGeometry, material: T.Material, shade = false) {
    const item = new T.Mesh(geo, material)
    item.name = name
    item.castShadow = shade
    item.receiveShadow = true
    group.add(item)
    return item
  }
  return { group, boxes, seats, solid, block, seat, mesh }
}
export type Garden = ReturnType<typeof gardenParts>

// The flat-capped reading-room entrance and the older curved garden gate
// have different rooflines but share the cut-through circular opening.
function moonGate(g: Garden, x: number, z: number, curved: boolean) {
  const b = g.solid,
    r = 1.68,
    cy = 1.78,
    half = 4.36
  const height = (u: number) => (curved ? 2.53 + 1.58 * Math.cos((u * Math.PI) / (half * 2)) ** 2 : 4.04)
  const face = new T.Shape()
  face.moveTo(-half, 0)
  face.lineTo(half, 0)
  const n = curved ? 32 : 1
  for (let j = 0; j <= n; j++) {
    const u = half - (2 * half * j) / n
    face.lineTo(u, height(u))
    if (!j) continue
    const prev = u + (2 * half) / n,
      a = height(u),
      c = height(prev)
    if (curved) {
      b.beam(ivory, [x + prev, c, z], [x + u, a, z], 0.19, 0)
      b.beam(0x286353, [x + prev, c + 0.156, z], [x + u, a + 0.156, z], 0.19, 0)
      b.beam(0x427e6a, [x + u, a + 0.136, z - 0.34], [x + u, a + 0.136, z + 0.34], 0.21, 7)
    }
  }
  face.closePath()
  const hole = new T.Path()
  hole.absarc(0, cy, r, 0, 2 * Math.PI)
  face.holes.push(hole)
  const wall = new T.ExtrudeGeometry(face, { bevelEnabled: false, depth: 0.42, curveSegments: 30 })
  b.add(wall, 0xc93536, [x, 0, z - 0.21])
  const sleeve = new T.CylinderGeometry(r - 0.025, r - 0.025, 0.505, 60, 1, true)
  sleeve.rotateX(Math.PI / 2)
  b.add(sleeve, ivory, [x, cy, z])
  const rim = new T.RingGeometry(r - 0.03, r + 0.098, 60)
  for (const s of [-1, 1]) {
    b.add(rim, ivory, [x, cy, z + s * 0.247])
    const inset = 1.0
    g.block(x + (s * (half + inset)) / 2, z, half - inset, 0.49, 3.45)
    const lx = x + s * 3,
      ly = curved ? 2.08 : 2.49
    b.box(0x342d30, [lx, ly, z + 0.32], [0.205, 1.09, 0.167])
    b.box(0xffedc1, [lx, ly, z + 0.35], [0.237, 0.83, 0.168])
    for (const u of [-0.12, 0, 0.12]) b.box(0x473531, [lx + u, ly, z + 0.447], [0.017, 0.86, 0.027])
    for (const y of [ly - 0.45, ly + 0.45]) b.box(0x432e2a, [lx, y, z + 0.34], [0.31, 0.06, 0.235])
    b.box(granite, [x + s * 2.93, 0.155, z + 0.53], [3.14, 0.31, 0.61])
    g.block(x + s * 2.93, z + 0.53, 3.14, 0.61, 0.53)
  }
  for (const dz of [-0.51, 0.51]) {
    b.box(0xdacebd, [x, 0.083, z + dz], [2.67, 0.166, 1.04])
    g.block(x, z + dz, 2.67, 1.04, 0.166)
  }
  b.box(ivory, [x, 0.22, z], [2.69, 0.212, 1.18])
  g.block(x, z, 2.69, 1.18, 0.326)
  g.block(x, z, 2, 0.49, 0.82, 3.2)
  if (!curved) {
    b.box(ivory, [x, 4.088, z], [9.06, 0.127, 0.635])
    b.box(0xb0ad9d, [x, 4.17, z], [8.99, 0.042, 0.56])
  }
}

function signs(g: Garden) {
  const signs = new Batch()
  const texture = paint(512, 256, (c) => {
    c.fillStyle = '#9c5b2c'
    c.fillRect(0, 0, 128, 256)
    c.strokeStyle = '#ffda89'
    c.strokeRect(6, 7, 116, 242)
    c.textAlign = 'center'
    c.fillStyle = '#ffe296'
    c.font = 'bold 39px "Kaiti SC",KaiTi,serif'
    ;[...'香山書房'].forEach((v, i) => c.fillText(v, 64, 62 + i * 47))
    c.font = 'bold 92px "Kaiti SC",KaiTi,serif'
    c.fillStyle = '#942f20'
    c.fillText('書香園', 320, 105)
    c.fillStyle = '#f7d796'
    c.fillText('学而不厌', 320, 228, 355)
  })
  function plate(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    u: number,
    v: number,
    du: number,
    dv: number
  ) {
    signs.quad(
      0xffffff,
      [x - w / 2, y - h / 2, z],
      [x + w / 2, y - h / 2, z],
      [x + w / 2, y + h / 2, z],
      [x - w / 2, y + h / 2, z],
      [u, v, u + du, v, u + du, v + dv, u, v + dv]
    )
  }
  g.solid.box(0x74452b, [2.27, 2.5, 17.085], [0.79, 1.48, 0.115])
  plate(2.27, 2.5, 17.15, 0.78, 1.47, 0, 0, 0.25, 1)
  g.solid.add(new T.DodecahedronGeometry(1), 0xe9b86e, [5.61, 0.46, 16.68], [1, 0.81, 0.61])
  g.block(5.61, 16.68, 1.69, 1, 1.15)
  plate(5.61, 0.61, 17.265, 1.25, 0.45, 0.25, 0.5, 0.75, 0.5)
  g.solid.box(0x1f4357, [-19.4, 3.09, 1.621], [2.43, 0.55, 0.138])
  plate(-19.4, 3.09, 1.698, 2.3, 0.48, 0.25, 0, 0.75, 0.5)
  g.mesh('GardenLetters', signs.finish(), new T.MeshBasicMaterial({ map: texture, alphaTest: 0.3 }))
}

function pond(g: Garden) {
  const b = g.solid,
    surface = new Batch()
  surface.ground(0x69b4a0, -13, -13, 13, 0, 0.098, [-1, 0, -1, 0, -1, 1, -1, 1])
  g.mesh('LotusPond', surface.finish(), poolMaterial(ripple))
  // Low bank stones and spaced rails leave a view of the water from a stool.
  function rail(x: number, z: number, w: number, d: number) {
    b.box(granite, [x, 0.14, z], [w, 0.28, d])
    g.block(x, z, w, d, 1.03)
    const n = Math.ceil(Math.max(w, d) / 2.55)
    for (let i = 0; i <= n; i++) {
      const t = i / n - 0.5
      b.box(0x90634b, [x + (w > d ? w * t : 0), 0.58, z + (d > w ? d * t : 0)], [0.11, 0.94, 0.11])
    }
    b.box(0x894e36, [x, 0.958, z], [w > d ? w : 0.095, 0.083, d > w ? d : 0.095])
  }
  for (const side of [-1, 1]) {
    for (const z of [0, -13]) rail(side * 7.15, z, 11.7, 0.26)
    rail(side * 13, -6.5, 0.26, 13)
  }
  // Individual stone courses also form the walk surface. The highest
  // adjacent rise is 21 cm, below the controller's 25.2 cm step height.
  const top = (i: number) => 0.18 + 0.9 * (1 - (i / 8) ** 2)
  const arch = (side: number, u: number): Point => [
    1.467 * side,
    0.04 + 0.698 * Math.sqrt(Math.max(0, 1 - (u / 4.63) ** 2)),
    -6.5 + u * 0.94,
  ]
  for (let i = -8; i <= 8; i++) {
    const z = -6.5 + i * 0.94,
      y = top(i)
    b.box(i % 2 ? 0xe1ddce : 0xdad5c7, [0, y - 0.102, z], [2.82, 0.204, 0.94])
    g.block(0, z, 2.82, 0.94, y)
    b.quad(0xb4ada2, arch(-1, i - 0.5), arch(1, i - 0.5), arch(1, i + 0.5), arch(-1, i + 0.5))
    for (const side of [-1, 1]) {
      const x = 1.34 * side
      b.box(granite, [x, y - 0.15, z], [0.32, 0.35, 0.944])
      b.quad(
        i % 2 ? 0xd4cdc1 : 0xdad6cb,
        arch(side, i - 0.5),
        arch(side, i + 0.5),
        [side * 1.467, y - 0.062, z + 0.47],
        [side * 1.467, y - 0.062, z - 0.47]
      )
      if (i % 2 === 0) {
        b.box(ivory, [x, y + 0.466, z], [0.244, 1.16, 0.244])
        b.box(0xf4ecdf, [x, y + 1.046, z], [0.29, 0.106, 0.29])
        b.beam(ivory, [x, y + 1.092, z], [x, y + 1.213, z], 0.141)
      }
      if (i === 8) continue
      for (const h of [0.31, 0.864]) b.beam(ivory, [x, y + h, z], [x, top(i + 1) + h, z + 0.94], 0.135, 0)
      b.box(ivory, [x, (y + top(i + 1)) / 2 + 0.58, z + 0.47], [0.09, 0.555, 0.104])
    }
  }
  for (const side of [-1, 1]) g.block(side * 1.34, -6.5, 0.23, 15.27, 2.21)
}

export function scholarsGarden() {
  const g = gardenParts()
  const { geometry, map } = pave([
    { x: 0, z: 18.65, w: 54, d: 2.7, type: 'path' },
    { x: 0, z: 2.06, w: 54, d: 3.67, type: 'path' },
    { x: 0, z: -16.23, w: 44, d: 4.21, type: 'path' },
    { x: 0, z: -18, w: 4, d: 4, type: 'path' },
    { x: 0, z: 15.65, w: 4.05, d: 7.7, type: 'path' },
    { x: -18, z: 7.46, w: 13.82, d: 14.73, type: 'plaza' },
    { x: -19, z: 16, w: 3, d: 5, type: 'path' },
    { x: -16, z: -7.98, w: 4.46, d: 16.8, type: 'path' },
    { x: 16, z: 0.8, w: 4.46, d: 34.6, type: 'path' },
    { x: 0, z: 3.88, w: 3.45, d: 1.65, type: 'path' },
  ])
  g.mesh(
    'GardenPaths',
    geometry.translate(0, 0.022, 0),
    new T.MeshLambertMaterial({ map, vertexColors: true })
  )
  moonGate(g, 0, 16.8, false)
  moonGate(g, -19, 15.7, true)
  pond(g)
  pavilions(g)
  readingRoom(g)
  bronze(g)
  planting(g)
  signs(g)
  g.mesh(
    'GardenArchitecture',
    g.solid.finish(),
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    true
  )
  return { group: g.group, boxes: g.boxes, seats: g.seats }
}
