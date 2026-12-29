import * as T from 'three'

// Bake in Three.js space. Positions, UVs and normals remain distinct on
// adjoining panels. Drop all vertices outside the selected index set.
type Rect = [x: number, y: number, w: number, h: number]
const fabrics: Record<string, Rect> = {
  Denim_Indigo: [8, 8, 225, 488],
  Denim_Graphite: [8, 8, 225, 488],
  Notes_Cover: [247, 8, 334, 474],
  Varsity_stitch: [596, 8, 416, 317],
  Tiered_pleats: [596, 336, 416, 143],
  Cotton_print: [8, 512, 1008, 504],
}

function atlas(id: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const bitmap = document.createElement('canvas')
  bitmap.width = w
  bitmap.height = h
  const ctx = bitmap.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  draw(ctx)
  const texture = new T.CanvasTexture(bitmap)
  texture.name = 'T01_' + id
  texture.anisotropy = 4
  texture.colorSpace = T.SRGBColorSpace
  return texture
}

export function paints(sources: T.Group[]) {
  const seen = new Set<string>()
  const cloth = atlas('Fabrics', 1024, 1024, (ctx) => {
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, 1024, 1024)
    for (const model of sources)
      model.traverse((m) => {
        const rect = fabrics[m.name]
        if (!(m instanceof T.Mesh) || !rect || seen.has(m.name)) return
        seen.add(m.name)
        const [x, y, w, h] = rect
        if (m.name === 'Varsity_stitch') ctx.clearRect(x - 4, y - 4, w + 8, h + 8)
        ctx.drawImage(m.material.map!.image, x, y, w, h)
      })
  })
  const image = (name: string) =>
    (sources[0].getObjectByName(name) as T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>).material.map!.image
  const skin = atlas('Portrait', 1024, 1024, (g) => g.drawImage(image('Face'), 0, 0, 1024, 1024))
  const eyes = atlas('Eyes', 768, 256, (g) => {
    g.drawImage(image('Eye_-1'), 0, 0, 384, 256)
    g.drawImage(image('Eye_1'), 384, 0, 384, 256)
  })
  const hair = atlas('Curls', 256, 256, (g) => {
    g.drawImage(image('Shoulder_curls'), 0, 0, 256, 256)
    g.fillStyle = 'white'
    g.fillRect(0, 0, 8, 8)
  })
  function ink(name: string, map: T.Texture | null = null) {
    return new T.MeshBasicMaterial({ vertexColors: true, map, side: T.DoubleSide, name })
  }
  const eye = ink('Smiling eyes', eyes)
  eye.transparent = true
  eye.depthWrite = false
  eye.alphaTest = 0.06
  eye.forceSinglePass = true
  const apparel = new T.MeshStandardMaterial({
    vertexColors: true,
    map: cloth,
    side: T.DoubleSide,
    roughness: 1,
    alphaTest: 0.39,
    name: 'T01_Cloth',
  })
  return {
    face: ink('T01_Skin', skin),
    eye,
    hair: ink('Midnight plum', hair),
    detail: ink('T01_Ink'),
    apparel,
  }
}

export class Batch {
  private xyz: number[] = []
  private n: number[] = []
  private colors: number[] = []
  private tex: number[] = []
  private indices: number[] = []
  add(
    name: string,
    g: T.BufferGeometry,
    ids: ArrayLike<number> = g.index!.array,
    transform?: T.Matrix4,
    level = 0
  ) {
    const { position, uv, color, normal } = g.attributes
    const remap = new Int32Array(position.count).fill(-1)
    const v = new T.Vector3()
    const basis = transform ? new T.Matrix3().getNormalMatrix(transform) : undefined
    const tile = fabrics[name]
    for (let i = 0; i < ids.length; i++) {
      const k = ids[i]
      if (remap[k] === -1) {
        remap[k] = this.xyz.length / 3
        v.fromBufferAttribute(position, k)
        if (level && name === 'Denim_Indigo' && v.y < 0.15) v.y -= (0.037 * (0.15 - v.y)) / 0.042
        if (transform) v.applyMatrix4(transform)
        this.xyz.push(v.x, v.y, v.z)
        v.fromBufferAttribute(normal, k)
        if (basis) v.applyNormalMatrix(basis)
        this.n.push(v.x, v.y, v.z)
        this.colors.push(color.getX(k), color.getY(k), color.getZ(k))
        let u = uv?.getX(k) ?? 0,
          t = uv?.getY(k) ?? 0
        if (name.startsWith('Eye_')) u = (u + (name === 'Eye_1' ? 1 : 0)) * 0.5
        else if (name === 'Flyaways') {
          u = 4 / 256
          t = 1 - 4 / 256
        } else if (tile) {
          const [x, y, w, h] = tile
          u = (x + 0.5 + u * (w - 1)) / 1024
          t = 1 - (y + 0.5 + (1 - t) * (h - 1)) / 1024
        } else if (name !== 'Face' && name !== 'Shoulder_curls') {
          // White, unprinted swatch between the book and the sweatshirt.
          u = 0.4
          t = 1 - 496 / 1024
        }
        this.tex.push(u, t)
      }
      this.indices.push(remap[k])
    }
  }
  finish(name: string, material: T.Material) {
    const g = new T.BufferGeometry()
    const word = (v: number) => Math.round(T.MathUtils.clamp(v, 0, 1) * 65535)
    g.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3))
    g.setAttribute('color', new T.Uint16BufferAttribute(this.colors.map(word), 3, true))
    if ((material as T.MeshBasicMaterial).map)
      g.setAttribute('uv', new T.Uint16BufferAttribute(this.tex.map(word), 2, true))
    g.setIndex(this.indices)
    const m = new T.Mesh(g, material)
    m.name = g.name = name
    return m
  }
}
