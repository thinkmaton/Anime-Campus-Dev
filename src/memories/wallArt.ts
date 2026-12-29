import * as T from 'three'
import { canvasMap, rng } from '../engine/assets'
import room from '../../data/class14.json'

// Original chalk drawing based on the astronomy theme. No copied handwriting or class lists.
function chalkboard() {
  return canvasMap(2048, 464, (c) => {
    const random = rng(1914)
    c.fillStyle = '#1e524d'
    c.fillRect(0, 0, 2048, 464)
    c.fillStyle = '#243c41'
    c.fillRect(303, 0, 1442, 464)
    c.lineCap = 'round'
    c.lineWidth = 3
    const line = (color: string, ...points: number[]) => {
      c.strokeStyle = color
      c.beginPath()
      for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
      c.stroke()
    }
    const ring = (x: number, y: number, r: number, color: string) => {
      c.strokeStyle = color
      c.beginPath()
      c.arc(x, y, r, 0, Math.PI * 2)
      c.stroke()
    }
    for (let i = 0; i < 4800; i++) {
      c.fillStyle = i % 2 ? '#fff5cc06' : '#122b320c'
      c.fillRect(random() * 2048, random() * 464, random() * 112, 1 + random() * 12)
    }
    for (const x of [299, 1744]) {
      c.fillStyle = '#cdd1c6'
      c.fillRect(x, 0, 6, 464)
    }
    for (let i = 0; i < 5; i++) {
      c.save()
      c.translate([24, 159, 35, 1774, 1893][i], [97, 123, 248, 232, 315][i])
      c.rotate((random() - 0.5) * 0.12)
      c.fillStyle = '#0f2c32'
      c.fillRect(4, 6, 120, 137)
      c.fillStyle = ['#fff8ea', '#e1efed', '#fffaf4', '#ffffec', '#fcebc6'][i]
      c.fillRect(0, 0, 120, 137)
      c.fillStyle = '#5e7b84'
      c.fillRect(24, 16, 72, 6)
      for (let j = 0; j < 13; j++) c.fillRect(11, 33 + 7 * j, 69 + random() * 28, 1.4)
      c.fillStyle = '#eb6764'
      c.beginPath()
      c.arc(55, 5, 5, 0, Math.PI * 2)
      c.fill()
      c.restore()
    }
    const ivory = '#eee7c8',
      sky = '#97d8ef',
      gold = '#ffdb8f'
    for (let i = 0; i < 136; i++) {
      const x = 315 + random() * 1410,
        y = random() * 447
      const r = i % 6 ? 1.4 : 4
      line('#b0dfee8a', x - r, y, x + r, y)
      line('#eef3d18a', x, y - r, x, y + r)
    }
    // Telescope, constellation chart, chalk lettering and crescent.
    line(ivory, 357, 374, 475, 226, 459, 415)
    line(ivory, 475, 226, 550, 389)
    c.save()
    c.translate(463, 194)
    c.rotate(-0.96)
    c.strokeStyle = sky
    c.strokeRect(-56, -21, 171, 42)
    c.strokeRect(-85, -12, 29, 24)
    for (const x of [-49, -12, 6, 106]) line(ivory, x, -20, x, 20)
    c.restore()
    line(sky, 1486, 76, 1528, 126, 1584, 93, 1649, 103, 1682, 60, 1704, 130, 1649, 103)
    for (const [x, y] of [
      [1486, 76],
      [1528, 126],
      [1584, 93],
      [1649, 103],
      [1682, 60],
      [1704, 130],
    ])
      ring(x, y, 5, gold)
    ring(1596, 300, 76, sky)
    c.beginPath()
    c.ellipse(1594, 300, 133, 21, -0.25, 0, 2 * Math.PI)
    c.stroke()
    c.font = 'bold 76px "Kaiti SC",KaiTi,serif'
    c.textAlign = 'center'
    for (const [i, t] of [...'仰望星空'].entries()) {
      const x = 944 + 137 * (i % 2),
        y = 140 + 150 * Math.floor(i / 2)
      ring(x, y, 57, i % 2 ? sky : gold)
      c.fillStyle = i % 2 ? ivory : sky
      c.fillText(t, x, y + 25)
    }
    c.font = 'italic 32px Georgia'
    c.fillStyle = gold
    c.fillText('CLASS  14', 1012, 407)
    c.font = '26px "Kaiti SC",KaiTi,serif'
    for (const [x, title, lines] of [
      [
        710,
        '夏夜的星空',
        [
          '抬头看星星的时候',
          '风穿过走廊',
          '也吹开了书页',
          '窗外的凤凰花开了',
          '晚自习的铃声响起',
          '我们还坐在一起',
        ],
      ],
      [
        1314,
        '致明天的我们',
        [
          '从这里出发',
          '走过熟悉的长廊',
          '别忘了那年夏天',
          '那片星空下',
          '我们一起唱过的歌',
          '和并肩走过的路',
        ],
      ],
    ] as const) {
      c.fillStyle = gold
      c.fillText(title, x, 87)
      line('#a2d9e8', x - 103, 108, x + 103, 108)
      lines.forEach((s, i) => {
        c.fillStyle = ivory
        c.fillText(s, x, 155 + 43 * i)
      })
    }
    for (let i = 0; i < 25000; i++) {
      c.fillStyle = '#143b425e'
      c.fillRect(305 + 1437 * random(), random() * 464, random() * 3, random() * 3)
    }
  })
}
function motto() {
  return canvasMap(2048, 188, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, 188)
    sky.addColorStop(0, '#90c9f1')
    sky.addColorStop(0.76, '#f8fff6')
    sky.addColorStop(1, '#ddeea1')
    c.fillStyle = sky
    c.fillRect(0, 0, 2048, 188)
    const r = rng(14)
    for (let k = 0; k < 3; k++) {
      c.fillStyle = ['#82c584', '#68ad49', '#367856'][k]
      c.beginPath()
      c.moveTo(0, 188)
      for (let i = 0; i <= 205; i++)
        c.lineTo(
          i * 10,
          160 + k * 10 - 22 * Math.pow(Math.cos(i * 0.029), 14) + r() * 4 + Math.sin(i * 0.1 + k) * 6
        )
      c.lineTo(2048, 188)
      c.fill()
    }
    for (let i = 0; i < 32; i++) {
      c.fillStyle = i % 2 ? '#6eab49' : '#3b9460'
      c.beginPath()
      c.arc(r() * 162, 78 + r() * 62, 8 + r() * 25, 0, Math.PI * 2)
      c.fill()
    }
    c.font = 'bold 133px "Kaiti SC",KaiTi,serif'
    c.lineWidth = 11
    c.lineJoin = 'round'
    c.fillStyle = '#cc3837'
    c.strokeStyle = '#fffaf6'
    ;[...'仰望星空脚踏实地'].forEach((s, i) => {
      const x = 233 + 205 * i + (i > 3 ? 107 : 0)
      c.strokeText(s, x, 136)
      c.fillText(s, x, 136)
    })
  })
}
function flag() {
  return canvasMap(384, 256, (c) => {
    c.fillStyle = '#dd3023'
    c.fillRect(0, 0, 384, 256)
    c.fillStyle = '#ffdd49'
    for (const [x, y, r] of [
      [64, 64, 38.4],
      [128, 25.6, 12.8],
      [153.6, 51.2, 12.8],
      [153.6, 89.6, 12.8],
      [128, 115.2, 12.8],
    ]) {
      c.beginPath()
      for (let i = 0; i < 10; i++) {
        const a = (r > 14 ? -Math.PI / 2 : Math.atan2(64 - y, 64 - x)) + (Math.PI * i) / 5
        const d = r * (i % 2 ? 0.382 : 1)
        c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d)
      }
      c.fill()
    }
  })
}

// The teacher stands in front of the right-hand section. Keep the class
// title above the console, with the paper plane just above her silhouette.
function meetingBoard(c: CanvasRenderingContext2D, random: () => number) {
  const cream = '#fbf8df',
    yellow = '#ffdd82',
    blue = '#abe5f5',
    coral = '#ffb39b'
  c.lineCap = c.lineJoin = 'round'
  const chalk = (color: string, width: number, path: string) => {
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke(new Path2D(path))
  }
  const star = (x: number, y: number, r: number, color: string) => {
    c.save()
    c.translate(x, y)
    c.scale(r, r)
    chalk(color, 3 / r, 'M0 -1 Q.09 -.1 .72 0 Q.08 .1 0 1 Q-.08 .1 -.72 0 Q-.09 -.1 0 -1Z')
    c.restore()
  }
  // Radial chalk strokes, a rising sun and the two ridges behind school.
  c.strokeStyle = yellow
  c.lineWidth = 6
  c.beginPath()
  c.arc(360, 275, 88, Math.PI, 2 * Math.PI)
  c.stroke()
  for (let i = 0; i < 15; i++) {
    const a = Math.PI * (1 + i / 14),
      x = Math.cos(a),
      y = Math.sin(a),
      l = i % 2 ? 128 : 150
    chalk(i % 2 ? coral : yellow, 5, `M${360 + 108 * x} ${275 + 108 * y} l${x * (l - 108)} ${y * (l - 108)}`)
  }
  for (let j = 0; j < 21; j++) {
    const y = 202 + j * 3.8,
      dx = Math.sqrt(80 ** 2 - (y - 275) ** 2)
    chalk(yellow + '60', 2.5, `M${360 - dx} ${y} L${360 + dx} ${y - 4 + random() * 4}`)
  }
  chalk(
    blue,
    5,
    'M75 352Q160 324 237 281 Q253 272 276 276 Q348 290 425 331 M379 308Q447 244 507 249 Q554 251 636 314'
  )
  chalk(
    cream,
    4,
    'M207 361 Q366 323 415 328 Q501 333 599 355 M77 233q22 -25 44 -5q11 -45 59 -27 M492 175q43 -33 75 9q32 -10 52 16'
  )
  chalk(blue, 3, 'M145 379q97 -19 183 -20 M240 397q169 -29 302 -12')
  c.textAlign = 'center'
  c.fillStyle = blue
  c.font = 'bold 49px "Kaiti SC", KaiTi, serif'
  c.fillText('高二（14）班', 1043, 101)
  chalk(coral, 4, 'M792 82l68 -4 M1216 80l77 3')
  c.font = 'bold 132px "Kaiti SC", KaiTi, serif'
  for (const [i, glyph] of [...'主题班会'].entries()) {
    c.save()
    c.translate(834 + i * 141, 205 + 6 * Math.sin(i * 2))
    c.rotate(i % 2 ? 0.036 : -0.037)
    c.fillStyle = i < 2 ? cream : yellow
    c.fillText(glyph, 0, 34)
    c.restore()
  }
  chalk(coral, 6, 'M761 285 Q1003 265 1322 281')
  chalk(yellow, 3, 'M817 302 Q1090 290 1266 302')
  c.setLineDash([14, 15])
  chalk(blue, 4, 'M1110 359 C1481 379 1657 168 1536 154 C1427 142 1496 336 1753 160')
  c.setLineDash([])
  chalk(cream, 5, 'M1710 116L1927 58L1835 193L1796 154L1758 183L1759 146Z')
  chalk(blue, 4, 'M1759 146L1927 58L1796 154 M1758 183L1782 142')
  for (const [x, y, r] of [
    [92, 99, 17],
    [609, 95, 24],
    [567, 129, 9],
    [1332, 91, 15],
    [1410, 192, 23],
    [1584, 62, 13],
    [1883, 274, 19],
    [1930, 243, 8],
  ]) {
    star(x, y, r, r > 14 ? yellow : cream)
  }
  // Small flecks break up the crisp ink at close range.
  c.fillStyle = '#20554f70'
  for (let i = 0; i < 20000; i++) c.fillRect(random() * 2048, random() * 464, random() * 3, random() * 3)
}

export function decorate(scene: T.Group, meal: boolean, meeting = false) {
  function poster(map: T.Texture, w: number, h: number, x: number, y: number, z: number, angle = 0) {
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }))
    mesh.rotation.y = angle
    mesh.position.set(x, y, z)
    scene.add(mesh)
  }
  const rear = -room.length / 2
  poster(chalkboard(), 6.826, 1.548, 0, 1.69, rear + 0.093)
  poster(motto(), 6.94, 0.635, 0, 2.862, rear + 0.016)
  poster(flag(), 0.77, 0.514, 0, 3.325, -rear - 0.082, Math.PI)
  const board = canvasMap(2048, 464, (c) => {
    const rand = rng(3448)
    c.fillStyle = '#25584e'
    c.fillRect(0, 0, 2048, 464)
    for (let i = 0; i < 3200; i++) {
      c.fillStyle = '#d7ede509'
      c.fillRect(rand() * 2048, rand() * 464, rand() * 176, rand() * 8)
    }
    if (meeting) return meetingBoard(c, rand)
    c.fillStyle = '#e7eee5'
    c.font = '36px "Kaiti SC",KaiTi,serif'
    c.fillText('高二（14）班', 62, 73)
    c.fillStyle = '#ffeaad'
    c.font = 'bold 90px "Kaiti SC",KaiTi,serif'
    c.textAlign = 'center'
    c.fillText(meal ? '十四班 · 班级聚餐' : '♫   一 起 唱   ♫', 1024, 211)
    c.lineWidth = 2.5
    c.strokeStyle = '#f5eac3'
    for (let i = 0; i < 5; i++) {
      c.beginPath()
      c.moveTo(566, 290 + i * 14)
      c.bezierCurveTo(844, 226 + i * 14, 1071, 379 + i * 14, 1482, 270 + i * 14)
      c.stroke()
    }
    c.font = '54px Georgia,serif'
    c.fillStyle = '#a2e3ed'
    for (let i = 0; i < 14; i++)
      c.fillText(i % 3 ? '♪' : '♫', 602 + 65 * i, 324 + 20 * Math.sin(i * 0.6 + 2) + rand() * 28)
  })
  poster(board, 6.826, 1.548, 0, 1.69, -rear - 0.093, Math.PI)
  const strip = canvasMap(128, 448, (c) => {
    c.fillStyle = '#fff4d3'
    c.fillRect(0, 0, 128, 448)
    c.strokeStyle = '#c0906f'
    c.lineWidth = 5
    c.strokeRect(6, 6, 116, 436)
    c.font = 'bold 54px "Kaiti SC",KaiTi,serif'
    c.textAlign = 'center'
    c.fillStyle = '#9b4643'
    ;[...'博爱求真'].forEach((s, i) => c.fillText(s, 64, 94 + i * 90))
  })
  for (const s of [-1, 1])
    poster(strip, 0.254, 0.772, s * (room.width / 2 - 0.239), 2.24, 0, (-s * Math.PI) / 2)
}
