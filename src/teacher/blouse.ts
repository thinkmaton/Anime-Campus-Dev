import type { Group } from 'three'
import { Pattern, blend, color, gauss, mix, smooth, type Pt, type Sample } from '../atelier/outfitMesh'
import { track } from '../atelier/surface'
import { foldedArms } from './blouseArms'
const { sin, cos, abs, PI, sqrt, max } = Math
const tau = 2 * PI
const peach = 0xffe0cd
const warm = 0xf3ad99
const milk = 0xfffcfa
const lilac = 0xbdbadd

// The neckline is drawn on a continuous skin surface from the shoulder
// caps up to the chin. Dimensions in mm relative to the soles.
const shoulders = [
  // y, half-width, front and back radii, centre
  [1150, 142, 105, 93, -2],
  [1188, 144, 97, 87, -2],
  [1218, 189, 91, 79, -3],
  [1245, 207, 88, 85, -4],
  [1266, 206, 83, 81, -5],
  [1282, 199, 77, 76, -6],
  [1297, 184, 71, 70, -7],
  [1307, 162, 65, 66, -8],
  [1312, 132, 61, 62, -8],
  [1317, 108, 59, 59, -8],
  [1323, 85, 56, 56, -9],
  [1332, 65, 53, 53, -9],
  [1347, 52, 49, 49, -10],
  [1366, 47, 46, 46, -10],
  [1396, 46, 45, 46, -10],
  [1419, 47, 46, 47, -10],
  [1428, 47, 46, 47, -10],
]
function clavicle(x: number, y: number) {
  const center = 1303 + 8.5 * sin(abs(x) * 0.022 - 0.89) - abs(x) * 0.055
  return gauss(y - center, 5.5) * smooth(6, 26, abs(x)) * smooth(140, 89, abs(x))
}
function depth(x: number, y: number, front = true) {
  const width = track(shoulders, y, 1),
    rad = track(shoulders, y, front ? 2 : 3)
  const z = track(shoulders, y, 4)
  const round = sqrt(max(0, 1 - (x / width) ** 2))
  const rise = front ? 1.75 * clavicle(x, y) - 2.6 * gauss(x, 16) * gauss(y - 1299, 9) : 0
  // Under the join between the gathered sleeve and the bodice the
  // deltoid flattens to the armhole, before rounding up into the shoulder.
  const join = gauss(abs(x) - 139, 39) * smooth(1279, 1246, y)
  return z + (front ? 1 : -1) * (rad + rise) * round * (1 - 0.24 * join)
}
const tilt = (x: number) => 0.044 * x
function yoke(m: Pattern) {
  m.patch(
    80,
    54,
    (u, v) => {
      const a = (u - 0.5) * tau
      const y = 1150 + 278 * v
      const x = sin(a) * track(shoulders, y, 1)
      const front = cos(a) > 0
      const z = depth(x, y, front)
      const collarbone = clavicle(x, y)
      const tendon = gauss(abs(x) - (y - 1275) * 0.32, 6) * gauss(y - 1336, 45)
      const neck = gauss(y - 1408, 38)
      const flush = gauss(abs(x) - 161, 38) * gauss(y - 1262, 48)
      const shadow = gauss(abs(x) - 67, 28) * gauss(y - 1331, 48)
      const skin = blend(
        peach,
        warm,
        flush * 0.34 + neck * 0.3 + shadow * 0.34 + (front ? 0.18 * tendon + 0.15 * clavicle(x, y - 6) : 0.1)
      )
      return [x, y + tilt(x) * smooth(1392, 1330, y), z, skin, 1 + 0.055 * collarbone - 0.13 * neck]
    },
    false,
    true
  )
}

// Trace the trim directly over the shoulder surface so the satin straps
// and the two halves of the necklace remain flush in profile.
function jewelry(m: Pattern) {
  for (const side of [-1, 1]) {
    const chain: Pt[] = []
    for (let i = 0; i <= 34; i++) {
      const t = i / 34,
        y = mix(1277, 1349, t)
      const x = side * (48 * (1 - (1 - t) ** 1.58))
      chain.push([x, y + tilt(x), depth(x, y) + 1.2])
    }
    chain.push(
      [side * 51, 1350, 1],
      [side * 51, 1350, -14],
      [side * 46, 1350, -30],
      [side * 33, 1351, -47],
      [side * 18, 1351, -55],
      [0, 1351, -59]
    )
    m.line(chain, 0.82, 0xc99561, 6)
    for (const k of [4, 9, 14, 19, 24, 29, 34]) m.bead(chain[k], [1, 1, 1], 0xffefbd, 6)

    const strap: Sample = (u, v) => {
      const x = side * (97 + 12 * sin(PI * v) + 2 * cos(PI * v)) + (u - 0.5) * 6
      const path = (v - 0.5) * PI
      let bottom = 1231,
        top = 1320
      for (let i = 0; i < 14; i++) {
        const mid = (bottom + top) * 0.5
        if (track(shoulders, mid, 1) > abs(x)) bottom = mid
        else top = mid
      }
      const y = bottom - 94 * sin(path) ** 2
      const z = depth(x, y, v < 0.5)
      const sign = v < 0.5 ? 1 : -1
      return [
        x,
        y + tilt(x) + 1.55 * cos(path),
        z + sign * 1.4 * abs(sin(path)),
        u === 0 || u === 1 ? 0x28182a : 0x433449,
      ]
    }
    m.patch(5, 64, strap, false, false)
    const stitch = Array.from({ length: 51 }, (_, i) => {
      const [x, y, z] = strap(0.28, i / 50)
      return [x, y + 0.6 * sin((i * PI) / 50), z + 0.52 * cos((i * PI) / 50)] as Pt
    })
    m.line(stitch, 0.3, 0x766579, 4)
  }
  const z = depth(0, 1273) + 2
  m.bead([0, 1277, z], [1.8, 2.4, 1.4], 0xc58b53)
  m.bead([0, 1272, z], [4.7, 5, 2.4], 0xd89951, 14)
  m.bead([0, 1272, z + 1.85], [3.2, 3.6, 1.25], 0x9e513b, 12)
  m.bead([-1.3, 1273.7, z + 3], [1.35, 0.97, 0.44], 0xffefcb, 8)
}

// Broad, asymmetrical folds fall from a softly gathered neckline. The
// narrow folds wash out at the waist and reappear where the hem flares.
const body = [
  [845, 192, 126, 126],
  [875, 191, 125, 125],
  [920, 177, 116, 117],
  [967, 163, 109, 110],
  [1001, 154, 109, 107],
  [1060, 154, 111, 103],
  [1100, 158, 116, 103],
  [1162, 163, 121, 101],
  [1200, 164, 113, 106],
  [1220, 167, 103, 101],
  [1248, 185, 96, 96],
  [1270, 194, 92, 92],
]
function skirt(a: number, v: number) {
  const front = cos(a),
    side = sin(a)
  const drop = 38 * smooth(-0.98, 0.96, front) * max(0, front) ** 3
  const hem = 875 + 4 * cos(a * 4 - 0.3) + 5 * sin(a * 2 - 0.8) + 7 * side
  const collar = 1253 - drop + 2 * sin(4 * a) + 1.25 * sin(19 * a + 0.63)
  const y = mix(hem, collar, v)
  const w = track(body, y, 1),
    d = track(body, y, front > 0 ? 2 : 3)
  const waist = gauss(y - 1025 + 31 * sin(a * 3), 54)
  const bottom = 1 - smooth(880, 1035, y)
  const gather = smooth(1095, 1245, y)
  const pull = 0.25 * sin(2 * a) * v + 0.08 * sin(5 * v + a)
  const long = sin((a + pull) * 12 - 1.8 * v) + 0.58 * cos((a + pull) * 19 + v * 1.6)
  const fine = sin(a * 34 + 3 * v + 2 * sin(9 * a)) * smooth(0.76, 1, v)
  const fold =
    (2.6 + bottom * 3.6 + 2.5 * gather) * long +
    1.95 * fine +
    waist * (3.5 * sin(0.13 * y + 3.2 * sin(a * 3)) + 1.6 * cos(0.18 * y + 2 * sin(a * 4)))
  const r = fold * (1 - 0.81 * smooth(0.82, 1, v))
  const x = (w + r) * side
  const z = (d + r) * front - 2
  const shadow = gauss(y - 1010 - 0.17 * x, 88) * smooth(0.13, 0.95, front)
  const fabric = blend(
    milk,
    lilac,
    0.18 + shadow * 0.54 + 0.1 * (1 - front) - 0.032 * fold + 0.12 * gauss(y - 967, 16)
  )
  return { x, y: y + tilt(x) * smooth(0.52, 0.95, v), z, fabric }
}
function bodice(m: Pattern) {
  m.patch(
    120,
    44,
    (u, v) => {
      const { x, y, z, fabric } = skirt((u - 0.5) * tau, v)
      return [x, y, z, fabric]
    },
    false,
    true
  )
  // Bound edges and the inward return on both openings.
  for (const upper of [false, true]) {
    const band = upper
      ? [
          [0.985, 0.78, 0xf2e8ee],
          [0.989, 1.48, 0xfffdf7],
          [0.998, 1.7, 0xfffdfc],
          [1, 0, 0xf8f2f1],
          [0.998, -3, 0xe8e0e4],
          [0.985, -9, 0xc2acc5],
          [0.96, -16, 0xc2acc5],
        ]
      : [
          [0.023, 0.7, 0xd0c6dc],
          [0.02, 1.25, 0xfdf9fe],
          [0.005, 1.3, 0xeceaf6],
          [0, 0, 0xe2d9ea],
          [0.002, -2.8, 0xc3b6cf],
          [0.047, -4, 0xada5cb],
        ]
    m.patch(
      120,
      band.length - 1,
      (u, v) => {
        const a = (u - 0.5) * tau
        const [h, offset, shade] = band[Math.round(v * (band.length - 1))]
        const { x, y, z } = skirt(a, h)
        return [x + offset * sin(a), y, z + offset * cos(a), shade]
      },
      !upper,
      true
    )
  }
}
function flounce(m: Pattern, side: number) {
  const reach = side < 0
  function sample(a: number, v: number, offset = 0) {
    const out = sin(a) * side,
      front = cos(a)
    const t = 1 - v
    const cx = side * (157 + 22 * t)
    const cz = mix(reach ? 95 : 46, -2, v)
    const y =
      mix(reach ? 1107 : 1100, 1249, v) +
      9 * out * t +
      (reach ? 1 : -8) * front * t +
      3.4 * sin(4 * a + side) * t +
      3 * sin(8 * a) * t +
      (3.1 * sin(10 * a + 0.4) + 2 * sin(17 * a - 0.91)) * v ** 4
    const phase = a + 0.2 * t + 0.075 * sin(PI * t)
    const pleat =
      sin(phase * 11 + side * 1.3) + 0.54 * sin(phase * 6 - 1.3 * t) + 0.33 * sin(phase * 24 + 0.6)
    const shallow = smooth(0, 0.17, t)
    const contact = reach ? 0 : smooth(0.46, 0.82, front) * smooth(0.12, 0.64, t)
    const f = ((2.25 + 5 * shallow) * pleat + 1.6 * sin(phase * 28 + t * 2) * v ** 6) * (1 - 0.84 * contact)
    const w = 54 + 37 * sin(t * 1.54) + f + offset
    const d = 62 + (reach ? 40 : 25) * sin(t * 1.6) + f + offset
    const x = cx + sin(a) * w
    const z = cz + front * d
    const shadow =
      0.47 * contact * gauss(y - 1131 - 0.25 * (x - 171), 44) +
      0.29 * gauss(y - 1130, 39) +
      0.17 * smooth(0.5, -0.68, front) +
      0.38 * smooth(0.2, -0.82, out)
    const shade = blend(milk, lilac, 0.15 + shadow - 0.019 * f)
    return { x, y: y + tilt(x), z, shade }
  }
  m.patch(
    84,
    22,
    (u, v) => {
      const { x, y, z, shade } = sample(u * tau, v)
      return [x, y, z, shade]
    },
    false,
    true
  )
  for (const upper of [false, true]) {
    const band = upper
      ? [
          [0.91, 1.1, 0.8],
          [0.916, 1.5, 1],
          [0.955, 2.4, 1.07],
          [0.97, 0.7, 0.8],
          [0.995, 1.9, 1.08],
          [1, 0, 1],
          [0.99, -3, 0.85],
          [0.92, -17, 0.7],
          [0.9, -48, 0.7],
        ]
      : [
          [0.053, 1, 0.86],
          [0.046, 1.4, 1],
          [0.014, 1.45, 1],
          [0, 0, 0.99],
          [0.01, -1.9, 0.88],
          [0.09, -2.4, 0.8],
        ]
    m.patch(
      84,
      band.length - 1,
      (u, v) => {
        const [h, d, l] = band[Math.round(v * (band.length - 1))]
        const { x, y, z, shade } = sample(u * tau, h, d)
        return [x, y, z, color(shade).lerp(color(milk), 0.29), l]
      },
      !upper,
      true
    )
  }
}

export function blouse(root: Group) {
  const skin = new Pattern(),
    cloth = new Pattern(),
    trim = new Pattern()
  yoke(skin)
  jewelry(trim)
  bodice(cloth)
  for (const side of [-1, 1]) flounce(cloth, side)
  foldedArms(skin, trim)
  skin.put(root, 'Blouse_Skin')
  cloth.put(root, 'Blouse_Ruffles')
  const jewelryMesh = trim.put(root, 'Blouse_Details')
  jewelryMesh.material.roughness = 0.48
  jewelryMesh.material.metalness = 0.13
}
