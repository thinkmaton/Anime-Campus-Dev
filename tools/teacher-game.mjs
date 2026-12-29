// Use a private, in-memory Vite build to bake GLBs. No HTTP server,
// reference files or private media are available to this headless page.
import { build } from 'vite'
import { chromium } from 'playwright-core'
import { resolve } from 'node:path'

import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  renameSync,
  mkdtempSync,
  rmSync,
} from 'node:fs'
import { NodeIO, getBounds } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import assert from 'node:assert/strict'

const target = 'test-results/teacher-game'
const entry = resolve('teacher-levels.ts')
const { output } = await build({
  configFile: false,
  publicDir: false,
  logLevel: 'error',
  build: {
    target: 'es2022',
    write: false,
    rollupOptions: { input: entry, output: { inlineDynamicImports: true } },
  },
  plugins: [
    {
      name: 'teacher-lods',
      resolveId: (id) => (id === entry ? entry : null),
      load: (id) => (id === entry ? "import {bake} from './src/teacher/bake.ts'; window.bake=bake" : null),
    },
  ],
})
mkdirSync(target, { recursive: true })
const tmp = mkdtempSync(resolve(target, '.bake-'))
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }
)
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
const stats = {}
const errors = []
try {
  const p = await browser.newPage()
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await p.route('**/*', (r) => r.abort())
  await p.addScriptTag({ content: output.find((c) => c.isEntry).code })
  const { ids, list } = await p.evaluate(async () => {
    const b = await window.bake()
    window.save = b.save
    return { ids: b.ids, list: b.stats }
  })
  console.table(list)
  assert.deepEqual(errors, [])
  for (const id of ids) {
    const binary = await p.evaluate((id) => window.save(id), id)
    const path = tmp + '/' + id + '.glb'
    writeFileSync(path, Buffer.from(binary, 'base64'))
    const bytes = readFileSync(path)
    const doc = await io.readBinary(bytes)
    const root = doc.getRoot()
    const scene = root.getDefaultScene() ?? root.listScenes()[0]
    const { min, max } = getBounds(scene)
    const size = max.map((v, i) => +(v - min[i]).toFixed(5))
    const library = id === 'T01-library'
    const state = {
      size,
      bytes: bytes.length,
      triangles: 0,
      vertices: 0,
      draws: 0,
      textureCount: root.listTextures().length,
      textureMiB: 0,
      bufferBytes: 0,
    }
    for (const a of root.listAccessors()) {
      assert.ok(a.getArray().every(Number.isFinite), id + ' non-finite attribute')
      state.bufferBytes += a.getArray().byteLength
    }
    for (const tex of root.listTextures()) {
      assert.ok(tex.getImage()?.length && !tex.getURI())
      let [w, h] = tex.getSize()
      while (true) {
        state.textureMiB += (w * h * 4) / 1048576
        if (w === 1 && h === 1) break
        w = Math.max(1, w >> 1)
        h = Math.max(1, h >> 1)
      }
    }
    state.textureMiB = +state.textureMiB.toFixed(2)
    for (const mesh of root.listMeshes())
      for (const part of mesh.listPrimitives()) {
        const pos = part.getAttribute('POSITION'),
          normal = part.getAttribute('NORMAL')
        assert.equal(normal.getCount(), pos.getCount())
        assert.ok(part.getMaterial())
        const v = []
        for (let i = 0; i < pos.getCount(); i++) {
          assert.ok(
            Math.abs(Math.hypot(...normal.getElement(i, v)) - 1) < 0.001,
            id + ' invalid normal ' + mesh.getName()
          )
        }
        const idx = part.getIndices().getArray()
        assert.ok(idx.every((v) => v >= 0 && v < pos.getCount()))
        assert.equal(idx.length % 3, 0)
        state.triangles += idx.length / 3
        state.vertices += pos.getCount()
        state.draws++
      }
    if (!library) {
      const level = Number(id.at(-1))
      const [minFaces, maxFaces] = [
        [18000, 25000],
        [6000, 8000],
        [1500, 2500],
        [500, 800],
      ][level]
      assert.ok(state.triangles >= minFaces && state.triangles <= maxFaces, id + ' exceeds triangle budget')
      assert.ok(
        state.bytes <= 2000000 && state.textureCount === 4 && state.draws <= 6,
        id + ' exceeds resource budget'
      )
      assert.equal(state.triangles, list.find((o) => o.id === id).total)
      assert.ok(size[1] > 1.6 && size[1] < 1.67, id + ' wrong height')
    }
    stats[id] = state
    console.log(id, state.bytes, state.textureMiB + ' MiB', state.draws + ' batches')
  }
  assert.deepEqual(errors, [])
  const changed = ids.some((id) => {
    const previous = target + '/' + id + '.glb'
    return !existsSync(previous) || !readFileSync(previous).equals(readFileSync(tmp + '/' + id + '.glb'))
  })
  for (const id of ids) renameSync(tmp + '/' + id + '.glb', target + '/' + id + '.glb')
  writeFileSync(target + '/stats.json', JSON.stringify(stats, null, 2) + '\n')
  if (changed) rmSync(target + '/verified.json', { force: true })
} finally {
  await browser.close()
  rmSync(tmp, { force: true, recursive: true })
}

// Only the verified shared library goes into the website. Standalone
// outfits and generation statistics stay outside Vite's public directory.
const deployment = 'public/assets/actors/teacher-library.glb'
mkdirSync('public/assets/actors', { recursive: true })
copyFileSync(target + '/T01-library.glb', deployment)
console.log('Updated', deployment)
