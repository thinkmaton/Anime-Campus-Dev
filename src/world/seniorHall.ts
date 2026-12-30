import * as T from 'three'
import type buildings from '../../data/buildings.json'
import { canvasMap, rng } from '../engine/assets'
import { campusDay, paintExamDisplay } from './examDisplay'

type Building = (typeof buildings)[number]

function scroll() {
  return canvasMap(1280, 332, (c) => {
    const random = rng(1934)
    c.fillStyle = '#f8eed2'
    c.fillRect(0, 0, 1280, 332)
    for (let i = 0; i < 4000; i++) {
      c.fillStyle = i % 2 ? '#ae8e5214' : '#fffdf158'
      c.fillRect(random() * 1280, random() * 332, 2 + random() * 8, 1)
    }
    c.strokeStyle = '#ad8a50'
    c.lineWidth = 2
    c.strokeRect(16, 16, 1248, 300)
    c.fillStyle = '#231e19'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '136px Brush, "Kaiti SC", STKaiti, KaiTi, serif'
    // A second rendering of the aphorism already on the classroom wall.
    ;[...'為者常成行者常至'].forEach((glyph, i) => {
      c.save()
      c.translate(116 + i * 138 + (i < 4 ? 0 : 58), 169 + (random() - 0.5) * 19)
      c.rotate((random() - 0.5) * 0.064)
      c.fillText(glyph, 0, 0)
      c.restore()
    })
    c.fillStyle = '#ae3f2e'
    c.fillRect(1189, 208, 42, 42)
    c.strokeStyle = '#fff4d5'
    c.strokeRect(1193, 212, 34, 34)
    c.font = 'bold 23px serif'
    c.fillStyle = '#fff4d5'
    c.fillText('學', 1210, 229)
  })
}

function directory(b: Building) {
  const science = b.id === 'senior3'
  return canvasMap(768, 544, (c) => {
    c.fillStyle = '#295a62'
    c.fillRect(0, 0, 768, 544)
    c.fillStyle = '#fff9e8'
    c.fillRect(9, 102, 750, 433)
    c.font = 'bold 49px "Kaiti SC", serif'
    c.fillText(b.name, 38, 69)
    c.fillStyle = '#ffdf91'
    c.font = 'bold 29px sans-serif'
    c.fillText(b.floors + ' 层  ·  每层 ' + (science ? 6 : 8) + ' 间教室', 430, 63)
    c.fillStyle = '#2a5264'
    c.font = 'bold 30px sans-serif'
    c.fillText(science ? '一楼教室分布示意' : '楼层导览', 44, 155)
    if (science) {
      c.textAlign = 'center'
      for (const [row, numbers] of [
        [101, 102, 103],
        [106, 105, 104],
      ].entries()) {
        numbers.forEach((n, i) => {
          const x = 152 + 232 * i
          const y = 188 + 157 * row
          c.fillStyle = '#d7e6e1'
          c.fillRect(x - 102, y, 204, 72)
          c.fillStyle = '#295a62'
          c.font = 'bold 40px sans-serif'
          c.fillText(String(n), x, y + 49)
        })
      }
      c.fillStyle = '#66894f'
      c.font = 'bold 30px sans-serif'
      c.fillText('中　庭', 384, 314)
      c.fillStyle = '#905334'
      c.fillText('二楼 · 花影流年', 384, 492)
    } else {
      for (const [row, label] of ['三楼内廊', '二楼内廊', '一楼语文课堂'].entries()) {
        const y = 185 + row * 86
        c.fillStyle = '#d7e6e1'
        c.fillRect(44, y, 680, 70)
        c.fillStyle = '#295a62'
        c.fillText(3 - row + 'F', 66, y + 47)
        c.fillText(label, 177, y + 47)
      }
      c.fillStyle = '#905334'
      c.fillText('香山书房  ·  出门后沿楼外小径前往', 47, 492)
    }
  })
}

function banner(lines: string[]) {
  return canvasMap(128, 1536, (ctx) => {
    const fabric = ctx.createLinearGradient(0, 0, 128, 0)
    fabric.addColorStop(0, '#901216')
    fabric.addColorStop(0.06, '#be2123')
    fabric.addColorStop(0.48, '#cc2528')
    fabric.addColorStop(0.94, '#b41921')
    fabric.addColorStop(1, '#881219')
    ctx.fillStyle = fabric
    ctx.fillRect(0, 0, 128, 1536)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '900 100px "PingFang SC", "Microsoft YaHei", sans-serif'
    ctx.fillStyle = '#ffe190'
    ctx.shadowColor = '#722119'
    ctx.shadowOffsetY = 3
    let y = 96
    for (const line of lines) {
      for (const glyph of line) {
        ctx.fillText(glyph, 64, y)
        y += 115
      }
      y += 68
    }
  })
}

export function seniorHall(group: T.Group, b: Building) {
  // The painted scroll fits the timber frame on the east wall; the reverse
  // of the entry screen faces the courtyard. Geometry lives in senior.py.
  const edge = b.width / 2
  const front = edge - b.academy!.frontDepth
  function mount(w: number, h: number, texture: T.Texture, x: number, y: number, z: number, yaw: number) {
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: texture }))
    mesh.position.set(x, y, z)
    mesh.rotation.y = yaw
    group.add(mesh)
    return mesh
  }
  mount(4.07, 1.046, scroll(), 4.984, 2.28, (edge + front) / 2 - 0.2, -Math.PI / 2)
  mount(2.47, 1.75, directory(b), 2.03, 2.24, front + 0.918, Math.PI)
  if (b.id === 'senior3') {
    const rear = b.academy!.rearDepth - edge
    const z = rear + 2.71
    const top = b.floors * b.floorHeight + 0.71
    const height = top - b.floorHeight + 0.15
    mount(1.3, height, banner(['久有凌云志', '万里长空定凌云']), -6.5, top - height / 2, z, 0)
    mount(1.3, height, banner(['苦练面壁功', '十年寒窗为破壁']), 6.5, top - height / 2, z, 0)

    // The brick bay to the right of the physics classroom faces the courtyard.
    const frame = new T.Mesh(
      new T.BoxGeometry(4.34, 1.46, 0.11),
      new T.MeshLambertMaterial({ color: 0x444448 })
    )
    frame.position.set(8.3, 2.17, rear + 0.145)
    group.add(frame)
    let day = campusDay(Date.now())
    const face = canvasMap(1080, 360, (ctx) => paintExamDisplay(ctx, day))
    const screen = mount(4.3, 1.43, face, 8.3, 2.17, rear + 0.204, 0)
    screen.name = 'GaokaoCountdown'
    screen.onBeforeRender = () => {
      const now = campusDay(Date.now())
      if (day === now) return
      day = now
      paintExamDisplay(face.image.getContext('2d')!, day)
      face.needsUpdate = true
    }
  }
}
