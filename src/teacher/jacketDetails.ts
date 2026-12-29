import type * as T from 'three'
import { Pattern, type Pt, mix } from '../atelier/outfitMesh'

const { sin, cos, PI } = Math
const canvas = (w: number, h: number) => {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}
function star(g: CanvasRenderingContext2D, x: number, y: number, size: number, ink: string) {
  g.beginPath()
  for (let i = 0; i < 8; i++) {
    const a = PI * i * 0.25,
      r = size * (i % 2 ? 0.31 : 1)
    g.lineTo(x + sin(a) * r, y + cos(a) * r)
  }
  g.fillStyle = ink
  g.fill()
}
function emblems() {
  const c = canvas(1024, 512),
    g = c.getContext('2d')!
  const ivory = '#fff2dd',
    navy = '#292c45',
    gold = '#e1bc85'
  g.textAlign = 'center'
  g.lineJoin = 'round'
  g.fillStyle = ivory
  g.font = 'italic bold 52px Georgia'
  g.fillText('Daylight', 252, 124)
  g.strokeStyle = gold
  g.lineWidth = 3
  g.stroke(new Path2D('M132 141 Q240 126 365 138L354 141Q250 133 165 142'))
  for (const d of [-1, 1]) {
    star(g, 250 + 134 * d, 103, 12, gold)
    star(g, 250 + 103 * d, 72, 6, ivory)
  }
  const badge = new Path2D('M664 55 Q740 84 846 55L840 121 Q838 168 755 206 Q668 168 667 121 Z')
  g.lineWidth = 14
  g.strokeStyle = ivory
  g.stroke(badge)
  g.fillStyle = navy
  g.fill(badge)
  g.lineWidth = 3
  g.strokeStyle = gold
  g.stroke(badge)
  star(g, 755, 104, 26, ivory)
  g.fillStyle = ivory
  g.fill(
    new Path2D(
      'M690 118L720 129L753 161L753 172L725 151L693 147Z M819 118L790 129L757 161L757 172L785 151L816 147Z'
    )
  )
  for (const [x, y] of [
    [726, 98],
    [786, 99],
    [700, 87],
    [809, 87],
  ])
    star(g, x, y, 7, gold)
  // Two overlapping varsity appliqués.
  g.font = 'bold 156px Georgia'
  g.lineWidth = 12
  g.strokeStyle = ivory
  g.fillStyle = navy
  for (const [t, x, y] of [
    ['F', 208, 405],
    ['3', 287, 451],
  ] as const) {
    g.strokeText(t, x, y)
    g.fillText(t, x, y)
    g.lineWidth = 2
    g.strokeStyle = gold
    g.strokeText(t, x, y)
    g.lineWidth = 12
    g.strokeStyle = ivory
  }
  g.globalCompositeOperation = 'source-atop'
  for (let i = 0; i < 1024; i += 3) {
    g.fillStyle = '#705e7845'
    g.fillRect(i, 0, 1, 512)
  }
  return c
}

export function badges(root: T.Group, body: (a: number, y: number, d: number) => Pt) {
  const marks = new Pattern()
  for (const [a, y, w, h] of [
    [-0.52, 1157, 0.99, 64],
    [0.52, 1157, 0.85, 95],
    [-0.48, 972, 0.85, 88],
  ]) {
    marks.patch(14, 14, (u, v) => [...body(a + w * (u - 0.5), y + h * (v - 0.5), 2.4), 0xffffff, 0.97])
  }
  const mesh = marks.put(root, 'Varsity_stitch', emblems())
  const attr = mesh.geometry.attributes.uv
  for (let i = 0; i < attr.count; i++) {
    const j = Math.floor(i / 225)
    attr.setXY(i, 0.5 * attr.getX(i) + (j === 1 ? 0.5 : 0), 0.5 * attr.getY(i) + (j === 2 ? 0 : 0.5))
  }
  mesh.material.alphaTest = 0.43
}
function paintedCover() {
  const c = canvas(512, 720),
    g = c.getContext('2d')!
  const shade = g.createLinearGradient(0, 0, 256, 720)
  shade.addColorStop(0, '#205569')
  shade.addColorStop(0.42, '#276476')
  shade.addColorStop(1, '#387f85')
  g.fillStyle = shade
  g.fillRect(0, 0, 512, 720)
  g.strokeStyle = '#e9d6a1'
  g.lineWidth = 2
  g.strokeRect(37, 20, 456, 680)
  g.fillStyle = '#ffebbe'
  g.font = '600 57px "Songti SC", "STSong", serif'
  g.textAlign = 'center'
  g.fillText('备课手记', 266, 132)
  g.font = '18px Georgia'
  g.fillText('L E S S O N    N O T E S', 266, 172)
  g.lineWidth = 2
  g.beginPath()
  g.moveTo(128, 70)
  g.lineTo(237, 70)
  g.moveTo(295, 70)
  g.lineTo(404, 70)
  g.stroke()
  star(g, 266, 70, 16, '#fbe3a7')
  g.strokeStyle = '#a5d7ce'
  g.lineWidth = 3
  g.stroke(new Path2D('M38 602 Q136 566 226 618 T492 612 M38 616 Q136 580 226 632T492 626'))
  g.strokeStyle = '#ffdfac'
  g.lineWidth = 2
  g.setLineDash([6, 6])
  g.stroke(new Path2D('M1 623 C128 629 345 509 317 481 C287 452 272 561 408 586'))
  g.fillStyle = '#ffebbe'
  g.fill(new Path2D('M353 549L449 574L396 607L395 585Z'))
  for (const [x, y, r] of [
    [79, 258, 6],
    [115, 215, 11],
    [387, 193, 8],
    [436, 248, 12],
    [262, 226, 4],
    [133, 505, 10],
    [217, 549, 8],
    [306, 632, 9],
    [96, 457, 5],
  ])
    star(g, x, y, r, '#ffebbe')
  for (let y = 0; y < 720; y += 3) {
    g.fillStyle = '#19304b24'
    g.fillRect(0, y, 512, 1)
  }
  for (let i = 0; i < 6; i++) {
    g.fillStyle = ['#163e57', '#174058', '#386d79', '#1d515e', '#14354e', '#174059'][i]
    g.fillRect(i * 4, 0, 4, 720)
  }
  return c
}
export function planner(root: T.Group) {
  const m = new Pattern(),
    front = new Pattern()
  const world = (x: number, y: number, z: number): Pt => [
    11 + x - 0.056 * y,
    1029 + y + 0.056 * x,
    141 + z + 0.012 * y,
  ]
  const border = (w: number, h: number, r: number) => {
    const pts: number[][] = []
    for (let i = 0; i < 4; i++) {
      const cx = (i === 0 || i === 3 ? 1 : -1) * (w - r),
        cy = (i < 2 ? 1 : -1) * (h - r)
      for (let j = 0; j < 4; j++) {
        const a = (i + j * 0.25) * PI * 0.5
        pts.push([cx + r * cos(a), cy + r * sin(a)])
      }
    }
    return pts
  }
  const pages = border(84, 114, 2)
  m.patch(
    16,
    28,
    (u, v) => {
      const [x, y] = pages[Math.round(16 * u) % 16]
      return [
        ...world(x, y, mix(-9.3, 9.3, v)),
        v === 0 || v === 1 ? 0x967656 : 0xfff2d5,
        0.86 + 0.14 * cos(v * PI * 28),
      ]
    },
    false,
    true
  )
  const edge = border(87, 117, 3)
  for (const sign of [-1, 1]) {
    m.patch(
      16,
      2,
      (u, v) => {
        const [x, y] = edge[Math.round(16 * u) % 16]
        return [...world(x, y, sign * (9 + 3.2 * v)), v === 0.5 ? 0x5e9f96 : 0x154458]
      },
      sign < 0,
      true
    )
    for (const dir of [0, 1]) {
      if (dir === 1 && sign === 1) continue
      m.patch(
        16,
        1,
        (u, v) => {
          const [x, y] = edge[Math.round(16 * u) % 16],
            k = 1 - v * 0.998
          return [...world(k * x, k * y, sign * (9 + 3.2 * dir)), 0x215166]
        },
        dir === 0 ? sign > 0 : sign < 0
      )
    }
  }
  front.patch(18, 20, (u, v) => {
    let x = (u - 0.5) * 174,
      y = (v - 0.5) * 234
    if ((!u || u === 1) && (!v || v === 1)) {
      x *= 0.986
      y *= 0.99
    }
    return [...world(x, y, 12.2)]
  })
  m.patch(
    14,
    2,
    (u, v) => [...world(-86 - 6 * sin(u * PI), 234 * (v - 0.5), 12.2 * cos(u * PI)), 0x1b4b60],
    true
  )
  // Folded satin bookmark and a tiny gilded end.
  m.patch(3, 12, (u, v) => [
    ...world(50 + u * 10, 110 + 22 * v - v ** 7 * (1 - Math.abs(u - 0.5) * 2) * 5, 2 + 8 * v * v),
    v > 0.84 ? 0xffca71 : 0xcb6759,
  ])
  m.put(root, 'Notes_binding')
  front.put(root, 'Notes_Cover', paintedCover())
}
