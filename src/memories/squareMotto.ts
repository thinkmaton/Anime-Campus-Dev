import * as T from 'three'
import { rng } from '../engine/assets'
import { Batch, paint } from '../world/outdoorsGeometry'
import { mottoWall } from './squarePlan'

const cap = 0.14
const centers = [-5.82, 0, 5.82]

// Bake the bevel, bronze edges and cast shadows at a common resolution.
// All lettering shares one opaque texture, including on the mobile LOD.
function inscription(low: boolean) {
  const scale = low ? 0.5 : 1
  return paint(2048 * scale, 630 * scale, (c) => {
    c.scale(scale, scale)
    const wall = c.createLinearGradient(0, 0, 0, 630)
    wall.addColorStop(0, '#6d2924')
    wall.addColorStop(0.03, '#a94834')
    wall.addColorStop(0.35, '#a43c2b')
    wall.addColorStop(0.81, '#963426')
    wall.addColorStop(1, '#632720')
    c.fillStyle = wall
    c.fillRect(0, 0, 2048, 630)
    const random = rng(1912)
    for (let i = 0; i < 12000; i++) {
      c.fillStyle = i % 2 ? '#ffe3aa0c' : '#58202418'
      c.fillRect(random() * 2048, random() * 630, 1 + random() * 3, 1 + random() * 2)
    }

    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.lineJoin = 'round'
    function gold(text: string, center: number, y: number, size: number, spacing: number) {
      c.font = `bold ${size}px "Kaiti SC",KaiTi,"Songti SC",serif`
      const face = c.createLinearGradient(0, y - size / 2, 0, y + size / 2)
      face.addColorStop(0, '#fffbd5')
      face.addColorStop(0.4, '#ffda73')
      face.addColorStop(0.58, '#f0ad35')
      face.addColorStop(0.88, '#ffe98a')
      face.addColorStop(1, '#d9912e')
      c.lineWidth = size * 0.028
      for (const [i, glyph] of [...text].entries()) {
        const x = center + spacing * (i - (text.length - 1) / 2)
        c.save()
        c.shadowOffsetX = size * 0.04 * scale
        c.shadowOffsetY = size * 0.065 * scale
        c.shadowBlur = size * 0.04 * scale
        c.shadowColor = '#41180cd9'
        c.strokeStyle = '#8a471c'
        c.strokeText(glyph, x + size * 0.018, y + size * 0.034)
        c.restore()
        c.strokeStyle = '#fff1ad'
        c.strokeText(glyph, x, y - size * 0.009)
        c.fillStyle = face
        c.fillText(glyph, x, y)
      }
    }
    gold('学校价值观', 1024, 67, 48, 65)
    gold('天下为公', 563, 196, 146, 207)
    gold('敢为人先', 1485, 196, 146, 207)
    for (const [i, s] of ['校风', '教风', '学风'].entries()) {
      const x = 1024 + (centers[i] * 2048) / mottoWall.width
      gold(s, x, 467, 77, 113)
    }
  })
}

export function schoolValues(scene: T.Group, low: boolean) {
  const { x, z, width, height, depth } = mottoWall
  const group = new T.Group()
  group.name = 'SchoolValues'
  group.position.set(x, 0, z)
  group.rotation.y = Math.PI / 2
  const body = height - cap
  const b = new Batch()
  b.box(0xa13b2b, [0, body / 2, 0], [width, body, depth])
  b.box(0xd9d7ce, [0, body + cap / 2, 0], [width + 0.24, cap, depth + 0.23])
  const face = new T.Mesh(
    new T.PlaneGeometry(width, body),
    new T.MeshBasicMaterial({ map: inscription(low) })
  )
  face.position.set(0, body / 2, depth / 2 + 0.012)
  group.add(face)

  // Three separate metal louvres. Inclined blades leave the dark recess visible.
  const pitch = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), 0.49)
  const front = depth / 2
  for (const u of centers) {
    b.box(0x79382d, [u, 2.61, front + 0.016], [5.22, 0.99, 0.02])
    b.box(0xe1dcc1, [u, 2.67, front + 0.047], [5.19, 0.94, 0.066])
    b.box(0x444143, [u, 2.67, front + 0.084], [5.04, 0.79, 0.016])
    for (let j = -3; j <= 3; j++)
      b.box(0xbfbfb1, [u, 2.67 + j * 0.11, front + 0.13], [5.02, 0.063, 0.079], pitch)
  }
  group.add(new T.Mesh(b.finish(), new T.MeshLambertMaterial({ vertexColors: true })))
  scene.add(group)
}
