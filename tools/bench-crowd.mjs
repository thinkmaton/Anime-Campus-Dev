// Run the same isolated WebGL 2 workload against two working trees.
// node tools/bench-crowd.mjs [source-root] [output.json] [baseline.json]
import { build } from 'vite'
import { chromium } from 'playwright-core'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve, sep } from 'node:path'
import assert from 'node:assert/strict'

const [source = '.', file = 'test-results/crowd.json', baseline] = process.argv.slice(2)
const root = resolve(source)
const entry = resolve(root, 'bench-entry.ts')
const bundle = await build({
  root,
  configFile: false,
  logLevel: 'warn',
  publicDir: false,
  build: { write: false, target: 'es2022', rollupOptions: { input: entry } },
  plugins: [
    {
      name: 'isolated-crowd',
      resolveId(id) {
        if (id === entry) return id
      },
      load(id) {
        if (id === entry)
          return `
        import * as T from 'three'
        import * as actors from './src/memories/actors.ts'
        import {release} from './src/memories/campus.ts'
        window.crowdBench = {T,actors,release}
      `
      },
      // Exercise the production cleanup path, without exposing a test hook in the game.
      transform(code, id) {
        if (id === resolve(root, 'src/memories/campus.ts') && /\nfunction release\(/.test(code))
          return { code: code + '\nexport {release}', map: null }
      },
    },
  ],
})
const chunks = new Map(bundle.output.map((c) => ['/' + c.fileName, c.code ?? c.source]))
const script = bundle.output.find((c) => c.isEntry).fileName
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }
)
try {
  const errors = []
  const page = await browser.newPage()
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  // Local build and public assets only. No server or reference media required.
  await page.route('**/*', async (r) => {
    const url = new URL(r.request().url()),
      key = url.pathname
    if (url.origin !== 'http://127.0.0.1') return r.abort()
    if (key === '/')
      return r.fulfill({ contentType: 'text/html', body: `<script type="module" src="/${script}"></script>` })
    if (chunks.has(key)) return r.fulfill({ contentType: 'text/javascript', body: chunks.get(key) })
    const dir = resolve(root, 'public'),
      path = resolve(dir, '.' + decodeURIComponent(key))
    if (path.startsWith(dir + sep)) {
      try {
        return await r.fulfill({ path })
      } catch {}
    }
    errors.push(key)
    return r.abort()
  })
  await page.goto('http://127.0.0.1/')
  assert.deepEqual(errors, [])
  const report = await page.evaluate(measure)
  assert.deepEqual(errors, [])
  report.browser = browser.version()
  report.releaseChecks = 3 * report.rows.length
  report.definition =
    'Ordinary students only, fixed full-grid camera, three cast builds per row. Unique vertex + index bytes exclude instance attributes, skeletal palettes and texture atlas. Draw stats include contact shadows. Timings exclude rendering.'
  if (baseline) {
    const previous = JSON.parse(readFileSync(baseline, 'utf8'))
    assert.equal(previous.rows.length, report.rows.length)
    for (const [i, row] of report.rows.entries()) {
      const old = previous.rows[i]
      for (const k of ['action', 'low', 'same', 'n']) assert.equal(row[k], old[k])
      for (const k of ['meshBytes', 'bufferBytes'])
        row[k + 'SavedPct'] = +(100 * (1 - row[k] / old[k])).toFixed(1)
    }
  }
  if (report.rows.some((r) => r.instances > r.n * 2)) {
    for (const row of report.rows) {
      assert.equal(row.boneTextures, 1)
      assert.equal(row.materials, 2, 'One shaded shared material plus contact shadows')
      assert.ok(row.instances > row.n * 2)
      if (row.same && row.n === 48) {
        const single = report.rows.find(
          (r) => r.same && r.n === 1 && r.low === row.low && r.action === row.action
        )
        assert.equal(row.meshBytes, single.meshBytes, 'Copies of a student must not duplicate meshes')
      }
      if (!row.same && row.n === 48 && baseline) assert.ok(row.meshBytesSavedPct > 85)
    }
  }
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, JSON.stringify(report, null, 2) + '\n')
  console.table(report.rows, [
    'action',
    'low',
    'same',
    'n',
    'meshBytes',
    'instanceBytes',
    'boneBytes',
    'calls',
    'triangles',
    'medianBuildMs',
    ...(baseline ? ['meshBytesSavedPct'] : []),
  ])
} finally {
  await browser.close()
}

// This function runs in Chrome, with the application's own Three.js revision.
async function measure() {
  const { T, actors, release } = window.crowdBench
  const renderer = new T.WebGLRenderer({ alpha: true })
  const w = 840,
    h = 600
  renderer.setSize(w, h)
  const gl = renderer.getContext()
  const gpu = gl.getExtension('WEBGL_debug_renderer_info')
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-6.3, 6.3, 4.5, -4.5, 0.1, 60)
  camera.position.set(0, 8, 11)
  camera.lookAt(0, 0.86, 0)
  camera.updateMatrixWorld()
  const sun = new T.DirectionalLight(0xffefe2, 1.45)
  sun.position.set(5, 4, 2)
  scene.add(sun, new T.HemisphereLight(0xfff9f4, 0xeadbdf, 2.35))
  const read = () => {
    const data = new Uint8Array(w * h * 4)
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data)
    return data
  }
  // Count attribute payloads once per uploaded buffer. Exclude texture atlases,
  // application-side scratch arrays, JS overhead, driver alignment and mipmaps.
  function inventory(group) {
    const geometries = new Set(),
      buffers = new Set(),
      materials = new Set(),
      bones = new Set()
    let meshes = 0,
      instances = 0,
      attributes = 0,
      indices = 0,
      instanceBytes = 0
    function count(attr) {
      if (!attr) return 0
      const b = attr.isInterleavedBufferAttribute ? attr.data : attr
      if (buffers.has(b)) return 0
      buffers.add(b)
      return b.array.byteLength
    }
    group.traverse((m) => {
      if (!m.isMesh) return
      meshes++
      const g = m.geometry
      geometries.add(g)
      for (const attr of [...Object.values(g.attributes), ...Object.values(g.morphAttributes).flat()]) {
        if (attr.isInstancedBufferAttribute || attr.data?.isInstancedInterleavedBuffer)
          instanceBytes += count(attr)
        else attributes += count(attr)
      }
      indices += count(g.index)
      if (m.isInstancedMesh) {
        instances += m.count
        instanceBytes += count(m.instanceMatrix) + count(m.instanceColor)
      }
      for (const mat of [m.material].flat()) materials.add(mat)
      if (m.skeleton?.boneTexture) bones.add(m.skeleton.boneTexture)
      if (m.userData.poseAtlas?.isDataTexture) bones.add(m.userData.poseAtlas)
    })

    const boneBytes = [...bones].reduce((sum, t) => {
      if (!t.image.data.every(Number.isFinite)) throw Error('Nonfinite palette')
      return sum + t.image.data.byteLength
    }, 0)
    return {
      meshes,
      geometries: geometries.size,
      materials: materials.size,
      instances,
      attributes,
      indices,
      meshBytes: attributes + indices,
      instanceBytes,
      boneTextures: bones.size,
      boneBytes,
      bufferBytes: attributes + indices + instanceBytes + boneBytes,
    }
  }
  const rows = []
  for (const low of [false, true])
    for (const action of ['sing', 'meal', 'stretch']) {
      for (const n of [1, 12, 48]) rows.push(await sample(low, action, n, false))
      for (const n of [1, 48]) rows.push(await sample(low, action, n, true))
    }
  // Keep the original grid comparable with older checkouts. That camera
  // sees only distant pupils, so walk a separate cast through every level.
  const transitions = actors.prepareCast ? [walk(false), walk(true)] : undefined
  renderer.dispose()
  return { gpu: gpu ? gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL) : 'unreported', rows, transitions }

  function walk(low) {
    const before = { ...renderer.info.memory }
    const group = new T.Group()
    const view = new T.PerspectiveCamera(64, w / h, 0.04, 50)
    const specs = [0, 2].map((id, i) => ({ id, x: i * 0.6 - 0.3, z: 0, yaw: 0, action: 'meal' }))
    scene.add(group)
    const update = actors.cast(group, specs, low)
    const buffers = new Map()
    const frames = []
    for (const distance of [1, low ? 2 : 4, 8, -2, 1]) {
      view.position.set(0, 1.42, distance)
      view.updateMatrixWorld()
      update(1.24, 0.4, undefined, view)
      renderer.render(scene, view)
      const expected = distance < 0 ? 0 : distance === 1 ? 1 : distance === 8 ? 3 : 2
      const parts = specs.map(() => new Set())
      for (const mesh of group.children) {
        if (!mesh.visible || !mesh.userData.poseAtlas) continue
        const split = mesh.name.lastIndexOf('_')
        const key = mesh.name.slice(4, split)
        const family = key.split('-')[0]
        const { position, student } = mesh.geometry.attributes
        if (buffers.has(key) && buffers.get(key) !== position) throw Error('Duplicated vertices ' + key)
        buffers.set(key, position)
        const compact = low && !['head', 'hair'].includes(family)
        if (!expected || Number(mesh.name.slice(split + 1)) !== Math.max(compact ? 2 : 1, expected))
          throw Error('Unexpected LOD ' + mesh.name + ' at ' + distance)
        for (let i = 0; i < mesh.count; i++) {
          const list = parts[student.getX(i)]
          if (list.has(family)) throw Error('Overlapping LOD ' + family)
          list.add(family)
        }
      }
      if (expected)
        for (const list of parts)
          for (const key of ['head', 'shirt', 'pants', 'hair', 'hands'])
            if (!list.has(key)) throw Error('Missing ' + key + ' at ' + distance)
      if (gl.getError() !== gl.NO_ERROR) throw Error('LOD rendering error')
      frames.push({ distance, level: expected, triangles: renderer.info.render.triangles })
    }
    if (
      !(
        frames[0].triangles > frames[1].triangles &&
        frames[1].triangles > frames[2].triangles &&
        frames[2].triangles > frames[3].triangles &&
        frames[4].triangles === frames[0].triangles
      )
    )
      throw Error('Unexpected triangle counts ' + JSON.stringify(frames))
    release(group)
    renderer.render(scene, view)
    for (const k of ['geometries', 'textures'])
      if (renderer.info.memory[k] !== before[k]) throw Error('LOD leak ' + k)
    return { low, frames }
  }

  async function sample(low, action, n, same) {
    const columns = Math.min(8, n)
    const specs = Array.from({ length: n }, (_, i) => ({
      id: same ? 2 : i,
      action,
      yaw: 0,
      delay: i * 0.013,
      x: ((i % columns) - (columns - 1) / 2) * 1.32,
      z: ((Math.ceil(n / columns) - 1) / 2 - Math.floor(i / columns)) * 1.74,
    }))
    const times = []
    let row
    for (let run = 0; run < 3; run++) {
      const before = { ...renderer.info.memory }
      const group = new T.Group()
      scene.add(group)
      const t0 = performance.now()
      const update = actors.cast(group, specs, low)
      times.push(performance.now() - t0)
      const pose = (t, voice) => {
        update(t, voice, camera.position, camera)
        renderer.render(scene, camera)
      }
      pose(0.35, 0.2)
      const { calls, triangles } = renderer.info.render
      if (run === 0) {
        const start = read()
        const memory = { ...renderer.info.memory }
        const data = inventory(group)
        const batches = group.children.filter((m) => m.userData.poseAtlas)
        if (batches.length) {
          const pose = batches[0].userData.poseAtlas.image
          if (pose.height !== n) throw Error('One palette row per actor required')
          for (const part of batches) {
            const { student, jointSlot } = part.geometry.attributes
            if (!jointSlot.array.every((i) => i * 3 + 4 < pose.width)) throw Error('Joint outside pose atlas')
            for (let j = 0; j < part.count; j++) if (student.array[j] >= n) throw Error('Bad actor ID')
          }
          if (n > 1 && same) {
            const size = pose.width * 4
            if (!pose.data.subarray(8, size).some((a, i) => Math.abs(a - pose.data[size + 8 + i]) > 1e-5))
              throw Error('Independent pose rows expected for equal meshes with phase delay')
          }
        }
        if (!data.boneBytes) throw Error('No skeletal palette found')
        for (let j = 1; j <= 18; j++) {
          pose(0.35 + j * 0.12, 0.8)
          if (
            renderer.info.memory.textures !== memory.textures ||
            renderer.info.memory.geometries !== memory.geometries
          )
            throw Error('Resource count changed during animation')
        }
        const end = read()
        let changedPixels = 0,
          drawnPixels = 0
        for (let i = 0; i < start.length; i += 4) {
          // Ignore motion in the transparent contact shadows.
          if (Math.max(start[i + 3], end[i + 3]) < 180) continue
          if (start[i + 3] >= 180) drawnPixels++
          if (
            Math.abs(start[i] - end[i]) +
              Math.abs(start[i + 1] - end[i + 1]) +
              Math.abs(start[i + 2] - end[i + 2]) >
            12
          )
            changedPixels++
        }
        if (!changedPixels || drawnPixels < n * 100 || !calls || !triangles || gl.getError() !== gl.NO_ERROR)
          throw Error(
            'Empty or static render: ' +
              JSON.stringify({ n, action, low, same, changedPixels, drawnPixels, calls, triangles })
          )
        row = { action, low, same, n, ...data, calls, triangles, changedPixels, drawnPixels }
      }
      release(group)
      renderer.render(scene, camera)
      for (const k of ['geometries', 'textures']) {
        const delta = renderer.info.memory[k] - before[k]
        if (delta !== 0)
          throw Error('Unreleased ' + k + ': ' + delta + ' ' + JSON.stringify({ action, low, n, same, run }))
      }
    }
    return { ...row, medianBuildMs: +times.sort((a, b) => a - b)[1].toFixed(2) }
  }
}
