import { Group } from 'three'
import { bell, C, cos, fade, mix, PI, pigment, Quilt, sin, track, V } from '../atelier/surface'
import type { Crowd, Joint } from './actorMesh'

// Millimetre sections around the male atelier head. The temples are clipped
// close, with a little more length above the forehead and at the crown.
const profile = [
  // height, half-width, front depth, back depth, centre
  [42, 76, 80, 64, 23],
  [54, 86, 89, 84, 13],
  [69, 97, 99, 98, 4],
  [84, 103, 105, 104, -2],
  [100, 107, 108, 108, -5],
  [118, 109, 110, 112, -6],
  [137, 110, 113, 113, -7],
  [160, 110, 114, 113, -8],
  [180, 106, 111, 109, -8],
  [200, 97, 102, 99, -9],
  [220, 81, 84, 82, -10],
  [235, 59, 61, 60, -11],
  [245, 35, 36, 35, -11],
  [249, 16, 16, 16, -11],
  [250, 0.05, 0.05, 0.05, -11],
]
const edge = [
  // Around half the head, starting at the forehead. Dip in front of the
  // ear, rise over its outer rim, and taper down to the centre of the neck.
  [0, 177],
  [4, 180],
  [7, 181],
  [9, 173],
  [10, 152],
  [11, 144],
  [12, 119],
  [13, 101],
  [14, 109],
  [16, 112],
  [17, 106],
  [19, 82],
  [21, 62],
  [24, 51],
  [28, 48],
  [32, 47],
]
const tile: [number, number, number, number] = [1424, 1040, 608, 288]

// One small tile within the existing atlas. Short hand-drawn marks follow
// the growth direction, thinning out into the clipped neck and temples.
export function paintBuzz(g: CanvasRenderingContext2D) {
  const [x, y, w, h] = tile
  g.save()
  g.translate(x, y)
  g.fillStyle = '#fff'
  g.fillRect(-8, -8, w + 16, h + 16)
  let seed = 316
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let k = 0; k < 4400; k++) {
    const x = rand() * w,
      y = rand() * h,
      l = 1.8 + rand() * 6
    const lean = 1.4 * sin(x * 0.041 + y * 0.018) + rand() * 1.6 - 0.8
    g.fillStyle = k % 4 === 0 ? '#34233847' : '#30243a29'
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x + 0.6 + rand() * 1.25, y + 0.35)
    g.lineTo(x + lean, y + l)
    g.fill()
  }
  g.restore()
}

export function buzzCut(m: Crowd, b: Joint) {
  const mesh = new Quilt()
  mesh.sheet(64, 12, (u, v) => {
    const a = (u - 0.5) * 2 * PI
    const side = Math.abs(u - 0.5) * 64
    const start =
      track(edge, side, 1) + (1.25 * sin(21 * a) + 0.65 * cos(9 * a)) * mix(1, 0.25, fade(16, 25, side))
    const t = Math.max(0, (12 * v - 1) / 11)
    // Extra rings at the steep lower nape prevent the far triangles
    // from cutting into the back of the head.
    const arc = t * (1 - 0.46 * fade(12, 23, side) * (1 - t))
    const y = mix(start, 250, sin((arc * PI) / 2))
    const front = cos(a) > 0
    const w = track(profile, y, 1)
    const d = track(profile, y, front ? 2 : 3)
    const centre = track(profile, y, 4)
    // Fold the rim inward to meet the scalp instead of lifting off the skin.
    const rim = 1 - fade(0, 0.22, t)
    const inset = v === 0 ? 17 : rim * (1.6 + 5 * Math.max(0, cos(a)) - 4.1 * fade(17, 22, side))

    const rough = (sin(27 * a + t * 6) * 0.6 + 0.43 * cos(17 * a - t * 4)) * fade(0, 15, w)
    const curve = front ? Math.sign(sin(a)) * Math.abs(sin(a)) ** 0.84 : sin(a)
    const x = curve * (w - inset + rough)
    const z = centre + cos(a) * (d - inset + rough)
    const taper = (1 - fade(0, 54, y - start)) * fade(7, 14, side)
    const band = bell((y - 210 + x * 0.14 + sin(a * 12) * 2) / 10)
    const c = C(0x272536)
      .lerp(C(0x41394e), fade(120, 212, y))
      .lerp(C(0x716584), band * (0.4 + 0.24 * cos(23 * a)))
      .lerp(C(0x716075), taper * 0.87)
      .multiplyScalar(v === 0 ? 0.67 : 0.97 + 0.05 * sin(a * 22 + t * 6))
    return [V(x, y + (v === 0 ? -1.8 : 0), z), c, u, (y - 32) / 224]
  })
  const part = mesh.add(new Group(), 'Buzz', pigment('Short crop'))
  m.attach(b, part.geometry, { scale: 0.001, zone: 5, tint: 2, tile })
  part.geometry.dispose()
  part.material.dispose()
}
