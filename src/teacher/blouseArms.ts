import { Pattern, blend, gauss, point, V, type Pt, type Station } from '../atelier/outfitMesh'

const skin = 0xffdfcb,
  blush = 0xf2a08c

// The palm and forearm share a continuous set of cross sections. Each digit
// begins inside the palm and rolls slightly toward the opposite sleeve.
export function finger(m: Pattern, rows: Station[], dorsal: Pt, nail = true) {
  const pink = blend(skin, blush, 0.15)
  m.sweep(rows, pink, 12, 2, dorsal, (a, v) =>
    blend(
      pink,
      blush,
      0.25 * gauss(v - 0.37, 0.12) +
        0.17 * gauss(v - 0.68, 0.07) +
        0.12 * gauss(v - 0.94, 0.09) +
        0.13 * (1 - Math.cos(a))
    )
  )
  if (!nail) return
  const [x, y, z, r0, d0] = rows.at(-3)!
  const [x1, y1, z1, r1, d1] = rows.at(-2)!
  const base = V([x, y, z]),
    tip = V([x1, y1, z1])
  const tangent = tip.clone().sub(base).normalize()
  const up = V(dorsal).projectOnPlane(tangent).normalize()
  const across = tangent.clone().cross(up).normalize()
  m.patch(9, 6, (u, v) => {
    const a = (u - 0.5) * 1.56,
      t = 0.06 + 0.91 * v + 0.14 * (1 - 2 * v) * a * a
    const pos = base
      .clone()
      .lerp(tip, t)
      .addScaledVector(across, (r0 + (r1 - r0) * t) * Math.sin(a))
      .addScaledVector(up, (d0 + (d1 - d0) * t) * Math.cos(a) + 0.78 + 0.21 * Math.sin(v * Math.PI))
    const bone = blend(0xf3ad9e, 0xffddd1, 0.36 + gauss(a + 0.34, 0.21) * 0.6)
    return [...point(pos), v > 0.84 ? 0xffefe4 : bone]
  })
}
function raised(skinMesh: Pattern) {
  skinMesh.sweep(
    [
      [-155, 1239, 5, 24, 26, 0.77],
      [-164, 1200, 22, 39, 37, 0.8],
      [-163, 1166, 43, 41, 41, 0.8],
      [-157, 1123, 83, 42, 40, 0.82],
      [-150, 1082, 127, 39, 38, 0.93],
      [-140, 1056, 153, 36, 34],
      [-126, 1036, 173, 35, 34],
      [-108, 1028, 184, 35, 34],
      [-86, 1028, 189, 36, 34],
      [-64, 1036, 192, 36, 33],
      [-32, 1051, 194, 36, 32],
      [12, 1074, 188, 33, 27],
      [52, 1094, 175, 28, 22],
      [85, 1109, 160, 24, 18],
      [97, 1115, 154, 25, 17.5],
      [114, 1123, 148, 29, 18],
      [132, 1129, 141, 34, 17.7],
      [155, 1138, 138, 35, 15.8],
      [167, 1142, 137, 33, 13],
      [176, 1145, 134, 27, 10],
      [180, 1146, 132, 16, 6],
      [182, 1148, 130, 6, 2.5],
    ],
    skin,
    28,
    3,
    [0, 0.31, 1],
    (a, v, p) => {
      // Four subtle knuckle ridges on the dorsal surface of the palm.
      const dorsal = gauss(p[0] - 163, 19) * gauss(v - 0.845, 0.084) * Math.max(0, Math.cos(a))
      let ridge = 0
      for (let i = 0; i < 4; i++) {
        const y = 1163 - 14.2 * i + 0.31 * (p[0] - 159)
        ridge += gauss(p[1] - y, 5.4)
      }
      p[2] += dorsal * (2.75 * ridge - 0.82)
      return blend(
        skin,
        blush,
        0.34 * gauss(v - 0.307, 0.1) +
          0.19 * gauss(v - 0.65, 0.05) +
          0.19 * gauss(v - 0.82, 0.06) +
          0.06 * gauss(p[1] - 1070, 78) +
          dorsal * (0.33 - 0.24 * ridge)
      )
    }
  )
  for (let i = 0; i < 4; i++) {
    const y = 1160.4 - i * 14.05,
      x = 154 + i * 2.7,
      z = 132 + i * 3.05
    const radius = [8.55, 8.6, 8.1, 7.05][i],
      rise = [9.25, 10, 11, 11.3][i]
    // Depth offsets follow the curve of the compressed opposite sleeve.
    const l = [58, 61, 55, 46][i],
      contact = [8.1, 6.4, -0.5, -6.2][i]
    finger(
      skinMesh,
      [
        [x - 21, y - 7 + 1.8 * i, z + 3, radius * 0.3, radius * 0.33],
        [x - 7, y - 4 + 0.65 * i, z + 2, radius * 1.1, radius * 1.12],
        [x + 8, y + 3, z, radius, radius],
        [x + 20, y + rise * 0.67, z - 3 - contact * 0.28, radius * 0.94, radius],
        [x + l - 19, y + rise, z - 9 - contact * 0.67, radius * 0.96, radius * 0.91],
        [x + l - 10, y + rise + 1, z - 13 - contact * 0.86, radius * 0.9, radius * 0.9],
        [x + l - 4, y + rise, z - 18 - contact * 0.96, radius * 0.81, radius * 0.84],
        [x + l + 4, y + rise - 2, z - 25 - contact, radius * 0.69, radius * 0.68],
        [x + l + 6, y + rise - 3, z - 28 - contact, 0.8, 0.7],
      ],
      [0.44, 0.03, 1]
    )
  }
  finger(
    skinMesh,
    [
      [108, 1131, 143, 7, 9],
      [115, 1140, 139, 13, 13],
      [124, 1151, 133, 13, 12],
      [130, 1161, 124, 11, 11],
      [136, 1169, 117, 9.8, 10],
      [142, 1179, 110, 8.7, 9],
      [148, 1188, 108, 8, 8],
      [154, 1196, 105, 6.7, 6.8],
      [157, 1199, 102, 0.7, 0.8],
    ],
    [0.05, 0.36, 1]
  )
}
function tucked(m: Pattern) {
  m.sweep(
    [
      [154, 1235, 1, 23, 21, 0.74],
      [167, 1205, 15, 40, 40, 0.8],
      [175, 1174, 26, 42, 41, 0.82],
      [183, 1130, 47, 43, 44, 0.84],
      [185, 1084, 63, 39, 40, 0.99],
      [184, 1048, 79, 34, 34],
      [181, 1027, 92, 33.5, 33],
      [173, 1011, 101, 34, 32],
      [159, 1001, 108, 34, 32],
      [141, 995, 114, 35, 33],
      [115, 992, 120, 35, 33],
      [75, 988, 130, 34, 30],
      [37, 986, 138, 31, 27],
      [3, 986, 141, 27, 21],
      [-33, 993, 140, 23, 18],
      [-46, 999, 140, 24, 17],
      [-61, 1010, 138, 27, 17],
      [-78, 1028, 135, 31, 17],
      [-88, 1044, 128, 32, 16],
      [-95, 1056, 122, 28, 13],
      [-101, 1065, 117, 22, 8],
      [-104, 1069, 115, 11, 4],
    ],
    skin,
    28,
    3,
    [0, 0, 1],
    (a, v, p) =>
      blend(
        skin,
        blush,
        0.32 * gauss(v - 0.337, 0.12) + 0.18 * gauss(v - 0.66, 0.07) + 0.11 * gauss(p[1] - 1040, 146)
      )
  )
  for (let i = 0; i < 4; i++) {
    const x = -72 - i * 11,
      y = 1059 - i * 10,
      r = [8, 8.3, 7.6, 6.7][i]
    const l = [62, 63, 45, 42][i]
    finger(
      m,
      [
        [x + 14, y - 24, 132, r * 0.9, r],
        [x + 5, y - 10, 129, r * 1.14, r * 1.15],
        [x, y, 125, r, r],
        [x - 7, y + 17, 126, r * 0.96, r],
        [x - 8, y + 28, 124, r * 0.89, r * 0.94],
        [x - 10, y + 0.55 * l, 124, r * 0.91, r * 0.86],
        [x - 16, y + l - 12, 121, r * 0.86, r * 0.8],
        [x - 21, y + l, 108, r * 0.66, r * 0.65],
        [x - 24, y + l + 3, 105, 0.8, 0.7],
      ],
      [0.04, 0, 1]
    )
  }
  finger(
    m,
    [
      [-63, 1023, 133, 10, 12],
      [-60, 1031, 137, 12, 12],
      [-55, 1041, 138, 13, 12],
      [-62, 1054, 136, 10, 11],
      [-70, 1064, 131, 9, 9],
      [-81, 1076, 126, 8, 8],
      [-88, 1084, 121, 7, 7],
      [-92, 1088, 117, 0.5, 0.5],
    ],
    [0.22, 0.18, 1]
  )
}
function bracelet(m: Pattern) {
  const path: Pt[] = []
  for (let i = 0; i <= 52; i++) {
    const angle = (i * 2 * Math.PI) / 52
    const y = 986 + 31.4 * Math.sin(angle),
      z = 141 + 25.5 * Math.cos(angle)
    const x = 13 + 4.7 * Math.sin(angle) - 4.6 * Math.cos(angle)
    const p: Pt = [x, y, z]
    path.push(p)
    if (i % 3 === 1) m.bead(p, [1.45, 1.45, 1.45], i % 6 === 1 ? 0xffe8ab : 0xcb8651, 7)
  }
  m.line(path, 0.95, 0xd79151)
  for (const j of [2, 7, 19, 45, 50]) m.bead(path[j], [2.55, 2.55, 2.55], 0xffe9c5)
  const [x, y, z] = path[40]
  m.line(
    [
      [x, y, z],
      [x + 0.5, y - 4, z + 1],
      [x + 1, y - 7, z + 1.4],
    ],
    0.85,
    0xd3994d
  )
  m.bead([x + 1, y - 8, z + 1.4], [2.8, 3.3, 2.8], 0xffda8a)
}

export function foldedArms(skinMesh: Pattern, trim: Pattern) {
  tucked(skinMesh)
  raised(skinMesh)
  bracelet(trim)
}
