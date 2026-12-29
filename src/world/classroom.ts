import * as T from 'three'
import { canvasMap, rng } from '../engine/assets'

/** A single transparent chalk decal respects the actual XYZ triangle on the board. */
function lesson(span: number) {
  return canvasMap(1536, 264, (c) => {
    const random = rng(220)
    const text = (s: string, x: number, y: number, font: string, col = '#fff9d9') => {
      c.font = font
      c.fillStyle = col
      c.fillText(s, x, y)
    }
    const scale = 1536 / (span * 0.712)
    const start = 768 - span * 0.216 * scale
    const hand = 'italic 36px Georgia, serif'
    text('A', start + 0.59 * scale - 12, 39, hand)
    text('B', start - 26, 232, hand)
    text('C', start + 1.612 * scale + 7, 232, hand)
    text('H', start + 0.59 * scale - 11, 242, hand, '#ffe289')
    text('S △ ABC  =  ½  BC  ·  AH', 634, 106, 'italic 53px Georgia,serif')
    text('   =  ½  AB  ·  AC  ·  sin A', 769, 187, 'italic 45px Georgia,serif', '#ffeb9d')
    text('6 月 18 日', 48, 56, '32px "Kaiti SC",serif', '#ffeba1')
    text('星期五', 49, 108, '27px "Kaiti SC",serif')
    text('纪中之夏', 1297, 218, '49px Brush,cursive', '#fbdf90')
    c.strokeStyle = '#a1ebee'
    c.lineWidth = 4
    c.lineJoin = 'round'
    c.beginPath()
    c.moveTo(1335, 87)
    c.lineTo(1470, 53)
    c.lineTo(1413, 142)
    c.lineTo(1382, 104)
    c.closePath()
    c.lineTo(1382, 104)
    c.lineTo(1470, 53)
    c.stroke()
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 17800; i++)
      c.fillRect(random() * 1536, random() * 264, 1 + random() * 1.7, random() * 3)
  })
}

function clock() {
  return canvasMap(256, 256, (c) => {
    c.translate(128, 128)
    c.fillStyle = '#fff9e4'
    c.strokeStyle = '#5f5449'
    c.lineWidth = 12
    c.beginPath()
    c.arc(0, 0, 120, 0, Math.PI * 2)
    c.fill()
    c.stroke()
    for (let i = 0; i < 12; i++) {
      c.rotate(Math.PI / 6)
      c.fillStyle = '#374352'
      c.fillRect(-3, -104, 6, 16)
    }
    c.lineWidth = 9
    c.beginPath()
    c.moveTo(-57, -31)
    c.lineTo(0, 0)
    c.lineTo(67, -39)
    c.stroke()
    c.fillStyle = '#cc5a50'
    c.beginPath()
    c.arc(0, 0, 10, 0, Math.PI * 2)
    c.fill()
  })
}

/** Bake the projected lattice, desk contact shadows and edge occlusion once. */
function floorLight(width: number, depth: number) {
  return canvasMap(512, 512, (c) => {
    const vignette = c.createRadialGradient(256, 250, 90, 256, 250, 325)
    vignette.addColorStop(0, '#ffe6ba14')
    vignette.addColorStop(1, '#3c314e75')
    c.fillStyle = vignette
    c.fillRect(0, 0, 512, 512)
    c.save()
    c.transform(1, 0, -0.64, 1, 284, 0)
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 4; j++) {
        c.fillStyle = '#ffe7a584'
        c.fillRect(10 + i * 181 + j * 33, 307, 30, 81)
        c.fillRect(10 + i * 181 + j * 33, 396, 30, 42)
      }
    c.restore()
    c.scale(512 / width, 512 / depth)
    const rows = Math.max(1, Math.min(6, Math.floor((depth - 3.6) / 1.52)))
    c.fillStyle = '#4530473d'
    for (let r = 0; r < rows; r++)
      for (const side of [-1, 1])
        for (let col = 0; col < 3; col++) {
          const x = width / 2 + side * (1.182 + 1.018 * col)
          c.fillRect(x - 0.34, 2.13 + r * 1.52, 0.93, 1.15)
          c.fillRect(x - 0.205, 2.44 + r * 1.52, 0.52, 0.86)
        }
  })
}
export function classroom(
  width: number,
  length: number,
  bays: number,
  room?: { front: number; back: number; width: number; subject: string }
) {
  const group = new T.Group()
  const back = room?.back ?? -width / 2 + 0.194,
    front = room?.front ?? width / 2 - Math.min(3.16, width * 0.235) - 0.1
  const span = room?.width ?? (length / bays) * 3 - 0.2
  function layer(w: number, h: number, map: T.Texture, y: number, z: number) {
    const m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
    )
    m.position.set(0, y, z)
    group.add(m)
    return m
  }
  if (!room) layer(span * 0.712, 1.56, lesson(span), 1.776, back + 0.145)
  else {
    const equations = canvasMap(1536, 256, (c) => {
      c.font = '35px "Kaiti SC",serif'
      c.fillStyle = '#fffaca'
      const text =
        room.subject === 'science'
          ? ['实验记录', '入射角    折射角', '45°         32°', '折射率 n', '空气   1.00', '水      1.33']
          : room.subject === 'arts'
            ? ['唐 · 李白', '写景与抒情', '动静结合', '意象', '青山  碧水', '孤帆  红日']
            : ['写作练习', '观察   联想', '动静结合', '光影', '色彩', '声音']
      text.forEach((t, i) => c.fillText(t, i < 3 ? 113 : 1170, 66 + 67 * (i % 3), 235))
    })
    layer(span * 0.706, 1.52, equations, 1.776, back + 0.14)
  }
  const dial = layer(0.51, 0.51, clock(), room ? 3.15 : 3.21, back + 0.025)
  if (room?.subject === 'senior2') dial.position.x = 2.44
  if (room && room.subject !== 'senior2') {
    const flag = canvasMap(300, 200, (c) => {
      c.fillStyle = '#c9312a'
      c.fillRect(0, 0, 300, 200)
      c.fillStyle = '#ffd953'
      for (const [x, y, r] of [
        [50, 50, 30],
        [100, 20, 10],
        [120, 40, 10],
        [120, 70, 10],
        [100, 90, 10],
      ]) {
        const angle = r > 11 ? -Math.PI / 2 : Math.atan2(50 - y, 50 - x)
        c.beginPath()
        for (let i = 0; i < 10; i++) {
          const a = angle + (i * Math.PI) / 5,
            d = r * (i % 2 ? 0.382 : 1)
          c.lineTo(x + d * Math.cos(a), y + d * Math.sin(a))
        }
        c.fill()
      }
    })
    layer(0.74, 0.493, flag, 3.685, back + 0.032)
  }
  const depth = front - back
  layer(span, depth, floorLight(span, depth), 0.052, (back + front) * 0.5).rotation.x = -Math.PI / 2
  return group
}
