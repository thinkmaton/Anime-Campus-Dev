import * as T from 'three'
import { Pattern, type Pt, type Station, V, point, blend, gauss, interp, mix, smooth } from './outfitMesh'

const { sin, cos, PI } = Math
const skin = 0xffdfcd
const pink = 0xf6b3a3
const blue = 0x93dfef

function sleeve(m: Pattern, side: number) {
  const bent = side < 0
  // The sleeve hangs past the upper arm and rolls inward at the cuff.
  const rows = [
    [108, 1340, -7, 8, 12, 0.94],
    [126, 1337, -6, 32, 34, 0.94],
    [145, 1328, -4, 43, 49, 0.94],
    [154, 1308, -2, 51, 59, 0.94],
    [163, 1283, 0, 56, 63, 0.94],
    [173, 1258, 0, 57, 63, 1],
    [178, 1232, 1, 57, 62, 1],
    [184, 1212, 1, 59, 61, 0.94],
    [186, 1207, 1, 58, 61, 0.86],
    [186, 1204, 1, 60, 63, 0.94],
    [187, 1198, 1, 60, 64, 1],
    [188, 1190, 1, 61, 64, 1],
    [188, 1187, 1, 60, 63, 0.75],
    [188, 1187.5, 1, 57, 60, 0.59],
    [187, 1203, 1, 49, 53, 0.49],
    [186, 1211, 1, 36, 37, 0.48],
  ]
  function piece(a: number, v: number): Pt {
    const [x, y, z, w, d] = interp(rows, v)
    const t = smooth(1320, 1196, y)
    const crease = gauss(v - 0.42, 0.26)
    const shift = 1.8 * sin(a * 5 + v * 3) + 1.7 * sin(a * 7 - v * 8) + sin(a * 10) * 1.5
    const f = crease * (shift + 3.7 * sin(13 * v + 2.6 * cos(a))) + t * 1.9 * sin(a * 4 - 1)
    const down = sin(a)
    const rise = cos(a)
    return [
      x * side - (w + f) * down * 1.02,
      y +
        (1 + 6 * smooth(0.044, 0.17, v) - 19 * t) * side * down +
        t * (bent ? 26 : -9) * rise +
        t * (2.8 * sin(a * 3 + 1.4) + 1.2 * sin(a * 7)),
      z + (d + f) * rise * (bent ? 1.04 : 1) + t * (bent ? 59 : -20),
    ]
  }
  m.patch(
    m.game ? 16 : 36,
    m.game ? 11 : 33,
    (u, v) => {
      const a = u * 2 * PI
      // Keep the cuff break when reducing the number of upper-arm sections.
      if (m.game) v = [0, 1.33, 2.13, 3.1, 4.25, 6.4, 8.1, 9.5, 11.4, 12.2, 13.2, 15][Math.round(v * 11)] / 15
      const p = piece(a, v)
      const [, , , , , l] = interp(rows, v)
      const f = gauss(v - 0.43, 0.34) * smooth(0.015, 1, side * sin(a))
      return [
        ...p,
        m.game ? blend(0xffffff, 0x9db8cd, 0.9 * f) : blend(blue, 0x597fa2, 0.9 * f),
        l * (1 + 0.035 * sin(a * 6 - v * 9) - 0.055 * gauss(v - 0.61, 0.06)),
      ]
    },
    false,
    true,
    'cuff'
  )
  if (m.game) return
  // Narrow woven facing, lilac seam shade, and one line of pale topstitching.
  for (const [v0, v1, tint] of [
    [0.739, 0.759, 0x629bbd],
    [0.666, 0.677, 0xcffcff],
    [0.704, 0.713, 0xb5f1f5],
  ]) {
    m.patch(
      42,
      1,
      (u, v) => {
        const a = u * PI * 2
        const [x, y, z] = piece(a, mix(v0, v1, v))
        return [x - 0.89 * sin(a), y, z + 0.85 * cos(a), tint]
      },
      false,
      true
    )
  }
}

function finger(m: Pattern, rows: Station[], guide: Pt, wraps = false) {
  const tint = blend(skin, pink, 0.22)

  m.sweep(
    rows,
    tint,
    m.game ? (wraps ? 6 : 5) : 10,
    m.game ? 1 : 2,
    guide,
    (a, v) =>
      blend(tint, pink, 0.31 * gauss(v - 0.48, 0.1) + 0.31 * gauss(v - 0.91, 0.16) + 0.16 * (1 - cos(a))),
    wraps
  )
  if (m.game) return
  const knots = rows.map(([x, y, z, w, d]) => [x, y, z, w, d])
  const [x0, y0, z0, w0, d0] = knots.at(-3)!,
    [x1, y1, z1, w1, d1] = knots.at(-2)!
  const tip = V([x1, y1, z1])
  const base = V([x0, y0, z0])
  const tangent = tip.clone().sub(base).normalize()
  const wide = wraps
    ? V(guide).projectOnPlane(tangent).normalize()
    : tangent.clone().cross(V(guide)).normalize()
  const top = wide.clone().cross(tangent).normalize()
  // The last phalanx has a warm, gently domed natural nail.
  m.patch(7, 5, (u, v) => {
    const s = (u - 0.5) * 1.31
    const t = mix(0.075, 0.94, v) + 0.065 * (1 - 2 * v) * s * s
    const radius = mix(d0, d1, t)
    const at = base
      .clone()
      .lerp(tip, t)
      .addScaledVector(top, radius * cos(s) + 0.54 + 0.42 * sin(PI * v))
      .addScaledVector(wide, mix(w0, w1, t) * sin(s))
    return [...point(at), v > 0.85 ? 0xffebe0 : blend(0xeaa292, 0xffdbce, 0.72 - 0.25 * s)]
  })
}

function reach(m: Pattern) {
  // From the inside of the right sleeve to the wrist and knuckles. Two
  // close-spaced sections round the outside of the elbow under compression.
  m.sweep(
    [
      [-174, 1255, 26, 41, 44, 0.65],
      [-186, 1216, 55, 42, 44, 0.67],
      [-193, 1182, 73, 40, 41, 0.83],
      [-200, 1136, 96, 37, 38],
      [-204, 1103, 110, 34, 34],
      [-203, 1083, 120, 32, 32],
      [-197, 1065, 131, 32, 31],
      [-186, 1051, 142, 32, 32],
      [-168, 1043, 150, 33, 33],
      [-147, 1041, 157, 34, 34],
      [-124, 1045, 166, 33, 32],
      [-91, 1051, 171, 29, 26],
      [-42, 1059, 174, 23, 19],
      [-8, 1064, 171, 22, 17],
      [4, 1066, 170, 23, 17],
      [17, 1069, 164, 28, 17],
      [35, 1071, 161, 33, 16],
      [59, 1075, 158, 32, 15],
      [69, 1076, 155, 30, 13],
      [76, 1077, 153, 24, 11],
      [82, 1077, 151, 16, 7],
    ],
    skin,
    m.game ? 10 : 20,
    m.game ? 1 : 2,
    [0, 0, 1],
    (_a, v, p) => {
      const elbow = gauss(v - 0.316, 0.085)
      const wrist = gauss(v - 0.673, 0.065)
      return blend(skin, pink, 0.36 * elbow + 0.15 * wrist + 0.09 * gauss(p[1] - 1060, 45))
    }
  )
  // Fingers curl around the book's fore edge. Stagger the knuckles and tilt
  // the fingertips so the silhouette reads from both the front and the side.
  for (let j = 0; j < 4; j++) {
    const y = 1100 - 15.8 * j
    const x = 74 + 3 * j
    const r = [8, 8.4, 7.6, 6.7][j]
    const lean = (1.6 - j) * 2.1
    const len = [46, 50, 43, 33][j]
    finger(
      m,
      [
        [44, y * 0.79 + 1073 * 0.21, 161, r * 0.81, r * 0.91, 0.93],
        [64, y, 158, r * 1.12, r * 1.36],
        [x + 7, y, 154, r * 0.99, r * 1.07],
        [x + 17, y + lean, 143, r * 0.98, r * 0.92],
        [x + 18, y + lean * 1.4, 132, r * 0.91, r * 0.85],
        [x + 16, y + lean * 1.6, 114 + (47 - len) * 0.63, r * 0.82, r * 0.77],
        [x + 9, y + lean * 1.75, 108 + (47 - len) * 0.56, r * 0.67, r * 0.65],
        [x + 6, y + lean * 1.75, 107 + (47 - len) * 0.56, 0.7, 0.7],
      ],
      [0, -1, 0],
      true
    )
  }
  finger(
    m,
    [
      [12, 1080, 164, 12, 15],
      [21, 1091, 161, 15, 14],
      [31, 1102, 158, 13, 12],
      [40, 1110, 154, 10, 10],
      [49, 1121, 151, 9, 9],
      [53, 1131, 149, 8, 8],
      [56, 1143, 149, 6.5, 6.5],
      [57, 1146, 149, 0.55, 0.55],
    ],
    [0, 0, 1]
  )
}
function relax(m: Pattern) {
  // The free hand is neither stretched flat nor held in a closed fist.
  m.sweep(
    [
      [170, 1255, -16, 42, 43, 0.57],
      [182, 1201, -19, 43, 42, 0.74],
      [189, 1164, -24, 41, 38, 0.86],
      [199, 1112, -29, 39, 35],
      [206, 1075, -31, 33, 31],
      [213, 1035, -30, 31, 29],
      [217, 1011, -26, 34, 32],
      [218, 981, -17, 35, 33],
      [216, 933, -2, 30, 28],
      [213, 877, 15, 25, 21],
      [211, 836, 24, 22, 17],
      [211, 812, 29, 23, 17],
      [212, 799, 33, 26, 16],
      [214, 776, 38, 32, 15],
      [216, 750, 41, 32, 13],
      [216, 740, 43, 29, 11],
      [215, 735, 44, 23, 8],
      [214, 733, 44, 12, 6],
    ],
    skin,
    m.game ? 9 : 20,
    m.game ? 1 : 2,
    [1, 0, 0.16],
    (_a, v) => blend(skin, pink, 0.25 * gauss(v - 0.315, 0.07) + 0.18 * gauss(v - 0.65, 0.05))
  )
  for (let j = 0; j < 4; j++) {
    const r = [7.9, 8.2, 7.7, 6.8][j]
    const z = 65 - 14.8 * j
    const x = 213 + 1.65 * j
    const lean = (1.6 - j) * 2.7
    const y = [675, 670, 680, 693][j]
    finger(
      m,
      [
        [x, 758, z - 2, r * 1.19, r * 1.19, 0.86],
        [x + 1, 743, z, r, r * 1.21],
        [x, 727, z + lean, r, r],
        [x - 2 - j, 715 + j * 2, z + lean * 1.4, r * 0.95, r * 0.92],
        [x - 7 - j, 708 + j * 2, z + lean * 1.64, r * 0.88, r * 0.87],
        [x - 15 - j * 2, y + 15, z + lean * 1.83, r * 0.86, r * 0.8],
        [x - 24 - j * 3, y + 4, z + lean * 2, r * 0.73, r * 0.7],
        [x - 27 - j * 3, y + 2, z + lean * 2, 0.5, 0.5],
      ],
      [1, 0, 0.18]
    )
  }
  finger(
    m,
    [
      [207, 789, 49, 14, 14],
      [202, 782, 62, 13, 13],
      [199, 772, 72, 11, 11],
      [196, 760, 82, 10, 10],
      [192, 751, 87, 9, 9],
      [188, 739, 91, 8, 8],
      [186, 728, 95, 7, 7],
      [185, 724, 96, 0.55, 0.55],
    ],
    [0.62, 0, 1]
  )
}

export function arms(root: T.Group, game = false) {
  const fabric = new Pattern(game),
    right = new Pattern(game),
    left = new Pattern(game)
  for (const d of [-1, 1]) sleeve(fabric, d)
  const arms = fabric.put(root, 'Polo_Sleeves')
  // At the raglan seam the sleeve and torso panels meet at a shallow
  // angle. Use the same soft shoulder normals on both pieces.
  for (const part of [arms, root.getObjectByName('Polo_SkyBlue') as T.Mesh]) {
    if (!part) continue
    const pos = part.geometry.getAttribute('position')
    const n = part.geometry.getAttribute('normal')
    const normal = new T.Vector3(),
      target = new T.Vector3()
    for (let i = 0; i < pos.count; i++) {
      const s = Math.sign(pos.getX(i))
      const x = Math.abs(pos.getX(i)) * 1000,
        y = pos.getY(i) * 1000,
        z = pos.getZ(i) * 1000
      const w = smooth(99, 131, x) * (1 - smooth(176, 210, x)) * smooth(1216, 1292, y)
      if (!w) continue
      const h = smooth(1264, 1336, y)
      target
        .set(
          (0.25 + 0.34 * smooth(152, 207, x)) * s,
          0.95 * h + 0.03,
          (z + 5 + (s < 0 ? -23 : 9) * (1 - h)) / 54
        )
        .normalize()
      normal.fromBufferAttribute(n, i)
      const confidence = smooth(-0.32, 0.43, normal.dot(target))
      normal.lerp(target, w * confidence * 0.98).normalize()
      n.setXYZ(i, normal.x, normal.y, normal.z)
    }
  }
  reach(right)
  relax(left)
  right.easeGrip()
  right.put(root, 'Skin_RightArm')
  left.put(root, 'Skin_LeftArm')
}
