import * as T from 'three'
import { bowl, cream, ink, rim, Spread, turn, white } from './foodTable'
import { swatch } from './foodPaint'

const tau = Math.PI * 2
function ring(n: number, place: (x: number, z: number, a: number, i: number) => void) {
  for (let i = 0; i < n; i++) {
    const a = (tau * i) / n
    place(Math.sin(a), Math.cos(a), a, i)
  }
}

export function sushi(t: Spread, x: number, z: number, half = false) {
  const n = t.low ? 7 : 10
  t.shadow(x, z, 0.456)
  t.lathe(
    x,
    z,
    [
      [0.2, 0],
      [0.23, 0.023],
      [0.225, 0.026],
      [0.207, 0.013],
    ],
    ink
  )
  t.disc(x, z, 0.013, 0.208, white, swatch.lacquer)
  // Cucumber maki with nori, rice and separate green and yellow fillings.
  for (const side of [-1, 1])
    for (let i = -3; i <= 3; i++) {
      if (half && side < 0 && i < 1) continue
      const a = x + 0.04 * i,
        b = z + side * (0.071 + 0.002 * i * i)
      t.lathe(
        a,
        b,
        [
          [0.018, 0.013],
          [0.018, 0.045],
        ],
        0x21332d,
        0,
        n
      )
      t.disc(a, b, 0.045, 0.018, cream, 0, n)
      t.disc(a, b, 0.0456, 0.008, i % 3 ? 0x98bf45 : 0xffbc2f, 0, n - 2)
      if (!t.low) t.box([a + 0.004, 0.046, b], [0.004, 0.002, 0.013], 0xeffca8)
    }
  for (let i = -2; i <= 2; i++) {
    if (half && i < -1) continue
    const a = x + i * 0.043
    t.ovalAt([a, 0.028, z], [0.022, 0.016, 0.043], cream)
    if (i === 1) {
      t.box([a, 0.047, z], [0.035, 0.014, 0.087], 0xffc73a)
      t.box([a, 0.054, z], [0.036, 0.004, 0.015], ink)
    } else {
      t.ovalAt([a, 0.044, z], [0.023, 0.012, 0.048], white, swatch.salmon, turn(0.025), !t.low)
    }
  }
  for (const side of [-1, 1])
    for (let i = -2; i <= 2; i++) {
      if (half && side > 0 && i < 2) continue
      const a = x + 0.045 * i,
        b = z + side * (0.14 - 0.003 * i * i)
      t.ovalAt([a, 0.034, b], [0.023, 0.023, 0.041], 0x24222c)
      t.ovalAt(
        [a, 0.054, b],
        [0.022, 0.011, 0.041],
        i > 0 ? white : 0xff7140,
        i > 0 ? swatch.sesame : swatch.gold
      )
      if (!t.low)
        for (let j = -1; j <= 1; j++)
          t.stick(
            [a - 0.017, 0.062, b + 0.016 * j - 0.006],
            [a + 0.017, 0.062, b + 0.016 * j + 0.005],
            0.002,
            cream
          )
    }
  for (const side of [-1, 1]) {
    if (half && side < 0) continue
    for (let i = -1; i <= 1; i++) {
      const a = x + side * 0.157,
        b = z + i * 0.045
      t.ovalAt([a, 0.029, b], [0.041, 0.015, 0.022], cream)
      t.ovalAt([a, 0.046, b], [0.045, 0.014, 0.021], white, swatch.salmon, turn(Math.PI / 2))
      for (let j = 0; j < (t.low ? 2 : 5); j++)
        t.stick(
          [a - 0.028 + 0.014 * j, 0.057, b - 0.016],
          [a - 0.02 + 0.014 * j, 0.057, b + 0.016],
          0.0025,
          cream
        )
    }
  }
}

export function pizza(t: Spread, x: number, z: number, partial = false) {
  t.shadow(x, z, 0.398, 0.392, true)
  t.box([x, 0.008, z], [0.39, 0.012, 0.39], 0x71472e)
  t.box([x, 0.016, z], [0.38, 0.004, 0.38], cream)
  for (const side of [-1, 1]) {
    t.box([x + 0.192 * side, 0.03, z], [0.006, 0.05, 0.39], 0x603c2f)
    t.box([x, 0.03, z + 0.192 * side], [0.39, 0.05, 0.006], 0x77402e)
    t.box([x, 0.055, z + 0.192 * side], [0.39, 0.002, 0.006], 0xeabe8b)
  }
  t.box([x, 0.096, z - 0.216], [0.38, 0.116, 0.006], 0xcd945c, turn(0, -0.41))
  t.box([x, 0.151, z - 0.242], [0.38, 0.005, 0.008], 0xf6cc93)
  const n = t.low ? 16 : 32,
    span = partial ? Math.PI * 1.5 : tau
  t.shape(
    new T.CylinderGeometry(0.18, 0.177, 0.022, n, 1, false, Math.PI / 2, span),
    [x, 0.03, z],
    [1, 1, 1],
    0xd98c40
  )
  t.disc(x, z, 0.042, 0.178, white, swatch.pizza, n, span)
  // Each cut wedge has a rolled, oven-browned crust, sweetcorn and peppers.
  for (let i = 0; i < (partial ? 6 : 8); i++) {
    const a = ((i + 0.5) * Math.PI) / 4
    for (let j = -1; j <= 1; j++) {
      const b = a + j * 0.249
      t.ovalAt(
        [x + 0.166 * Math.cos(b), 0.043, z - 0.166 * Math.sin(b)],
        [0.015, 0.012, 0.028],
        white,
        swatch.toast,
        turn(b)
      )
    }
    for (let j = 0; j < (t.low ? 2 : 6); j++) {
      const b = a + (t.random() - 0.5) * 0.58,
        d = 0.046 + 0.089 * t.random()
      const dx = x + Math.cos(b) * d,
        dz = z - Math.sin(b) * d
      if (j % 3 === 0) t.box([dx, 0.048, dz], [0.022, 0.011, 0.019], 0xdd7861, turn(b, 0.18))
      else if (j % 3 === 1) t.ovalAt([dx, 0.048, dz], [0.008, 0.005, 0.01], 0xffd335)
      else t.box([dx, 0.048, dz], [0.028, 0.007, 0.007], 0x709538, turn(b))
    }
  }
}

export function cake(t: Spread, x: number, z: number) {
  t.shadow(x, z, 0.355, 0.355, true)
  t.box([x, 0.009, z], [0.35, 0.018, 0.35], 0xffe1a5)
  t.lathe(
    x,
    z,
    [
      [0.148, 0.018],
      [0.153, 0.028],
      [0.15, 0.11],
      [0.145, 0.12],
    ],
    0xffecbd
  )
  for (const y of [0.046, 0.078])
    t.lathe(
      x,
      z,
      [
        [0.154, y],
        [0.154, y + 0.013],
      ],
      white
    )
  t.disc(x, z, 0.12, 0.145, cream)
  // Twist the piping nozzle as it lifts to make a small cream rosette.
  const piping = new T.LatheGeometry(
    [
      [0.017, 0],
      [0.022, 0.009],
      [0.018, 0.022],
      [0.009, 0.033],
      [0.001, 0.041],
    ].map(([a, b]) => new T.Vector2(a, b)),
    t.low ? 8 : 12
  )
  const pos = piping.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const h = pos.getY(i),
      a = h * 26,
      r = Math.floor(i / 5) % 2 ? 0.68 : 1
    const px = pos.getX(i) * r,
      pz = pos.getZ(i) * r
    pos.setXYZ(i, px * Math.cos(a) - pz * Math.sin(a) + h * h * 3, h, px * Math.sin(a) + pz * Math.cos(a))
  }
  piping.computeVertexNormals()
  ring(24, (u, v, a, i) =>
    t.shape(piping, [x + u * 0.133, 0.112, z + v * 0.133], [1, 1, 1], i % 2 ? white : 0xfff8dd, 0, turn(a))
  )
  ring(14, (u, v, a, i) => {
    const p = x + 0.096 * u,
      q = z + 0.096 * v
    if (i % 3 === 0) {
      t.ovalAt([p, 0.145, q], [0.025, 0.026, 0.025], 0xe83735, 0, turn(a, 0.42), !t.low)
      t.ovalAt([p - 0.01, 0.162, q + 0.012], [0.007, 0.004, 0.006], 0xff9b83)
      t.ovalAt([p, 0.168, q], [0.018, 0.004, 0.012], 0x619534, 0, turn(a))
    } else if (i % 3 === 1) {
      t.ovalAt([p, 0.14, q], [0.031, 0.014, 0.018], 0xb1d43c, 0, turn(a, 0.37))
      t.ovalAt([p, 0.152, q], [0.011, 0.004, 0.008], 0xf9ffd5)
      if (!t.low)
        ring(7, (dx, dz) =>
          t.ovalAt([p + 0.014 * dx, 0.154, q + 0.008 * dz], [0.0012, 0.001, 0.0013], 0x4b3e22)
        )
    } else t.ovalAt([p, 0.144, q], [0.03, 0.019, 0.023], 0xff9c2e, 0, turn(a))
  })
  ring(8, (u, v, a, i) =>
    t.box(
      [x + u * 0.047, 0.148, z + v * 0.047],
      [0.031, 0.045, 0.031],
      i % 2 ? 0xffb42d : 0xffd13d,
      turn(a, 0.14)
    )
  )
  for (const side of [-1, 1]) t.ovalAt([x + side * 0.017, 0.17, z], [0.018, 0.018, 0.018], 0x7a2142)
  t.box([x, 0.174, z - 0.032], [0.079, 0.046, 0.005], 0x62342a, turn(0.2, -0.39, -0.14))
  // Two diagonal lines of icing on the chocolate plaque.
  for (const dx of [-0.018, 0.018]) {
    t.stick(
      [x + dx - 0.009, 0.17, z - 0.025 - dx * 0.2],
      [x + dx + 0.007, 0.183, z - 0.032 - dx * 0.2],
      0.002,
      cream
    )
  }
}

export function chocolate(t: Spread, x: number, z: number) {
  t.shadow(x, z, 0.313, 0.24, true)
  t.box([x, 0.008, z], [0.318, 0.016, 0.245], 0xc88c38)
  t.box([x, 0.018, z], [0.3, 0.012, 0.227], 0xffdd81)
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 4; j++) {
      const a = x + (i - 2.5) * 0.049,
        b = z + (j - 1.5) * 0.055
      t.lathe(
        a,
        b,
        [
          [0.015, 0.024],
          [0.023, 0.045],
        ],
        0x593430,
        0,
        t.low ? 5 : 8
      )
      t.ovalAt([a, 0.046, b], [0.021, 0.021, 0.021], white, swatch.gold)
      t.disc(a, b, 0.067, 0.009, cream, 0, 7)
    }
}

export function eggs(t: Spread, x: number, z: number) {
  bowl(t, x, z, 0.137, 0.081)
  t.disc(x, z, 0.062, 0.129, 0xbf9664)
  for (let i = 0; i < 3; i++)
    ring([16, 10, 5][i], (u, v, a) => {
      const r = 0.111 - i * 0.042
      t.ovalAt(
        [x + r * u, 0.078 + 0.011 * i + 0.005 * t.random(), z + r * v],
        [0.021, 0.026, 0.021],
        white,
        swatch.egg,
        turn(a, 0.3 + t.random()),
        !t.low
      )
    })
  t.ovalAt([x, 0.106, z], [0.021, 0.026, 0.021], white, swatch.egg, turn(0.43, 0.77), !t.low)
}

export function rice(t: Spread, x: number, z: number) {
  bowl(t, x, z, 0.173, 0.123, true)
  t.ovalAt([x, 0.114, z], [0.166, 0.035, 0.166], white, swatch.rice, turn(0.28), true)
  ring(t.low ? 17 : 42, (u, v, a, i) => {
    const r = 0.15 * Math.sqrt(t.random())
    t.ovalAt(
      [x + r * u, 0.151 - 0.024 * (r / 0.15) ** 2, z + r * v],
      [0.009, 0.006, 0.008],
      [0xffd136, 0xff902b, 0x81a742, 0xffe197][i % 4],
      0,
      turn(a)
    )
  })
  t.ovalAt([x + 0.045, 0.156, z - 0.042], [0.043, 0.009, 0.061], cream, 0, turn(-0.7, 0.1))
  t.stick([x + 0.063, 0.153, z - 0.064], [x + 0.188, 0.19, z - 0.153], 0.012, cream)
}

// Two-sided crescent dumplings. The raised pleat ridge follows the inner arc.
export function dumplings(t: Spread, x: number, z: number) {
  bowl(t, x, z, 0.17, 0.055, true)
  t.disc(x, z, 0.043, 0.154, 0xc38d57)
  // A folded sheet lofted along a curved spine. The pinched lip at the top
  // has a different profile from the flat base seared in the frying pan.
  const segments = t.low ? 8 : 14
  const skin = new T.PlaneGeometry(1, 1, segments, 8)
  const pos = skin.attributes.position
  const sections = [
    [0, -0.014],
    [0.018, -0.012],
    [0.021, 0.002],
    [0.005, 0.016],
    [0.001, 0.025],
    [-0.004, 0.018],
    [-0.021, 0.002],
    [-0.016, -0.014],
    [0, -0.014],
  ]
  for (let i = 0; i < pos.count; i++) {
    const u = i % (segments + 1),
      v = Math.floor(i / (segments + 1))
    const s = 1 - (u / segments) * 2,
      w = Math.sqrt(1 - s * s)
    const [z0, y] = sections[v]
    const pleat = v === 4 ? (u % 2 ? 0.004 : -0.004) * w : 0
    pos.setXYZ(i, 0.039 * s, w * y + 0.006 * s * s, 0.017 * s * s + w * (z0 + pleat))
  }
  skin.computeVertexNormals()
  for (let j = 0; j < 3; j++)
    ring([10, 6, 2][j], (u, v, a, i) => {
      const d = 0.122 - 0.047 * j,
        b = x + u * d,
        c = z + v * d
      const h = 0.057 + j * 0.017 + 0.003 * t.random(),
        yaw = a + 0.44 * (t.random() - 0.5)
      const seared = i % 3 === 1
      t.shape(skin, [b, h, c], [1, 1, 1], cream, 0, turn(yaw, seared ? Math.PI : 0.12, 0.11))
      if (seared) t.ovalAt([b, h + 0.014, c + 0.004], [0.032, 0.005, 0.018], white, swatch.toast, turn(yaw))
    })
}

export function soup(t: Spread, x: number, z: number, light = false) {
  const color = light ? 0xffe2b2 : 0x24212a
  t.shadow(x, z, 0.402)
  t.lathe(
    x,
    z,
    [
      [0.125, 0.001],
      [0.166, 0.035],
      [0.188, 0.139],
      [0.178, 0.205],
      [0.165, 0.225],
      [0.168, 0.252],
      [0.172, 0.258],
      [0.15, 0.258],
      [0.146, 0.203],
    ],
    color
  )
  t.lathe(
    x,
    z,
    [
      [0.169, 0.244],
      [0.174, 0.252],
      [0.17, 0.255],
    ],
    light ? 0xc69556 : 0x57535b
  )
  if (light) {
    // Painted vegetable motif on the cream earthenware pot.
    for (const sign of [-1, 1]) {
      const p = x + sign * 0.046
      for (let i = -1; i <= 1; i++)
        t.ovalAt(
          [p + i * 0.017, 0.131, z + 0.177 - sign * i * 0.004],
          [0.015, 0.029, 0.004],
          i === 0 ? 0x7da046 : 0xb4c963,
          0,
          turn(sign * 0.27, 0, -i * 0.61)
        )
      t.ovalAt([p, 0.112, z + 0.176], [0.021, 0.026, 0.006], 0xe67835, 0, turn(sign * 0.26, 0.27))
    }
  } else {
    for (let i = 0; i < 5; i++) {
      const y = 0.068 + i * 0.013,
        r = 0.175 + i * 0.0027
      t.lathe(
        x,
        z,
        [
          [r, y],
          [r + 0.0007, y + 0.002],
        ],
        0x46414d
      )
    }
  }
  for (const side of [-1, 1]) {
    t.box([x + side * 0.202, 0.169, z], [0.064, 0.026, 0.095], color)
    t.box([x + side * 0.21, 0.183, z], [0.04, 0.003, 0.04], light ? 0xdca06b : 0x56525c)
  }
  t.disc(x, z, 0.212, 0.152, white, swatch.soup)
  ring(t.low ? 9 : 17, (u, v, a, i) => {
    const d = 0.12 * Math.sqrt(t.random())
    t.ovalAt([x + d * u, 0.211, z + d * v], [0.013, 0.007, 0.009], i % 2 ? 0xc64222 : 0xffe3aa, 0, turn(a))
    t.box([x + d * u - 0.01, 0.214, z + d * v + 0.012], [0.016, 0.002, 0.005], 0x73a845, turn(a))
  })
  t.ovalAt([x + 0.043, 0.21, z + 0.035], [0.046, 0.017, 0.041], 0x969292)
  t.ovalAt([x + 0.043, 0.22, z + 0.035], [0.041, 0.009, 0.036], 0xffb93a)
  t.stick([x + 0.06, 0.211, z + 0.034], [x + 0.234, 0.357, z + 0.158], 0.007, rim)
  t.stick([x + 0.166, 0.3, z + 0.108], [x + 0.239, 0.36, z + 0.16], 0.011, 0x605762)
}

export function foilTray(t: Spread, x: number, z: number, kind: 'taro' | 'wings' | 'ribs') {
  t.shadow(x, z, 0.34, 0.24, true)
  t.box([x, 0.018, z], [0.307, 0.024, 0.21], rim)
  for (const side of [-1, 1]) {
    t.box([x + 0.159 * side, 0.037, z], [0.005, 0.071, 0.232], white, turn(0, 0, -side * 0.13), swatch.foil)
    t.box([x, 0.037, z + 0.111 * side], [0.325, 0.071, 0.005], white, turn(0, side * 0.14), swatch.foil)
    t.box([x + 0.164 * side, 0.071, z], [0.011, 0.004, 0.244], white)
    t.box([x, 0.071, z + 0.116 * side], [0.335, 0.004, 0.011], white)
  }
  t.box([x, 0.034, z], [0.317, 0.011, 0.213], kind === 'ribs' ? 0x873422 : 0xc59a61)
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++) {
      const a = x + (i - 1.5) * 0.076 + 0.008 * (t.random() - 0.5),
        b = z + (j - 1) * 0.065 + 0.01 * (t.random() - 0.5)
      if (kind === 'taro')
        t.box(
          [a, 0.069 + t.random() * 0.009, b],
          [0.067, 0.061, 0.061],
          0xb4a0b8,
          turn(t.random() * 0.31, 0.1),
          swatch.egg
        )
      else {
        const q = turn(0.85 * t.random() - 0.4, 0.15, 0.13)
        if (kind === 'wings') {
          t.ovalAt([a, 0.061, b], [0.042, 0.024, 0.02], white, swatch.toast, q, !t.low)
          t.ovalAt([a - 0.014, 0.058, b + 0.009], [0.025, 0.019, 0.021], white, swatch.toast, q)
        } else {
          t.ovalAt([a, 0.061, b], [0.042, 0.024, 0.029], white, swatch.sweet, q, !t.low)
          if (!t.low) t.ovalAt([a - 0.02, 0.08, b], [0.009, 0.005, 0.005], 0xffcd82)
        }
        if (!t.low || j === 1)
          t.box(
            [a + 0.011, 0.082, b],
            [0.022, 0.005, 0.006],
            i % 2 ? 0x77a43f : 0xed5b2c,
            turn(t.random() * 3)
          )
      }
    }
}

export function cucumber(t: Spread, x: number, z: number) {
  bowl(t, x, z, 0.13, 0.076)
  t.disc(x, z, 0.066, 0.121, 0x55522a)
  for (let j = 0; j < 3; j++)
    ring([13, 8, 3][j], (u, v, a, i) => {
      const d = 0.097 - 0.039 * j,
        b = x + d * u,
        c = z + d * v
      const h = 0.076 + j * 0.015 + t.random() * 0.005
      const q = turn(a + 0.47 * t.random(), 0.22, t.random() * 0.28)
      if (i % 3 === 0) t.ovalAt([b, h, c], [0.026, 0.015, 0.022], 0x53332a, swatch.sweet, q)
      else {
        t.ovalAt([b, h, c], [0.03, 0.015, 0.021], 0x39772c, 0, q)
        t.ovalAt([b, h + 0.01, c], [0.026, 0.009, 0.016], 0xc7e475, 0, q)
      }
      if (i % 4 === 1) t.ovalAt([b + 0.009, h + 0.019, c], [0.009, 0.004, 0.004], 0xeb522c, 0, q)
    })
}

export function braised(t: Spread, x: number, z: number) {
  bowl(t, x, z, 0.129, 0.118, true)
  t.disc(x, z, 0.098, 0.122, 0x904021)
  for (let j = 0; j < 3; j++)
    ring([11, 7, 2][j], (u, v, a, i) => {
      const d = 0.092 - 0.042 * j
      t.ovalAt(
        [x + u * d, 0.111 + 0.011 * j, z + v * d],
        [0.023, 0.024, 0.023],
        i % 2 ? 0xf9b452 : 0xffd378,
        0,
        turn(a)
      )
    })
}
