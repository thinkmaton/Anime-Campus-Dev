import * as T from 'three'
import { AnimeBuildingMaterial } from '../shaders/materials'
import { Batch, paint, randomSequence, type Point } from './outdoorsGeometry'
import type { Box } from '../player/physics'

const brick = 0xc96648,
  ivory = 0xfff2d6,
  sill = 0xe4d8c3,
  rail = 0x344951
const blocks = [
  { x: -117, z: -243.7, width: 34, depth: 9.6, floors: 4, west: false },
  { x: -170.5, z: -230, width: 29.4, depth: 9.5, floors: 5, west: true },
]

// The same atlas supplies the recessed balcony doors, stairwell windows,
// small fans, grille bars and reflected tint on the entrance glazing.
function windows() {
  return paint(512, 256, (c) => {
    for (let i = 0; i < 2; i++) {
      const x = i * 192
      const sky = c.createLinearGradient(x, 0, x + 86, 226)
      sky.addColorStop(0, '#adcfdd')
      sky.addColorStop(0.4, i ? '#304155' : '#536c7b')
      sky.addColorStop(1, '#21374c')
      c.fillStyle = sky
      c.fillRect(x, 0, 192, 256)
      c.fillStyle = '#d1e5ee25'
      c.beginPath()
      c.moveTo(x + 32, 0)
      c.lineTo(x + 83, 0)
      c.lineTo(x + 183, 256)
      c.lineTo(x + 128, 256)
      c.fill()
      c.fillStyle = '#ebead8'
      for (const k of [0, 92, 186]) c.fillRect(x + k, 0, 6, 256)
      for (const y of [0, 68, 247]) c.fillRect(x, y, 192, 8)
      if (i) for (let j = 0; j < 10; j++) c.fillRect(x + 16 + j * 18, 0, 2, 256)
    }
    c.fillStyle = '#e1dfcb'
    c.fillRect(384, 0, 128, 256)
    c.fillStyle = '#576875'
    c.beginPath()
    c.arc(438, 67, 47, 0, Math.PI * 2)
    c.fill()
    c.lineWidth = 3
    c.strokeStyle = '#c3ced0'
    for (let i = 0; i < 6; i++) {
      c.beginPath()
      c.arc(438, 67, 6 + i * 8, 0, Math.PI * 2)
      c.stroke()
    }
    c.fillStyle = '#2d6789'
    c.fillRect(493, 34, 13, 9)
    c.fillStyle = '#364952'
    c.fillRect(384, 133, 128, 123)
    for (let j = 0; j < 10; j++) {
      c.fillStyle = '#9db2b3'
      c.fillRect(388, 137 + j * 12, 120, 7)
    }
  })
}

export function lakesideDorms(group: T.Group, boxes: Box[]) {
  const b = new Batch(),
    panes = new Batch(),
    rand = randomSequence(2102)
  for (const { x, z, width, depth, floors, west } of blocks) {
    const h = floors * 3.5,
      half = width / 2
    // Local u runs across the facade, v points out towards the lake.
    function point(u: number, y: number, v: number): Point {
      const dz = v + depth / 2
      return west ? [x + dz, y, z - u] : [x + u, y, z + dz]
    }
    function rect(color: number, u: number, y: number, v: number, w: number, rise: number, d: number) {
      b.box(color, point(u, y, v), west ? [d, rise, w] : [w, rise, d])
    }
    function solid(u: number, v: number, w: number, d: number, height: number) {
      const [px, y, pz] = point(u, height / 2, v)
      boxes.push({ x: px, y, z: pz, w: west ? d : w, d: west ? w : d, h: height })
    }
    function pane(u: number, y: number, v: number, w: number, rise: number, index: number) {
      const l = [0, 0.375, 0.75, 0.75][index] + 0.003,
        r = l + (index < 2 ? 0.369 : 0.244)
      const bottom = index === 2 ? 0.505 : 0.005,
        top = index === 3 ? 0.47 : 0.995
      const a = u - w / 2,
        c = u + w / 2
      panes.quad(0xffffff, point(a, y, v), point(c, y, v), point(c, y + rise, v), point(a, y + rise, v), [
        l,
        bottom,
        r,
        bottom,
        r,
        top,
        l,
        top,
      ])
    }
    const bays = west ? 7 : 5,
      pitch = 4,
      span = bays * pitch
    solid(0, -depth / 2, width, depth, h + 0.5)
    rect(brick, 0, h / 2, -depth / 2 - 0.475, width, h, depth - 0.95)
    rect(0xb1afa3, 0, 0.34, -depth / 2, width + 0.03, 0.68, depth)
    for (const s of [-1, 1]) {
      const w = half - span / 2
      rect(brick, s * (half - w / 2), h / 2, -0.64, w, h, 0.61)
      for (let k = 0; k < floors; k++) {
        const y = k * 3.5
        // Side windows in the stair bays and the white lines turning the corners.
        const u = s * (half + 0.009)
        const pos = (v: number, height: number) => point(u, y + height, v)
        panes.quad(
          0xffffff,
          pos(-6.55, 1.12),
          pos(-3.27, 1.12),
          pos(-3.27, 2.71),
          pos(-6.55, 2.71),
          [0.378, 0, 0.747, 0, 0.747, 1, 0.378, 1]
        )
        if (w > 2) {
          pane(s * (span / 2 + 0.87), y + 0.48, -0.326, 1.24, 2.54, 1)
          rect(ivory, s * (span / 2 + 0.87), y + 0.39, -0.23, 1.32, 0.14, 0.32)
        }
      }
    }
    for (let k = 0; k < floors; k++) {
      const y = k * 3.5
      rect(ivory, 0, y + 0.097, -depth / 2, width + 0.128, 0.191, depth + 0.14)
      rect(0xac5941, 0, y + 3.263, -0.485, span, 0.181, 0.97)
      for (let j = 0; j < bays; j++) {
        const u = (j - (bays - 1) / 2) * pitch
        // On the return walk, the backs have smaller barred windows and
        // individual projecting sills instead of continuous galleries.
        pane(u, y + 0.985, -depth - 0.017, 2.182, 1.72, 1)
        rect(sill, u, y + 0.936, -depth - 0.066, 2.343, 0.085, 0.198)
        rect(ivory, u, y + 2.756, -depth - 0.066, 2.343, 0.104, 0.268)
        rect(brick, u - pitch / 2 + 0.1, y + 1.725, -0.512, 0.2, 3.45, 1.024)
        if (j === Math.floor(bays / 2) && !k) {
          rect(rail, u, 1.533, -0.72, 3.34, 2.895, 0.256)
          pane(u, 0.183, -0.569, 2.778, 2.579, 0)
          for (const s of [-1, 1]) rect(0xdaba7a, s * 0.131, 1.402, -0.48, 0.055, 0.614, 0.122)
          rect(ivory, u, 2.994, -0.01, 4.3, 0.18, 2.04)
          rect(0x246753, u, 2.998, 1.021, 4.32, 0.106, 0.042)
          rect(0xffedaf, u, 2.889, 0.42, 1.016, 0.046, 0.243)
          rect(0xc0bcad, u, 0.09, 0.42, 3.93, 0.18, 1.04)
          solid(u, 0.42, 3.93, 1.04, 0.18)
          continue
        }
        pane(u - 0.16, y + 0.238, -0.931, 2.293, 2.601, (j + k) % 4 === 1 ? 1 : 0)
        rect(0xd8dcd5, u + 1.46, y + 2.27, -0.604, 0.79, 0.63, 0.526)
        pane(u + 1.46, y + 1.967, -0.332, 0.774, 0.608, 2)
        rect(brick, u, y + 0.535, -0.072, 3.808, 0.886, 0.143)
        rect(ivory, u, y + 0.982, -0.048, 3.81, 0.094, 0.231)
        if (west || k === 0) {
          rect(rail, u, y + 1.182, -0.045, 3.83, 0.048, 0.052)
          for (let l = -1; l <= 1; l++) rect(rail, u + l * 1.36, y + 1.09, -0.049, 0.036, 0.214, 0.047)
        }
        if (!k || rand() < 0.43) continue
        rect(sill, u, y + 2.868, -0.194, 3.89, 0.028, 0.026)
        for (let l = 0; l < 2; l++) {
          const tint = [0xede2c4, 0xc4e4f0, 0x658db3, 0xeee9e9][Math.floor(rand() * 4)]
          rect(tint, u - 0.953 + l * 0.617, y + 2.454, -0.191, 0.503, 0.837, 0.051)
          if (l === 0 && (k + j) % 2 === 1) {
            rect(tint, u - 0.953, y + 2.676, -0.21, 0.724, 0.246, 0.062)
            rect(0x416486, u - 0.953, y + 2.825, -0.223, 0.194, 0.057, 0.056)
          }
        }
      }
      rect(brick, span / 2 - 0.093, y + 1.725, -0.512, 0.2, 3.45, 1.024)
    }
    rect(brick, 0, h + 0.228, -depth / 2, width, 0.472, depth)
    rect(ivory, 0, h + 0.51, -depth / 2, width + 0.24, 0.124, depth + 0.28)
    rect(brick, span * 0.2, h + 1.08, -depth * 0.6, 5.51, 1.45, 4.69)
    rect(sill, span * 0.2, h + 1.855, -depth * 0.6, 5.81, 0.149, 4.99)
    for (const u of [-1.77, -0.44, 0.89]) pane(span * 0.2 + u, h + 0.868, -depth * 0.6 + 2.36, 1.06, 0.59, 3)
    for (const u of [-span / 2, span / 2, span * 0.31]) {
      b.beam(0xc1c6b6, point(u, 0, 0.113), point(u, h + 1, 0.113), 0.082, 6)
    }
    if (west) {
      const slant = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), -0.4)
      b.box(0x317456, point(0, h + 0.077, 0.27), [1.14, 0.136, width + 0.16], slant)
      rect(0x194c49, 0, h - 0.156, 0.793, width + 0.18, 0.11, 0.091)
    }
  }
  const building = new T.Mesh(b.finish(), AnimeBuildingMaterial())
  building.name = 'LakesideResidence'
  building.castShadow = building.receiveShadow = true
  const glazing = new T.Mesh(panes.finish(), new T.MeshBasicMaterial({ map: windows(), side: T.DoubleSide }))
  glazing.name = 'LakesideWindows'
  group.add(building, glazing)
  return glazing
}
