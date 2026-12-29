import { LatheGeometry, Quaternion, SphereGeometry, Vector2, Vector3 } from 'three'
import { Batch, paint, randomSequence, type Point } from './outdoorsGeometry'

const teal = 0x375c61,
  brass = 0xdda45a,
  ivory = 0xf6e4c2
const atlasUV = (l: number, t: number, r: number, b: number) => [
  l / 1024,
  1 - b / 1024,
  r / 1024,
  1 - b / 1024,
  r / 1024,
  1 - t / 1024,
  l / 1024,
  1 - t / 1024,
]

/** Original signs and cel-shaded flower clumps. The noticeboard events are fictional. */
export function detailsMap() {
  return paint(1024, 1024, (ctx) => {
    const random = randomSequence(1874)
    const rect = (color: string, x: number, y: number, w: number, h: number) => {
      ctx.fillStyle = color
      ctx.fillRect(x, y, w, h)
    }
    const disc = (color: string, x: number, y: number, r: number) => {
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fillStyle = color
      ctx.fill()
    }
    const label = (value: string, color: string, x: number, y: number, size: number) => {
      ctx.fillStyle = color
      ctx.font = 'bold ' + size + 'px "PingFang SC", "Microsoft YaHei", sans-serif'
      ctx.fillText(value, x, y)
    }
    rect('#387476', 0, 0, 1024, 400)
    rect('#a8c6ae', 8, 72, 1008, 320)
    label('纪中  /  校园公告栏', '#fffddf', 34, 50, 36)
    label('SUMMER    •    夏季特刊', '#e3efd1', 712, 46, 23)
    const paper = ['#fff5de', '#ecf4ee', '#fffcee', '#ffeccf']
    const titles = ['社团招新', '夏日音乐会', '校园运动会', '读书分享']
    for (let i = 0; i < 4; i++) {
      ctx.save()
      ctx.translate(146 + i * 244, 232)
      ctx.rotate((random() - 0.5) * 0.13)
      rect('#75a092', -106, -130, 222, 280)
      rect(paper[i], -110, -135, 220, 279)
      label(titles[i], '#305d65', -87, -85, 29)
      rect(['#e9aa6d', '#6fb8d4', '#e6795e', '#79b592'][i], -89, -66, 178, 110)
      if (i === 1) {
        disc('#fdd668', 52, -34, 24)
        label('♫  ♪', '#fffdeb', -76, 23, 67)
      } else if (i === 2) {
        ctx.beginPath()
        for (let r = 56; r < 116; r += 17) ctx.arc(92, 64, r, -Math.PI * 0.93, -Math.PI * 0.53)
        ctx.lineWidth = 3
        ctx.strokeStyle = '#fffbe7'
        ctx.stroke()
      } else {
        disc('#fcda82', -42, -28, 23)
        disc('#eef9ef', 0, -13, 17)
        disc('#eef9ef', 28, -19, 23)
        disc('#eef9ef', 48, -12, 16)
        rect('#eef9ef', -4, -12, 53, 14)
      }
      for (let line = 0; line < 4; line++) rect('#83988f', -88, 64 + line * 16, 125 + random() * 48, 5)
      disc('#e55845', 0, -124, 8)
      ctx.restore()
    }

    // Two-sided cloth banner with one hand-drawn summer motif.
    const sky = ctx.createLinearGradient(0, 460, 0, 995)
    sky.addColorStop(0, '#2a8cad')
    sky.addColorStop(1, '#8dd1c5')
    ctx.fillStyle = sky
    ctx.fillRect(16, 456, 250, 544)
    ctx.save()
    ctx.beginPath()
    ctx.rect(16, 456, 250, 544)
    ctx.clip()
    disc('#ffe69d', 204, 528, 76)
    for (const [x, y] of [
      [28, 550],
      [174, 833],
    ]) {
      disc('#f2fff8', x, y, 44)
      disc('#f2fff8', x + 62, y - 18, 62)
      disc('#f2fff8', x + 118, y + 10, 34)
      rect('#f2fff8', x, y, 119, 44)
    }
    label('夏', '#ffffeb', 69, 748, 142)
    label('SUMMER', '#ffffeb', 67, 791, 31)
    for (let i = 0; i < 3; i++) disc(['#78b788', '#4f9d7d', '#388486'][i], i * 163, 1030 + i * 20, 137)
    ctx.restore()

    for (let i = 0; i < 4; i++) {
      const x0 = 300 + (i % 2) * 356,
        y0 = 436 + Math.floor(i / 2) * 284
      ctx.save()
      ctx.translate(x0, y0)
      for (let l = 0; l < 120; l++) {
        const x = random() * 245 + 45
        const y = 220 - (0.4 + random() * 0.6) * Math.sin((x / 330) * Math.PI) * 132 + random() * 22
        ctx.beginPath()
        ctx.ellipse(x, y, 12 + random() * 11, 22 + random() * 20, random() * 2 - 1, 0, Math.PI * 2)
        ctx.fillStyle = ['#326341', '#548c49', '#79a948', '#90be58'][l % 4]
        ctx.fill()
      }
      for (let f = 0; f < 23; f++) {
        const x = 40 + random() * 255,
          y = 176 - Math.sin((x / 330) * Math.PI) * 132 + random() * 77
        const red = ['#d73145', '#f94946', '#ff695c', '#f64c6b'][f % 4]
        const size = 7 + random() * 5
        disc('#b63149', x, y + 2, size * 1.7)
        for (let j = 0; j < 5; j++) {
          const a = (j * 2 * Math.PI) / 5
          disc(j > 2 ? '#ff8873' : red, x + Math.cos(a) * size, y + Math.sin(a) * size, size * 0.84)
        }
        disc('#ffdd83', x, y, 3.7)
      }
      ctx.restore()
    }
  })
}

export function bench() {
  const b = new Batch()
  const wood = [0xcb774b, 0xdf9657, 0xd88749, 0xc97643, 0xe49d60]
  const tilt = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -0.18)
  for (let i = 0; i < 5; i++) b.box(wood[i], [0, 0.46, -0.16 + i * 0.105], [2.1, 0.056, 0.095])
  for (let i = 0; i < 3; i++) {
    const z = -0.219 - i * 0.021
    const y = 0.61 + i * 0.114
    b.box(wood[4 - i], [0, y, z], [2.1, 0.1, 0.049], tilt)
    for (const x of [-0.78, 0.78]) b.beam(brass, [x, y, z + 0.019], [x, y, z + 0.034], 0.023)
  }
  for (const x of [-0.78, 0.78]) {
    for (const s of [-1, 1]) {
      b.beam(teal, [x, 0.02, s * 0.252], [x, 0.406, s * 0.153], 0.064, 0)
      b.box(teal, [x, 0.039, s * 0.252], [0.118, 0.078, 0.111])
    }
    b.box(teal, [x, 0.396, 0.025], [0.078, 0.072, 0.568])
    b.beam(teal, [x, 0.394, -0.229], [x, 0.862, -0.322], 0.06, 0)
    b.beam(teal, [x, 0.413, 0.214], [x, 0.655, 0.214], 0.046)
    b.beam(teal, [x, 0.651, 0.214], [x, 0.661, -0.242], 0.046)
  }
  return b.finish()
}

export function lamppost() {
  const b = new Batch()
  // Lanterns on the old school axis have a pale, tapered stem and white globe.
  const lathe = (color: number, profile: number[][]) => {
    const shape = new LatheGeometry(
      profile.map(([r, y]) => new Vector2(r, y)),
      12
    )
    b.add(shape, color, [0, 0, 0])
  }
  lathe(0x798b92, [
    [0.18, 0],
    [0.18, 0.12],
    [0.14, 0.14],
    [0.111, 0.49],
    [0.081, 0.54],
  ])
  lathe(0xe8e4d6, [
    [0.079, 0.535],
    [0.054, 4.02],
    [0.104, 4.08],
    [0.138, 4.22],
    [0.186, 4.25],
  ])
  lathe(teal, [
    [0.092, 0.505],
    [0.094, 0.566],
    [0.079, 0.57],
  ])
  lathe(teal, [
    [0.12, 4.12],
    [0.211, 4.25],
    [0.207, 4.29],
    [0.16, 4.29],
  ])
  b.beam(brass, [0, 4.239, 0], [0, 4.256, 0], 0.427, 12)
  b.add(new SphereGeometry(0.266, 12, 8), 0xfff8d9, [0, 4.476, 0])
  return b.finish()
}

export function banner() {
  const bracket = new Batch(),
    cloth = new Batch()
  bracket.beam(teal, [0, 3.76, 0], [0.71, 3.76, 0], 0.046)
  bracket.beam(brass, [0.67, 3.76, 0], [0.73, 3.76, 0], 0.066)
  for (let i = 0; i < 6; i++) {
    const point = (j: number, top: boolean): Point => [
      0.127 + j * 0.083,
      top ? 3.752 : 2.67 + 0.015 * Math.cos(j * 1.5),
      Math.sin(j * 1.52) * (top ? 0.006 : 0.028),
    ]
    cloth.quad(
      0xffffff,
      point(i, false),
      point(i + 1, false),
      point(i + 1, true),
      point(i, true),
      atlasUV(18 + i * 41, 458, 18 + (i + 1) * 41, 996)
    )
  }
  return { solid: bracket.finish(), artwork: cloth.finish() }
}

export function noticeboard() {
  const b = new Batch(),
    face = new Batch()
  for (const x of [-1.32, 1.32]) {
    b.box(teal, [x, 1.154, 0], [0.117, 2.308, 0.116])
    b.box(ivory, [x, 0.165, 0], [0.227, 0.33, 0.23])
    b.box(brass, [x, 0.322, 0], [0.236, 0.042, 0.236])
  }
  b.box(teal, [0, 1.487, 0.039], [3.004, 1.21, 0.124])
  b.box(ivory, [0, 1.487, 0.112], [2.937, 1.143, 0.039])
  face.quad(
    0xffffff,
    [-1.435, 0.94, 0.14],
    [1.435, 0.94, 0.14],
    [1.435, 2.04, 0.14],
    [-1.435, 2.04, 0.14],
    atlasUV(3, 3, 1021, 397)
  )
  b.box(brass, [0, 2.24, 0], [3.232, 0.066, 0.455])
  for (const side of [-1, 1]) {
    const q = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.39 * side)
    b.box(0x296262, [0, 2.35, side * 0.147], [3.302, 0.071, 0.342], q)
    for (let i = -13; i <= 13; i++) {
      b.box(0x518475, [i * 0.122, 2.397, side * 0.155], [0.032, 0.033, 0.347], q)
    }
  }
  b.beam(teal, [-1.67, 2.451, 0], [1.67, 2.451, 0], 0.1)
  return { solid: b.finish(), artwork: face.finish() }
}

export function flowerBed() {
  const stone = new Batch(),
    flowers = new Batch()
  const random = randomSequence(589)
  // Chamfered sandstone casing and overhanging cap based on the old gate photo.
  const ring = (w: number, d: number, y: number): Point[] => [
    [-w + 0.18, y, d],
    [w - 0.18, y, d],
    [w, y, d - 0.18],
    [w, y, -d + 0.18],
    [w - 0.18, y, -d],
    [-w + 0.18, y, -d],
    [-w, y, -d + 0.18],
    [-w, y, d - 0.18],
  ]
  const profile = [
    ring(1.75, 0.65, 0),
    ring(1.75, 0.65, 0.33),
    ring(1.8, 0.7, 0.35),
    ring(1.8, 0.7, 0.409),
    ring(1.607, 0.507, 0.409),
    ring(1.607, 0.507, 0.358),
  ]
  const colors = [0xdfcba9, 0x98795e, 0xe4cfaf, 0xffedd0, 0x8e7965]
  for (let j = 1; j < profile.length; j++) {
    const a = profile[j - 1],
      b = profile[j]
    for (let i = 0; i < 8; i++) {
      const k = (i + 1) % 8
      stone.quad(colors[j - 1], a[i], a[k], b[k], b[i])
    }
  }
  stone.ground(0x4e773d, -1.616, -0.525, 1.616, 0.525, 0.378)
  for (let i = 0; i < 10; i++) {
    for (let j = 0; j < 3; j++) {
      const x = (i - 4.5) * 0.312 + random() * 0.051 - 0.025
      const z = (j - 1) * 0.305 + random() * 0.077 - 0.036
      const h = 0.645 + random() * 0.086
      const turn = random() * Math.PI
      for (let k = 0; k < 2; k++) {
        const a = turn + (k * Math.PI) / 2
        const dx = Math.cos(a) * 0.244,
          dz = Math.sin(a) * 0.244
        const u = 300 + Math.floor(random() * 2) * 356,
          v = 436 + Math.floor(random() * 2) * 284
        flowers.quad(
          0xffffff,
          [x - dx, 0.33, z - dz],
          [x + dx, 0.33, z + dz],
          [x + dx, h, z + dz],
          [x - dx, h, z - dz],
          atlasUV(u, v, u + 344, v + 262)
        )
      }
    }
  }
  return { solid: stone.finish(), artwork: flowers.finish() }
}
