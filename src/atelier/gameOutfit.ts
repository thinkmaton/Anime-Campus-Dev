import * as T from 'three'
import { outfit } from './outfit'
import { print } from './outfitMesh'
import { journalCover } from './outfitJournal'
import { crest } from '../memories/crest'

/** One sheet for book cover, embroidery and cloth details. Paint the
 * thin edging directly into the same UV space as the lapels and cuffs. */
function tailoring() {
  const atlas = document.createElement('canvas')
  atlas.width = atlas.height = 512
  const g = atlas.getContext('2d')!
  g.fillStyle = '#fff'
  g.fillRect(0, 0, 512, 512)
  g.drawImage(journalCover(0.5), ...print.cover)
  g.clearRect(313, 0, 199, 203)
  g.drawImage(crest(), ...print.crest)
  paintPolo(g)
  return atlas
}
export function paintPolo(g: CanvasRenderingContext2D) {
  const tile = (key: keyof typeof print, draw: (w: number, h: number) => void) => {
    const [x, y, w, h] = print[key]
    g.save()
    g.translate(x, y)
    draw(w, h)
    g.restore()
  }
  tile('cuff', (w, h) => {
    g.fillStyle = '#93dfef'
    g.fillRect(-4, -3, w + 8, h + 6)
    for (const [t, colour] of [
      [0.669, '#efffff'],
      [0.624, '#e4fdff'],
      [0.532, '#659bbc'],
    ] as const) {
      g.fillStyle = colour
      g.fillRect(-4, (1 - t) * h, w + 8, 1.48)
    }
  })
  tile('body', (w, h) => {
    // The double hem and small diagonal folds are finer than the game
    // silhouette. Keep those details in the fabric instead of extra rings.
    g.fillStyle = '#cee5ef'
    g.fillRect(-2, h - 6, w + 4, 1.35)
    g.fillStyle = '#e4f3ff'
    g.fillRect(-2, h - 4, w + 4, 0.98)
    function fold(x: number, y: number, length: number, dy: number) {
      const grad = g.createLinearGradient(x, 0, x + length, 0)
      grad.addColorStop(0, '#759abc00')
      grad.addColorStop(0.44, '#739bbe21')
      grad.addColorStop(1, '#739bbe00')
      g.strokeStyle = grad
      for (const n of [4, 2.5, 1]) {
        g.lineWidth = n
        g.beginPath()
        g.moveTo(x, y)
        g.quadraticCurveTo(x + length * 0.47, y + dy * 0.77, x + length, y + dy)
        g.stroke()
      }
    }
    fold(82, 84, 46, -18)
    fold(105, 82, 58, -10)
    fold(209, 83, -43, -17)
    fold(209, 76, -28, -12)
    fold(118, 74, 22, -8)
    fold(242, 82, 38, -8)
    fold(61, 83, -33, -12)
    fold(8, 61, 60, 19)
  })
  tile('neck', (w, h) => {
    g.fillStyle = '#5f9dc5'
    g.fillRect(-4, -4, w + 8, h + 8)
    g.fillStyle = 'white'
    g.fillRect(-4, 0.1 * h, w + 8, 0.23 * h)
    g.fillStyle = '#233960'
    g.fillRect(-4, 0.33 * h, w + 8, 0.67 * h + 4)
  })
  tile('lapel', (w, h) => {
    const fill = g.createLinearGradient(0, h, w, 0)
    fill.addColorStop(0, '#b8f1f9')
    fill.addColorStop(1, '#79c1de')
    g.fillStyle = fill
    g.fillRect(-5, -5, w + 10, h + 10)
    g.strokeStyle = '#233960'
    g.lineWidth = 9
    g.strokeRect(0, -8, w, h + 8)
    g.strokeStyle = '#f3ffff'
    g.lineWidth = 1.45
    g.strokeRect(8, -10, w - 16, h + 1)
  })
  tile('facing', (w, h) => {
    g.fillStyle = '#8bd0e6'
    g.fillRect(-3, -3, w + 6, h + 6)
    g.fillStyle = '#6fa9cd'
    g.fillRect(-3, -1, 6, h + 2)
    for (const y of [34, 102, 170]) {
      const dot = (x: number, y: number, r: number, c: string) => {
        g.fillStyle = c
        g.beginPath()
        g.arc(x, y, r, 0, Math.PI * 2)
        g.fill()
      }
      dot(w / 2, y + 2, 13, '#4f849d')
      dot(w / 2, y - 1, 12, '#f6ffff')
      for (const d of [-1, 1]) dot(w / 2 + 4 * d, y, 2, '#5989a5')
    }
  })
}

/** Static pose: all pieces share the same root transform and shader.
 * Keep the component normals and concatenate only their reduced buffers. */
export function gameOutfit(root: T.Group) {
  const batch = new T.Group()
  outfit(batch, true)
  const parts = batch.children as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>[]
  const geometry = new T.BufferGeometry()
  const vertices = parts.reduce((sum, p) => sum + p.geometry.attributes.position.count, 0)
  for (const [key, width] of [
    ['position', 3],
    ['normal', 3],
    ['color', 3],
    ['uv', 2],
  ] as const) {
    const values = new Float32Array(vertices * width)
    let index = 0
    for (const p of parts) {
      const src = p.geometry.getAttribute(key).array
      values.set(src, index)
      index += src.length
    }
    geometry.setAttribute(key, new T.BufferAttribute(values, width))
  }
  const elements: number[] = []
  let offset = 0
  for (const p of parts) {
    for (const k of p.geometry.index!.array) elements.push(k + offset)
    offset += p.geometry.attributes.position.count
  }
  geometry.setIndex(elements)
  const map = new T.CanvasTexture(tailoring())
  map.name = 'Uniform_and_journal'
  map.anisotropy = 4
  map.colorSpace = T.SRGBColorSpace
  const material = new T.MeshStandardMaterial({
    map,
    alphaTest: 0.47,
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 1,
  })
  material.name = 'Polo_Atlas'
  const top = new T.Mesh(geometry, material)
  top.name = 'Polo_and_Journal'
  geometry.name = top.name
  root.add(top)
  for (const part of parts) {
    part.geometry.dispose()
    part.material.dispose()
  }
}
