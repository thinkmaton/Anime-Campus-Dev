import { TorusGeometry, Quaternion, Vector3 } from 'three'
import {
  Batch,
  offset,
  paint,
  randomSequence,
  type Point,
  type Footprint,
  type Placement,
} from './outdoorsGeometry.ts'

// One atlas for the pitch, court, straight lanes and finish numbers.
function sportsMap(halfLength: number, r: number, goalZ: number, fieldX: number) {
  return paint(2048, 1024, (ctx) => {
    const circle = (x: number, y: number, radius: number, fill = false, start = 0, end = 2 * Math.PI) => {
      ctx.beginPath()
      ctx.arc(x, y, radius, start, end)
      if (fill) ctx.fill()
      ctx.stroke()
    }
    const line = (x0: number, y0: number, x1: number, y1: number) => {
      ctx.beginPath()
      ctx.moveTo(x0, y0)
      ctx.lineTo(x1, y1)
      ctx.stroke()
    }
    ctx.fillStyle = '#80b972'
    ctx.fillRect(0, 0, 2048, 1024)
    ctx.strokeStyle = '#ffffea'
    ctx.save()
    ctx.translate(576, 376)
    ctx.scale(568 / halfLength, 368 / r)
    ctx.lineWidth = 0.23
    for (let i = -8; i < 8; i++) {
      ctx.fillStyle = i % 2 ? '#7eba71' : '#89c177'
      ctx.fillRect((i * goalZ) / 6, -r, goalZ / 6 + 0.05, 2 * r)
    }
    ctx.strokeRect(-goalZ, -fieldX, goalZ * 2, fieldX * 2)
    line(0, -fieldX, 0, fieldX)
    circle(0, 0, 9.15)
    ctx.fillStyle = '#fffadc'
    circle(0, 0, 0.2, true)
    for (let i = 0; i < 2; i++) {
      const box = Math.min(20.16, fieldX * 0.76)
      ctx.strokeRect(-goalZ, -box, 16.5, box * 2)
      ctx.strokeRect(-goalZ, -9.16, 5.5, 18.32)
      circle(-goalZ + 11, 0, 0.2, true)
      const angle = Math.acos(5.5 / 9.15)
      circle(-goalZ + 11, 0, 9.15, false, -angle, angle)
      circle(-goalZ, -fieldX, 1, false, 0, Math.PI / 2)
      circle(-goalZ, fieldX, 1, false, -Math.PI / 2, 0)
      ctx.rotate(Math.PI)
    }
    ctx.restore()

    // Turquoise playing area, terracotta keys and apron from reference basketball.
    ctx.fillStyle = '#df8067'
    ctx.fillRect(1152, 0, 896, 752)
    ctx.save()
    ctx.translate(1600, 286)
    ctx.scale(27, 27)
    ctx.lineWidth = 0.081
    ctx.fillStyle = '#57ac96'
    ctx.fillRect(-14, -7.5, 28, 15)
    ctx.strokeRect(-14, -7.5, 28, 15)
    ctx.fillStyle = '#de7a63'
    circle(0, 0, 1.8, true)
    line(0, -7.5, 0, 7.5)
    for (let i = 0; i < 2; i++) {
      ctx.fillRect(-14, -2.45, 5.8, 4.9)
      ctx.strokeRect(-14, -2.45, 5.8, 4.9)
      circle(-8.2, 0, 1.8)
      const angle = Math.asin(6.6 / 6.75)
      circle(-12.425, 0, 6.75, false, -angle, angle)
      for (const side of [-1, 1]) {
        line(-14, side * 6.6, -12.425 + Math.cos(angle) * 6.75, side * 6.6)
        for (let n = 0; n < 4; n++) line(-12 + n, side * 2.45, -12 + n, side * 2.62)
      }
      ctx.rotate(Math.PI)
    }
    ctx.restore()

    ctx.fillStyle = '#d95647'
    ctx.fillRect(0, 752, 2048, 272)
    ctx.textAlign = 'center'
    ctx.font = 'italic 800 74px sans-serif'
    for (let i = 0; i < 8; i++) {
      const x = 32 + 248 * i
      ctx.fillStyle = i % 2 ? '#db5a4c' : '#df6150'
      ctx.fillRect(x, 752, 248, 272)
      ctx.fillStyle = '#fff8de'
      ctx.fillText(String(i + 1), x + 124, 988)
      ctx.fillRect(x, 752, 10, 272)
      ctx.fillRect(x, 886, 248, 8)
      ctx.fillStyle = '#91c5da'
      ctx.fillRect(x + 10, 913, 41, 8)
    }
    ctx.fillStyle = '#fff8de'
    ctx.fillRect(2006, 752, 10, 272)

    const random = randomSequence(1926)
    ctx.fillStyle = 'rgba(65,18,10,.095)'
    for (let i = 0; i < 52000; i++) ctx.fillRect(random() * 2048, random() * 1024, 1.5, 1.5)
  })
}

export function sports(track: Footprint, courts: Placement[]) {
  const { x, z } = track
  const radius = track.w / 2
  const inner = radius - Math.min(9.76, radius * 0.26)
  const straight = (track.d - track.w) / 2
  const fieldX = Math.min(34, inner * 0.91)
  const goalZ = Math.min(52.5, straight + Math.sqrt(inner * inner - fieldX * fieldX) - 0.9)
  const halfLength = straight + inner
  const map = sportsMap(halfLength, inner, goalZ, fieldX)
  const ground = new Batch()
  const y = 0.046
  const strip = (z0: number, z1: number, a: number, b: number) => {
    const u0 = (576 + (568 * z0) / halfLength) / 2048
    const u1 = (576 + (568 * z1) / halfLength) / 2048
    const v = 1 - 376 / 1024
    const va = (368 * a) / inner / 1024,
      vb = (368 * b) / inner / 1024
    ground.quad(
      0xffffff,
      [x - a, y, z + z0],
      [x - b, y, z + z1],
      [x + b, y, z + z1],
      [x + a, y, z + z0],
      [u0, v - va, u1, v - vb, u1, v + vb, u0, v + va]
    )
  }
  strip(-straight, straight, inner, inner)
  const normalLane = [32 / 2048, 0.18, 32 / 2048, 0.242, 2016 / 2048, 0.242, 2016 / 2048, 0.18]
  const finish = [32 / 2048, 0.16, 32 / 2048, 0.01, 2016 / 2048, 0.01, 2016 / 2048, 0.16]
  const steps = 64
  const angle = Math.PI / steps
  for (const side of [-1, 1]) {
    const lane = (a: number, b: number, numbered = false) => {
      const point = (r: number, dz: number): Point => [x + side * r, y, z + side * dz]
      ground.quad(
        0xffffff,
        point(inner, a),
        point(inner, b),
        point(radius, b),
        point(radius, a),
        numbered ? finish : normalLane
      )
    }
    // Keep the granules roughly the same size around the straights and curves.
    const segments = Math.ceil((2 * straight - 4.8) / 2)
    const stride = (2 * straight - 4.8) / segments
    for (let i = 0; i < segments; i++) lane(-straight + stride * i, -straight + stride * (i + 1))
    lane(straight - 4.8, straight - 3.8, true)
    lane(straight - 3.8, straight)
    for (let i = 0; i < steps; i++) {
      const a = i * angle,
        b = (i + 1) * angle
      const point = (r: number, t: number): Point => [
        x + side * r * Math.cos(t),
        y,
        z + side * (straight + r * Math.sin(t)),
      ]
      ground.quad(0xffffff, point(inner, a), point(inner, b), point(radius, b), point(radius, a), normalLane)
      if (i < steps / 2) {
        const z0 = straight + inner * Math.sin(a),
          z1 = straight + inner * Math.sin(b)
        const w0 = inner * Math.cos(a),
          w1 = inner * Math.cos(b)
        if (side > 0) strip(z0, z1, w0, w1)
        else strip(-z1, -z0, w1, w0)
      }
    }
  }

  const goals = [
    { x, z: z + goalZ, rotation: 0 },
    { x, z: z - goalZ, rotation: Math.PI },
  ]
  const hoops: Placement[] = []
  for (const court of courts) {
    const corner = (dx: number, dz: number): Point => {
      const p = offset(court, dx, dz)
      return [p.x, y, p.z]
    }
    const u0 = (1600 - 432) / 2048,
      u1 = (1600 + 432) / 2048
    const v0 = 1 - (286 + 256.5) / 1024,
      v1 = 1 - (286 - 256.5) / 1024
    ground.quad(0xffffff, corner(-9.5, -16), corner(-9.5, 16), corner(9.5, 16), corner(9.5, -16), [
      u0,
      v0,
      u1,
      v0,
      u1,
      v1,
      u0,
      v1,
    ])
    hoops.push(offset(court, 0, 15), { ...offset(court, 0, -15), rotation: court.rotation + Math.PI })
  }
  return { geometry: ground.finish(), map, goals, hoops }
}

export function goal() {
  const body = new Batch()
  const w = 3.66,
    h = 2.48
  const white = 0xfffcf1,
    cord = 0xe1e8e2
  body.beam(white, [-w, h, 0], [w, h, 0], 0.12, 12)
  body.beam(white, [-w, h, 0.7], [w, h, 0.7], 0.051)
  body.beam(white, [-w, 0.09, 1.7], [w, 0.09, 1.7], 0.082)
  for (const x of [-w, w]) {
    body.beam(white, [x, 0, 0], [x, h, 0], 0.12, 12)
    body.beam(white, [x, h, 0], [x, h, 0.7], 0.056)
    body.beam(white, [x, 0.09, 1.7], [x, h, 0.7], 0.052)
    body.beam(white, [x, 0.09, 1.7], [x, 0.09, 0], 0.071)
    for (let i = 1; i < 9; i++) {
      const t = i / 9
      body.beam(cord, [x, 0.09 + 2.39 * t, 0], [x, 0.09 + 2.39 * t, 1.7 - t], 0.014, 0)
    }
    for (let i = 1; i < 7; i++) {
      const t = i / 7
      body.beam(cord, [x, 0.09, 1.7 * t], [x, h, 0.7 * t], 0.014, 0)
    }
  }
  for (let i = 1; i < 9; i++) {
    const t = i / 9
    body.beam(cord, [-w, 0.09 + 2.39 * t, 1.7 - t], [w, 0.09 + 2.39 * t, 1.7 - t], 0.014, 0)
  }
  for (let i = 1; i < 28; i++) {
    const x = -w + (i * w) / 14
    body.beam(cord, [x, 0.09, 1.7], [x, h, 0.7], 0.014, 0)
    body.beam(cord, [x, h, 0], [x, h, 0.7], 0.014, 0)
  }
  return body.finish()
}

export function hoop() {
  const frame = new Batch()
  const blue = 0x497da9,
    light = 0x80b5d8,
    white = 0xfafaf0,
    orange = 0xf2643b
  frame.box(blue, [0, 0.17, 0], [1.03, 0.26, 1.74])
  frame.box(light, [0, 0.33, 0], [1.01, 0.06, 1.71])
  frame.box(blue, [0, 1.34, -0.56], [0.34, 2, 0.32])
  frame.box(light, [0, 1.15, -0.75], [0.39, 1.56, 0.09])
  for (const dx of [-1, 1]) {
    const x = dx * 0.145
    frame.beam(blue, [x, 0.31, 0.64], [x, 2.32, -0.56], 0.06, 0)
    frame.beam(light, [x, 2.32, -0.56], [x, 3.35, -2.12], 0.12, 0)
    frame.beam(blue, [x, 2.09, -0.56], [dx * 0.69, 3, -2.2], 0.055, 0)
    frame.box(white, [dx * 0.88, 3.52, -2.2], [0.048, 1.05, 0.065])
    frame.box(white, [dx * 0.295, 3.3, -2.21], [0.046, 0.45, 0.04])
  }
  frame.box(blue, [0, 3.285, -2.135], [0.43, 0.317, 0.11])
  for (const y of [3, 4.04]) frame.box(white, [0, y, -2.2], [1.8, 0.051, 0.065])
  for (const y of [3.1, 3.5]) frame.box(white, [0, y, -2.21], [0.6, 0.051, 0.04])
  frame.box(orange, [0, 3.09, -2.3], [0.146, 0.04, 0.18])
  const ring = new TorusGeometry(0.23, 0.019, 6, 24).rotateX(Math.PI / 2)
  frame.add(ring, orange, [0, 3.1, -2.59])
  const net = (radius: number, y: number, angle: number): Point => [
    radius * Math.cos(angle),
    y,
    -2.59 + radius * Math.sin(angle),
  ]
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI * i) / 5
    for (const sign of [-1, 1]) {
      frame.beam(white, net(0.23, 3.09, a), net(0.124, 2.74, a + sign * 0.82), 0.012, 0)
    }
  }
  return frame.finish()
}

// Six banks below five stepped gables, based on the west grandstand in 'bleachers'.
// Local +Z faces the track. Each riser has an individual collision tread.
export function grandstand(track: Footprint) {
  const base = { x: track.x - track.w / 2 - 5.5, z: track.z, rotation: Math.PI / 2 }
  const b = new Batch()
  const width = 55,
    bay = width / 6,
    rise = 0.24
  const boxes = []
  const pale = 0xccc4ba,
    red = 0xa63738,
    rust = 0x6b3441
  const colors = [0xe8a260, 0x317eb9, 0xc64853, 0xc64853, 0x317eb9, 0xe8a260]
  for (let step = 0; step < 14; step++) {
    const z = 3.5 - step * 0.5,
      h = (step + 1) * rise
    boxes.push({ x: base.x + z - 0.25, y: h / 2, z: base.z, w: 0.5, h, d: width })
    const tread = (x0: number, x1: number, color: number) => {
      b.ground(color, x0, z - 0.5, x1, z, h)
      const rim = step % 2 ? 0.87 : 0.93
      const shade =
        Math.round((color >> 16) * rim) * 65536 +
        Math.round(((color >> 8) & 255) * rim) * 256 +
        Math.round((color & 255) * rim)
      b.quad(shade, [x0, h - rise, z], [x1, h - rise, z], [x1, h, z], [x0, h, z])
    }
    for (let i = 0; i < 6; i++) {
      const x0 = -width / 2 + i * bay
      tread(x0, x0 + 0.53, pale)
      tread(x0 + 0.53, x0 + bay - 0.53, colors[i])
      tread(x0 + bay - 0.53, x0 + bay, pale)
    }
    for (const side of [-1, 1]) {
      const x = (side * width) / 2,
        a = z - 0.25 + side * 0.25,
        c = z - 0.25 - side * 0.25
      b.quad(pale, [x, 0, a], [x, 0, c], [x, h, c], [x, h, a])
    }
  }
  b.quad(
    red,
    [width / 2, 0, -3.5],
    [-width / 2, 0, -3.5],
    [-width / 2, 14 * rise, -3.5],
    [width / 2, 14 * rise, -3.5]
  )
  b.beam(pale, [-width / 2, 4.37, -3.47], [width / 2, 4.37, -3.47], 0.08)
  boxes.push({ x: base.x - 3.44, y: 3.87, z: base.z, w: 0.12, h: 1.02, d: width })
  for (let i = 0; i <= 48; i++) {
    const x = -width / 2 + (i * width) / 48
    b.beam(pale, [x, 3.36, -3.47], [x, 4.37, -3.47], 0.047, 0)
  }
  for (let i = 0; i < 5; i++) {
    const tier = 2 - Math.abs(i - 2)
    const length = (i === 2 ? 2 : 1) * bay
    const left = -width / 2 + (i > 2 ? i + 1 : i) * bay
    const cx = left + length / 2,
      eave = 5.78 + tier * 1.04
    for (const side of [-1, 1]) {
      const z = side * 2
      const tilt = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), side * 0.277)
      b.box(0xe2e2dc, [cx, eave + 0.56, z], [length + 0.39, 0.131, 4.2], tilt)
      b.box(red, [cx, eave, side * 4], [length + 0.48, 0.212, 0.16])
      for (const edge of [-1, 1]) {
        b.box(red, [cx + edge * (length / 2 + 0.196), eave + 0.56, z], [0.094, 0.23, 4.2], tilt)
      }
      for (let j = 0; j < length; j++) {
        b.box(0xf6f1e6, [left + j + 0.34, eave + 0.642, z], [0.057, 0.07, 4.2], tilt)
      }
      b.box(rust, [cx, eave - 0.14, side * 2.62], [length, 0.224, 0.174])
    }
    for (const x of [left + 0.54, left + length - 0.54]) {
      for (const z of [-2.82, -0.93]) {
        const floor = z < -1 ? 3.12 : 2.16
        b.box(red, [x, (floor + eave) / 2, z], [0.27, eave - floor, 0.27])
        boxes.push({ x: base.x + z, y: (floor + eave) / 2, z: base.z - x, w: 0.27, h: eave - floor, d: 0.27 })
        b.beam(rust, [x, eave - 1, z], [x, eave, z + 1.13], 0.121, 0)
      }
      b.box(rust, [x, eave - 0.108, 0], [0.211, 0.206, 7.8])
    }
  }
  // The red central rostrum projects over the front rows. The paired blue
  // and ochre seating wings remain accessible on their individual treads.
  const podium = bay - 1.1
  const ash = 0xd1d8cc
  const roof = 3.79
  b.box(0xa33445, [0, roof, 2.9], [podium * 2, 0.15, 3.6])
  b.box(red, [0, roof - 0.13, 4.65], [podium * 2 + 0.13, 0.51, 0.18])
  b.box(0xd86051, [0, roof + 0.11, 4.69], [podium * 2 + 0.21, 0.075, 0.15])
  boxes.push({ x: base.x + 2.9, y: roof, z: base.z, w: 3.6, d: podium * 2, h: 0.16 })
  for (const sign of [-1, 1]) {
    const x = sign * (podium - 0.21)
    // Slim supports and the upper metal safety rail.
    for (const z of [1.34, 3.32]) {
      const y = z > 2.0 ? 0.24 : 1.2
      b.box(red, [x, (roof + y) / 2, z], [0.19, roof - y, 0.19])
      boxes.push({ x: base.x + z, y: (roof + y) / 2, z: base.z - x, w: 0.19, d: 0.19, h: roof - y })
    }
    b.beam(ash, [x, 1.48, 1.66], [x, 3.9, 1.66], 0.08)
    b.beam(ash, [x, 1.24, 3.21], [x, 2.07, 1.47], 0.07)
    b.box(0xf9df9f, [sign * 5.4, roof - 0.13, 4.746], [4.1, 0.065, 0.02])
    for (let j = 0; j < 6; j++) {
      const xx = sign * (j * 0.39 + 0.35)
      b.box(
        0xffebba,
        [xx, roof - 0.13, 4.746],
        [0.16, 0.26, 0.018],
        new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -0.36)
      )
    }
  }
  return { geometry: b.finish(), boxes, base }
}
