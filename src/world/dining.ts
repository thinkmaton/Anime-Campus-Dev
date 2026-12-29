import * as T from 'three'
import { canvasMap, rng } from '../engine/assets'
import { Batch } from './outdoorsGeometry'

const floorY = 0.48
const rows = [-1.49, 1.59, 4.66, 7.73]
const foods = [
  '蒸排骨',
  '油麦菜',
  '番茄炒蛋',
  '鱼香茄子',
  '红烧肉',
  '菜心',
  '黑椒鸡柳',
  '冬瓜汤',
  '青瓜炒鸡片',
  '香菇豆腐',
  '酸菜炒鸡',
  '芙蓉肉饼',
  '咖喱鸡',
  '土豆丝',
  '豆豉蒸鱼',
  '炒河粉',
  '鲜虾云吞',
  '牛肉面',
  '香菇滑鸡',
  '凉瓜炒蛋',
]

function facade() {
  return canvasMap(1536, 128, (c) => {
    c.fillStyle = '#fffced'
    c.textBaseline = 'middle'
    c.textAlign = 'center'
    c.font = 'bold 95px "Kaiti SC", STKaiti, serif'
    c.shadowColor = '#433733'
    c.shadowOffsetX = 3
    c.shadowOffsetY = 5
    Array.from('第一餐厅').forEach((ch, i) => c.fillText(ch, 128 + i * 426, 62))
  })
}

/** Counter atlas covers the LED line, window numbers, yellow smileys and the serving slots. */
function menu(section: number) {
  return canvasMap(1536, 448, (c) => {
    const start = section * 5
    c.fillStyle = '#1e3037'
    c.fillRect(0, 0, 1536, 127)
    c.fillStyle = '#ffd464'
    c.textBaseline = 'middle'
    c.textAlign = 'left'
    for (let j = 0; j < 5; j++) {
      const n = j + start,
        x = (j + 0.5) * 307.2
      c.font = 'bold 36px "PingFang SC",sans-serif'
      c.fillStyle = '#ff8483'
      c.shadowColor = '#fc6d52'
      c.shadowBlur = 5
      c.fillText(foods[n], x - 122, 34, 155)
      c.font = '29px "PingFang SC",sans-serif'
      c.fillText(foods[(n + 9) % foods.length], x - 122, 90, 155)
      c.font = 'bold 32px monospace'
      c.fillText((3 + ((n * 3) % 12) * 0.5).toFixed(2), x + 53, 34)
      c.fillText((2 + ((n * 7) % 9) * 0.5).toFixed(2), x + 53, 90)
      c.shadowBlur = 0
      // Light through the opposite windows, shelf trims and thin glass reflections.
      const reflection = c.createLinearGradient(x, 145, x, 320)
      reflection.addColorStop(0, '#96bbb9')
      reflection.addColorStop(0.54, '#c1d8c0')
      reflection.addColorStop(0.75, '#a3be99')
      reflection.addColorStop(1, '#799796')
      c.fillStyle = reflection
      c.fillRect(x - 142, 148, 284, 173)
      c.fillStyle = '#e4ecdfa8'
      for (let k = -1; k <= 1; k++) c.fillRect(x + k * 72 - 2, 148, 4, 173)
      c.fillRect(x - 142, 192, 284, 4)
      c.fillStyle = '#cce0c4'
      c.fillRect(x - 141, 285, 283, 6)
      c.fillStyle = '#6e8d88'
      c.fillRect(x - 75, 303, 134, 18)
      c.fillRect(x + 92, 288, 35, 33)
      c.fillStyle = '#f6feeb5e'
      c.beginPath()
      c.moveTo(x + 20, 148)
      c.lineTo(x + 58, 148)
      c.lineTo(x - 37, 321)
      c.lineTo(x - 75, 321)
      c.fill()
      c.fillStyle = '#fff5da'
      c.strokeStyle = '#ae5045'
      c.lineWidth = 4
      c.beginPath()
      c.arc(x, 277, 35, 0, Math.PI * 2)
      c.fill()
      c.stroke()
      c.fillStyle = '#893a32'
      c.textAlign = 'center'
      c.font = 'bold 34px Georgia,serif'
      c.fillText(String(41 + n), x, 277)
      if (n % 2 === 0) {
        c.fillStyle = '#ffe173'
        c.strokeStyle = '#72513d'
        c.beginPath()
        c.arc(x, 195, 34, 0, Math.PI * 2)
        c.fill()
        c.stroke()
        c.beginPath()
        c.arc(x, 194, 19, 0.25, Math.PI - 0.25)
        c.stroke()
        for (const side of [-1, 1]) {
          c.beginPath()
          c.arc(x + side * 12, 189, 5, Math.PI, Math.PI * 2)
          c.stroke()
        }
      }
      c.textAlign = 'left'
    }
    c.fillStyle = '#152a3d65'
    for (let i = 0; i < 1536; i += 5) c.fillRect(i, 0, 0.74, 127)
    for (let i = 0; i < 127; i += 5) c.fillRect(0, i, 1536, 0.65)
  })
}

function patternedTiles() {
  const map = canvasMap(256, 256, (c) => {
    c.fillStyle = '#ede9d6'
    c.fillRect(0, 0, 256, 256)
    c.lineWidth = 3
    c.strokeStyle = '#bcbeb2'
    c.strokeRect(0, 0, 256, 256)
    c.translate(128, 128)
    for (let k = 0; k < 12; k++) {
      c.rotate(Math.PI / 6)
      c.fillStyle = k % 3 ? '#7ea8a4' : '#c5b67e'
      c.beginPath()
      c.moveTo(0, -15)
      c.quadraticCurveTo(33, -67, 0, -110)
      c.quadraticCurveTo(-33, -67, 0, -15)
      c.fill()
    }
    c.fillStyle = '#678883'
    c.beginPath()
    c.arc(0, 0, 13, 0, Math.PI * 2)
    c.fill()
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(120, 2)
  return map
}

function notices() {
  return canvasMap(512, 512, (c) => {
    c.fillStyle = '#f9f3dd'
    c.fillRect(0, 0, 512, 512)
    c.fillStyle = '#549f8c'
    c.fillRect(0, 0, 512, 142)
    c.textAlign = 'center'
    c.fillStyle = '#fff9e5'
    c.font = 'bold 59px "PingFang SC",sans-serif'
    c.fillText('光 盘 行 动', 256, 94)
    c.fillStyle = '#b3d5bf'
    c.beginPath()
    c.arc(255, 294, 134, 0, Math.PI * 2)
    c.fill()
    c.strokeStyle = '#448772'
    c.lineWidth = 4
    c.stroke()
    c.fillStyle = '#fff'
    c.beginPath()
    c.arc(255, 294, 100, 0, Math.PI * 2)
    c.fill()
    c.strokeStyle = '#cb7646'
    c.lineWidth = 12
    c.beginPath()
    c.arc(255, 288, 65, 0.38, Math.PI - 0.38)
    c.stroke()
    c.fillStyle = '#497a72'
    c.font = 'bold 34px sans-serif'
    c.fillText('珍惜粮食  ·  按需取餐', 256, 478)
  })
}

/** Floor surface, solar lattice and contact shading are baked once at load time. */
function lightmap(w: number, d: number, bay: number) {
  return canvasMap(1536, 768, (c) => {
    const random = rng(1922)
    c.translate(768, 384)
    c.scale(1536 / w, 768 / d)
    c.fillStyle = '#d3c8b3'
    c.fillRect(-w / 2, -d / 2, w, d)
    for (let x = -w / 2; x < w / 2; x += 0.85)
      for (let z = -d / 2; z < d / 2; z += 0.85) {
        c.fillStyle = random() > 0.5 ? '#e6decd' : '#ebe2d1'
        c.fillRect(x, z, 0.835, 0.835)
      }
    c.save()
    c.transform(1, 0, -0.42, 1, 3, 0)
    for (let i = -5; i <= 5; i++)
      for (let j = 0; j < 4; j++) {
        c.fillStyle = '#fffbd480'
        c.fillRect(i * bay - 1.83 + 0.94 * j, 4.7, 0.864, 3.23)
        c.fillStyle = '#fff2bf6a'
        c.fillRect(i * bay - 1.83 + 0.94 * j, 8.13, 0.864, 1.13)
      }
    c.restore()
    const edge = c.createLinearGradient(0, -d / 2, 0, -d / 2 + 8)
    edge.addColorStop(0, '#2a415bb7')
    edge.addColorStop(1, '#43516a00')
    c.fillStyle = edge
    c.fillRect(-w / 2, -d / 2, w, d)
    c.shadowBlur = 10
    c.shadowColor = '#354b6575'
    c.fillStyle = '#353b572a'
    for (const s of [-1, 1])
      for (let k = 0; k < 5; k++)
        rows.forEach((z, j) => {
          if (j === 2 && [0, 1, 3].includes(k)) return
          const x = s * bay * (0.63 + k)
          c.fillRect(x - 1.29, z - 0.94, 2.68, 1.8)
          c.fillRect(x - 1.08, z - 0.47, 2.21, 0.89)
        })
  })
}

function meals(bay: number, counter: number, span: number) {
  const batch = new Batch()
  const bowl = new T.CylinderGeometry(0.086, 0.062, 0.057, 12)
  const scoop = new T.SphereGeometry(1, 7, 4)
  const random = rng(547)
  for (const side of [-1, 1])
    for (let k = 0; k < 5; k++)
      rows.forEach((at, j) => {
        if ((j === 2 && [0, 1, 3].includes(k)) || (k > 0 && random() < 0.43)) return
        const x = side * bay * (k + 0.63) + 0.84 * (k === 0 ? -side : j % 2 ? -1 : 1)
        const z = at + 0.182
        const y = floorY + 0.801
        batch.box(0xb4c4c4, [x, y, z], [0.42, 0.019, 0.298])
        batch.box(0xe3eee9, [x, y + 0.016, z], [0.397, 0.013, 0.274])
        batch.box(0x91a8a5, [x - 0.038, y + 0.026, z + 0.02], [0.1, 0.006, 0.238])
        batch.box(0xadc8c0, [x - 0.05, y + 0.028, z - 0.014], [0.315, 0.012, 0.012])
        batch.box(0xadc8c0, [x + 0.037, y + 0.028, z], [0.014, 0.012, 0.26])
        batch.box(0xadc8c0, [x + 0.14, y + 0.028, z], [0.013, 0.012, 0.26])
        batch.add(scoop, 0xfff5df, [x - 0.063, y + 0.034, z + 0.047], [0.096, 0.049, 0.068])
        batch.add(scoop, 0xe1a04b, [x + 0.092, y + 0.04, z - 0.047], [0.067, 0.041, 0.043])
        batch.add(scoop, 0xf3ac36, [x + 0.072, y + 0.063, z - 0.05], [0.031, 0.013, 0.029])
        batch.add(scoop, 0x7cb95b, [x + 0.082, y + 0.043, z + 0.077], [0.039, 0.023, 0.022])
        batch.add(scoop, 0xc57136, [x + 0.112, y + 0.044, z + 0.049], [0.024, 0.032, 0.013])
        for (let i = 0; i < 4; i++)
          batch.add(
            scoop,
            i % 2 ? 0xa7bd56 : 0x6d993e,
            [x - 0.116 + i * 0.041, y + 0.037, z - 0.08],
            [0.029, 0.035, 0.03]
          )
        batch.box(0x68737a, [x + 0.165, y + 0.029, z], [0.013, 0.011, 0.212])
        batch.add(bowl, 0xfff1d5, [x - 0.314, y + 0.025, z], [1, 1, 1])
        batch.add(scoop, 0xdc8f42, [x - 0.314, y + 0.052, z], [0.076, 0.008, 0.076])
      })
  // Only the central serving line gets individual scoops and ladles.
  const mound = new T.SphereGeometry(1, 5, 3)
  const colors = [0xe09c4d, 0x8fb54f, 0xffce69, 0xe08752]
  const pitch = span / 20
  for (let i = -5; i < 5; i++) {
    const cx = pitch * (i + 0.5)
    for (let k = 0; k < 4; k++) {
      const x = cx + pitch * (k - 1.5) * 0.188
      for (let j = 0; j < 4; j++) {
        batch.add(
          mound,
          colors[(k + (j % 2 === 1 ? 0 : 1)) % 4],
          [x + (j - 1.5) * 0.068, 1.54 + random() * 0.032, counter + 0.184 + random() * 0.063],
          [0.056, 0.029 + random() * 0.067, 0.052]
        )
      }
      if (k % 2 === 0) {
        batch.beam(0xf4efd5, [x + 0.02, 1.567, counter + 0.22], [x + 0.179, 1.809, counter + 0.106], 0.021, 5)
        batch.add(mound, 0xc9cebb, [x + 0.02, 1.576, counter + 0.22], [0.052, 0.019, 0.042])
      }
    }
  }
  return new T.Mesh(batch.finish(), new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x170f05 }))
}

function underLights(bay: number) {
  // One unlit layer on the underside of the strip lamps, without per-lamp light calls.
  const strips = new Batch()
  for (let i = -4; i < 5; i += 2)
    for (let j = 0; j < 4; j++) {
      const x = i * bay,
        z = -3.85 + 3.68 * j
      strips.quad(
        0xfff8da,
        [x - 0.808, 3.69, z - 0.112],
        [x + 0.808, 3.69, z - 0.112],
        [x + 0.808, 3.69, z + 0.112],
        [x - 0.808, 3.69, z + 0.112]
      )
    }
  return new T.Mesh(strips.finish(), new T.MeshBasicMaterial({ vertexColors: true }))
}

export function dining(width: number, length: number, bays: number) {
  const group = new T.Group()
  const bay = length / bays,
    f = width / 2,
    counter = -f + 5.1
  const plane = (w: number, h: number, x: number, y: number, z: number, map: T.Texture) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, alphaTest: 0.35 }))
    m.position.set(x, y, z)
    group.add(m)
    return m
  }
  plane(18, 1.25, 0, 4.774, f + 0.057, facade())
  const span = length * 0.88
  for (let i = 0; i < 4; i++) plane(span / 4, 2.52, ((i - 1.5) * span) / 4, 2.664, counter + 0.167, menu(i))
  plane(span, 0.782, 0, 0.974, counter + 0.588, patternedTiles())
  const poster = notices()
  for (const side of [-1, 1]) plane(2.09, 2.09, side * (span / 2 + 1.48), 2.18, counter + 0.299, poster)
  const floor = plane(length - 0.48, width - 0.3, 0, floorY + 0.009, 0, lightmap(length, width, bay))
  floor.rotation.x = -Math.PI / 2
  group.add(meals(bay, counter, span), underLights(bay))
  return group
}
