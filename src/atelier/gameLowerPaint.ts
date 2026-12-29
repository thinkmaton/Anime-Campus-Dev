import { smooth } from './outfitMesh'

type Ink = string | CanvasGradient
/** Cloth seams, sole embossing and laces use the reduction mesh's UVs.
 * One 512px map covers both trouser legs and the shared shoe. */
export function lowerAtlas() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const g = canvas.getContext('2d')!
  const fill = (x: number, y: number, w: number, h: number, c: Ink) => {
    g.fillStyle = c
    g.fillRect(x, y, w, h)
  }
  const line = (d: string, c: Ink, w: number) => {
    g.strokeStyle = c
    g.lineWidth = w
    g.stroke(new Path2D(d))
  }
  const gradient = (a: number, b: number, ...colors: string[]) => {
    const ramp = g.createLinearGradient(0, a, 0, b)
    colors.forEach((c, i) => ramp.addColorStop(i / (colors.length - 1), c))
    return ramp
  }
  fill(0, 0, 512, 512, 'white')
  g.lineCap = 'round'
  fill(0, 0, 256, 512, '#f1f1f1')
  for (const x of [64, 192]) {
    // The narrow shadows in the high-detail knee and cuff curves are
    // smaller than a vertex interval here. Keep their shape in the atlas.
    const drape = (from: number, y: number, control: number, rise: number, to: number, fall: number) => {
      const d = `M${x + from} ${y}Q${x + control} ${y + rise} ${x + to} ${y + fall}`
      const shade = g.createLinearGradient(x + from, y, x + to, y + fall)
      shade.addColorStop(0, '#353f6900')
      shade.addColorStop(0.4, '#353f690f')
      shade.addColorStop(0.7, '#353f690d')
      shade.addColorStop(1, '#353f6900')
      for (const width of [15, 10, 6, 3]) line(d, shade, width)
      g.save()
      g.translate(0, -6)
      line(d, '#ffffff44', 5)
      g.restore()
    }
    const step = x > 128 ? 1 : -1
    drape(-54, 162, -38, -10, -10, -33)
    drape(-7, 293, -27, 14 * step, -52, 29 * step)
    drape(12, 319, 34, -21 * step, 46, -23 * step)
    drape(28, 296, 38, 3 * step, 46, 8 * step)
    drape(-44, 456, -23, 15, -5, 19)
    drape(-39, 481, -31, -2, -17, -9)
    drape(4, 444, 32, 14 * step, 44, 9 * step)
    drape(9, 464, 26, 12 * step, 50, 10 * step)
    line('M' + x + ' 18V494', '#626d8c', 1.6)
    line('M' + x + ' 18V494', '#d9ddff', 0.75)
    const pocket = 'M' + (x - 2) + ' 114Q' + (x - 6) + ' 76 ' + (x - 18) + ' 23'
    line(pocket, '#626889', 2.0)
    line(pocket, '#939ab8', 0.88)
    fill(x - 62, 493, 124, 1, '#ffffff')
  }
  g.save()
  g.translate(384, 77)
  fill(-126, -74, 252, 274, '#f9fcff')
  fill(-126, -74, 252, 46, '#e3eaf6')
  for (const s of [-1, 1]) {
    g.save()
    g.scale(s, 1)
    for (const [z, thickness, color] of [
      [-9, 16, '#496fa6'],
      [14, 12, '#9bdced'],
      [29, 5.5, '#496fa6'],
    ] as const) {
      g.fillStyle = color
      g.fill(
        new Path2D(
          'M111 ' + z + 'Q84 ' + (z + 19) + ' 62 ' + (z + 51) + 'Q85 ' + (z + 24 + thickness) + ' 111 ' + z
        )
      )
    }
    line('M34 -62L56 11', '#496fa6', 30)
    line('M39 -65L55 8', '#9bdced', 6)
    line('M12 -19L31 40', '#4f73ae', 3)
    line('M38 16L52 114', '#8aa6c4', 9)
    line('M38 16L52 114', '#e3eaf6', 6)
    g.restore()
  }
  fill(-39, 10, 78, 106, '#b2c8e0')
  fill(-30, 12, 60, 101, '#d3e4f4')
  fill(-24, 19, 48, 9, '#496fa6')
  for (const s of [-1, 1]) {
    fill(9 * s - 4, 21, 8, 4, '#fff')
    for (let i = 0; i < 6; i++) {
      g.beginPath()
      g.arc(44 * s, 35 + i * 13.4, 5, 0, 2 * Math.PI)
      g.fillStyle = '#334c73'
      g.fill()
    }
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 2; j++) {
        g.beginPath()
        g.arc((8 + i * 10 + 4 * j) * s, 120 + i + 7 * j, 1.9, 0, 2 * Math.PI)
        g.fillStyle = '#7e9ab7'
        g.fill()
      }
  }
  for (let i = 4; i >= 0; i--) {
    const y = 35 + 13.4 * i
    for (const s of [-1, 1]) {
      const d = 'M' + s * 44 + ' ' + y + 'L' + -s * 44 + ' ' + (y + 13.4)
      line(d, '#7892b1', 8)
      line(d, '#fcfcff', 6)
    }
  }
  line('M-44 102H44', '#fff', 5)
  g.beginPath()
  for (let i = -126; i <= 126; i++) g.lineTo(i, 151 - 46 * smooth(0.2, 1.6, Math.abs(i) / 76.4))
  g.strokeStyle = '#b6c7dc'
  g.lineWidth = 4
  g.stroke()
  g.lineTo(126, 202)
  g.lineTo(-126, 202)
  g.fillStyle = '#e3eaf6'
  g.fill()
  fill(-125, -72, 250, 7, '#e3eaf6')
  g.restore()
  fill(258, 282, 253, 58, gradient(282, 340, '#b6c3dd', '#fafcff', '#fafcff', '#cdd4e3', '#f8faff'))
  fill(258, 324, 253, 15, '#27385d')
  fill(258, 320, 253, 1.75, '#939cb8')
  g.fillStyle = gradient(292, 312, '#ade9f7', '#92d7e1', '#46779c', '#425485')
  g.fill(new Path2D('M277 309 Q311 285 346 305 Q325 310 277 309'))
  fill(260, 438, 174, 71, '#293754')
  for (let i = 0; i < 15; i++) line('M269 ' + (445 + i * 4) + 'l78 2 78 -2', '#49608d', 1.5)
  fill(258, 346, 253, 88, gradient(346, 434, '#8e9eca', '#fff', '#eeeef8', '#808db0'))
  fill(258, 392, 253, 2.6, '#496fa6')
  fill(258, 386, 253, 2.5, '#9bdced')
  return canvas
}
