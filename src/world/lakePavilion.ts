import { SphereGeometry } from 'three'
import { Batch, paint, type Footprint, type Point } from './outdoorsGeometry'
import type { LakePlan } from './lakesPlan'

const ivory = 0xf8f0dc,
  stone = 0xd7d4c7,
  granite = 0xa6ada4,
  red = 0xc63829,
  jade = 0x246747,
  peacock = 0x17576a,
  gold = 0xe2b761

// One atlas for the ridged green tiles and the painted lintels. The pattern
// follows the observed colours and diagonal bands without copying inscriptions.
function pavilionMap() {
  return paint(768, 512, (c) => {
    for (let tile = 0; tile < 32; tile++) {
      const x = tile * 24
      const tone = c.createLinearGradient(x, 0, x + 24, 0)
      tone.addColorStop(0, '#114c3e')
      tone.addColorStop(0.2, '#528759')
      tone.addColorStop(0.57, '#387149')
      tone.addColorStop(0.67, '#204e3d')
      tone.addColorStop(0.82, '#84ab68')
      tone.addColorStop(1, '#174836')
      c.fillStyle = tone
      c.fillRect(x, 0, 24, 304)
      for (let y = 0; y < 304; y += 35) {
        c.fillStyle = '#102e2b85'
        c.fillRect(x, y, 24, 2)
        c.fillStyle = '#dfefac66'
        c.fillRect(x, y + 2, 18, 1)
      }
    }
    c.fillStyle = '#184248'
    c.fillRect(0, 304, 768, 208)
    for (const y of [344, 465]) {
      c.fillStyle = '#edcf84'
      c.fillRect(0, y, 768, 5)
      c.fillStyle = '#2a8776'
      c.fillRect(0, y + 6, 768, 7)
    }
    c.lineJoin = 'miter'
    for (const x of [149, 619]) {
      for (const sign of [-1, 1]) {
        for (const [j, tint] of [
          '#e7c761',
          '#132d4f',
          '#f8f1cd',
          '#226f77',
          '#d4e6cc',
          '#193c63',
        ].entries()) {
          const span = 17 + j * 24
          c.strokeStyle = tint
          c.lineWidth = 12
          c.beginPath()
          c.moveTo(x + sign * span, 357)
          c.lineTo(x + sign * (span - 16), 385)
          c.lineTo(x + sign * Math.max(0, span - 69), 463)
          c.stroke()
        }
      }
    }
    c.fillStyle = '#177366'
    c.fillRect(291, 356, 186, 105)
    c.strokeStyle = '#f6dc89'
    c.lineWidth = 4
    c.strokeRect(296, 360, 176, 97)
    c.save()
    c.translate(384, 408)
    c.fillStyle = '#f7d475'
    for (let i = 0; i < 8; i++) {
      c.rotate(Math.PI / 4)
      c.beginPath()
      c.ellipse(0, 24, 7, 15, 0, 0, Math.PI * 2)
      c.fill()
    }
    c.restore()
  })
}

function balustrade(b: Batch, rails: Footprint[], base: number) {
  const piers = new Set<string>()
  for (const rail of rails) {
    const alongX = rail.w > rail.d
    const length = Math.max(rail.w, rail.d)
    const at = (u: number, y: number): Point => [
      rail.x + (alongX ? u : 0),
      base + y,
      rail.z + (alongX ? 0 : u),
    ]
    const dims = (w: number, h: number, d: number): Point => (alongX ? [w, h, d] : [d, h, w])
    const count = Math.ceil(length / 1.72)
    const step = length / count
    b.box(granite, at(0, 0.093), dims(length, 0.186, 0.193))
    b.box(stone, at(0, 0.345), dims(length, 0.346, 0.123))
    b.box(ivory, at(0, 0.519), dims(length, 0.065, 0.15))
    b.box(ivory, at(0, 0.809), dims(length, 0.132, 0.181))
    for (let i = 0; i <= count; i++) {
      const u = i * step - length / 2
      const [x, , z] = at(u, 0)
      const key = x.toFixed(3) + '/' + z.toFixed(3)
      if (!piers.has(key)) {
        piers.add(key)
        b.box(stone, at(u, 0.48), [0.211, 0.964, 0.211])
        b.box(granite, at(u, 0.902), [0.24, 0.09, 0.24])
        b.box(ivory, at(u, 1.023), [0.234, 0.169, 0.234])
      }
      if (i) {
        b.box(stone, at(u - step / 2, 0.644), dims(0.167, 0.212, 0.102))
        b.box(ivory, at(u - step / 2, 0.722), dims(0.263, 0.063, 0.136))
      }
    }
  }
}

export function lakePavilion(b: Batch, plan: LakePlan['pavilion']) {
  const art = new Batch()
  const { court, link, columns, seats, rails } = plan
  const { x, z, top } = court
  for (const deck of [link, court]) {
    b.box(granite, [deck.x, top - 0.388, deck.z], [deck.w - 0.06, 0.574, deck.d - 0.06])
    b.box(stone, [deck.x, top - 0.06, deck.z], [deck.w, 0.12, deck.d])
    const n = Math.ceil(deck.w / 0.84)
    for (let i = 1; i < n; i++)
      b.ground(
        0xb9bcad,
        deck.x - deck.w / 2 + (i * deck.w) / n - 0.007,
        deck.z - deck.d / 2,
        deck.x - deck.w / 2 + (i * deck.w) / n + 0.007,
        deck.z + deck.d / 2,
        top + 0.004
      )
    for (const s of [-1, 1]) {
      const line = deck.z + s * (deck.d / 2 - 0.384)
      b.ground(0xa85b4b, deck.x - deck.w / 2, line - 0.086, deck.x + deck.w / 2, line + 0.086, top + 0.008)
      for (const sign of [-1, 1]) {
        b.box(
          0x938e81,
          [deck.x + sign * (deck.w / 2 - 0.35), top - 0.755, deck.z + s * (deck.d / 2 - 0.32)],
          [0.41, 0.53, 0.41]
        )
      }
    }
  }
  balustrade(b, rails, top)
  for (const seat of seats) {
    b.box(ivory, [seat.x, top + 0.389, seat.z], [seat.w, 0.122, seat.d])
    for (const t of [-0.37, 0, 0.37]) {
      b.box(granite, [seat.x + seat.w * t, top + 0.165, seat.z + seat.d * t], [0.22, 0.33, 0.22])
    }
  }
  for (const column of columns) {
    const { x: px, z: pz } = column
    const post = (y: number, h: number, diameter: number, colour: number) =>
      b.beam(colour, [px, top + y, pz], [px, top + y + h, pz], diameter, 12)
    b.box(granite, [px, top + 0.093, pz], [column.w, 0.186, column.d])
    post(0.172, 0.161, 0.488, ivory)
    post(0.32, 2.678, 0.389, red)
    post(0.32, 0.042, 0.43, 0x9e3025)
    post(2.96, 0.092, 0.448, gold)
    post(3.05, 0.118, 0.56, ivory)
    b.box(jade, [px, top + 3.191, pz], [0.49, 0.148, 0.49])
    b.box(gold, [px, top + 3.28, pz], [0.576, 0.063, 0.576])
    b.box(peacock, [px, top + 3.407, pz], [0.621, 0.195, 0.621])
    b.box(ivory, [px, top + 3.54, pz], [0.74, 0.094, 0.74])
  }

  const half = court.w / 2 + 0.24
  const postX = Math.abs(columns[0].x - x)
  const eave = top + 3.79
  for (let edge = 0; edge < 4; edge++) {
    const across = edge % 2 === 0,
      sign = edge < 2 ? 1 : -1
    const at = (u: number, y: number, r: number): Point => [
      x + sign * (across ? -u : r),
      y,
      z + sign * (across ? r : u),
    ]
    const tile = (u: number, t: number, dy = 0) =>
      at(u * half * t, eave + 2.07 * Math.max(0, 1 - t) ** 1.8 + 0.59 * u ** 4 * t ** 2 + dy, half * t)
    const front = postX + 0.166
    const low = top + 3.118,
      high = top + 3.568
    const span = postX - 0.175
    b.box(peacock, at(0, (low + high) / 2, postX), across ? [2 * postX, 0.45, 0.32] : [0.32, 0.45, 2 * postX])
    for (const offset of [front, postX - 0.166]) {
      const left = offset > postX ? span : -span
      art.quad(
        0xffffff,
        at(left, low, offset),
        at(-left, low, offset),
        at(-left, high, offset),
        at(left, high, offset),
        [0, 0.073, 1, 0.073, 1, 0.329, 0, 0.329]
      )
    }
    b.beam(gold, at(-postX, low + 0.003, postX), at(postX, low + 0.003, postX), 0.045, 0)
    b.beam(jade, at(-postX, high + 0.06, postX), at(postX, high + 0.06, postX), 0.155, 0)
    for (let j = 0; j < 12; j++) {
      const u = j / 6 - 1,
        v = (j + 1) / 6 - 1
      for (let i = 0; i < 5; i++) {
        const lo = (i + 0.04) / 5.04,
          hi = (i + 1.04) / 5.04
        const uv = (t: number) => 0.99 - 0.565 * t
        art.quad(0xffffff, tile(u, lo), tile(v, lo), tile(v, hi), tile(u, hi), [
          j / 12,
          uv(lo),
          (j + 1) / 12,
          uv(lo),
          (j + 1) / 12,
          uv(hi),
          j / 12,
          uv(hi),
        ])
      }
      b.quad(jade, tile(u, 1), tile(v, 1), tile(v, 1, -0.087), tile(u, 1, -0.087))
      b.quad(0xe7c692, tile(u, 1, -0.087), tile(v, 1, -0.087), tile(v, 1, -0.154), tile(u, 1, -0.154))
      b.quad(
        0xffedbf,
        tile(u, 1, -0.154),
        tile(v, 1, -0.154),
        at(v * postX, high, postX),
        at(u * postX, high, postX)
      )
      b.beam(0xbe7641, tile(u, 1, -0.152), at(u * postX, high, postX), 0.073, 0)
    }
    // Curved hip ridges and swept-up tiled eave corners.
    for (let i = 0; i < 5; i++) b.beam(jade, tile(1, i / 5, 0.038), tile(1, (i + 1) / 5, 0.038), 0.128, 0)
    b.beam(jade, tile(1, 1), tile(1, 1.036, 0.119), 0.108, 0)
    b.beam(jade, tile(1, 1.036, 0.11), tile(1, 1.044, 0.29), 0.062, 0)
  }
  b.box(0xf2e5c0, [x, top + 3.58, z], [postX * 2 + 0.12, 0.142, postX * 2 + 0.12])
  for (const dy of [0, 0.15, 0.3]) {
    b.beam(jade, [x, eave + 2.01 + dy, z], [x, eave + 2.174 + dy, z], 0.388 - dy * 0.68, 10)
  }
  b.add(new SphereGeometry(0.148, 10, 6), 0xb8a466, [x, eave + 2.525, z])
  return { geometry: art.finish(), map: pavilionMap() }
}
