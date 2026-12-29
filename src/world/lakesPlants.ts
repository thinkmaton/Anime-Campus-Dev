import * as T from 'three'
import ship from '../../data/ship.json'
import { wind } from '../shaders/materials'
import { Batch, paint, randomSequence, type Point } from './outdoorsGeometry'

/** A single cut-out atlas covers both the canal reeds and the trailing willow clusters.
 * Bend the bottom of willow cards and the tips of shore reeds in the opposite direction. */
export function bankLeaves() {
  const texture = paint(512, 512, (c) => {
    const r = randomSequence(840)
    c.lineCap = 'round'
    for (let i = 0; i < 36; i++) {
      const x = 46 + r() * 420,
        y = 15 + r() * 95
      const x1 = 256 + (x - 256) * 0.52
      c.strokeStyle = i % 3 ? '#50874a' : '#658b41'
      c.lineWidth = 1.5
      c.beginPath()
      c.moveTo(256, 76)
      c.quadraticCurveTo(x1, y, x, y + 23)
      c.lineTo(x + (x - x1) * 0.12, y + 176)
      c.stroke()
      c.fillStyle = ['#42815a', '#5d9145', '#87b94d', '#b7d366', '#64a350'][i % 5]
      for (let j = 0; j < 24; j++) {
        const u = r()
        const h = x + (x - x1) * 0.12 * u + 14 * r() - 7
        c.beginPath()
        c.ellipse(h, y + u * 175, 3 + r() * 2, 8 + r() * 5, r() * 0.87 - 0.43, 0, Math.PI * 2)
        c.fill()
      }
      for (let j = 0; j < 13; j++) {
        c.beginPath()
        c.ellipse(x1 + r() * 64 - 32, y + 8 + r() * 68, 10, 18, r() * Math.PI, 0, Math.PI * 2)
        c.fill()
      }
    }
    for (let i = 0; i < 88; i++) {
      const x = 98 + r() * 316
      const y = 345 + r() * 75 + Math.abs(x - 256) * 0.33
      const tip = x + (r() - 0.5) * 97
      c.fillStyle = ['#b9d467', '#528935', '#579439', '#77b048', '#9ac442'][i % 5]
      c.beginPath()
      c.moveTo(x - 9, 512)
      c.quadraticCurveTo(x + 10, 385, tip, y)
      c.lineTo(x + 7, 512)
      c.fill()
    }
  })
  const mat = new T.MeshBasicMaterial({
    map: texture,
    vertexColors: true,
    side: T.DoubleSide,
    alphaTest: 0.39,
  })
  mat.onBeforeCompile = (s) => {
    s.uniforms.time = wind
    s.vertexShader =
      'uniform float time;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      float phase=position.x*.96 + position.z*.58 + 1.84*time;
      float amplitude=uv.y>.37 ? max(.0,(1.-uv.y)*.32):uv.y*.16;
      transformed.x+=sin(phase)*amplitude;
      transformed.z+=cos(phase)*amplitude*.48;
    `
      )
  }
  return mat
}

function plantCard(
  b: Batch,
  base: Point,
  angle: number,
  w: number,
  h: number,
  color: number,
  willow: boolean
) {
  const [x, y, z] = base,
    dx = w * 0.5 * Math.cos(angle),
    dz = w * 0.5 * Math.sin(angle)
  const a = willow ? 0.38 : 0.003,
    c = willow ? 0.997 : 0.356
  if (!willow) {
    b.quad(
      color,
      [x - dx, y, z - dz],
      [x + dx, y, z + dz],
      [x + dx, y + h, z + dz],
      [x - dx, y + h, z - dz],
      [0, a, 1, a, 1, c, 0, c]
    )
    return
  }
  const point = (side: number, i: number): Point => {
    const k = [0, 0.12, 0.64, 1.82][i]
    const radius = [1, 1.15, 0.92, 0.5][i]
    return [x + side * dx * radius + dz * k, y + h * [0, 0.54, 0.86, 1][i], z + side * dz * radius - dx * k]
  }
  const edges = [a, 0.69, 0.87, c]
  for (let i = 1; i < edges.length; i++) {
    const u = edges[i - 1],
      v = edges[i]
    b.quad(color, point(-1, i - 1), point(1, i - 1), point(1, i), point(-1, i), [0, u, 1, u, 1, v, 0, v])
  }
}

export function willow(b: Batch, leaves: Batch, trees: number[][]) {
  const random = randomSequence(830)
  for (const [x, z, size] of trees) {
    const point = (a: number, r: number, y: number): Point => [
      x + Math.cos(a) * r * size,
      y * size,
      z + Math.sin(a) * r * size,
    ]
    b.beam(0x725143, [x, 0, z], point(0, 0, 2.8), 0.47 * size, 9)
    for (let j = 0; j < 9; j++) {
      const a = j * Math.PI * 0.7,
        h = 4.4 + random() * 1.53
      const spread = 1.38 + random() * 1.92
      const mid = point(a, 0.72 * (spread / 2), h * 0.72)
      b.beam(0x755444, point(0, 0, 2.12), mid, size * 0.18, 6)
      b.beam(0x785849, mid, point(a, spread, h), size * 0.102, 5)
      for (let k = 0; k < 3; k++) {
        const rad = spread + random() * 0.6
        const low = 1.52 + random() * 2.17
        const tint = [0xf3fbe5, 0xcbe9da, 0xe2eeef, 0xe9fbac, 0xb6c8cf][(j + k) % 5]
        plantCard(
          leaves,
          point(a + (random() - 0.5) * 0.95, rad, low),
          a - Math.PI / 2 + random() - 0.5,
          size * (1.39 + random()),
          size * (h - low + 1.45),
          tint,
          true
        )
      }
      plantCard(
        leaves,
        point(a, 0.86, 3.65),
        a - Math.PI / 2,
        size * 2.43,
        size * (3.51 + random() * 0.8),
        0xd1edce,
        true
      )
    }
  }
}

export function fringe(
  b: Batch,
  leaves: Batch,
  lake: { x: number; z: number; w: number; d: number; bridge?: number },
  opening: number,
  water: number
) {
  const random = randomSequence(7719)
  const pad = new T.CircleGeometry(0.5, 8).rotateX(-Math.PI / 2)
  const bloom = new T.SphereGeometry(0.5, 6, 3)
  for (let i = 0; i < 75; i++) {
    const side = i % 2 === 0 ? 1 : -1
    const alongX = i % 3 !== 1
    const t = (random() - 0.5) * 0.977
    const x = lake.x + (alongX ? t * lake.w : side * (lake.w / 2 - 0.74))
    const z = lake.z + (alongX ? side * (lake.d / 2 - 0.74) : t * lake.d)
    if (Math.abs(z - opening) < 4 || (lake.bridge !== undefined && Math.abs(x - lake.bridge) < 4)) continue
    // Keep the boarding stairs free of reed blades and lily pads.
    if (Math.abs(x - ship.entryX) < ship.walkWidth / 2 + 1.2 && Math.abs(z - ship.shoreZ) < 1.5) continue
    const ox = alongX ? 1 : 0,
      oz = 1 - ox
    for (let j = 0; j < 4; j++) {
      const dx = random() - 0.5,
        dz = random() - 0.5
      plantCard(
        leaves,
        [x + dx * ox * 1.7, water - 0.1, z + dz * oz * 1.7],
        j * 1.67,
        1.91,
        0.94 + random() * 0.56,
        0xe2f9c9,
        false
      )
    }
    for (let j = 0; j < 7; j++) {
      const cx = x + ox * (random() - 0.5) * 2 - side * oz * random() * 1.6
      const cz = z + oz * (random() - 0.5) * 2 - side * ox * random() * 1.6
      const radius = random() * 0.52 + 0.24
      b.add(pad, j % 2 ? 0x65ad69 : 0x96c464, [cx, water + 0.027 + 0.004 * j, cz], [radius, 1, radius * 0.72])
      if (j === 3) b.add(bloom, 0xffb2be, [cx, water + 0.109, cz], [0.21, 0.146, 0.18])
    }
  }
}
