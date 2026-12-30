import * as T from 'three'
import { Batch, paint, randomSequence, type Footprint, type Point, type Solid } from './outdoorsGeometry.ts'

// The small gym's west gable is the back plane. Local X runs south (right
// when facing the wall), Y up, and Z west towards the rubber landing mats.
export function climbingBoxes(site: Footprint) {
  const boxes: Solid[] = [{ ...site, h: 0.08, y: 0.04 }]
  function bay(left: number, right: number, reach: number, top: number, base = 0) {
    boxes.push({
      x: site.x + (site.w - reach) / 2,
      z: site.z + (left + right) / 2,
      w: reach,
      y: (top + base) / 2,
      d: right - left,
      h: top - base,
    })
  }
  bay(-10.2, -3.2, 1.33, 10.4)
  bay(-3.2, 2.4, 1.54, 10.7)
  bay(-3.2, 2.4, 2.05, 10.7, 3.4)
  bay(2.4, 8.6, 1.49, 12)
  bay(2.4, 8.6, 2.15, 12, 3.45)
  bay(4.06, 6.94, 2.62, 9.66, 6.45)
  bay(8.6, 11.04, 1.08, 9.9)
  return boxes
}

// One atlas across all four bays. The safety board and painted lettering
// are new artwork, with no photograph or third-party logo in the texture.
function facing() {
  const rand = randomSequence(458)
  return paint(1536, 1024, (g) => {
    const fill = (color: string, x: number, y: number, w: number, h: number) => {
      g.fillStyle = color
      g.fillRect(x, y, w, h)
    }
    fill('#82959f', 0, 0, 448, 1024)
    fill('#e96048', 0, 1006, 448, 18)
    for (let j = 0; j < 16; j++) fill(j % 2 ? '#ff7154' : '#f4ebe4', 404, j * 64, 44, 64)
    fill('#a4b6c3', 832, 0, 576, 1024)
    fill('#d0dfe9', 832, 186, 576, 192)
    fill('#c1d5e5', 832, 716, 576, 308)
    for (const [x, w, rows] of [
      [0, 448, 10],
      [832, 576, 12],
    ]) {
      for (let i = 1; i < 5; i++) fill('#34415042', x + (w * i) / 5, 0, 1, 1024)
      for (let j = 1; j < rows; j++) fill('#34415042', x, (1024 * j) / rows, w, 1)
      for (let j = 0; j < rows * 5; j++)
        for (let i = 0; i < 30; i++) {
          const u = x + ((i + 0.5) * w) / 30,
            v = ((j + 0.5) * 1024) / (rows * 5)
          fill('#f0ffffbb', u, v + 1, 2, 2)
          fill('#243142aa', u, v, 2, 2)
        }
    }
    // Wind-eroded rock tiles with chalked ridges and countersunk bolt holes.
    for (let j = 0; j < 16; j++)
      for (let i = 0; i < 8; i++) {
        const x = 448 + i * 48,
          y = j * 64
        fill('#928682', x, y, 48, 64)
        fill(['#cec1af', '#ddd5c6', '#e4d8c6', '#c7bcb0'][Math.floor(rand() * 4)], x + 1, y + 1, 47, 63)
        g.save()
        g.beginPath()
        g.rect(x + 1, y + 1, 47, 63)
        g.clip()
        for (let n = 0; n < 3; n++) {
          const u = x + 5 + rand() * 38,
            v = y + 6 + rand() * 52
          g.beginPath()
          g.ellipse(u, v, 9 + rand() * 11, 7 + rand() * 9, rand() * 3, 0.5, 4.9)
          g.strokeStyle = '#745d505e'
          g.lineWidth = 4
          g.stroke()
          g.translate(-1, -2)
          g.lineWidth = 2
          g.strokeStyle = '#fff6dfcc'
          g.stroke()
          g.beginPath()
          g.arc(u, v, 2.4, 0, Math.PI * 2)
          g.fillStyle = '#544946'
          g.fill()
        }
        g.restore()
      }
    for (let n = 0; n < 54000; n++)
      fill(n % 2 ? '#ffffff36' : '#22304423', rand() * 1408, rand() * 1024, 1.4, 1.6)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.save()
    g.translate(642, 908)
    g.transform(1, -0.045, -0.22, 1.45, 0, 0)
    g.lineJoin = 'round'
    g.font = '900 84px "Kaiti SC", KaiTi, sans-serif'
    const ink = g.createLinearGradient(0, -38, 0, 42)
    ink.addColorStop(0, '#fffb79')
    ink.addColorStop(0.6, '#f2dd40')
    ink.addColorStop(1, '#1ea796')
    for (const [j, letter] of [...'我爱纪中'].entries()) {
      const x = (j - 1.5) * 85,
        y = j % 2 ? 4 : -5
      g.strokeStyle = '#172635'
      g.lineWidth = 12
      g.strokeText(letter, x, y + 3)
      g.strokeStyle = '#208690'
      g.lineWidth = 6
      g.strokeText(letter, x, y)
      g.fillStyle = ink
      g.fillText(letter, x, y)
    }
    g.restore()
    g.beginPath()
    g.rect(1408, 0, 128, 1024)
    g.clip()
    fill('#b15442', 1408, 0, 128, 1024)
    for (let y = 0; y < 1024; y += 10)
      for (let i = -1; i < 6; i++)
        fill(rand() < 0.5 ? '#c2513a' : '#c65b42', 1409 + 24 * i + (y % 20 ? 12 : 0), y + 1, 23, 9)
    g.font = 'bold 80px "Kaiti SC", KaiTi, serif'
    for (const [j, letter] of [...'攀岩运动'].entries()) {
      const y = 328 + 123 * j
      g.fillStyle = '#692718'
      g.fillText(letter, 1473, y + 5)
      g.fillStyle = '#ffdf76'
      g.fillText(letter, 1472, y)
    }
    fill('#395665', 1415, 786, 114, 96)
    fill('#e8f2ed', 1418, 789, 108, 90)
    g.fillStyle = '#2d6881'
    g.font = 'bold 20px sans-serif'
    g.fillText('攀岩须知', 1472, 808)
    for (let i = 0; i < 4; i++) fill('#8aa4ae', 1427, 828 + i * 12, 86 - i * 6, 4)
  })
}

const stoneDepth = (x: number, y: number) =>
  1.27 +
  0.085 * Math.sin(6 * x + y) * Math.sin(8 * y + 1.3 * x) +
  0.048 * Math.sin(14 * x - 6 * y) +
  T.MathUtils.smoothstep(y, 3.4, 6) * (0.32 + 0.22 * Math.sin(y * 2.1 + x))
const panelDepth = (y: number) => 1.28 + Math.max(0, y - 3.6) * 0.081

function panels(frame: Batch) {
  const texture = new Batch()
  function panel(x0: number, x1: number, h: number, depth: number, u: number, v: number, side: number) {
    const a: Point = [x0, 0, depth],
      b: Point = [x1, 0, depth],
      c: Point = [x1, h, depth],
      d: Point = [x0, h, depth]
    const l = (u + 2) / 1536,
      r = (v - 2) / 1536
    texture.quad(0xffffff, a, b, c, d, [l, 0, r, 0, r, 1, l, 1])
    frame.quad(side, a, d, [x0, h, 0], [x0, 0, 0])
    frame.quad(side, b, [x1, 0, 0], [x1, h, 0], c)
    frame.quad(0x505b62, d, c, [x1, h, 0], [x0, h, 0])
  }
  panel(-10.2, -3.2, 10.4, 1.14, 0, 448, 0x667682)
  panel(8.6, 11.04, 9.9, 1.05, 1408, 1536, 0x984330)
  frame.box(0xe3c4a7, [9.82, 9.94, 0.55], [2.56, 0.1, 1.2])
  // Base and overhanging section share a single vertical texture.
  const l = 834 / 1536,
    r = 1406 / 1536
  for (const [lo, hi] of [
    [0, 3.6],
    [3.6, 12],
  ]) {
    const back = panelDepth(lo),
      front = panelDepth(hi)
    texture.quad(
      0xffffff,
      [2.4, lo, back],
      [8.6, lo, back],
      [8.6, hi, front],
      [2.4, hi, front],
      [l, lo / 12, r, lo / 12, r, hi / 12, l, hi / 12]
    )
    frame.quad(0xff694e, [8.6, lo, back], [8.6, lo, 0], [8.6, hi, 0], [8.6, hi, front])
    frame.quad(0xad4537, [2.4, lo, back], [2.4, hi, front], [2.4, hi, 0], [2.4, lo, 0])
  }
  frame.quad(0x616a6f, [2.4, 12, panelDepth(12)], [8.6, 12, panelDepth(12)], [8.6, 12, 0], [2.4, 12, 0])
  const rock = new T.PlaneGeometry(5.6, 10.7, 64, 96)
  const { position: p, uv } = rock.attributes
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) - 0.4,
      y = p.getY(i) + 5.35
    p.setXYZ(i, x, y, stoneDepth(x, y))
    uv.setX(i, (450 + uv.getX(i) * 380) / 1536)
  }
  rock.computeVertexNormals()
  // Close the sides at the actual irregular edge, also visible from the road.
  for (const col of [0, 64]) {
    const x = col ? 2.4 : -3.2
    for (let i = col; i < 96 * 65; i += 65) {
      const upper: Point = [x, p.getY(i), p.getZ(i)]
      const lower: Point = [x, p.getY(i + 65), p.getZ(i + 65)]
      const a = col ? upper : lower,
        b = col ? lower : upper
      frame.quad(0x998e7b, a, b, [x, b[1], 0.98], [x, a[1], 0.98])
    }
  }
  texture.add(rock, 0xffffff, [0, 0, 0])
  rock.dispose()
  frame.box(0x847a72, [-0.4, 5.35, 0.5], [5.6, 10.7, 1])
  for (const [a, b, h, z] of [
    [-10.2, -3.2, 10.4, 1.12],
    [-3.2, 2.4, 10.7, 1.45],
    [2.4, 8.6, 12, 1.9],
  ]) {
    for (const rise of [0, 0.34, 0.69]) frame.beam(0xb4c5c8, [a, h + rise, z], [b, h + rise, z], 0.065, 6)
    for (let i = 0; i <= 4; i++) {
      const x = a + ((b - a) * i) / 4
      frame.beam(0x809297, [x, h - 0.08, z], [x, h + 0.73, z], 0.066, 6)
      frame.beam(0x53616a, [x, h, 0], [x, h, z + 0.12], 0.092, 0)
    }
  }
  return texture.finish()
}

// Triangulated fins form a projecting, folded red prow. Sample the grips
// on the same triangles as the skin, including the inclined central ridge.
function routes(frame: Batch) {
  const b = new Batch(),
    rand = randomSequence(7421)
  const pebble = new T.IcosahedronGeometry(1, 0)
  const jug = new T.TorusGeometry(0.72, 0.29, 6, 12, 2.33)
  const washer = new T.CircleGeometry(0.011, 6)
  const bolt = new T.CylinderGeometry(0.014, 0.014, 0.012, 6).rotateX(Math.PI / 2)
  const ring = new T.TorusGeometry(0.036, 0.008, 4, 8)
  const volume = new T.CylinderGeometry(0.25, 1, 0.62, 3).rotateX(Math.PI / 2)
  const axis = new T.Vector3(0, 0, 1)
  const colors = [0xad2f45, 0x214074, 0xf9ad27, 0x158977, 0xe2534d, 0x344052, 0x9c4378]
  function grip(x: number, y: number, z: number) {
    const r = 0.048 + rand() * 0.064
    b.add(
      pebble,
      colors[Math.floor(rand() * colors.length)],
      [x, y, z + 0.022],
      [r, r * (0.51 + 0.42 * rand()), r],
      new T.Quaternion().setFromAxisAngle(axis, rand() * Math.PI)
    )
    b.add(washer, 0x3b3437, [x, y, z + 0.024 + 0.85 * r])
  }
  function large(x: number, y: number, color: number, r: number, turn: number, curved = false) {
    const z = panelDepth(y)
    const q = new T.Quaternion().setFromAxisAngle(axis, turn)
    b.add(curved ? jug : volume, color, [x, y, z + r * (curved ? 0.07 : 0.29)], [r, r, r], q)
    if (!curved) b.add(bolt, 0x422b32, [x, y, z + r * 0.6])
  }
  // Speed routes share the same orange stars and belay lines.
  for (const lane of [-8.64, -5.67]) {
    for (let i = 0; i < 15; i++) {
      const x = lane + 0.76 * Math.sin(i * 1.23),
        y = 0.52 + i * 0.64
      for (let k = 0; k < 5; k++) {
        const a = (k * 2 * Math.PI) / 5 + i * 0.64
        b.add(
          pebble,
          0xf29221,
          [x + 0.078 * Math.cos(a), y + 0.078 * Math.sin(a), 1.19],
          [0.116, 0.07, 0.066],
          new T.Quaternion().setFromAxisAngle(axis, a)
        )
      }
      b.add(bolt, 0x443841, [x, y, 1.25])
    }
    b.beam(0xf4ecda, [lane + 0.34, 0.16, 1.48], [lane, 10.51, 1.17], 0.016, 4)
  }
  for (let j = 0; j < 13; j++)
    for (let i = 0; i < 7; i++) {
      const x = -3.05 + (i + rand() * 0.74) * 0.76,
        y = 2.15 + (j + rand() * 0.84) * 0.64
      grip(x, y, stoneDepth(x, y))
    }
  const mid = 5.5
  const gold = 0xffc72b,
    blue = 0x0876c0
  const features: [number, number, number, number, number, boolean?][] = [
    [3.3, 3.95, gold, 0.44, -0.81],
    [7.84, 4.12, 0xc6383d, 0.32, 1.52],
    [3.36, 8.73, blue, 0.37, 0.45, true],
    [7.69, 8.76, blue, 0.37, 0.36, true],
    [3.85, 11.29, gold, 0.48, 2.98, true],
    [6.98, 10.8, 0xe05b41, 0.36, -0.74],
    [5.18, 2.94, gold, 0.43, 0.07, true],
    [3.58, 2.21, 0x159653, 0.34, 3.82, true],
    [6.7, 1.61, 0x293349, 0.25, 0.8],
  ]
  for (const feature of features) large(...feature)
  for (let j = 0; j < 21; j++)
    for (let i = 0; i < 11; i++) {
      const x = 2.5 + (i + 0.1 + rand() * 0.8) * 0.54,
        y = 0.18 + (j + rand() * 0.86) * 0.55
      if (Math.abs(x - mid) < 1.56 && y > 3.48 && y < 10.46) continue
      if (features.some(([a, b, , r]) => Math.hypot(a - x, b - y) < r + 0.07)) continue
      grip(x, y, panelDepth(y))
    }
  function facet(a: Point, c: Point, d: Point, color: number, feature?: number) {
    frame.quad(color, a, c, [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2, (c[2] + d[2]) / 2], d)
    for (let i = 0; i < 7; i++) {
      const u = i ? rand() * 0.75 : 0.33,
        v = i ? rand() * (0.92 - u) : 0.33
      const [x, y, z] = a.map((p, k) => p + (c[k] - p) * u + (d[k] - p) * v)
      if (!i && feature)
        b.add(
          volume,
          feature,
          [x, y, z + 0.11],
          [0.34, 0.34, 0.37],
          new T.Quaternion().setFromAxisAngle(axis, rand() * 6)
        )
      else grip(x, y, z)
    }
  }
  const points = [
    [3.6, 3.6, 0.02],
    [4.64, 5.81, 0.38],
    [6.98, 8.14, 0.83],
    [9.45, 10.4, 0.035],
  ]
  for (const dir of [-1, 1]) {
    const rows = points.map(([y, center, depth]): [Point, Point] => [
      [mid + dir * 1.44, y, panelDepth(y) + 0.012],
      [mid, center, panelDepth(center) + depth],
    ])
    for (let k = 0; k < rows.length - 1; k++) {
      const [side, crest] = rows[k],
        [upper, peak] = rows[k + 1]
      const left = dir < 0
      facet(
        crest,
        left ? peak : side,
        left ? side : peak,
        [0xb83227, 0xdc3b2d, 0xf86750][k],
        k === 1 ? gold : undefined
      )
      facet(
        upper,
        left ? side : peak,
        left ? peak : side,
        [0xe84a32, 0xf7583d, 0xff8468][k],
        k === 0 ? 0x60ad52 : undefined
      )
    }
  }
  for (const x of [4.61, 6.31])
    for (const y of [1.38, 2.42, 3.39, 10.78, 11.74]) {
      const z = panelDepth(y) + 0.029
      b.box(0x657783, [x, y, z - 0.013], [0.068, 0.092, 0.04])
      b.add(bolt, 0xc9d6dc, [x, y, z + 0.012])
      b.beam(0xf9d470, [x, y - 0.024, z], [x + 0.02, y - 0.115, z + 0.047], 0.023, 5)
      b.add(ring, 0xf1ede1, [x + 0.02, y - 0.166, z + 0.043], [0.78, 1.44, 1])
    }
  for (const geo of [pebble, jug, bolt, washer, volume, ring]) geo.dispose()
  return b.finish()
}

function buildWall(site: Footprint, group: T.Group) {
  const frame = new Batch()
  frame.box(0x283644, [0, 0.035, site.w / 2], [site.d, 0.07, site.w])
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 4; j++) {
      const w = site.d / 12,
        d = site.w / 4
      frame.box(
        j === 3 ? 0x377e76 : (i + j) % 2 ? 0x394956 : 0x3e4e58,
        [(i - 5.5) * w, 0.074, (j + 0.5) * d],
        [w - 0.018, 0.012, d - 0.018]
      )
    }
  for (const v of [-10.87, 10.87]) frame.box(0xffd796, [v, 0.082, 4], [0.064, 0.004, 7.9])
  const faceGeo = panels(frame),
    holds = routes(frame)
  const material = new T.MeshLambertMaterial({ vertexColors: true })
  const body = new T.Mesh(frame.finish(), material)
  const grips = new T.Mesh(holds, material)
  body.castShadow = body.receiveShadow = true
  grips.receiveShadow = true
  const faces = new T.Mesh(faceGeo, new T.MeshLambertMaterial({ map: facing() }))
  faces.receiveShadow = true
  group.add(body, grips, faces)
  return grips
}

export function climbingWall(site: Footprint) {
  const group = new T.Group()
  group.name = 'ENV_ClimbingWall'
  group.rotation.y = -Math.PI / 2
  group.position.set(site.x + site.w / 2, 0, site.z)
  let grips: T.Mesh | undefined
  function update(x: number, z: number, low: boolean) {
    const distance = Math.hypot(x - site.x, z - site.z)
    group.visible = distance < (low ? 92 : 128)
    if (!group.visible) return
    grips ??= buildWall(site, group)
    grips.visible = distance < (low ? 45 : 66)
  }
  return { group, boxes: climbingBoxes(site), update }
}
