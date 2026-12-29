import * as T from 'three'
import { Pattern, type Pt, blend, mix } from './outfitMesh'

/** Original linen cover with an illustrated folding plane and a summer sky. */
export function journalCover(scale = 1) {
  const canvas = document.createElement('canvas')
  canvas.width = 768 * scale
  canvas.height = 1024 * scale
  const c = canvas.getContext('2d')!
  c.scale(scale, scale)
  const sky = c.createLinearGradient(0, 0, 160, 1024)
  sky.addColorStop(0, '#185678')
  sky.addColorStop(0.42, '#238997')
  sky.addColorStop(0.8, '#6bc8c1')
  sky.addColorStop(1, '#b2dcd3')
  c.fillStyle = sky
  c.fillRect(0, 0, 768, 1024)
  function paint(d: string, fill: string) {
    c.fillStyle = fill
    c.fill(new Path2D(d))
  }
  function line(d: string, stroke: string, width = 3) {
    c.lineWidth = width
    c.strokeStyle = stroke
    c.stroke(new Path2D(d))
  }
  function cloud(x: number, y: number, scale: number) {
    c.save()
    c.translate(x, y)
    c.scale(scale, scale)
    paint(
      'M-88 145 Q-70 84 -20 110 Q-25 57 22 61 C13 22 56 8 75 22 C97 -23 169 -21 189 32 Q231 18 240 74 C271 55 309 94 303 119 Q388 95 390 153 L413 206 L-80 209 Z',
      '#fbffff'
    )
    paint(
      'M-75 162 Q-55 91 22 120 Q-16 64 57 86 Q53 44 99 43 Q121 58 118 83 Q168 83 165 130 C211 66 290 127 283 146 Q341 115 367 156 L392 215 H-63 Z',
      '#d7f4ef'
    )
    paint(
      'M-70 157 Q-40 119 34 144 Q83 101 119 151 Q195 119 231 161 Q285 137 327 170 L362 220 H-75 Z',
      '#b1e4e5'
    )
    c.restore()
  }
  cloud(-83, 719, 1.72)
  cloud(388, 837, 1.32)
  c.save()
  c.globalAlpha = 0.21
  cloud(-93, 364, 0.51)
  cloud(633, 188, 0.36)
  c.restore()
  const gold = '#ffe6ac'
  // Thin border, interrupted corners and asymmetric flight trail.
  c.strokeStyle = gold
  c.lineWidth = 3
  c.strokeRect(61, 35, 675, 955)
  c.setLineDash([9, 9])
  line('M-4 672 C251 689 315 454 213 471 C80 485 263 689 441 424', gold, 4)
  c.setLineDash([])
  paint('M261 378 L585 280 L473 458 L418 401 L387 449 L374 395 Z', '#fff7e8')
  paint('M374 395 L585 280 L418 401 L387 449 Z', '#b9e2ed')
  paint('M387 449 L401 389 L418 401 Z', '#669bc1')
  line('M261 378 L585 280 L473 458 L418 401 L387 449 L374 395 Z', '#e9fcff', 2)
  for (const [x, y, r] of [
    [177, 221, 14],
    [495, 170, 9],
    [588, 120, 16],
    [221, 324, 8],
    [646, 416, 11],
    [595, 511, 13],
    [331, 132, 11],
    [281, 262, 16],
    [278, 108, 6],
    [511, 545, 7],
  ]) {
    c.save()
    c.translate(x, y)
    c.scale(r / 10, r / 10)
    paint('M0 -11 Q1 0 9 0 Q1 1 0 11 Q-2 1 -9 0 Q-1 0 0 -11', gold)
    c.restore()
  }
  c.textAlign = 'center'
  c.fillStyle = '#fefdea'
  c.font = 'bold 56px "Songti SC","STSong",serif'
  c.fillText('夏  日  手  记', 396, 691)
  c.font = '600 23px Georgia,serif'
  c.fillText('S U M M E R    N O T E S', 395, 737)
  c.fillStyle = '#cedeec'
  c.font = 'italic 26px Georgia,serif'
  c.fillText('No. 14', 394, 195)
  line('M332 169 H197 M462 169 H592', gold, 2)
  const fold = c.createLinearGradient(0, 0, 33, 0)
  fold.addColorStop(0, '#023556c9')
  fold.addColorStop(0.67, '#51768632')
  fold.addColorStop(0.79, '#193662b5')
  fold.addColorStop(1, '#91dde345')
  c.fillStyle = fold
  c.fillRect(0, 0, 33, 1024)
  for (let x = 0; x < 768; x += 4) {
    c.fillStyle = x % 8 === 0 ? '#1f4e6210' : '#ffffff0d'
    c.fillRect(x, 0, 1, 1024)
  }
  for (let y = 0; y < 1024; y += 4) {
    c.fillStyle = y % 8 === 0 ? '#1f4e620c' : '#ffffff09'
    c.fillRect(0, y, 768, 1)
  }
  return canvas
}

export function journal(root: T.Group, game = false) {
  const paper = new Pattern(game),
    front = new Pattern(game)
  const green = 0x1b7182
  const w = 83,
    h = 107
  const c = Math.cos(0.19),
    s = Math.sin(0.19)
  const world = (x: number, y: number, z: number): Pt => [
    -15 + c * x - s * y,
    1096 + s * x + c * y,
    129 + z + 0.012 * y,
  ]
  // Rounded cover board with a projecting lip around the page block.
  function rim(a: number, b: number, r: number) {
    const edge: Pt[] = []
    for (let i = 0; i < 4; i++) {
      const x = (a - r) * (i === 0 || i === 3 ? 1 : -1),
        y = (b - r) * (i < 2 ? 1 : -1)
      const steps = game ? 1 : 5
      for (let j = 0; j <= steps; j++) {
        const t = (i + j / steps) * Math.PI * 0.5
        edge.push([x + r * Math.cos(t), y + r * Math.sin(t), 0])
      }
    }
    return edge
  }
  const pages = rim(80, 104, 2)
  paper.patch(
    pages.length,
    game ? 2 : 36,
    (u, v) => {
      const [x, y] = pages[Math.round(u * pages.length) % pages.length]
      const tone = blend(0xfffbdd, 0xd9bd94, 0.23 + 0.235 * Math.sin(318 * v) + 0.16 * Math.sin(148 * v))
      return [...world(x, y, mix(-10.1, 10.1, v)), tone]
    },
    false,
    true
  )
  const edge = rim(w, h, 4)
  for (const d of [-1, 1]) {
    paper.patch(
      edge.length,
      game ? 1 : 3,
      (u, v) => {
        const [x, y] = edge[Math.round(edge.length * u) % edge.length]
        return [...world(x, y, d * (9 + 4 * v)), v < 0.5 ? green : 0x359cac]
      },
      d < 0,
      true
    )
    for (const face of [0, 1]) {
      if (face && d === 1) continue
      paper.patch(
        edge.length,
        1,
        (u, v) => {
          const [x, y] = edge[Math.round(edge.length * u) % edge.length]
          const r = 1 - 0.999 * v
          return [...world(x * r, y * r, d * (9 + face * 4)), green]
        },
        face ? d < 0 : d > 0,
        true
      )
    }
  }
  // Round off only the corners of the painted panel, keeping its UV field flat.
  front.patch(
    game ? 2 : 26,
    game ? 2 : 30,
    (u, v) => {
      let x = (u - 0.5) * w * 2,
        y = (v - 0.5) * h * 2
      if (Math.abs(x) === w && Math.abs(y) === h) {
        x *= 1 - 1.16 / w
        y *= 1 - 1.16 / h
      }
      return [...world(x, y, 13)]
    },
    false,
    false,
    'cover'
  )
  paper.patch(
    game ? 4 : 14,
    game ? 1 : 10,
    (u, v) => {
      const a = u * Math.PI
      return [...world(-82 - 6 * Math.sin(a), h * (2 * v - 1), 13 * Math.cos(a)), green]
    },
    true
  )
  for (const y of [107, -107])
    paper.patch(
      game ? 4 : 14,
      1,
      (u, v) => {
        const a = Math.PI * (u * 0.999 + 0.0005)
        return [...world(-82 - 6 * v * Math.sin(a), y, 13 * Math.cos(a)), 0x23677b]
      },
      y < 0
    )
  // Small contrasting silk bookmark stitched into the binding.
  paper.patch(game ? 2 : 4, game ? 2 : 9, (u, v) => {
    const x = 34 + 12 * (u - 0.5)
    return [
      ...world(
        x,
        101 + 19 * v - v ** 8 * (1 - Math.abs(2 * u - 1)) * 6,
        2 + 0.7 * Math.cos(4 * u) + 6 * v ** 2
      ),
      u === 1 || u === 0 ? 0xcc634e : 0xffba70,
    ]
  })
  paper.put(root, 'Journal_Pages')
  front.put(root, 'Journal_PaperPlane', game ? undefined : journalCover())
}
