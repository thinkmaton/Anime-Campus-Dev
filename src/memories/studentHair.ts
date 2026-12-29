import * as T from 'three'
import { buzzCut, paintBuzz } from './studentBuzz'
import { crown, fringe, sides, ponytail, scalp, tress, type LockPoint } from '../atelier/hair'
import { GameHair, locksMap } from '../atelier/gameHair'
import { clip, ribbon, silkMap } from '../atelier/ribbon'
import { C, fade, mix, PI, pigment, sin, cos, V } from '../atelier/surface'
import type { Style } from './actorStyle'
import type { Crowd, Joint } from './actorMesh'

type Cut = Style['cut']
type Tile = [number, number, number, number]
const strands: Tile = [1024, 1024, 256, 256]
const silk: Tile = [1280, 1024, 128, 128]

export function paintHair(g: CanvasRenderingContext2D) {
  paintBuzz(g)
  for (const [tile, texture] of [
    [strands, locksMap()],
    [silk, silkMap()],
  ] as const) {
    g.drawImage(texture.image, ...tile)
    texture.dispose()
  }
}

// Radial sections in the same millimetre coordinates as the studio portrait.
function lock(
  q: GameHair,
  id: number,
  azimuth: number,
  part: number,
  tip: number,
  width: number,
  lift: number,
  twist: number
) {
  const path: LockPoint[] = []
  for (let j = 0; j <= 5; j++) {
    const v = j / 5
    const y = mix(254, tip, v)
    const a = mix(part, azimuth, v) + twist * sin(v * PI)
    const k = sin(v * PI)
    const p = scalp(y, a, -1 + fade(0.02, 0.39, v) * 8 + lift * k)
    path.push([
      p.x,
      y,
      p.z,
      (0.16 + width * (0.06 + 0.94 * fade(0, 0.31, v))) * (1 - 0.992 * fade(0.6, 1, v)),
      0.19 + 5.1 * k,
    ])
  }
  tress(q, path, V(0, 0, 1), id, { around: true })
}

// A continuous backing behind the ears shields the nape when the tips turn.
function loose(q: GameHair, long: boolean) {
  const span = 2 * PI - 2.1
  const y0 = long ? -170 : -25
  function section(a: number, v: number): LockPoint {
    const h = cos(a)
    const t = fade(0.19, 1, v)
    const turn = a + t * (0.03 + 0.065 * sin(a * 2))
    const y = mix(251, y0 + 26 * h + 10 * sin(11 * a), v * (0.58 + 0.42 * v))
    const fall = fade(135, 186, 210 - y)
    const flow = long ? sin(6 * v) * 15 - 6 : sin(PI * t) * 5
    const p = scalp(Math.max(118, y), turn, 1.5)
    const taper = long ? -13 * t * t : -14 * fade(0.62, 1, v)
    const x = p.x + sin(turn) * (7 * fall + taper) + flow * t
    const z = p.z + cos(turn) * (15 * fall + 6 * t) - t * t * (long ? 99 : 17)
    return [x, y, z, 24, 7]
  }
  q.sheet(22, 11, (u, v) => {
    const [x, y, z] = section(1.05 + span * u, 1 - v)
    return [
      V(x, y, z),
      C(0x2d2237)
        .lerp(C(0x3e3146), v)
        .multiplyScalar(0.94 + 0.08 * sin(54 * u + v * 3)),
      0.97,
      0.5,
    ]
  })
  for (let i = 0; i < 17; i++) {
    const a = 1.05 + (span * i) / 16
    const pts: LockPoint[] = []
    for (let j = 0; j <= 8; j++) {
      const v = j / 8,
        angle = a + 0.075 * sin(PI * v + i)
      const [x, y, z] = section(angle, v)
      const tip = fade(0.71, 1, v)
      const lift = 2 + 7 * sin(v * PI)
      pts.push([
        x + lift * sin(angle) + tip * 6 * cos(i),
        y - (14 + 10 * sin(4.3 * i)) * tip,
        z + lift * cos(angle),
        0.24 + (1 + 23 * fade(0, 0.19, v)) * (1 - tip),
        0.25 + 7 * (1 - tip) * fade(0, 0.22, v),
      ])
    }
    tress(q, pts, V(sin(a), 0, cos(a)), i % 3 === 0 ? 4 : 39)
  }
  for (const d of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const y = long ? 8 - j * 15 : -22 + 12 * j
      const x = (96 - j * 6) * d
      tress(
        q,
        [
          [75 * d, 212, 74, 12, 4],
          [96 * d, 159, 63 + 10 * j, 18, 7],
          [x, 100, 58 + j * 10, 12, 5],
          [x - 1 * d, 55, 66 + j * 9, 9, 4],
          [x + 10 * d, y, 68 + j * 8, 0.2, 0.14],
        ],
        V(d * 0.5, 0, 1),
        j === 0 ? 51 : 53
      )
    }
  }
  for (const sign of [-1, 1]) {
    q.stroke(
      [
        [sign * 50, 228, 56],
        [sign * 95, 170, 87],
        [sign * 101, 96, 65],
        [sign * 98, 21, 68],
        [sign * 110, -30, 41],
      ],
      0.85,
      0x462e46,
      28
    )
  }
  for (let i = 0; i < 12; i++) {
    const a = 1 + (4.28 * i) / 11
    lock(q, 39, a + 0.09 * sin(i * 2.32), a - 0.42, long ? 116 : 139, 28, 7.5, -0.3)
  }
  if (long) {
    for (let i = 0; i < 10; i++) {
      const x = (i / 9) * 2 - 1
      lock(q, i + 1, x * 1.04, 0.47 + x * 0.74, 137 - 19 * x * x + 9 * sin(i * 4.3), 23, 12, 0.13)
    }
  } else {
    for (let i = 0; i < 10; i++) {
      const x = (i / 9) * 2 - 1
      lock(q, i + 1, x * 1.08, x * 0.9 - 0.2, 129 - 18 * x * x + 4 * sin(i * 3.41), 20, 12, 0.04)
      if (i % 2) lock(q, 11, x * 1.08 - 0.15, x - 0.4, 122 - 15 * x * x + 3 * sin(i), 6, 15, 0.13)
    }
  }
}

function bun(q: GameHair) {
  sides(q, q)
  fringe(q, q)
  q.sheet(16, 8, (u, v) => {
    const angle = u * PI * 2
    const b = (v - 0.5) * PI * 0.99
    const r = cos(b) * (65 + 2 * sin(7 * angle + 2 * b))
    return [
      V(sin(angle) * r, 233 + 53 * sin(b), -118 + cos(angle) * r),
      C(0x332638).lerp(C(0x64465a), v),
      0.7 + 0.205 * sin(angle * 6 + b),
      0.5,
    ]
  })
  for (let i = 0; i < 8; i++) {
    const pts: LockPoint[] = []
    for (let j = 0; j <= 6; j++) {
      const a = (i * PI) / 4 + j * 0.12,
        b = (j / 6 - 0.5) * 2.79
      pts.push([sin(a) * 68 * cos(b), 233 + 55 * sin(b), -118 + cos(a) * 68 * cos(b), 5 + 21 * cos(b), 4])
    }
    tress(q, pts, V(sin((i * PI) / 4 + 0.4), 0, cos((i * PI) / 4 + 0.4)), 53)
  }
}

/** Generated once per haircut for the current wardrobe, never per student. */
function build(cut: Cut) {
  const group = new T.Group(),
    q = new GameHair()
  crown(q)
  if (cut === 'pony') {
    sides(q, q)
    fringe(q, q)
    ponytail(q, q)
    ribbon(group, true, true)
    clip(group, true)
  } else if (cut === 'bun') bun(q)
  else if (cut === 'long' || cut === 'bob') loose(q, cut === 'long')
  q.add(group, 'Hair', pigment('Midnight plum'))
  return group.children as T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>[]
}

export function studentHair(m: Crowd, b: Joint, s: Style) {
  if (!s.long) return buzzCut(m, b)
  for (const part of build(s.cut)) {
    const moving = part.name === 'Hair'
    const tile = moving ? strands : part.name === 'Seabreeze_ribbon' ? silk : undefined
    if (tile) {
      const uv = part.geometry.attributes.uv
      const clamp = (v: number) => Math.max(0.021, Math.min(0.979, v))
      for (let i = 0; i < uv.count; i++) uv.setXY(i, clamp(uv.getX(i)), clamp(uv.getY(i)))
    }
    m.attach(b, part.geometry, { tile, scale: 0.001, zone: 2, tint: moving ? 2 : 0 })
    part.geometry.dispose()
    part.material.dispose()
  }
}
