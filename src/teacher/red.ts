import { Group } from 'three'
import { Pattern, type Station, type Pt, blend, gauss, smooth } from '../atelier/outfitMesh'
import { track } from '../atelier/surface'
import { finger } from './blouseArms'

const { sin, cos, PI, abs } = Math
const raspberry = 0xc52b4c,
  vermilion = 0xea3d51,
  merlot = 0x872342
// A roomy sweatshirt, gathered at the waistband with a dropped shoulder.
const rows = [
  [903, 159, 107, 108, 0],
  [918, 183, 117, 125, 0],
  [953, 191, 121, 131, 0],
  [974, 207, 130, 136, 0],
  [991, 208, 129, 133, 0],
  [1009, 197, 123, 126, 1],
  [1035, 190, 120, 117, 2],
  [1066, 184, 114, 108, 4],
  [1114, 179, 110, 104, 4],
  [1167, 178, 116, 105, 1],
  [1203, 185, 111, 105, 0],
  [1247, 207, 101, 100, 0],
  [1283, 201, 89, 91, -2],
  [1300, 177, 81, 81, -3],
  [1312, 125, 74, 70, -5],
  [1320, 80, 63, 61, -7],
  [1329, 64, 54, 54, -9],
  [1331, 39, 31, 32, -10],
]
function pullover(a: number, h: number, offset = 0): Pt {
  const right = sin(a),
    front = cos(a)
  const gathers = gauss(h - 1004, 54)
  const seam = gauss(h - 1130, 122) * abs(right) ** 3
  const stitch = gauss(h - 961 - 7 * sin(a * 3), 6)
  const fold =
    3 * sin(9 * a + h * 0.009) +
    gathers * (5 * sin(11 * a - h * 0.02) + 3 * sin(6 * a + h * 0.058)) +
    seam * (5 * sin(h * 0.067 - 5 * a) + 3 * sin(h * 0.081 + a * 4)) -
    3 * stitch
  const w = track(rows, h, 1)
  const d = track(rows, h, front > 0 ? 2 : 3)
  const hem = 1 - smooth(935, 1030, h)
  const shoulder = smooth(1200, 1310, h)
  const y =
    h + hem * (4 * cos(a * 6) + 9 * sin(a + 0.6)) - right * 14 - 16 * shoulder * Math.max(0, front) ** 3
  const p = offset + fold * (1 - smooth(1270, 1328, h))
  return [right * (w + p), y, track(rows, h, 4) + front * (d + p)]
}
function knit(root: Group) {
  const fabric = new Pattern()
  fabric.patch(
    104,
    76,
    (u, v) => {
      const a = (u - 0.5) * 2 * PI,
        h = 903 + 428 * v
      const [x, y, z] = pullover(a, h)
      const drape = gauss(h - 996, 48) * sin(11 * a - h * 0.02)
      const shadow =
        gauss(h - 1011 - 12 * sin(a * 4), 7) * 0.2 + 0.35 * gauss(h - 1228, 70) * abs(sin(a)) ** 4
      const tone =
        0.96 +
        0.049 * sin(7 * a + h * 0.005) +
        0.098 * drape -
        shadow -
        0.19 * gauss(h - 958, 4) -
        0.13 * gauss(h - 1316, 7)
      return [x, y, z, blend(raspberry, vermilion, 0.3 + 0.25 * cos(a) + 0.11 * gauss(h - 1072, 94)), tone]
    },
    false,
    true
  )
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 1024
  const g = canvas.getContext('2d')!
  g.fillStyle = '#fff'
  g.fillRect(0, 0, 2048, 1024)
  g.fillStyle = '#dddce2'
  g.fillRect(0, 889, 2048, 135)
  for (let x = 0; x < 2048; x += 6) {
    g.fillStyle = '#846a9030'
    g.fillRect(x, 897, 2, 127)
  }
  // The photo does not resolve the lettering. Design our own low-contrast
  // collegiate print, following the fabric rather than a flat floating decal.
  g.textAlign = 'center'
  g.fillStyle = '#dbccd995'
  g.strokeStyle = '#ae98a9aa'
  for (const [text, h, font] of [
    ['SUMMER', 438, 'bold 116px Georgia, serif'],
    ['MEMORIES', 527, 'bold 83px Georgia, serif'],
  ] as const) {
    g.font = font
    g.lineWidth = 1.5
    g.fillText(text, 1024, h, 425)
    g.strokeText(text, 1024, h, 425)
  }
  for (const side of [-1, 1]) {
    g.fillStyle = '#ab80955f'
    for (let j = 0; j < 3; j++) g.fillRect(1024 + side * (213 + j * 15) - 7, 490, 11, 38)
  }
  g.fillStyle = '#92748b42'
  for (let i = 0; i < 2048; i += 5) g.fillRect(i, 877, 2, 2)
  const rings = new Pattern()
  rings.patch(
    84,
    10,
    (u, v) => {
      const a = (u - 0.5) * PI * 2,
        x = sin(a),
        z = cos(a)
      const h = 1307 + v * 23 - 18 * Math.max(z, 0) ** 3 - 6 * x
      const swell = 2.8 * sin(v * PI)
      return [
        x * (90 - 33 * v + swell),
        h,
        -9 + z * (74 - 23 * v + swell),
        0xb62142,
        0.94 + 0.05 * cos(45 * a),
      ]
    },
    false,
    true
  )
  for (const y of [943, 949]) {
    rings.line(
      Array.from({ length: 97 }, (_, i) => pullover((i / 48 - 1) * PI, y, 2.1)),
      0.85,
      0xb52543
    )
  }
  fabric.put(root, 'Cotton_print', canvas)
  rings.put(root, 'Ribbed_edges')
}

function stretch(sleeves: Pattern, hands: Pattern, d: number) {
  const height = (x: number) =>
    1253 -
    d * 23 -
    42 * sin(Math.min(1, (x - 163) / 519) * PI) +
    (d > 0 ? 19 : 35) * smooth(340, 716, x) +
    45 * smooth(623, 803, x)
  const depth = (x: number) => -6 + 0.08 * (x - 165) + 26 * sin((x - 160) * 0.0053)
  const stations = [
    [112, 43, 56],
    [142, 67, 75],
    [181, 77, 83],
    [220, 78, 80],
    [259, 73, 76],
    [310, 69, 74],
    [353, 63, 67],
    [389, 64, 66],
    [409, 59, 63],
    [421, 61, 66],
    [441, 55, 58],
    [459, 58, 59],
    [497, 57, 54],
    [536, 55, 50],
    [561, 52, 49],
    [573, 56, 51],
    [594, 52, 47],
    [610, 40, 36],
    [620, 38, 35],
    [659, 36, 32],
    [670, 32, 28],
    [675, 21, 17],
  ]
  const path: Station[] = stations.map(([x, w, r]) => [d * x, height(x), depth(x), w, r, 1])
  sleeves.sweep(path, raspberry, 38, 3, [0, 0, 1], (a, v, p) => {
    const x = abs(p[0])
    const folded =
      0.14 * gauss(x - 426, 39) * cos(x * 0.16 + sin(3 * a) * 3) +
      0.14 * gauss(x - 581, 35) * sin(x * 0.15 + sin(3 * a) * 1.6)
    const cuff = x > 611
    return blend(
      merlot,
      cuff ? raspberry : vermilion,
      0.78 + 0.12 * sin(a) * d + folded + (cuff ? 0.083 * cos(31 * a) : 0)
    )
  })
  for (const [x, w, r] of [
    [615, 39, 36],
    [661, 35, 32],
  ]) {
    const seam = Array.from({ length: 49 }, (_, i): Pt => {
      const a = (PI * i) / 24
      return [d * (x - (x > 640 ? 13 : 5) * sin(a)), height(x) + w * sin(a), depth(x) + r * cos(a)]
    })
    sleeves.line(seam, 0.69, merlot)
  }
  // Palms turned skyward, elbows released. Bend each finger independently.
  const skin = 0xffdcc5
  const palm: Station[] = [
    [638, -2, 0, 19, 13],
    [666, 0, 0, 24, 16],
    [686, 1, 0, 25, 17],
    [704, 2, 0, 32, 17],
    [733, 3, 0, 36, 14],
    [748, 2, 0, 34, 11],
    [754, 1, 0, 25, 6],
    [757, 1, 0, 18, 2],
  ].map(([x, y, z, w, h]) => [d * x, height(x) + y, depth(x) + z, w, h])
  hands.sweep(palm, skin, 24, 3, [0, 1, 0.21])
  for (const [i, len] of [66, 73, 67, 50].entries()) {
    const f = i - 1.5
    const path: Station[] = [
      [726, 7.2],
      [745, 8.8],
      [757, 8.3],
      [744 + len * 0.49, 7.66],
      [744 + len * 0.65, 7.2],
      [744 + len * 0.79, 6.4],
      [744 + len * 0.94, 5.3],
      [744 + len, 0.52],
    ].map(([x, r]) => {
      const t = (x - 744) / len
      return [
        d * (x - (i === 3 ? 6 : 0)),
        height(x) + 3 + sin(t * PI) * 5 - 9 * t * t - abs(f),
        depth(x) + f * (16.5 + 6 * t),
        r,
        r * 0.89,
      ]
    })
    finger(hands, path, [0, -1, -0.17])
  }
  finger(
    hands,
    [
      [685, 3, 14, 13],
      [707, 6, 26, 14],
      [721, 11, 38, 11],
      [734, 15, 46, 9.5],
      [742, 18, 51, 8.6],
      [752, 19, 55, 6],
      [757, 18, 56, 0.6],
    ].map(([x, y, z, r]) => [d * x, height(x) + y, depth(x) + z, r, r * 0.84]),
    [0, -1, 0.42]
  )
}

function satchel(root: Group) {
  const bag = new Pattern()
  const strap: Pt[] = [
    [-212, 840, 64],
    [-196, 956, 70],
    [-182, 1043, 71],
    [-167, 1128, 73],
    [-161, 1201, 76],
    [-158, 1266, 88],
    [-151, 1317, 72],
    [-151, 1347, 21],
    [-151, 1341, -28],
    [-157, 1319, -75],
    [-164, 1283, -99],
    [-171, 1234, -94],
    [-173, 1193, -84],
    [-179, 1145, -67],
    [-192, 1013, -74],
    [-201, 939, -66],
    [-225, 841, -68],
  ]
  const leather = 0x382535,
    edge = 0x704353
  const samples = strap.map(([x, y, z]): Station => [x, y, z, 9, 3.15])
  bag.sweep(samples, leather, 16, 6, [1, 0, 0], (a) => blend(leather, edge, cos(a) ** 14), true)
  for (const [x, y, z] of [strap[0], strap.at(-1)!]) {
    bag.bead([x, y, z], [8, 11, 6], 0xd49961, 12)
    bag.bead([x, y + 1, z + 3], [4, 6, 4], 0xffcf80)
  }
  const shape = [
    [666, 12, 45],
    [672, 44, 81],
    [690, 54, 104],
    [785, 53, 103],
    [815, 48, 96],
    [839, 33, 82],
    [844, 4, 55],
  ]
  const curve = (x: number) => Math.sign(x) * abs(x) ** 0.48
  bag.patch(
    48,
    29,
    (u, v) => {
      const y = 666 + 178 * v,
        a = u * 2 * PI
      return [
        -228 + track(shape, y, 1) * curve(sin(a)),
        y,
        track(shape, y, 2) * curve(cos(a)),
        blend(0x241c32, 0x4e3041, v),
      ]
    },
    false,
    true
  )
  for (const y of [754, 762, 809])
    bag.line(
      Array.from({ length: 49 }, (_, i): Pt => {
        const a = (i * PI) / 24
        return [
          -228 + (1.3 + track(shape, y, 1)) * curve(sin(a)),
          y,
          (1.25 + track(shape, y, 2)) * curve(cos(a)),
        ]
      }),
      1.5,
      y === 754 ? edge : 0x291b29
    )
  bag.bead([-228, 766, 106], [12, 10, 3], 0xd6a66a, 16)
  bag.bead([-228, 767, 109], [7, 5, 2], 0x79483e)
  bag.put(root, 'Satchel')
}
export function red(root: Group) {
  knit(root)
  const sleeves = new Pattern(),
    hands = new Pattern()
  for (const d of [-1, 1]) stretch(sleeves, hands, d)
  sleeves.put(root, 'Loose_sleeves')
  hands.put(root, 'Open_palms')
  satchel(root)
}
