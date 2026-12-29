import * as T from 'three'
import { bell, C, cos, fade, max, mix, paint, PI, pigment, pow, Quilt, sin, sqrt, track, V } from './surface'
function gem(q: Quilt, o: T.Vector3, w: number, h: number, d: number, c: number, game = false) {
  q.sheet(game ? 5 : 18, game ? 3 : 12, (u, v) => {
    const a = u * 2 * PI,
      b = (v - 0.5) * PI * 0.995
    const n = V(sin(a) * cos(b), sin(b), cos(a) * cos(b))
    const col = C(c)
      .lerp(C(0xa34e37), 0.24 * (1 - fade(-0.6, 0, n.y)))
      .lerp(C(0xfff9cc), 0.86 * fade(0.69, 0.96, n.dot(V(-0.34, 0.66, 0.67))))
    return [o.clone().add(n.multiply(V(w, h, d))), col]
  })
}
export function ribbon(root: T.Group, game = false, useAtlas = false) {
  const q = new Quilt()
  const band = (x: number, y: number, z: number, r: number, w: number, h: number, colour: number) => {
    q.sheet(
      game ? 9 : 40,
      game ? 3 : 12,
      (u, v) => {
        const a = PI * u * 2,
          b = v * PI * 2
        const furrow = 1.2 * cos(a * 8) + 0.6 * sin(3 * a + 2 * b)
        const k = r + w * cos(b) + furrow
        const c = C(colour).lerp(C(0x202043), 0.5 * (1 - fade(-0.75, 0.76, cos(a))))
        return [V(x + k * sin(a), y + k * cos(a), z + h * sin(b)), c, game ? 0.5 : u, game ? 0.5 : v]
      },
      true
    )
  }
  band(1, 183, -128, 28, 7, 14, 0x2b385c)
  if (!game) band(1, 183, -133, 33, 3, 4, 0x73bdd7)
  if (!game) band(1, 183, -126, 34, 1.2, 1.4, 0xffda85)
  // Fabric loops with a stitched contrasting selvedge.
  for (const s of [1, -1]) {
    for (const wing of [true, false]) {
      const path = wing
        ? [
            [27, 192, -128, 7],
            [50, 207, -125, 17],
            [72, 227, -117, 20],
            [83, 228, -132, 19],
            [75, 211, -143, 16],
            [53, 199, -142, 13],
            [28, 190, -132, 9],
          ]
        : [
            [28, 188, -129, 9],
            [56, 181, -137, 14],
            [73, 158, -147, 16],
            [83, 116, -144, 16],
            [77, 82, -151, 14],
            [89, 64, -148, 16],
          ]
      // The larger loop is on the side with the hairpin.
      const points = path.map(([x, y, z]) => V(x * s, y - (s < 0 ? 5 : 0), z))
      const arc = new T.CatmullRomCurve3(points)
      const rows = path.map((p, i) => [i / (path.length - 1), p[3]])
      const section = (u: number, v: number) => {
        const t = arc.getTangent(v),
          p = arc.getPoint(v)
        const out = V(s, 0, 0.83).normalize()
        const axis = V().crossVectors(t, out).normalize()
        axis.applyAxisAngle(t, wing ? 1.18 + 0.35 * cos(PI * v) : 0.35 + 0.55 * sin(5 * v))
        const n = V().crossVectors(axis, t).normalize()
        const pleat = (1.5 * sin(u * 6.28 + v * 2.5) + 2.4 * sin(PI * u)) * (1.35 - 0.55 * v)
        if (!wing) p.y += 5 * fade(0.94, 1, v) * (1 - Math.abs(u * 2 - 1))
        return p
          .addScaledVector(axis, (2 * u - 1) * track(rows, v, 1) * (game && wing ? 0.67 : 1))
          .addScaledVector(n, pleat)
      }
      q.sheet(game ? 2 : 14, game ? (wing ? 14 : 10) : 28, (u, v) => {
        const sh = sin(u * PI) * (0.68 + 0.25 * sin(u * 8 + v * 3.2)) * (wing ? sin(v * PI) : 0.9)
        const c = C(0x255c89)
          .lerp(C(0x7ad8eb), sh)
          .lerp(C(0xbdecf2), 0.36 * bell((v - 0.45) / 0.105))
        return game ? [section(u, v), C(0xffffff), u, wing ? v : 0.56] : [section(u, v), c]
      })
      if (!game)
        for (const edge of [0.082, 0.918])
          q.sheet(1, 28, (u, v) => {
            const pos = section(edge + 0.037 * (u - 0.5), v)
            return [pos.add(V(0.26 * s, 0, 0.24)), C(0xe7fbff)]
          })
    }
    gem(q, V(s * 31, 190, -126), 12, 10, 11, 0x73cce1, game)
  }
  const silk = game && !useAtlas ? silkMap() : null
  q.add(root, 'Seabreeze_ribbon', pigment('Aquamarine silk', silk))
}
export function silkMap() {
  return paint('Striped silk', 128, 128, (g) => {
    const roll = g.createLinearGradient(0, 0, 128, 0)
    roll.addColorStop(0, '#255c89')
    roll.addColorStop(0.26, '#62bddb')
    roll.addColorStop(0.57, '#7fd4e7')
    roll.addColorStop(0.93, '#326c91')
    g.fillStyle = roll
    g.fillRect(0, 0, 128, 128)
    g.fillStyle = '#e7fbff'
    for (const x of [8, 115]) g.fillRect(x, 0, 5, 128)
    g.fillStyle = 'white'
    g.fillRect(0, 0, 128, 1)
  })
}
export function clip(root: T.Group, game = false) {
  const q = new Quilt()
  const n = V(0.75, 0.12, 0.68).normalize(),
    r = V(n.z, 0, -n.x).normalize(),
    up = V().crossVectors(n, r)
  const origin = V(94, 148, 84)
  const at = (x: number, y: number, z: number) =>
    origin.clone().addScaledVector(r, x).addScaledVector(up, y).addScaledVector(n, z)
  function pin(y: number, angle: number, l: number) {
    const curve = new T.CatmullRomCurve3([
      at(-16, y - angle, -3),
      at(-11, y - 0.74 * angle, 1.8),
      at(2, y, 2.8),
      at(l - 4, y + 0.89 * angle, 1.55),
      at(l, y + angle, -9),
    ])
    const f = curve.computeFrenetFrames(24, false)
    q.sheet(game ? 3 : 12, game ? 5 : 24, (u, v) => {
      const a = u * 2 * PI,
        j = Math.round(v * 24),
        t = curve.getPoint(v)
      const c = C(0xd59453)
        .lerp(C(0xffdf8d), 0.6 + 0.38 * cos(a))
        .lerp(C(0xfff4c1), bell((v - 0.36) / 0.15))
      return [
        t.addScaledVector(f.normals[j], cos(a) * 1.38).addScaledVector(f.binormals[j], sin(a) * 1.38),
        c,
      ]
    })
  }
  pin(7, -7, 36)
  pin(0, -6, 25)
  // A five-petal enamel flower with a folded rim and gold centre.
  for (let i = 0; i < 5; i++) {
    const a = (i * 2 * PI) / 5 + 0.27
    const petal = (x: number, y: number, z: number) =>
      at(x * cos(a) + y * sin(a), y * cos(a) - x * sin(a) + 4, z)
    if (game) {
      q.sheet(2, 6, (u, v) => {
        const t = 0.01 + 0.98 * v
        const x = (2 * u - 1) * 5.4 * pow(sin(t * PI), 0.56) * (0.75 + t * 0.64)
        return [
          petal(x, 0.2 + 13.3 * t, 4 + t * t * 2.6 + 0.066 * x * x + sin(PI * t)),
          C(0xffce8f).lerp(C(0xfffdef), fade(0, 0.54, t)),
        ]
      })
      continue
    }
    q.sheet(16, 15, (u, v) => {
      const b = u * PI * 2
      const x = sin(b) * 5.4 * pow(0.002 + sin(v * PI), 0.56) * (0.75 + v * 0.64)
      const y = 0.2 + 13.3 * v
      const z = 4 + v * v * 2.6 + 0.068 * x * x + cos(b) * 1.38 * (0.015 + sin(PI * v))
      const shade = C(0xffc68a)
        .lerp(C(0xfff8dc), fade(0, 0.62, v))
        .lerp(C(0xfcffff), 0.89 * fade(0, 1, cos(b)))
        .lerp(C(0xffb78b), 0.38 * (1 - fade(-1, -0.4, cos(b))))
      return [petal(x, y, z), shade]
    })
  }
  gem(q, at(0, 4, 6.3), 3.7, 3.7, 3.7, 0xffb234, game)
  gem(q, at(14, 1, 4), 2.2, 2.2, 2.2, 0xffebaf, game)
  q.add(root, 'Jasmine_barrette', pigment('Porcelain and brass'))
}
