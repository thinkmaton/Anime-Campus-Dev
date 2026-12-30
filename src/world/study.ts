import * as T from 'three'
import { canvasMap, rng } from '../engine/assets'
import type buildings from '../../data/buildings.json'
import { classroom } from './classroom'
import { seniorHall } from './seniorHall'
type Building = (typeof buildings)[number]

function panel(
  group: T.Group,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  map: T.Texture,
  yaw = 0
) {
  const m = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
  )
  m.position.set(x, y, z)
  m.rotation.y = yaw
  group.add(m)
  return m
}

function lesson(subject: string) {
  const physics = subject === 'science',
    arts = subject === 'arts'
  return canvasMap(1024, 512, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, 512)
    sky.addColorStop(0, physics ? '#112f52' : '#fffae6')
    sky.addColorStop(1, physics ? '#285d7d' : '#dceee1')
    c.fillStyle = sky
    c.fillRect(0, 0, 1024, 512)
    const ink = physics ? '#e7fbfb' : '#23485b'
    c.fillStyle = ink
    c.font = 'bold 26px sans-serif'
    c.fillText(
      physics ? '物理   /   光学实验' : arts ? '语文   /   唐诗鉴赏' : '语文   /   观察与写作',
      53,
      64
    )
    c.font = 'bold 57px "Kaiti SC",serif'
    c.fillText(physics ? '光的折射' : arts ? '望天门山' : '夏日的校园', 52, 153)
    if (physics) {
      c.fillStyle = '#6ad5df55'
      c.fillRect(485, 242, 513, 239)
      c.lineWidth = 4
      c.setLineDash([13, 12])
      c.strokeStyle = '#bcdae8'
      c.beginPath()
      c.moveTo(728, 30)
      c.lineTo(728, 480)
      c.stroke()
      c.setLineDash([])
      c.strokeStyle = '#9ed5e7'
      c.beginPath()
      c.moveTo(485, 242)
      c.lineTo(998, 242)
      c.stroke()
      c.strokeStyle = '#ffd35c'
      c.lineWidth = 8
      c.beginPath()
      c.moveTo(528, 42)
      c.lineTo(728, 242)
      c.lineTo(853, 442)
      c.stroke()
      c.fillStyle = ink
      c.font = '31px sans-serif'
      c.fillText('空气', 880, 214)
      c.fillText('水', 880, 296)
      c.font = 'italic 42px Georgia,serif'
      c.fillText('n₁ sin θ₁ = n₂ sin θ₂', 54, 245)
      c.font = '29px sans-serif'
      c.fillText('观察入射角和折射角的变化', 55, 384)
    } else {
      c.fillStyle = '#e39c6f'
      c.beginPath()
      c.arc(835, 152, 68, 0, Math.PI * 2)
      c.fill()
      for (let i = 0; i < 3; i++) {
        c.fillStyle = ['#8db6ad', '#53898c', '#315c69'][i]
        c.beginPath()
        c.moveTo(430, 387 + i * 40)
        for (let x = 440; x <= 1040; x += 9)
          c.lineTo(
            x,
            246 +
              i * 68 +
              52 * Math.sin(x * 0.019 + i * 19) +
              30 * Math.sin(x * 0.013) +
              13 * Math.sin(x * 0.051)
          )
        c.lineTo(1024, 473)
        c.lineTo(430, 474)
        c.fill()
      }
      c.fillStyle = '#d8eee4'
      c.beginPath()
      c.moveTo(460, 477)
      c.bezierCurveTo(650, 420, 727, 473, 759, 387)
      c.lineTo(779, 387)
      c.lineTo(820, 477)
      c.fill()
      c.font = '36px "Kaiti SC",serif'
      c.fillStyle = ink
      const lines = arts
        ? ['天门中断楚江开', '碧水东流至此回', '两岸青山相对出', '孤帆一片日边来']
        : ['从身边的景物写起', '描写光线与色彩', '记录声音和气味']
      lines.forEach((line, i) => c.fillText(line, 60, 225 + i * 62))
    }
  })
}

function notice(kind: string, secondary: boolean) {
  return canvasMap(1024, 294, (c) => {
    const warm = secondary
    c.fillStyle = warm ? '#efab4a' : '#235779'
    c.fillRect(0, 0, 1024, 294)
    c.fillStyle = '#fff8d4'
    c.textAlign = 'center'
    c.font = 'bold 37px sans-serif'
    c.fillText(
      warm
        ? '班 级 之 星'
        : (kind === 'senior2' ? '高 二 学 堂' : kind === 'science' ? '高 三 理 科 楼' : '高 三 文 科 楼') +
            '    ·    学 习 园 地',
      512,
      50
    )
    const random = rng(173)
    for (let i = 0; i < 8; i++) {
      const x = 24 + i * 124,
        y = 76
      c.fillStyle = '#fffbec'
      c.fillRect(x, y, 108, 192)
      c.fillStyle = ['#ade1d2', '#93b7d1', '#f9d489', '#eca590'][i % 4]
      c.fillRect(x + 7, y + 9, 94, 91)
      c.fillStyle = warm ? '#f6b44b' : '#fff7c5'
      c.beginPath()
      for (let j = 0; j < 10; j++) {
        const a = -Math.PI / 2 + (j * Math.PI) / 5,
          r = j % 2 ? 15 : 34
        c.lineTo(x + 54 + Math.cos(a) * r, y + 55 + Math.sin(a) * r)
      }
      c.fill()
      c.fillStyle = '#9ba9af'
      for (let j = 0; j < 5; j++) c.fillRect(x + 10, y + 116 + j * 13, 50 + random() * 37, 4)
    }
  })
}

function direction(text: string) {
  return canvasMap(1024, 128, (c) => {
    c.fillStyle = '#215264'
    c.fillRect(0, 0, 1024, 128)
    c.strokeStyle = '#ffe6a8'
    c.lineWidth = 4
    c.strokeRect(6, 6, 1012, 116)
    c.fillStyle = '#fff3cd'
    c.font = 'bold 65px sans-serif'
    c.textAlign = 'center'
    c.fillText(text, 512, 86, 979)
  })
}

// The exact corridor in the reference is uncertain. Mount this panel along
// the return wall so the view and path through the courtyard stay open.
function hallMotto() {
  return canvasMap(1024, 428, (ctx) => {
    const wall = ctx.createLinearGradient(0, 0, 0, 428)
    wall.addColorStop(0, '#511f1b')
    wall.addColorStop(0.5, '#88382a')
    wall.addColorStop(1, '#68261d')
    ctx.fillStyle = wall
    ctx.fillRect(0, 0, 1024, 428)
    ctx.strokeStyle = '#b47952'
    ctx.lineWidth = 5
    ctx.strokeRect(12, 12, 1000, 404)
    ctx.fillStyle = '#f6e9c9'
    ctx.font = '44px "Kaiti SC", KaiTi, serif'
    ctx.fillText('校　训', 72, 98)
    ctx.font = 'bold 76px "Kaiti SC", KaiTi, serif'
    ctx.shadowColor = '#311314'
    ctx.shadowOffsetY = 5
    for (const [line, text] of ['祖国高于一切', '才华贡献人类'].entries())
      Array.from(text).forEach((glyph, i) =>
        ctx.fillText(glyph, 155 + line * 155 + i * 103, 198 + line * 118)
      )
  })
}

export function campusRooms(b: Building) {
  const config = b.academy!
  const subject = config.subject,
    second = subject === 'senior2'
  const back = -b.width / 2 + 0.194,
    front = -b.width / 2 + config.rearDepth,
    gate = b.width / 2 - config.frontDepth
  const group = new T.Group()
  if (!second) seniorHall(group, b)
  // A tiled gallery and two narrow grass courts share a single repeating pattern.
  const tiles = canvasMap(512, 512, (c) => {
    c.fillStyle = '#b9b6ac'
    c.fillRect(0, 0, 512, 512)
    const rand = rng(381)
    for (let x = 0; x < 8; x++)
      for (let z = 0; z < 8; z++) {
        const shade = Math.floor(233 + rand() * 12)
        c.fillStyle = 'rgb(' + shade + ',' + (shade - 1) + ',' + (shade - 4) + ')'
        c.fillRect(x * 64 + 1, z * 64 + 1, 63, 63)
      }
  })
  tiles.wrapS = tiles.wrapT = T.RepeatWrapping
  tiles.repeat.set(b.length / 6, b.width / 6)
  const paving = new T.Mesh(
    new T.PlaneGeometry(b.length - 0.14, b.width - 0.14),
    new T.MeshLambertMaterial({
      map: tiles,
      polygonOffset: true,
      polygonOffsetFactor: -0.45,
      polygonOffsetUnits: -2,
    })
  )
  paving.receiveShadow = true
  paving.position.y = 0.048
  paving.rotation.x = -Math.PI / 2
  group.add(paving)
  const paint = classroom(b.width, b.length, b.windows.bays, {
    back,
    front: front - 0.1,
    width: (config.roomHalf - 0.085) * 2,
    subject,
  })
  group.add(paint)
  panel(
    group,
    second ? -0.48 : 0,
    second ? 1.985 : 1.79,
    back + (second ? 0.52 : 0.23),
    second ? 3.73 : 3.57,
    second ? 1.91 : 1.765,
    lesson(subject)
  )
  for (const side of [-1, 1])
    panel(
      group,
      side * (second ? 6.9 : 8.1),
      1.87,
      gate - 0.302,
      5.2,
      1.5,
      notice(subject, side === -1),
      Math.PI
    )
  panel(
    group,
    0,
    second ? 3.389 : 3.35,
    b.width / 2 + (second ? -0.48 : 0.01),
    5.7,
    0.64,
    direction(
      second
        ? '← 阶梯室     教室 ↑     走廊 →'
        : subject === 'science'
          ? '← 二楼花园     教室 ↑'
          : '← 二楼     教室 ↑     书房 ↗'
    )
  )
  if (second) {
    panel(group, -14.862, 3.69, 4.6, 2.78, 0.49, direction('多媒体阶梯室'), Math.PI / 2)
    panel(group, -2.884, 2.03, gate + 3.27, 4.29, 1.79, hallMotto(), Math.PI / 2)
  }
  if (subject === 'science') panel(group, 0, 5.67, front + 0.27, 4.52, 0.58, direction('花影流年  →'))
  const wall = canvasMap(768, 384, (c) => {
    c.fillStyle = '#fbe8ba'
    c.fillRect(0, 0, 768, 384)
    c.fillStyle = '#a83630'
    c.fillRect(0, 0, 768, 75)
    c.fillStyle = '#fff8de'
    c.font = 'bold 40px sans-serif'
    c.textAlign = 'center'
    c.fillText('为者常成，行者常至', 384, 54)
    for (let i = 0; i < 9; i++) {
      c.fillStyle = ['#fff9ea', '#abd6de', '#fffcf4'][i % 3]
      c.fillRect(22 + i * 81, 100, 67, 228)
      c.fillStyle = '#93a1a1'
      for (let j = 0; j < 9; j++) c.fillRect(30 + i * 81, 129 + j * 18, 42, 5)
    }
  })
  panel(group, -3.81, 1.59, front - 0.5, 2.6, 1.394, wall, Math.PI)
  return group
}

export function librarySign(group: T.Group) {
  panel(group, -6.173, 3.57, 0, 3.43, 0.742, direction('香 山 书 房'), -Math.PI / 2)
}
