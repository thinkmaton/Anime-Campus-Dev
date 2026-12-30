import * as T from 'three'
import type { Box } from '../player/physics'
import { grade } from './elevation'
import { Batch, footprint, offset, paint, randomSequence } from './outdoorsGeometry'

// Reference views establish the neighbouring steps, teaching block and courts.
// The dimensions and exact offsets within the two lawns are estimates.
const markers = [
  {
    name: '天下為公',
    amber: true,
    x: 15.9,
    z: -46.5,
    rotation: -0.455,
    width: 5.37,
    height: 2.19,
    thickness: 1.45,
    base: 0.18,
    bed: [5.98, 2.05],
    profile: [
      [0.064, 0.014],
      [0.48, 0.001],
      [0.965, 0.012],
      [0.979, 0.112],
      [0.922, 0.297],
      [0.835, 0.56],
      [0.753, 0.8],
      [0.638, 0.899],
      [0.547, 0.984],
      [0.436, 0.966],
      [0.29, 0.757],
      [0.116, 0.456],
      [0.025, 0.18],
    ],
  },
  {
    name: '纪中人',
    amber: false,
    x: 6.4,
    z: 35.6,
    rotation: 2.33,
    width: 4.36,
    height: 2.09,
    thickness: 1.52,
    base: 0.44,
    bed: [6.02, 4.18],
    profile: [
      [0.071, 0.31],
      [0.204, 0.064],
      [0.48, 0.012],
      [0.688, 0.046],
      [0.89, 0.161],
      [0.984, 0.389],
      [0.962, 0.739],
      [0.831, 0.907],
      [0.546, 0.943],
      [0.288, 0.987],
      [0.094, 0.953],
      [0.018, 0.771],
      [0.011, 0.485],
    ],
  },
]
type Marker = (typeof markers)[number]

function inscription(spec: Marker) {
  const amber = spec.amber,
    rand = randomSequence(amber ? 1983 : 1986)
  return paint(640, 320, (c) => {
    const ground = c.createLinearGradient(0, 0, 23, 320)
    ground.addColorStop(0, amber ? '#ffdb8d' : '#ecece4')
    ground.addColorStop(0.59, amber ? '#f9bc65' : '#cdcfc7')
    ground.addColorStop(1, amber ? '#b57648' : '#8b8c81')
    c.fillStyle = ground
    c.fillRect(0, 0, 640, 320)
    for (let i = 0; i < 9700; i++) {
      const radius = i < 620 ? 0.9 + rand() * 14 : 0.3 + rand() * 1.6
      c.fillStyle = i % 2 ? '#fffde922' : '#57371816'
      c.beginPath()
      c.ellipse(rand() * 640, rand() * 320, radius, radius * 0.41, rand() * 2 - 1, 0, Math.PI * 2)
      c.fill()
    }
    // Paint the characters directly onto the front UVs. The historical
    // inscription begins on the right; the modern one reads left-to-right.
    const text = [...spec.name]
    if (amber) text.reverse()
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = amber ? 'bold 100px "Kaiti SC", KaiTi, serif' : 'bold 127px "Kaiti SC", KaiTi, serif'
    c.lineJoin = 'round'
    c.lineWidth = 2.6
    for (const [i, letter] of text.entries()) {
      c.save()
      c.translate(320 + (i - (text.length - 1) / 2) * (amber ? 98 : 151), amber ? 194 : 138)
      c.rotate((rand() - 0.5) * 0.083)
      c.strokeStyle = '#fff2ce'
      c.strokeText(letter, 0, 1.6)
      c.fillStyle = amber ? '#133461' : '#580f18'
      c.fillText(letter, 0, 0)
      c.fillStyle = amber ? '#185896' : '#b9212d'
      c.fillText(letter, 0, 2.4)
      c.restore()
    }
  })
}

function boulder(spec: Marker) {
  const curve = new T.CatmullRomCurve3(
    spec.profile.map(([x, y]) => new T.Vector3(x, y, 0)),
    true,
    'catmullrom',
    0.4
  )
  const outline = curve.getPoints(44).slice(0, -1)
  const rand = randomSequence(3495)
  const vertices: number[] = [],
    indices: number[] = [],
    uv: number[] = [],
    colors: number[] = []
  // Two shells share their outer silhouette, with separate UVs so the rear
  // gets plain stone grain. A shallow crown keeps the reading face nearly flat.
  for (const side of [1, -1]) {
    const start = vertices.length / 3
    for (const [row, [r, d]] of [
      [0, 0.5],
      [0.62, 0.493],
      [0.86, 0.443],
      [0.958, 0.302],
      [1, 0],
    ].entries()) {
      for (const [i, p] of outline.entries()) {
        const u = 0.5 + (p.x - 0.5) * r,
          v = 0.45 + (p.y - 0.45) * r
        const relief = row === 3 ? (rand() - 0.5) * 0.09 : 0
        const depth = side * (d + relief) + (0.5 - v) * 0.123
        vertices.push((u - 0.5) * spec.width, spec.base + v * spec.height, depth * spec.thickness)
        uv.push(side > 0 ? u : u * 0.096, v)
        const value = 0.67 + 0.33 * Math.min(1, v * 3.4) + relief
        colors.push(value, value, value)
        if (!row) continue
        const j = start + row * outline.length + i,
          k = j + (i === outline.length - 1 ? 1 - outline.length : 1)
        const a = j - outline.length,
          b = k - outline.length
        indices.push(...(side > 0 ? [a, j, k] : [a, k, j]))
        if (row > 1) indices.push(...(side > 0 ? [a, k, b] : [a, b, k]))
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, new T.MeshLambertMaterial({ map: inscription(spec), vertexColors: true }))
}

function border(spec: Marker) {
  const b = new Batch(),
    rand = randomSequence(1283)
  const flowers = !spec.amber
  const [w, d] = spec.bed
  const ring = new T.CylinderGeometry(1, 0.975, 1, 26)
  b.add(ring, 0xc4b299, [0, 0.072, 0], [w / 2, 0.144, d / 2])
  b.add(ring, 0x69803d, [0, 0.154, 0], [w / 2 - 0.088, 0.092, d / 2 - 0.069])
  if (flowers) b.add(ring, 0x918476, [0, 0.343, 0], [1.46, 0.336, 0.69])
  const leaf = new T.OctahedronGeometry(1)
  for (let i = 0; i < 66; i++) {
    const a = (2 * Math.PI * i) / 66
    const x = Math.sin(a) * (w / 2 - 0.355),
      z = Math.cos(a) * (d / 2 - 0.185)
    const y = 0.248 + rand() * 0.063
    b.add(leaf, i % 3 ? 0x47804c : 0x6b993e, [x, y, z], [0.312, 0.237, 0.299])
    if (!flowers) continue
    for (let k = -1; k <= 1; k++) {
      const bx = x + rand() * 0.193 - 0.09,
        bz = z + rand() * 0.12 + k * 0.134
      b.add(leaf, i % 4 ? 0xffcd39 : 0xffeb77, [bx, y + 0.162 + rand() * 0.1, bz], [0.096, 0.086, 0.098])
    }
  }
  if (flowers) {
    const tilt = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), 0.84)
    b.box(0x494f4e, [0, 0.337, 1.681], [0.295, 0.166, 0.201], tilt)
    b.box(0xffedce, [0, 0.406, 1.748], [0.242, 0.032, 0.157], tilt)
  }
  return new T.Mesh(b.finish(), new T.MeshLambertMaterial({ vertexColors: true }))
}

export function campusStones() {
  const group = new T.Group(),
    boxes: Box[] = []
  group.name = 'ENV_CampusStones'
  const pieces = markers.map((spec) => {
    const y = grade(spec.x, spec.z)
    const stone = boulder(spec),
      bed = border(spec)
    const item = new T.Group()
    item.position.set(spec.x, y, spec.z)
    item.rotation.y = spec.rotation
    item.name = spec.name
    stone.castShadow = stone.receiveShadow = bed.receiveShadow = true
    item.add(stone, bed)
    group.add(item)
    // Short bands follow the oblique silhouette and leave the corners walkable.
    for (let i = -2; i <= 2; i++) {
      const k = Math.sqrt(1 - (Math.max(0, Math.abs(i) * 2 - 1) / 5) ** 2)
      for (const [w, h, d] of [
        [spec.width, spec.height + spec.base, spec.thickness],
        [spec.bed[0], 0.45, spec.bed[1]],
      ]) {
        const at = offset(spec, (w * i) / 5, 0)
        const box = footprint({ ...at, rotation: spec.rotation }, w / 5, h, d * k)
        box.y += y
        boxes.push(box)
      }
    }
    return { item, bed }
  })
  return {
    group,
    boxes,
    update(x: number, z: number) {
      for (const { item, bed } of pieces) {
        const d2 = (item.position.x - x) ** 2 + (item.position.z - z) ** 2
        item.visible = d2 < 112 ** 2
        bed.visible = d2 < 66 ** 2
      }
    },
  }
}
