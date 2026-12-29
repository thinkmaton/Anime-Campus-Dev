// Offline only. Meshoptimizer, source topology, and atlas rasterization
// are deliberately absent from the GLB playback path.
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { MeshoptSimplifier } from 'meshoptimizer'
import { tailor, looks } from './model'
import { hairLevel } from './lodHair'
import { faceLevel } from './lodFace'
import { glassesLevel } from './lodGlasses'
import { clothLevel } from './lodCloth'
import { paints, Batch } from './lodBatch'

const mesh = (s: T.Group, n: string) => s.getObjectByName(n) as T.Mesh
function add(parent: T.Group, m: T.Mesh, tag: string) {
  m.userData.role = tag
  m.name = tag
  parent.add(m)
  return m
}

function portrait(source: T.Group, level: number, inks: ReturnType<typeof paints>) {
  const out = new T.Group()
  const skin = new Batch(),
    eye = new Batch(),
    detail = new Batch()
  for (const name of ['Face', 'Eye_-1', 'Eye_1', 'Ear_and_brow', 'Studs']) {
    const g = faceLevel(name, mesh(source, name).geometry, level)
    if (g) (name === 'Face' ? skin : name.startsWith('Eye_') ? eye : detail).add(name, g)
  }
  const lenses = new T.Group()
  glassesLevel(lenses, level)
  for (const piece of [...lenses.children] as T.Mesh[]) {
    if (piece.name === 'T01_Glass') {
      piece.geometry.deleteAttribute('uv')
      add(out, piece, 'Lens')
    } else detail.add(piece.name, piece.geometry)
  }
  add(out, skin.finish('Face', inks.face), 'Face')
  add(out, eye.finish('Eyes', inks.eye), 'Eyes')
  add(out, detail.finish('Frame', inks.detail), 'Frame')
  out.name = 'Head'
  return out
}

function curls(model: T.Group, level: number, mat: T.Material) {
  const batch = new Batch()
  for (const name of ['Shoulder_curls', 'Flyaways']) {
    const m = mesh(model, name)
    const g = hairLevel(name, m.geometry, level)
    if (g) batch.add(name, g, g.index!.array, m.matrixWorld)
  }
  return batch.finish('Curls', mat)
}

function clothing(model: T.Group, level: number, mat: T.Material) {
  const batch = new Batch()
  model.traverse((m) => {
    if (
      !(m instanceof T.Mesh) ||
      /^(Face$|Eye_|T01_|Studs$|Ear_and_brow$|Shoulder_curls$|Flyaways$)/.test(m.name)
    )
      return
    const ids = clothLevel(m.name, m.geometry, level)
    if (ids) batch.add(m.name, m.geometry, ids, m.matrixWorld, level)
  })
  return batch.finish('Dress', mat)
}

// A self-contained file for one outfit doesn't need the other uniforms
// in its atlas. The shared library keeps one set of full-resolution maps.
function standalone(specimen: T.Group, tier: number, look: string) {
  const model = specimen.clone()
  model.traverse((m) => {
    if (!(m instanceof T.Mesh) || !m.material.map) return
    const source = m.material.map.image
    const ratio = [1, 0.5, 0.25, 0.125][tier]
    const sheet = document.createElement('canvas')
    sheet.width = source.width
    sheet.height = source.height
    const ctx = sheet.getContext('2d')!
    ctx.drawImage(source, 0, 0)
    if (m.name === 'Dress') {
      ctx.fillStyle = '#fff'
      if (look !== 'jacket') ctx.fillRect(238, 0, 786, 490)
      if (look !== 'red') ctx.fillRect(0, 508, 1024, 516)
    }
    const tile = document.createElement('canvas')
    tile.width = source.width * ratio
    tile.height = source.height * ratio
    const g = tile.getContext('2d')!
    g.imageSmoothingQuality = 'high'
    g.drawImage(sheet, 0, 0, tile.width, tile.height)
    m.material = m.material.clone()
    m.material.map = new T.CanvasTexture(tile)
    m.material.map.colorSpace = T.SRGBColorSpace
  })
  return model
}
async function save(model: T.Group) {
  const bytes = (await new GLTFExporter().parseAsync(model, {
    binary: true,
    onlyVisible: true,
  })) as ArrayBuffer
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1])
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(new Blob([bytes]))
  })
}

// Store only differences for fitted curls. All three poses have identical
// vertex order and share one head, one pair of glasses and one hair mesh.
function sharedHair(all: T.Mesh[]) {
  const g = all[0].geometry.clone()
  for (const m of all.slice(1)) {
    const geo = m.geometry
    if (g.index!.count !== geo.index!.count || !g.index!.array.every((v, i) => v === geo.index!.getX(i)))
      throw Error('Curls need common topology')
  }
  for (const key of ['position', 'normal'] as const) {
    const base = g.getAttribute(key)
    g.morphAttributes[key] = all.slice(1).map((m) => {
      const delta = Float32Array.from(m.geometry.getAttribute(key).array, (v, i) => v - base.array[i])
      return new T.BufferAttribute(delta, 3)
    })
  }
  g.morphTargetsRelative = true
  return new T.Mesh(g, all[0].material)
}

export async function bake() {
  await MeshoptSimplifier.ready
  await document.fonts.ready
  const inputs = looks.map(tailor)
  const inks = paints(inputs)
  const library = new T.Group()
  library.name = 'T01_Library'
  const jobs = new Map<string, T.Group>()
  const stats = []
  for (let tier = 0; tier < 4; tier++) {
    const level = new T.Group()
    level.name = 'LOD' + tier
    level.userData.level = tier
    const head = portrait(inputs[0], tier, inks)
    level.add(head)
    const hair = inputs.map((s) => curls(s, tier, inks.hair))
    add(level, sharedHair(hair), 'Curls')
    for (const [i, look] of looks.entries()) {
      const m = inputs[i]
      const outfit = clothing(m, tier, inks.apparel)
      const mat = mesh(m, 'Face').matrixWorld
      outfit.userData.pivot = mat.toArray()
      add(level, outfit, look)
      const id = 'T01-' + look + '-LOD' + tier
      const specimen = new T.Group()
      specimen.name = id
      const fitted = head.clone()
      mat.decompose(fitted.position, fitted.quaternion, fitted.scale)
      specimen.add(fitted)
      add(specimen, hair[i], 'Curls')
      add(specimen, outfit.clone(), 'Dress')
      const pieces: Record<string, number> = {}
      specimen.traverse((o) => {
        if (o instanceof T.Mesh) pieces[o.name] = o.geometry.index!.count / 3
      })
      stats.push({ id, ...pieces, total: Object.values(pieces).reduce((a, b) => a + b, 0) })
      jobs.set(id, standalone(specimen, tier, look))
    }
    library.add(level)
  }
  jobs.set('T01-library', library)
  return { stats, save: (id: string) => save(jobs.get(id)!), ids: [...jobs.keys()] }
}
