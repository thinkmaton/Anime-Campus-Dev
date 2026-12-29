import { GameHair, lockPlan } from './gameHair'
import { clip, ribbon } from './ribbon'
import * as T from 'three'
import {
  abs,
  bell,
  C,
  cos,
  fade,
  max,
  min,
  mix,
  PI,
  pigment,
  pow,
  Quilt,
  sin,
  sqrt,
  track,
  V,
} from './surface'
const radians = PI / 180
const rings = [
  [0, 50, 59, -17],
  [31, 77, 81, -15],
  [58, 91, 97, -14],
  [82, 101, 110, -10],
  [111, 108, 119, -8],
  [140, 111, 122, -8],
  [163, 111, 120, -8],
  [183, 108, 115, -9],
  [202, 101, 106, -10],
  [218, 91, 95, -11],
  [231, 78, 81, -11],
  [242, 64, 66, -10],
  [251, 45, 49, -10],
  [257, 23, 27, -10],
  [259, 0.24, 0.24, -10],
]
export function scalp(y: number, a: number, extra = 0) {
  const w = track(rings, y, 1),
    z = track(rings, y, 2)
  return V((w + extra) * sin(a), y, (z + extra) * cos(a) + track(rings, y, 3))
}
// A lock is a lenticular sweep along a spatial spline. The surface normal
// hint follows the skull on the bangs and turns with the tail.
export type LockPoint = [x: number, y: number, z: number, width: number, depth: number]

function dye(p: T.Vector3, side: number, facing: number, id: number, v: number, gloss: number) {
  const w = p.x,
    h = p.y
  const variation = 0.08 * sin(id * 413.9)
  const light = fade(88, 243, h + 0.12 * w)
  const edge = pow(abs(side), 3)
  const strand = C(0x2c2339)
    .lerp(C(0x594058), light)
    .lerp(C(0x251e38), 0.15 + 0.32 * edge)
  strand.lerp(C(0x433354), fade(192, 249, h) * 0.6)
  const band = h - 194 + 0.0019 * w * w + sin(p.z * 0.043 + w * 0.06) * 4.1 + 4 * sin(id * 3.9) + side * 4
  const soft = bell(band / 15) + 0.42 * bell((h - 249 + w * 0.4) / 26)
  const hot = fade(0.35, 0.8, cos(id * 2.36) + side * 0.35)
  const rough = 0.5 + 0.5 * sin(4.7 * side + id)
  const spec = bell((band - 1.5 * rough) / 4.8) * (0.24 + 0.7 * hot) * (0.25 + 0.75 * rough)
  strand.lerp(C(0xa17b8c), (0.21 * soft + 0.66 * spec) * gloss * (1 - edge * 0.8))
  const amber = fade(45, 115, w) * fade(-35, 70, h)
  strand.lerp(C(0x955467), 0.2 * amber)
  if (h < 45) strand.lerp(C(0x643849), 0.35 * (1 - fade(-169, 45, h)))
  strand.multiplyScalar(
    (0.98 + variation + 0.066 * sin(7 * side + id)) * (1 - 0.34 * edge) * (0.77 + 0.23 * max(0, facing))
  )
  if (v > 0.94) strand.multiplyScalar(1 - 0.27 * fade(0.94, 1, v))
  return strand
}
export function tress(
  mesh: Quilt,
  knots: LockPoint[],
  hint: T.Vector3,
  id: number,
  options: {
    div?: number
    facets?: number
    gloss?: number
    ink?: Quilt
    around?: boolean
    transport?: boolean
  } = {}
) {
  const plan = mesh instanceof GameHair ? lockPlan(id) : undefined
  if (plan === null) return
  const { facets = 12, gloss = 1, ink, around = false } = options
  const div = plan?.[0] ?? options.div ?? 22
  const curve = new T.CatmullRomCurve3(
    knots.map(([x, y, z]) => V(x, y, z)),
    false,
    'catmullrom',
    0.52
  )
  const section = knots.map(([, y, , w, d], i) => [i / (knots.length - 1), w, d])
  const lastAxis = V()
  const bands = Array.from({ length: div + 1 }, (_, i) => {
    const v = i / div,
      p = curve.getPoint(v),
      t = curve.getTangent(v)
    const n = around ? V(p.x, (p.y - 141) * 0.93, p.z + 9).normalize() : hint
    // Parallel transport around the tie, where the lock turns through
    // nearly a right angle. A fixed up vector would flip a ring inside out.
    const across =
      options.transport && i > 0
        ? lastAxis.clone().addScaledVector(t, -t.dot(lastAxis)).normalize()
        : V().crossVectors(n, t).normalize()
    lastAxis.copy(across)
    const out = V().crossVectors(t, across).normalize()
    return { p, across, out, w: max(0.07, track(section, v, 1)), d: max(0.09, track(section, v, 2)) }
  })
  if (plan) {
    const [, acrossCount, closed] = plan
    const highlight = id <= 10 || id === 51 || id === 52
    const tile = highlight ? id % 2 : 2
    const top = bands.findIndex(({ p }) => p.y < 194 - p.x * p.x * 0.0019)
    mesh.sheet(
      acrossCount,
      div,
      (u, v) => {
        const { p, across, out, w, d } = bands[Math.round(v * div)]
        const side = closed ? sin(u * 2 * PI) : 2 * u - 1
        const face = closed ? cos(u * 2 * PI) : sqrt(max(0, 1 - side * side))
        const knot = id === 76 ? 0.7 + 0.3 * fade(0.19, 0.38, v) : 1
        const point = p
          .clone()
          .addScaledVector(across, side * w * knot)
          .addScaledVector(out, d * face * knot)
        const color = dye(point, 0, face, id, v, gloss * 0.14).multiplyScalar(6.0)
        const tx = (tile * 80 + 40 + 35 * side) / 256
        const ty = highlight ? 0.5 + ((top - 0.4) / div - v) * 0.77 : 1 - v
        return [point, color, tx, ty]
      },
      true
    )
    return
  }
  mesh.sheet(
    facets,
    div,
    (u, v) => {
      const { p, across, out, w, d } = bands[Math.round(v * div)]
      const a = u * 2 * PI,
        side = sin(a)
      const place = p
        .clone()
        .addScaledVector(across, side * w)
        .addScaledVector(out, cos(a) * d)
      const color = dye(place, side, cos(a), id, v, gloss)
      return [place, color]
    },
    true
  )
  if (!ink) return
  // Curved highlights split along the direction of growth with fine ink
  // filaments on the shadowed edge. Both sit on the same sampled surface.
  function line(offset: number, start: number, end: number, width: number, color: number, wiggle = 0) {
    const i0 = Math.round(div * start),
      i1 = Math.round(div * end)
    if (i1 <= i0) return
    ink!.sheet(1, i1 - i0, (u, v) => {
      const { p, across, out, w, d } = bands[i0 + Math.round(v * (i1 - i0))]
      const x =
        offset + wiggle * sin(v * PI) + ((u - 0.5) * width * (0.01 + pow(sin(v * PI), 0.6))) / max(1, w)
      return [
        p
          .clone()
          .addScaledVector(across, x * w)
          .addScaledVector(out, sqrt(max(0, 1 - x * x)) * d + 0.17),
        C(color),
      ]
    })
  }
  line(0.84, 0.25, 0.98, 0.56, 0x281c31)
  if (id % 3 !== 0) line(-0.69, 0.11, 0.81, 0.68, 0x765061, 0.07)
  if (id % 2 === 0) line(-0.47, 0.32, 0.69, 0.34, 0x896675, -0.08)
  const bright = bands.findIndex(({ p }) => p.y < 194 - p.x * p.x * 0.0019)
  if (bright > 1 && bright < div - 3 && gloss > 0.6) {
    const v = (bright - 0.5) / div
    line(0.08, v - 0.055, v + 0.049, 2.2, 0xb8949e)
    line(-0.13, v - 0.026, v + 0.027, 0.93, 0xc0999b)
  }
}
export function crown(q: Quilt) {
  const game = q instanceof GameHair
  q.sheet(game ? 22 : 90, game ? 8 : 42, (u, v) => {
    const a = PI * (2 * u - 1)
    const floor =
      176 - 82 * fade(0.49, 1.25, abs(a)) - 76 * fade(1.49, 2.57, abs(a)) + 21 * bell((abs(a) - 1.53) / 0.24)
    const y = mix(floor, 259, sin(v * PI * 0.5)),
      p = scalp(y, a, game ? 1.35 : 0)
    const light = fade(38, 191, y)
    const vein = cos(a * 26 + v * 16 + 2 * sin(a * 18))
    const color = C(0x241c31)
      .lerp(C(0x443449), light)
      .multiplyScalar(0.98 + 0.032 * vein)
    return game ? [p, color, 0.97, 0.5] : [p, color]
  })
}
type Bang = [number, number, number, number, number]
export function fringe(q: Quilt, ink: Quilt) {
  let id = 0
  const lock = (sections: Bang[]) => {
    const knots = sections.map(([y, a, w, r, d]): LockPoint => {
      const p = scalp(y, a * radians, r)
      return [p.x, p.y, p.z, w, d]
    })
    tress(q, knots, V(0, 0, 1), ++id, { around: true, ink, div: 26 })
  }
  // The long, parted front follows the curvature above the brows. Separate
  // the points to show the eyes through the small gaps on either side.
  lock([
    [257, -28, 5, 1, 2],
    [241, -33, 31, 2, 5],
    [205, -38, 33, 2, 6],
    [167, -42, 29, 3, 7],
    [125, -48, 14, 3, 6],
    [92, -51, 0.2, 9, 0.24],
  ])
  lock([
    [256, -4, 7, 1, 2],
    [238, 18, 36, 2, 6],
    [204, 24, 36, 4, 6],
    [173, 27, 31, 3, 6],
    [144, 34, 20, 3, 6],
    [115, 42, 0.1, 5, 0.21],
  ])
  lock([
    [255, -17, 6, 1, 3],
    [233, -4, 28, 3, 6],
    [194, 5, 30, 4, 8],
    [159, 8, 23, 6, 6],
    [142, 7, 11, 6, 4],
    [119, 1, 0.18, 7, 0.24],
  ])
  lock([
    [254, -71, 2, 1, 2],
    [239, -63, 19, 1, 4],
    [203, -66, 27, 5, 7],
    [163, -64, 24, 4, 8],
    [121, -58, 12, 4, 4],
    [103, -56, 0.25, 9, 0.28],
  ])
  lock([
    [254, 46, 2, 1, 1],
    [236, 56, 26, 2, 6],
    [206, 60, 28, 3, 6],
    [157, 63, 21, 3, 6],
    [115, 59, 10, 9, 4],
    [87, 55, 0.23, 17, 0.2],
  ])
  lock([
    [257, -16, 4, 3, 2],
    [242, -18, 18, 7, 5],
    [216, -21, 21, 9, 5],
    [178, -26, 19, 10, 6],
    [149, -31, 9, 9, 4],
    [124, -39, 0.2, 10, 0.3],
  ])
  lock([
    [254, -22, 5, 3, 3],
    [228, -12, 20, 10, 5],
    [195, -10, 22, 11, 6],
    [173, -10, 18, 12, 5],
    [148, -12, 11, 12, 4],
    [127, -18, 0.18, 8, 0.21],
  ])
  lock([
    [255, -8, 3, 4, 3],
    [234, 6, 20, 11, 6],
    [203, 11, 18, 12, 5],
    [168, 15, 15, 12, 4],
    [143, 22, 9, 10, 4],
    [126, 29, 0.1, 8, 0.21],
  ])
  lock([
    [250, 6, 4, 3, 2],
    [234, 23, 18, 10, 5],
    [202, 36, 21, 9, 5],
    [173, 45, 13, 10, 4],
    [141, 48, 0.15, 11, 0.31],
  ])
  lock([
    [252, -31, 2, 5, 2],
    [228, -37, 14, 10, 5],
    [191, -45, 15, 11, 5],
    [150, -46, 11, 9, 3],
    [122, -44, 0.15, 12, 0.21],
  ])
  // Slender fringe subdivisions and two loose flyaways.
  lock([
    [227, -16, 2, 11, 1],
    [190, -18, 4.5, 16, 1.2],
    [154, -22, 4.5, 15, 1],
    [132, -27, 0.1, 12, 0.1],
  ])
  lock([
    [225, 5, 1, 12, 1],
    [192, 2, 5.5, 15, 1.4],
    [149, 1, 3.6, 15, 1.4],
    [118, -3, 0.11, 10, 0.15],
  ])
  lock([
    [247, 0, 1, 8, 1],
    [226, 16, 6, 17, 1.5],
    [188, 25, 4, 16, 1.5],
    [153, 30, 0.1, 12, 0.16],
  ])
  lock([
    [235, -29, 1, 12, 1],
    [209, -30, 3.4, 17, 1],
    [171, -31, 2.7, 16, 1],
    [144, -33, 0.1, 13, 0.1],
  ])
}
export function sides(q: Quilt, ink: Quilt) {
  for (const sign of [-1, 1]) {
    // Pulled-back hair from the lower nape to the crown knot.
    for (let j = 0; j < 8; j++) {
      const begin = 1.32 + j * 0.245
      const path: LockPoint[] = []
      for (let k = 0; k <= 6; k++) {
        const t = k / 6
        const a = mix(begin, 3.09, pow(t, 2.38))
        const base = 19 + 88 * (1 - fade(1.24, 2.72, begin))
        const y = mix(base, 188, t) + sin(t * PI) * j * 0.84
        const pos = scalp(y, a * sign, -0.8 + sin(t * PI) * 4.5)
        path.push([pos.x, y, pos.z, 0.1 + (15 - j * 0.48) * sin(t * PI), 0.16 + 3.9 * pow(sin(t * PI), 0.35)])
      }
      tress(q, path, V(sign, 0, -1), j + 25, { around: true, div: 21, facets: 10, gloss: 0.54 })
    }
    for (let j = -3; j < 6; j++) {
      const pts: LockPoint[] = []
      for (let k = 0; k <= 6; k++) {
        const t = k / 6
        const a = mix(max(0.91, 1 + j * 0.28), 3.09, t)
        const y =
          mix(j < 0 ? 194 - j * 5 : 245 - j * 2.7, 191, t) -
          (j < 0 ? 27 + (-j - 1) * 18 : (4 - j) * 11) * sin(PI * t)
        const pos = scalp(y, sign * a, 3 + 1.5 * sin(PI * t))
        pts.push([pos.x, y, pos.z, 5 + 18 * sin(t * PI), 2.9 + 2 * sin(t * PI)])
      }
      tress(q, pts, V(sign, 0, -1), j + 42, { around: true, div: 23, facets: 12, gloss: 0.82, ink })
    }
    const side = (knots: LockPoint[], id: number) => {
      for (const k of knots) k[0] *= sign
      tress(q, knots, V(0.66 * sign, 0, 0.74), id, { ink, div: 28 })
    }
    side(
      [
        [89, 183, 57, 7, 4],
        [95, 150, 59, 22, 7],
        [95, 114, 59, 18, 6],
        [93, 83, 55, 10, 4],
        [94, 56, 58, 0.14, 0.21],
      ],
      60
    )
    side(
      [
        [84, 188, 67, 3, 1],
        [108, 165, 46, 12, 5],
        [112, 130, 36, 13, 4],
        [106, 92, 34, 8, 3],
        [97, 71, 36, 0.1, 0.2],
      ],
      59
    )
    side(
      [
        [62, 226, 68, 4, 4],
        [90, 196, 67, 22, 7],
        [102, 145, 55, 19, 7],
        [99, 92, 57, 14, 6],
        [93, 45, 64, 11, 6],
        [88, 11, 64, 6, 4],
        [94, -18, 55, 0.12, 0.14],
      ],
      51
    )
    side(
      [
        [68, 213, 77, 3, 3],
        [83, 181, 84, 18, 6],
        [86, 147, 83, 11, 5],
        [86, 107, 77, 10, 4],
        [82, 76, 79, 7, 4],
        [79, 49, 83, 3, 2],
        [72, 26, 82, 0.12, 0.14],
      ],
      52
    )
    side(
      [
        [83, 197, 78, 3, 2],
        [101, 163, 63, 12, 6],
        [109, 118, 43, 9, 5],
        [103, 81, 40, 8, 3],
        [98, 52, 45, 4, 2],
        [103, 28, 49, 0.11, 0.12],
      ],
      53
    )
    side(
      [
        [82, 183, 85, 1, 1],
        [76, 146, 95, 3, 1],
        [80, 103, 87, 1.6, 0.68],
        [76, 58, 84, 0.14, 0.12],
      ],
      54
    )
    side(
      [
        [97, 176, 63, 1, 1],
        [112, 140, 51, 4, 1.6],
        [116, 101, 45, 1, 0.5],
        [109, 75, 47, 0.12, 0.12],
      ],
      55
    )
    side(
      [
        [105, 123, 44, 1, 1],
        [98, 79, 69, 3, 1.7],
        [95, 29, 65, 2.5, 1],
        [105, -8, 60, 0.11, 0.14],
      ],
      56
    )
    side(
      [
        [90, 133, -37, 4, 4],
        [96, 90, -51, 13, 7],
        [83, 55, -61, 12, 6],
        [62, 20, -62, 8, 5],
        [50, 4, -56, 0.1, 0.18],
      ],
      58
    )
    side(
      [
        [94, 105, -30, 4, 2],
        [99, 83, -32, 7, 4],
        [94, 60, -46, 9, 4],
        [83, 25, -46, 6, 3],
        [85, 4, -56, 0.14, 0.2],
      ],
      57
    )
  }
  ink.stroke(
    [
      [-29, 226, 79],
      [-8, 253, 66],
      [19, 265, 46],
      [55, 249, 15],
      [70, 222, -17],
    ],
    1.65,
    0x533b4f,
    34
  )
  ink.stroke(
    [
      [-29, 233, 79],
      [-15, 248, 78],
      [14, 259, 68],
      [30, 252, 58],
    ],
    0.52,
    0x735571,
    22
  )
}
export function hair(root: T.Group, game = false) {
  if (game) {
    const q = new GameHair()
    crown(q)
    sides(q, q)
    fringe(q, q)
    ponytail(q, q)
    q.finish(root)
    ribbon(root, true)
    clip(root, true)
    return
  }
  const cap = new Quilt(),
    front = new Quilt(),
    ink = new Quilt()
  crown(cap)
  sides(cap, ink)
  fringe(front, ink)
  const tail = new Quilt()
  ponytail(tail, ink)
  ribbon(root)
  clip(root)
  const material = pigment('Midnight plum')
  tail.add(root, 'Ponytail', material)
  cap.add(root, 'Crown', material)
  front.add(root, 'Fringe', material)
  ink.add(root, 'Flyaways', material)
}

export function ponytail(q: Quilt, ink: Quilt) {
  // The tied mass opens into a long S curve, broken into layers and tapered tips.
  const path: LockPoint[] = [
    [1, 180, -116, 19, 18],
    [2, 191, -151, 33, 29],
    [12, 192, -188, 45, 34],
    [38, 145, -217, 52, 36],
    [59, 63, -223, 54, 38],
    [88, -28, -204, 57, 34],
    [106, -96, -197, 50, 29],
    [100, -156, -208, 29, 18],
    [77, -204, -224, 0.1, 0.2],
  ]
  const width = V(0.22, 0, 1)
  tress(q, path, V(0, 1, 0.7), 76, { div: 45, facets: 20, gloss: 0.62 })
  for (let j = 0; j < 12; j++) {
    const a = (j * 2 * PI) / 12,
      loose = j % 3 === 0
    const knots = path.map(([x, y, z, w, d], k): LockPoint => {
      const v = k / (path.length - 1)
      const wave = sin(a * 4.6 + v * 5.8)
      const side = cos(a + 0.38 * v + 0.15 * wave)
      const depth = sin(a + 0.38 * v + 0.15 * wave)
      const flare = 1 + fade(0.69, 1, v) * 0.65
      const size = (loose ? 13 : 22) * pow(sin(PI * v), 0.43) * (0.37 + 0.63 * fade(0.18, 0.47, v))
      const tail = fade(0.49, 1, v)
      return [
        x + side * (w + 17 * tail) * flare + tail * wave * 23,
        y + depth * (1 - fade(0, 0.56, v)) * d + tail * 26 * sin(a * 5.55) + 3 * wave,
        z + (depth * (d + tail * 17) + 9 * wave) * fade(0, 0.39, v) + tail * 13 * cos(5 * v + j),
        0.21 + size * (1 + 0.16 * wave),
        0.16 + size * 0.52,
      ]
    })
    tress(q, knots, V(0.75 * cos(a), 0.1, 1), j + 80, {
      div: 38,
      transport: true,
      facets: 10,
      gloss: 0.76,
      ink: j % 3 ? ink : undefined,
    })
  }
  tress(
    q,
    [
      [1, 183, -112, 11, 8],
      [9, 220, -158, 28, 16],
      [31, 211, -193, 30, 20],
      [62, 160, -211, 34, 16],
      [92, 81, -196, 24, 13],
      [124, 5, -172, 23, 12],
      [157, -57, -166, 15, 9],
      [170, -119, -179, 8, 7],
      [159, -163, -184, 0.17, 0.11],
    ],
    V(0.64, 0, 0.84),
    24,
    { ink, div: 40 }
  )
  tress(
    q,
    [
      [9, 202, -141, 3, 3],
      [34, 224, -174, 15, 8],
      [74, 188, -196, 16, 12],
      [93, 126, -184, 11, 5],
      [94, 54, -168, 7, 4],
      [104, 9, -156, 0.18, 0.15],
    ],
    V(0.6, 0, 0.8),
    28,
    { ink, div: 28 }
  )
  tress(
    q,
    [
      [60, 115, -186, 2, 2],
      [114, 64, -166, 8, 6],
      [163, 19, -156, 8, 5],
      [187, -22, -167, 5, 3],
      [190, -73, -179, 0.1, 0.11],
    ],
    width,
    77,
    { ink }
  )
  ink.stroke(
    [
      [72, 108, -207],
      [130, 72, -195],
      [194, 5, -180],
      [199, -43, -183],
      [179, -98, -192],
    ],
    0.95,
    0x643f53,
    32
  )
  ink.stroke(
    [
      [48, 185, -241],
      [75, 118, -274],
      [64, 52, -267],
      [71, -44, -250],
      [77, -116, -245],
    ],
    1.12,
    0x443048,
    28
  )
}
