import * as T from 'three'
import { Pattern, type Pt } from './outfitMesh'
import { section } from './lowerMesh'
import { trainer } from './lowerShoes'

type Vertex = [...Pt, color: number, light?: number]

const { sin, cos, PI, exp, max } = Math
const ease = T.MathUtils.smoothstep
const bell = (x: number) => exp(-x * x)
const navy = 0x333c59

// Half cross sections at key landmarks, from the cuff to the waistband.
// y, width, depth, side offset and fore-aft offset. The two legs have
// different knee lines: the right leg carries the weight of the pose.
export function tailoring(s: number) {
  const step = s > 0
  const leg = [
    [128, 48, 47, step ? 114 : 62, step ? 57 : -55],
    [142, 51, 49, step ? 114 : 62, step ? 56 : -55],
    [168, 59, 57, step ? 113 : 63, step ? 57 : -54],
    [198, 58, 58, step ? 111 : 64, step ? 56 : -54],
    [262, 60, 61, step ? 105 : 67, step ? 56 : -51],
    [350, 65, 69, step ? 97 : 70, step ? 62 : -43],
    [412, 65, 69, step ? 91 : 72, step ? 79 : -22],
    [465, 66, 71, step ? 88 : 75, step ? 87 : -11],
    [510, 69, 72, step ? 86 : 78, step ? 80 : -11],
    [600, 73, 79, step ? 85 : 83, step ? 57 : -10],
    [706, 78, 88, step ? 85 : 86, step ? 29 : -9],
    [790, 82, 98, 84, step ? 9 : -7],
    [823, 85, 101, 85, 0],
  ]
  const hip = [
    [823, 170, 101, 0, 0],
    [870, 169, 113, 0, -3],
    [895, 165, 111, 0, -3],
    [932, 156, 101, 0, -1],
    [970, 141, 94, 0, 0],
    [1000, 136, 93, 0, 0],
  ]
  function surface(u: number, y: number, off = 0): Vertex {
    const rise = ease(y, 823, 883)
    const [w, d, cx, cz] = section(y > 823 ? hip : leg, y)
    // Each ankle is a complete loop. Above the fork each loop opens into
    // a half ellipse, meeting the opposite side at the front and back seams.
    const angle = (u - 0.5) * PI * (2 - rise)
    const r = y > 823 ? w / (1 + cos((PI * rise) / 2)) : w
    const center = y > 823 ? w - r : cx
    const outer = cos(angle),
      front = -sin(angle)
    const inner = max(0, -outer),
      taper = ease(y, 132, 157) * (1 - ease(y, 778, 823))
    const fade = 1 - ease(y, 787, 823) * (1 - ease(y, 865, 910))
    const wave = angle * 7 + 0.7 * sin(y * 0.012 + s * 0.95)
    const ankle = bell((y - 172) / 57)
    let bulge =
      (2.2 * cos(4 * angle + 1.6 * sin(y * 0.008)) + 1.7 * sin(wave) + 0.85 * cos(11 * angle - 0.005 * y)) *
      taper
    bulge += ankle * ease(y, 133, 150) * (2.9 * cos(9 * angle + s * 0.8) + 1.4 * sin(13 * angle))
    let light = 1 + (0.13 * bulge) / 3
    // A narrow shadow below each raised fold and a broader shoulder above it.
    function fold(at: number, width: number, height: number, weight: number) {
      const k = (y - at) / width
      const ridge = bell(k) - 0.72 * bell((k + 1.28) * 1.18)
      bulge += height * weight * ridge
      light += weight * (0.26 * bell(k - 0.6) - 0.46 * bell((k + 1.05) * 1.3))
    }
    const knee = step ? 452 : 464
    const back = max(0, -front),
      face = max(0, front)
    fold(166 + 11 * outer + 7 * front * s, 9, 6, taper)
    fold(197 - 18 * outer + 14 * front, 11, 5.2, taper * (0.54 + 0.46 * front))
    fold(228 + 22 * outer * s - 10 * front, 14, 4.3, back + 0.35 * face)
    fold(knee - 36 + 25 * outer, 13, 5, back + face * 0.6)
    fold(knee + 3 - 24 * outer * s, 11, 6, back + 0.25 * face)
    fold(knee + 40 + 26 * outer, 16, 4.3, 0.68 * back + 0.55 * face)
    fold(565 + 46 * outer, 18, 3.2, face * 0.55)
    fold(758 + 49 * outer + 11 * s, 18, 4, face * taper)
    fold(798 - 28 * outer, 19, 4, back * taper)
    fold(854 + 52 * outer, 16, 2.3, fade * face)
    // Catch a narrow band of sky on the long front pleat.
    const crease = bell((u - 0.3 - 0.042 * sin(y * 0.009 + s)) / 0.041)
    bulge += (crease * 4.7 - 1.8 * bell((u - 0.252) / 0.034)) * taper
    light += 0.32 * crease * taper
    const radial = bulge + off
    const join = 1 - ease(y, 781, 823)
    const x = center + (r + radial) * outer
    const z = cz + (d + radial) * front
    const edge = 2 * outer + (step ? 1 : -1) * front
    const height = y + 4 * edge * ankle + 1.7 * fade * sin(2 * angle + s) * join
    light *= 1 - 0.47 * inner * join - 0.16 * back - 0.28 * ease(y, 905, 948)
    light += 0.16 * bell((u - 0.352 - 0.014 * sin(y * 0.013)) / 0.05) * taper
    light -= 0.25 * bell((y - 128) / 10)
    return [y >= 823 && (u === 0 || u === 1) ? 0 : s * x, height, z, navy, max(0.23, light)]
  }
  return surface
}

function trousers(m: Pattern, s: number) {
  const surface = tailoring(s)
  const levels = [
    128,
    131,
    138,
    144,
    149,
    ...Array.from({ length: 18 }, (_, i) => 154 + i * 5),
    250,
    259,
    270,
    286,
    310,
    336,
    355,
    ...Array.from({ length: 26 }, (_, i) => 366 + i * 7),
    552,
    567,
    588,
    608,
    629,
    650,
    670,
    688,
    704,
    ...Array.from({ length: 19 }, (_, i) => 714 + i * 6),
    823,
    828,
    834,
    839,
    845,
    851,
    858,
    866,
    875,
    885,
    896,
    910,
    927,
    950,
    966,
    980,
    1000,
  ]
  // Keep the side seam, pocket facings and cuff stitching attached to the
  // drape by sampling the same surface for all their stitch coordinates.
  m.patch(32, levels.length - 1, (u, v) => surface(u, levels[Math.round(v * (levels.length - 1))]), s < 0)
  const strip = (
    from: number,
    to: number,
    at: (y: number) => number,
    half: number,
    offset: number,
    ink: number
  ) => {
    const ys = [from, ...levels.filter((y) => y > from && y < to), to]
    m.patch(
      1,
      ys.length - 1,
      (u, v) => {
        const y = ys[Math.round(v * (ys.length - 1))]
        const p = surface(at(y) + (2 * u - 1) * half, y, offset)
        p[3] = ink
        return p
      },
      s < 0
    )
  }
  strip(135, 966, () => 0.5, 0.0065, 0.8, 0x20253f)
  strip(135, 966, () => 0.498, 0.0028, 1.15, 0x525e81)
  const pocket = (y: number) => {
    const aperture = 2 - ease(y, 823, 883)
    return 0.5 - (0.024 + 0.126 * ((y - 801) / 161) ** 1.17) / aperture
  }
  strip(801, 962, pocket, 0.008, 1.38, 0x191f37)
  strip(801, 962, (y) => pocket(y) - 0.0075, 0.0048, 1.82, 0x474e6d)
  m.patch(
    32,
    1,
    (u, v) => {
      const p = surface(u, 135 + 1.6 * v, 0.5)
      p[3] = 0x646e8f
      return p
    },
    s < 0
  )
  m.patch(
    32,
    1,
    (u, v) => {
      const p = surface(u, 128)
      p[0] -= s * v * 8 * cos(u * PI * 2 - PI)
      p[2] += v * 8 * sin(u * PI * 2 - PI)
      p[3] = 0x171a2d
      return p
    },
    s > 0
  )
}

export function lower(root: T.Group) {
  const m = new Pattern()
  for (const s of [-1, 1]) trousers(m, s)
  m.put(root, 'Uniform_Navy_track_pants')
  // The sneakers share one vertex buffer, index buffer and material.
  placeShoes(root, trainer(root))
}

export function placeShoes(root: T.Group, right: T.Mesh) {
  const left = right.clone()
  left.name = 'Uniform_Trainer_L'
  right.position.set(-0.062, 0, -0.055)
  right.rotation.y = -0.31
  left.position.set(0.114, 0, 0.057)
  left.rotation.y = 0.093
  root.add(left)
}
