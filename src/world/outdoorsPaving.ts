import { grade, terrace } from './elevation'
import { Batch, paint, randomSequence, type Footprint } from './outdoorsGeometry'

export interface Walkway extends Footprint {
  type: string
}

function pavingTexture() {
  const random = randomSequence(7179)
  // Eight rows. Offset the joints and light the top bevel separately from the grout.
  return paint(512, 512, (ctx) => {
    ctx.fillStyle = '#c2c3bd'
    ctx.fillRect(0, 0, 512, 512)
    for (let row = 0; row < 8; row++) {
      for (let col = -1; col < 4; col++) {
        const x = col * 128 + (row % 2) * 64
        const y = row * 64
        const tint = Math.floor(240 + 12 * random())
        ctx.fillStyle = 'rgb(' + tint + ',' + (tint - 1) + ',' + (tint - 3) + ')'
        ctx.fillRect(x + 1, y + 1, 126, 62)
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(x + 1, y + 1, 126, 2)
        ctx.fillStyle = 'rgba(72,65,83,.08)'
        ctx.fillRect(x + 1, y + 62, 126, 1)
      }
    }
    for (let i = 0; i < 17000; i++) {
      ctx.fillStyle = i % 3 ? '#90867516' : '#ffffffbb'
      ctx.fillRect(random() * 512, random() * 512, random() * 3.6, random() * 2.7)
    }
  })
}

const priority = (r: Walkway) => (r.type === 'plaza' ? 2 : r.type === 'road' ? 1 : 0)

function cuts(lo: number, hi: number, boundaries: number[]) {
  return [...new Set([lo, hi, ...boundaries.filter((v) => v > lo && v < hi)])].sort((a, b) => a - b)
}

function strips(lo: number, hi: number, start: boolean, end: boolean) {
  const edge = Math.min(0.32, (hi - lo) / (start && end ? 2.1 : 1.05))
  const points = [
    lo,
    ...(start ? [lo + edge * 0.55, lo + edge] : []),
    ...(end ? [hi - edge, hi - edge * 0.55] : []),
    hi,
  ]
  return points.slice(1).map((value, i) => ({
    lo: points[i],
    hi: value,
    border: Math.max(0, start ? 2 - i : 0, end ? i + 4 - points.length : 0),
  }))
}

export function pave(roads: Walkway[]) {
  // Split only where another road touches this one. A single owner at junctions
  // prevents coplanar crossings, and only exposed edges get a kerbstone.
  const batch = new Batch()
  const sorted = [...roads].sort((a, b) => priority(b) - priority(a))
  for (const road of sorted) {
    const nearby = sorted.filter(
      (r) => Math.abs(r.x - road.x) * 2 <= r.w + road.w && Math.abs(r.z - road.z) * 2 <= r.d + road.d
    )
    const owner = (x: number, z: number) =>
      nearby.find((r) => Math.abs(x - r.x) * 2 < r.w && Math.abs(z - r.z) * 2 < r.d)
    const xs = cuts(road.x - road.w / 2, road.x + road.w / 2, [
      terrace.minX,
      terrace.maxX,
      ...nearby.flatMap((r) => [r.x - r.w / 2, r.x + r.w / 2]),
    ])
    const zs = cuts(road.z - road.d / 2, road.z + road.d / 2, [
      terrace.minZ,
      terrace.maxZ,
      ...nearby.flatMap((r) => [r.z - r.d / 2, r.z + r.d / 2]),
    ])
    const tint = [0xeedbc4, 0xe3e0d9, 0xf3e3cb][priority(road)]
    const tile = [3.2, 4.8, 5.6][priority(road)]
    for (let i = 1; i < xs.length; i++) {
      for (let j = 1; j < zs.length; j++) {
        const x0 = xs[i - 1],
          x1 = xs[i],
          z0 = zs[j - 1],
          z1 = zs[j]
        const x = (x0 + x1) / 2,
          z = (z0 + z1) / 2
        if (owner(x, z) !== road) continue
        const columns = strips(x0, x1, !owner(x0 - 0.001, z), !owner(x1 + 0.001, z))
        const rows = strips(z0, z1, !owner(x, z0 - 0.001), !owner(x, z1 + 0.001))
        for (const column of columns) {
          for (const row of rows) {
            const l = column.lo,
              r = column.hi,
              n = row.lo,
              s = row.hi
            const border = Math.max(column.border, row.border)
            const color = border === 2 ? 0xfbf0d7 : border === 1 ? 0xb4b1ac : tint
            const u = border ? 2.4 : tile
            batch.ground(color, l, n, r, s, grade(x, z) + 0.033, [
              l / u,
              -s / u,
              r / u,
              -s / u,
              r / u,
              -n / u,
              l / u,
              -n / u,
            ])
          }
        }
      }
    }
  }
  return { geometry: batch.finish(), map: pavingTexture() }
}
