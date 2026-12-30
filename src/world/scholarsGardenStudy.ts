import * as T from 'three'
import type { Garden } from './scholarsGarden'
import { Batch, paint, randomSequence } from './outdoorsGeometry'

const wood = 0xe4aa64,
  trim = 0x724636,
  frame = 0x4c302c,
  red = 0xc5352b,
  floorY = 0.33

// Four runs of varied spines, plus the white, red-ringed shelf numbers.
function libraryMap() {
  return paint(768, 512, (c) => {
    const random = randomSequence(803)
    const colors = [
      '#7e3927',
      '#fff4cc',
      '#678a9b',
      '#7f906d',
      '#414d6d',
      '#cec7b5',
      '#cc6145',
      '#bc985c',
      '#eae3cc',
    ]
    c.fillStyle = '#61452e'
    c.fillRect(0, 0, 768, 512)
    for (let j = 0; j < 4; j++) {
      const y = j * 96 + 96
      for (let u = 0; u < 760; ) {
        const w = 5 + Math.floor(random() * 9),
          h = 58 + Math.round(random() * 34)
        c.fillStyle = colors[Math.floor(random() * colors.length)]
        c.fillRect(u, y - h, w - 1, h)
        c.fillStyle = '#fff3c944'
        c.fillRect(u + 1, y - h, 1, h - 1)
        c.fillStyle = '#34252573'
        for (let i = 0; i < 6; i++) c.fillRect(u + 2, y - h + 8 + i * 4, w - 4, random() * 2 + 0.5)
        c.fillStyle = '#fceacc'
        c.fillRect(u, y - 16, w - 1, 9)
        c.fillStyle = '#914b32'
        c.fillRect(u, y - 16, w - 1, 1.5)
        u += w
      }
    }
    for (let j = 0; j < 4; j++) {
      const x = 96 + 192 * j
      c.fillStyle = '#e6b16f'
      c.fillRect(x - 96, 384, 192, 128)
      c.fillStyle = '#a13f2e'
      c.beginPath()
      c.arc(x, 448, 54, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = '#fff8e8'
      c.beginPath()
      c.arc(x, 448, 49, 0, Math.PI * 2)
      c.fill()
      c.font = 'bold 68px Georgia,serif'
      c.textAlign = 'center'
      c.fillStyle = '#9a3927'
      c.fillText(String(j + 1), x, 471)
    }
  })
}

function timber() {
  return paint(512, 512, (c) => {
    const rand = randomSequence(589)
    c.fillStyle = '#a5784f'
    c.fillRect(0, 0, 512, 512)
    for (let j = 0; j < 16; j++)
      for (let i = -1; i < 2; i++) {
        const x = 256 * i + (j % 2) * 128,
          y = j * 32
        c.fillStyle = ['#e4b580', '#edc595', '#f2ce9d', '#edbf8a'][Math.floor(rand() * 4)]
        c.fillRect(x + 1, y + 1, 255, 31)
        for (let k = 0; k < 52; k++) {
          c.fillStyle = k % 2 ? '#98572712' : '#fff4ac31'
          c.fillRect(x + rand() * 186, y + 1 + rand() * 29, 22 + rand() * 49, 1)
        }
      }
  })
}

export function readingRoom(g: Garden) {
  const b = g.solid,
    glass = new Batch(),
    books = new Batch()
  b.box(0xe3dacf, [0, 0.164, 8.4], [21.7, 0.328, 8.86])
  g.block(0, 8.4, 21.7, 8.86, floorY)
  const map = timber()
  map.repeat.set(6.75, 2.75)
  const floor = g.mesh('StudyFloor', new T.PlaneGeometry(21.6, 8.8), new T.MeshLambertMaterial({ map }))
  floor.position.set(0, 0.332, 8.4)
  floor.rotation.x = -Math.PI / 2
  // Big bronze-framed windows, rolled blinds, and a few open transoms.
  function windowBay(x: number, z: number, dx: number, dz: number, n: number) {
    const w = Math.abs(dx),
      d = Math.abs(dz)
    g.block(x + dx / 2, z + dz / 2, w + 0.084, d + 0.084, 3.22, floorY)
    glass.quad(0xbfe8ec, [x, 0.43, z], [x + dx, 0.43, z + dz], [x + dx, 3.48, z + dz], [x, 3.48, z])
    for (const y of [0.412, 2.93, 3.464])
      b.box(frame, [x + dx / 2, y, z + dz / 2], [w + 0.087, y === 2.93 ? 0.047 : 0.132, d + 0.087])
    for (let i = 0; i <= n; i++) {
      const u = x + (dx * i) / n,
        v = z + (dz * i) / n
      b.box(frame, [u, 1.936, v], [0.085, 3.11, 0.085])
      if (i === n) continue
      const h = i % 3 === 0 ? 0.73 : 0.31
      b.box(
        0xffebc8,
        [
          u + dx / (2 * n) - (d ? Math.sign(x) * 0.1 : 0),
          3.398 - h / 2,
          v + dz / (2 * n) + (w ? (z < 8 ? 0.105 : -0.105) : 0),
        ],
        [w / n || 0.06, h, d / n || 0.06]
      )
      if (i % 3 === 1 && w) {
        const outer = z + (z < 8 ? -0.17 : 0.17)
        b.box(frame, [u + dx / (2 * n), 2.961, outer], [w / n, 0.044, 0.046])
        for (const edge of [u, u + dx / n]) b.beam(frame, [edge, 2.961, outer], [edge, 3.43, z], 0.04, 0)
      }
    }
  }
  for (const s of [-1, 1]) {
    windowBay(s * 10.76, 4, 0, 8.8, 6)
    const z = 8.4 + 4.4 * s
    for (const k of [-1, 1]) {
      windowBay(k * 1.17, z, k * 9.59, 0, 7)
      b.box(frame, [k * 1.17, 1.92, z], [0.125, 3.18, 0.151])
      b.box(0xdebf82, [k * 1.24, 1.61, z + s * 0.139], [0.038, 0.62, 0.04])
      for (const y of [1.33, 1.89]) b.box(trim, [k * 1.24, y, z + s * 0.092], [0.036, 0.035, 0.094])
    }
    b.box(frame, [0, 3.141, z], [2.35, 0.697, 0.155])
    b.box(0xfff5dc, [0, 0.088, z + s * 0.353], [2.78, 0.176, 0.73])
    g.block(0, z + s * 0.353, 2.78, 0.73, 0.176)
  }
  b.box(trim, [-5.33, 3.611, 8.4], [11.34, 0.23, 9.16])
  b.box(0xffefd2, [-5.24, 3.505, 8.4], [11.16, 0.108, 8.83])
  // Pull back selected roof shades to light the high stacks from above.
  glass.ground(0xc0e6ef, 0.34, 4, 10.78, 12.8, 3.488)
  for (let i = 0; i < 6; i++)
    if (i !== 1 && i !== 4) b.box(0xffefc9, [5.53, 3.483, 4.712 + i * 1.48], [10.37, 0.064, 1.406])
  for (let i = 0; i < 34; i++)
    b.box(i % 2 ? 0xf9bf62 : wood, [-4.5, 3.336, 4.16 + 0.256 * i], [5.29, 0.212, 0.127])
  for (const x of [-7.21, -1.79]) b.box(0xfff4d7, [x, 3.31, 8.4], [0.38, 0.285, 8.76])
  for (const x of [-4.5, 1, 6.8])
    for (const z of [5.4, 7.4, 9.4, 11.4]) {
      b.box(frame, [x, 3.204, z], [2.55, 0.057, 0.313])
      b.box(0xfffce5, [x, 3.17, z], [2.42, 0.028, 0.265])
    }
  for (let i = 0; i < 7; i++) b.box(trim, [0.34 + 1.735 * i, 3.414, 8.4], [0.057, 0.158, 8.83])
  for (let i = 0; i < 5; i++) b.box(trim, [5.54, 3.418, 5.46 + 1.48 * i], [10.46, 0.147, 0.08])

  function shelf(x: number, z: number, length: number, rows: number, id: number) {
    const h = rows * 0.355 + 0.136
    g.block(x, z, 0.605, length, h, floorY)
    for (const end of [-1, 1])
      b.box(wood, [x, floorY + h / 2, z + end * (length / 2 - 0.024)], [0.604, h, 0.048])
    for (let j = 0; j <= rows; j++) b.box(wood, [x, 0.447 + 0.355 * j, z], [0.603, 0.039, length - 0.096])
    b.box(0xb77e45, [x, 0.38, z], [0.56, 0.097, length - 0.102])
    for (let j = 0; j < rows; j++)
      for (const s of [-1, 1]) {
        const u = x + s * 0.28,
          y = 0.46 + 0.355 * j,
          z0 = z - length / 2 + 0.046,
          z1 = z + length / 2 - 0.046
        const v = 0.25 + ((j + id) % 4) * 0.1875
        books.quad(
          0xffffff,
          [u, y, z0],
          [u, y, z1],
          [u, y + 0.34, z1],
          [u, y + 0.34, z0],
          [0, v, 1.36, v, 1.36, v + 0.186, 0, v + 0.186]
        )
      }
    for (const k of [-1, 1]) b.box(wood, [x, floorY + h / 2, z + (k * length) / 6], [0.605, h, 0.031])
    if (rows > 3) {
      const v = z + length / 2 + 0.003,
        u = id / 4
      books.quad(
        0xffffff,
        [x - 0.216, 1.78, v],
        [x + 0.216, 1.78, v],
        [x + 0.216, 2.069, v],
        [x - 0.216, 2.069, v],
        [u, 0, u + 0.25, 0, u + 0.25, 0.25, u, 0.25]
      )
    }
  }
  for (let i = 0; i < 4; i++) shelf(2.06 + i * 1.935, 8.62, 3.77, 5, i)
  for (const s of [-1, 1]) {
    const x = -4.5 + s * 2.68
    b.box(red, [x, 1.883, 9.21], [0.167, 3.11, 3.82])
    g.block(x, 9.21, 0.167, 3.82, 3.11, floorY)
    shelf(x - s * 0.393, 9.21, 3.82, 3, 1)
  }
  // Curved padded bench with individually oriented seats and contact boxes.
  for (let j = 0; j < 17; j++) {
    const f = j / 16,
      wave = (f - 0.5) * Math.PI * 2
    const x = -4.5 + 0.49 * Math.sin(wave),
      z = 6.79 + f * 4.69
    const heading = Math.atan(0.655 * Math.cos(wave))
    const rot = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), heading)
    b.box(wood, [x, 0.55, z], [0.555, 0.436, 0.362], rot)
    b.box(0x694536, [x, 0.814, z], [0.58, 0.112, 0.353], rot)
    g.block(x, z, 0.63, 0.347, 0.54, floorY)
    if (j % 5 === 1) g.seat(x, 0.872, z, heading + ((j < 8 ? 1 : -1) * Math.PI) / 2)
  }

  function counter(x: number, z: number, n: number, alongZ = false) {
    const size = (w: number, h: number, d: number): [number, number, number] =>
      alongZ ? [d, h, w] : [w, h, d]
    const p = (a: number, y: number, k: number): [number, number, number] =>
      alongZ ? [x - k, y, z + a] : [x + a, y, z + k]
    const length = n * 1.2
    b.box(0xf2bb72, p(0, 1.405, 0), size(length, 0.066, 0.55))
    for (const side of [-1, 1]) b.box(wood, p(side * (length / 2 - 0.1), 0.872, 0), size(0.067, 1.083, 0.505))
    g.block(x, z, alongZ ? 0.55 : length, alongZ ? length : 0.55, 1.117, floorY)
    for (let i = 0; i < n; i++) {
      const a = (i - (n - 1) / 2) * 1.2
      for (const l of [-1, 1])
        for (const k of [-1, 1])
          b.beam(
            wood,
            p(a + l * 0.19, 0.34, 0.72 + k * 0.178),
            p(a + l * 0.16, 0.984, 0.72 + k * 0.147),
            0.041,
            0
          )
      b.box(0xce9660, p(a, 0.984, 0.72), size(0.419, 0.058, 0.383))
      b.box(0x745145, p(a, 1.032, 0.72), size(0.394, 0.049, 0.362))
      b.box(wood, p(a, 0.62, 0.559), size(0.352, 0.027, 0.034))
      for (const k of [-1, 1]) b.box(wood, p(a + k * 0.176, 1.17, 0.893), size(0.041, 0.42, 0.039))
      b.box(wood, p(a, 1.342, 0.893), size(0.419, 0.113, 0.051))
      const [sx, sy, sz] = p(a, 1.06, 0.72)
      g.block(sx, sz, 0.452, 0.432, 1.07, floorY)
      g.seat(sx, sy, sz, alongZ ? -Math.PI / 2 : 0)
      if (i % 3 === 1) {
        b.box(0x437e83, p(a, 1.459, 0), size(0.31, 0.035, 0.21))
        b.box(0xfffbed, p(a, 1.485, 0), size(0.302, 0.018, 0.198))
      }
    }
  }
  counter(-5.45, 4.418, 6)
  counter(5.45, 4.418, 6)
  counter(10.34, 8.6, 4, true)
  g.mesh('BookSpines', books.finish(), new T.MeshBasicMaterial({ map: libraryMap(), side: T.DoubleSide }))
  const panes = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.145,
    depthWrite: false,
    side: T.DoubleSide,
  })
  panes.forceSinglePass = true
  g.mesh('ReadingWindows', glass.finish(), panes)
}
