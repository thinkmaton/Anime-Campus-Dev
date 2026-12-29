import * as T from 'three'
import { canvasMap, rng } from '../engine/assets'
import { Batch, type Point } from './outdoorsGeometry'
import type { Box } from '../player/physics'

/** A fictional school's summer screening. No part of the reference slides is reproduced. */
function slide() {
  return canvasMap(1280, 600, (g) => {
    const sky = g.createLinearGradient(0, 0, 0, 600)
    sky.addColorStop(0, '#246fc6')
    sky.addColorStop(0.7, '#73d5f6')
    sky.addColorStop(1, '#ffecac')
    g.fillStyle = sky
    g.fillRect(0, 0, 1280, 600)
    const random = rng(1616)
    const oval = (x: number, y: number, w: number, h: number, col: string) => {
      g.beginPath()
      g.ellipse(x, y, w, h, 0, 0, 2 * Math.PI)
      g.fillStyle = col
      g.fill()
    }
    for (const [x, y, s] of [
      [1060, 265, 1],
      [140, 380, 0.74],
      [1224, 160, 0.7],
      [35, 170, 0.39],
      [802, 407, 0.39],
    ]) {
      for (let i = 0; i < 92; i++) {
        const dir = random() - 0.5
        const cx = x + dir * 382 * s,
          cy = y + s * dir * dir * 510 + random() * 78 * s
        const r = (23 + 46 * random()) * s
        oval(cx, cy, r * 1.4, r, '#dfedff')
        oval(cx + 3, cy - r * 0.36, r * 1.35, r * 0.83, '#fffef5')
      }
    }
    for (let i = 0; i < 38; i++)
      oval(random() * 1280, 50 + random() * 390, 12 + 65 * random(), 1 + random() * 2.2, '#ffffff38')
    for (let k = 0; k < 3; k++) {
      g.beginPath()
      g.moveTo(0, 600)
      for (let x = 0; x < 1290; x += 9)
        g.lineTo(x, 470 + 31 * k + 23 * Math.sin(x * 0.012 + k * 3) - 13 * random())
      g.lineTo(1290, 600)
      g.closePath()
      g.fillStyle = ['#79b8bf', '#538c8e', '#4b8d76'][k]
      g.fill()
    }
    // A silhouette of the campus main gate.
    for (const [x, y, w] of [
      [388, 503, 167],
      [640, 478, 211],
      [892, 503, 167],
    ]) {
      g.fillStyle = '#bd6551'
      g.fillRect(x - w * 0.39, y, w * 0.15, 160)
      g.fillRect(x + w * 0.24, y, w * 0.15, 160)
      g.fillStyle = '#fff1bd'
      g.fillRect(x - w * 0.394, y, w * 0.788, 27)
      g.beginPath()
      g.moveTo(x - w * 0.54, y - 23)
      g.quadraticCurveTo(x - w * 0.34, y - 5, x - w * 0.22, y - 37)
      g.lineTo(x + w * 0.22, y - 37)
      g.quadraticCurveTo(x + w * 0.34, y - 5, x + w * 0.54, y - 23)
      g.lineTo(x + w * 0.4, y + 4)
      g.lineTo(x - w * 0.4, y + 4)
      g.closePath()
      g.fillStyle = '#23645e'
      g.fill()
    }
    for (let i = 0; i < 45; i++) {
      const x = random() * 300
      oval(
        random() < 0.5 ? x : 1280 - x,
        570 + random() * 83,
        43,
        45,
        ['#4d8053', '#5ba448', '#9acc56'][i % 3]
      )
    }
    g.save()
    g.translate(625, 223)
    g.rotate(-0.067)
    g.fillStyle = '#ffffff'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.shadowColor = '#28579680'
    g.shadowOffsetY = 5
    g.font = '156px Brush, "Kaiti SC", serif'
    g.fillText('纪中之夏', 0, 0)
    g.shadowOffsetY = 0
    g.strokeStyle = '#ffdf78'
    g.lineWidth = 9
    g.beginPath()
    g.moveTo(-267, 92)
    g.quadraticCurveTo(-24, 62, 259, 86)
    g.stroke()
    g.restore()
    g.fillStyle = '#236c9cbc'
    g.beginPath()
    g.roundRect(426, 337, 410, 61, 26)
    g.fill()
    g.fillStyle = '#fffef7'
    g.font = '600 31px "PingFang SC","Microsoft Yahei", sans-serif'
    g.textAlign = 'center'
    g.fillText('高二学堂   ·   校园影像展', 630, 379)
    g.font = 'bold 20px Arial, sans-serif'
    g.fillStyle = '#ccefff'
    g.fillText('A N I M E   C A M P U S', 636, 87)
    g.beginPath()
    g.moveTo(894, 137)
    g.lineTo(1032, 96)
    g.lineTo(966, 183)
    g.lineTo(944, 151)
    g.fillStyle = '#ffda63'
    g.fill()
    g.beginPath()
    g.moveTo(936, 149)
    g.lineTo(1032, 96)
    g.lineTo(946, 154)
    g.lineTo(937, 169)
    g.fillStyle = 'white'
    g.fill()
  })
}

function stage(solids: Batch, lighting: Batch, boxes: Box[], group: T.Group) {
  const black = 0x31364a,
    oak = 0xad764f
  const add = (
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    collision = false
  ) => {
    solids.box(color, [x, y, z], [w, h, d])
    if (collision) boxes.push({ x, y, z, w, h, d })
  }
  // Wainscot, side mouldings and sound absorbers. The right entrance remains clear.
  add(0xab7755, 0, 0.572, 5.876, 11.78, 1.14, 0.062)
  add(0xd99d60, 0, 1.148, 5.832, 11.78, 0.053, 0.104)
  for (const s of [-1, 1]) {
    const end = s === 1 ? 1.51 : 5.82
    const mid = (end - 5.82) * 0.5,
      length = end + 5.82
    add(0xb57d55, 5.86 * s, 0.573, mid, 0.078, 1.142, length)
    add(0xe0ad6b, 5.81 * s, 1.147, mid, 0.117, 0.064, length)
    add(0x79503c, 5.805 * s, 0.083, mid, 0.108, 0.164, length)
    for (let k = 0; k < 6; k++) {
      const z = -4.79 + k * 1.869
      if (s === 1 && k > 2) break
      add(0xca935e, s * 5.86, 2.32, z, 0.095, 1.89, 1.69)
      add(k % 2 === 0 ? 0xe1b475 : 0xe9c18b, s * 5.799, 2.32, z, 0.048, 1.79, 1.58)
      for (let j = -2; j <= 2; j++) add(0xc89761, s * 5.767, 2.32, z + j * 0.268, 0.024, 1.79, 0.024)
    }
    add(0xe9d7b9, s * 5.697, 3.91, 0, 0.41, 0.251, 11.79)
    lighting.box(0xffe4be, [s * 5.488, 3.816, 0], [0.027, 0.037, 11.71])
    add(0xf5ead6, s * 3.18, 3.351, 5.708, 1.72, 0.476, 0.377)
    for (let j = 0; j < 4; j++) add(0x7b807d, s * 3.18, 3.182 + j * 0.036, 5.514, 1.53, 0.018, 0.021)
  }
  add(0x86573d, 0, 0.092, -4.6, 11.6, 0.184, 2.55, true)
  add(0xbf8755, 0, 0.194, -4.592, 11.65, 0.022, 2.572)
  add(0xf4c582, 0, 0.169, -3.298, 11.65, 0.039, 0.032)
  for (let i = 0; i < 14; i++) add(0xad774d, -5.4 + 0.82 * i, 0.205, -4.59, 0.018, 0.005, 2.54)
  add(0xd49f6a, 0, 2.03, -5.914, 11.84, 3.99, 0.1)
  for (let i = -11; i <= 11; i++) {
    add(i % 2 === 0 ? 0xe7ba7d : 0xd5a064, i * 0.514, 2.08, -5.828, 0.49, 3.7, 0.1)
    if (Math.abs(i) < 6) continue
    for (let j = -2; j <= 2; j++) add(0xae8054, i * 0.514 + j * 0.084, 2.08, -5.767, 0.013, 3.7, 0.018)
  }
  add(black, 0, 1.97, -5.697, 6.77, 3.284, 0.129, true)
  const screen = new T.Mesh(new T.PlaneGeometry(6.59, 3.1), new T.MeshBasicMaterial({ map: slide() }))
  screen.position.set(0, 1.97, -5.621)
  screen.name = 'ENV_AuditoriumScreen'
  group.add(screen)
  for (const s of [-1, 1]) {
    // Dark wall-mounted cabinets with two inset circular speaker cones.
    add(black, s * 4.94, 2.31, -5.556, 0.59, 1.15, 0.39, true)
    for (const y of [2.105, 2.58]) {
      const disc = new T.CylinderGeometry(0.18, 0.18, 0.05, 12).rotateX(Math.PI / 2)
      solids.add(disc, 0x495566, [s * 4.94, y, -5.35], [1, 1, 1])
      solids.add(disc, 0x212936, [s * 4.94, y, -5.337], [0.57, 1.04, 0.57])
      disc.dispose()
    }
  }
  // Lectern, slim gooseneck microphone and a closed folder.
  const x = 3.77,
    z = -4.04
  add(oak, x, 0.766, z, 1.04, 1.11, 0.683, true)
  add(0x714635, x, 0.31, z, 1.16, 0.19, 0.727)
  add(0xe5ad65, x, 1.32, z, 1.26, 0.088, 0.8)
  add(0xca9359, x, 0.842, z + 0.36, 0.896, 0.708, 0.06)
  for (let j = -3; j <= 3; j++) add(0x98603e, x + j * 0.118, 0.842, z + 0.392, 0.019, 0.708, 0.018)
  add(0x305a78, x + 0.16, 1.386, z - 0.03, 0.34, 0.04, 0.29)
  solids.beam(black, [x - 0.35, 1.37, z + 0.23], [x - 0.35, 1.622, z + 0.15], 0.02)
  solids.beam(black, [x - 0.35, 1.622, z + 0.15], [x - 0.35, 1.687, z - 0.03], 0.02)
  solids.beam(black, [x - 0.35, 1.687, z - 0.03], [x - 0.35, 1.697, z - 0.135], 0.047)
  // Five spotlights share their emissive geometry with the ceiling panels.
  const lamp = new T.CylinderGeometry(0.119, 0.163, 0.31, 12)
  const face = new T.CylinderGeometry(0.142, 0.142, 0.021, 12)
  const angle = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), 0.55)
  solids.beam(black, [-3.89, 3.948, -2.66], [3.89, 3.948, -2.66], 0.059)
  for (let j = -2; j <= 2; j++) {
    const px = j * 1.5
    solids.beam(black, [px, 3.969, -2.66], [px, 3.735, -2.66], 0.054)
    solids.add(lamp, black, [px, 3.71, -2.66], [1, 1, 1], angle)
    lighting.add(face, 0xffe7af, [px, 3.57, -2.747], [1, 1, 1], angle)
  }
  lamp.dispose()
  face.dispose()
  for (const dz of [-5.1, -0.98, 1.24, 3.51]) {
    for (const dx of [-4.2, -1.47, 1.47, 4.2]) {
      add(0x9aabb9, dx, 4.041, dz, 1.49, 0.063, 0.39)
      lighting.box(0xfff9dd, [dx, 4.002, dz], [1.411, 0.032, 0.33])
    }
  }
  solids.beam(black, [0, 4.08, 1.48], [0, 3.53, 1.48], 0.039)
  add(0xe6eaea, 0, 3.458, 1.48, 0.525, 0.19, 0.434)
  add(black, 0.125, 3.448, 1.252, 0.129, 0.118, 0.03)
  lighting.box(0xbdeafa, [0.125, 3.448, 1.225], [0.085, 0.078, 0.025])
}

function classroomChair() {
  const shape = new Batch()
  const seat = 0xfffcf0,
    frame = 0x627684
  // Curved, tapered shells with a pair of handholds under the top edge.
  const point = (u: number, t: number): Point => [
    u * (0.229 + 0.025 * Math.sin(t * Math.PI)),
    0.446 + 0.428 * t,
    0.191 + 0.096 * t - 0.039 * u * u + 0.024 * Math.sin(t * Math.PI),
  ]
  const slices = [-1, -0.74, -0.47, -0.15, 0.15, 0.47, 0.74, 1]
  const levels = [0, 0.27, 0.54, 0.8, 0.902, 1]
  for (let i = 0; i < slices.length - 1; i++)
    for (let j = 0; j < levels.length - 1; j++) {
      if (j === 3 && (i === 1 || i === 5)) continue
      const x0 = slices[i],
        x1 = slices[i + 1],
        y0 = levels[j],
        y1 = levels[j + 1]
      shape.quad(seat, point(x0, y0), point(x1, y0), point(x1, y1), point(x0, y1))
    }
  shape.box(seat, [0, 0.45, 0], [0.457, 0.051, 0.431])
  for (const s of [-1, 1]) {
    shape.beam(frame, [s * 0.184, 0.405, -0.141], [s * 0.201, 0.02, -0.175], 0.037, 5)
    shape.beam(frame, [s * 0.184, 0.445, 0.145], [s * 0.201, 0.02, 0.174], 0.037, 5)
    shape.beam(frame, [s * 0.184, 0.421, -0.181], [s * 0.184, 0.421, 0.18], 0.043, 5)
    for (const z of [-0.175, 0.174]) shape.box(0x364051, [s * 0.201, 0.016, z], [0.044, 0.032, 0.044])
  }
  return shape.finish()
}

export function auditorium() {
  const group = new T.Group()
  group.name = 'LOD0_Senior2Auditorium'
  const boxes: Box[] = [],
    seats: { x: number; y: number; z: number; yaw: number }[] = []
  const b = new Batch(),
    lighting = new Batch()
  stage(b, lighting, boxes, group)
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: 0x231c17 })
  const random = rng(1984)
  const shadows = new Batch()
  for (let row = 0; row < 4; row++) {
    const h = 0.11 * row,
      z = -1.61 + row * 1.53
    if (row > 0) {
      b.box(0xc8b08c, [0, h / 2, z + 0.303], [8.63, h, 1.53])
      b.box(0xe2c796, [0, h - 0.014, z - 0.461], [8.645, 0.029, 0.023])
      boxes.push({ x: 0, y: h / 2, z: z + 0.303, w: 8.63, h, d: 1.53 })
      if (row === 3) {
        for (const sign of [-1, 1]) {
          b.box(0xb9875c, [sign * 4.54, 0.081, z + 0.303], [0.45, 0.162, 1.529])
          boxes.push({ x: sign * 4.54, y: 0.081, z: z + 0.303, w: 0.45, h: 0.162, d: 1.529 })
        }
        b.box(0xb9875c, [0, 0.081, z + 1.298], [8.63, 0.162, 0.46])
        boxes.push({ x: 0, y: 0.081, z: z + 1.298, w: 8.63, h: 0.162, d: 0.46 })
      }
    }
    for (const sign of [-1, 1]) {
      const x0 = sign * 2.38
      shadows.ground(0xffffff, x0 - 1.933, z - 0.45, x0 + 1.933, z + 1.049, h + 0.008)
      for (let col = 0; col < 4; col++) {
        const x = sign * (1.154 + col * 0.818),
          seatZ = z + 0.636
        seats.push({ x, z: seatZ, y: h + 0.476, yaw: 0 })
        b.box(0xe3bd81, [x, h + 0.761, z], [0.814, 0.056, 0.56])
        b.box(0x6684a6, [x, h + 0.719, z], [0.789, 0.037, 0.542])
        b.box(0xb5c3c7, [x, h + 0.557, z - 0.222], [0.74, 0.29, 0.038])
        for (const side of [-1, 1]) b.box(0x637a8b, [x + 0.324 * side, h + 0.359, z], [0.037, 0.712, 0.426])
        boxes.push({ x, y: h + 0.421, z: z + 0.298, w: 0.808, h: 0.842, d: 1.18 })
        if (random() < 0.81) {
          const dx = x + (random() - 0.5) * 0.154
          const q = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), (random() - 0.5) * 0.3)
          b.box([0xb96559, 0x83afb3, 0x6588a3, 0xb99565][col], [dx, h + 0.797, z], [0.371, 0.016, 0.244], q)
          b.box(0xfff3d8, [dx, h + 0.813, z], [0.356, 0.017, 0.233], q)
          b.box(0xc7b79b, [dx, h + 0.823, z], [0.009, 0.004, 0.216], q)
          b.beam(0x335a6f, [x + 0.24, h + 0.798, z + 0.091], [x + 0.272, h + 0.798, z - 0.084], 0.014, 4)
        }
      }
    }
  }
  const chairs = new T.InstancedMesh(classroomChair(), material, seats.length)
  seats.forEach((s, i) =>
    chairs.setMatrixAt(
      i,
      new T.Matrix4().makeRotationY((random() - 0.5) * 0.14).setPosition(s.x, s.y - 0.476, s.z)
    )
  )
  const solid = new T.Mesh(b.finish(), material)
  chairs.receiveShadow = solid.receiveShadow = true
  const lights = new T.Mesh(lighting.finish(), new T.MeshBasicMaterial({ vertexColors: true }))
  const shadow = canvasMap(256, 128, (ctx) => {
    ctx.filter = 'blur(10px)'
    ctx.fillStyle = '#3c293d52'
    ctx.fillRect(19, 16, 218, 100)
    ctx.fillStyle = '#4b34413c'
    for (let i = 0; i < 4; i++) ctx.fillRect(25 + i * 54, 29, 39, 68)
  })
  const contact = new T.Mesh(
    shadows.finish(),
    new T.MeshBasicMaterial({ map: shadow, depthWrite: false, transparent: true })
  )
  group.add(chairs, solid, lights, contact)
  return { group, boxes, seats }
}
