// node tests/outdoors.mjs — isolated draw-call comparison, not a whole-game benchmark.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

// Compiled as a virtual entry by Vite so the experiment never ships in dist/.
function compare(T, createOutdoors, roads, props) {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(62, 960 / 570, 0.06, 600)
  const renderer = new T.WebGLRenderer({ antialias: true })
  renderer.setSize(960, 570)
  const grass = new T.Mesh(new T.PlaneGeometry(960, 960), new T.MeshLambertMaterial({ color: 0x94c464 }))
  grass.rotation.x = -Math.PI / 2
  scene.add(grass, new T.HemisphereLight(0xf3f8ff, 0xcbcfed, 1.9))
  const outdoors = createOutdoors(scene, roads, props)
  const group = scene.getObjectByName('ENV_Campus')
  const draw = () => {
    renderer.render(scene, camera)
    const { calls, triangles } = renderer.info.render
    return { calls, triangles }
  }
  function sample(position, target) {
    camera.position.fromArray(position)
    camera.lookAt(...target)
    outdoors.update(camera.position.x, camera.position.z, false)
    const batch = draw()
    const originals = group.children.filter((m) => m.isInstancedMesh && m.visible)
    const copies = []
    const matrix = new T.Matrix4()
    for (const m of originals) {
      m.visible = false
      for (let i = 0; i < m.count; i++) {
        m.getMatrixAt(i, matrix)
        const copy = new T.Mesh(m.geometry, m.material)
        copy.applyMatrix4(matrix)
        group.add(copy)
        copies.push(copy)
      }
    }
    const plain = draw()
    copies.forEach((m) => m.removeFromParent())
    originals.forEach((m) => (m.visible = true))
    return { plain, batch }
  }
  const gate = sample([0, 1.67, 19], [0, 1, 0])
  const court = sample([-14, 13, 88], [-25, 0, 65])
  renderer.dispose()
  return { gate, court }
}

const server = await createServer({
  configFile: false,
  server: { host: '127.0.0.1', hmr: false },
  cacheDir: 'node_modules/.vite-outdoor-test',
  plugins: [
    {
      name: 'outdoor-comparison',
      resolveId(id) {
        if (id === '/outdoor-check.js') return id
      },
      load(id) {
        if (id === '/outdoor-check.js')
          return `
        import * as T from 'three'
        import {createOutdoors} from '/src/world/outdoors.ts'
        import roads from '/data/roads.json'
        import props from '/data/props.json'
        window.result = (${compare})(T,createOutdoors,roads,props)
      `
      },
    },
  ],
})
let browser
try {
  await server.listen()
  browser = await chromium.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }
  )
  const page = await browser.newPage()
  const url = server.resolvedUrls.local[0]
  await page.route(url, (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<link rel="icon" href="data:,"><script type="module" src="/outdoor-check.js"></script>',
    })
  )
  page.on('pageerror', (err) => console.error(err))
  await page.goto(url)
  await page.waitForFunction(() => window.result, null, { timeout: 15000 })
  const results = await page.evaluate(() => window.result)
  console.log(JSON.stringify(results, null, 2))
  for (const { batch, plain } of Object.values(results)) assert.ok(batch.calls < plain.calls)
} finally {
  await browser?.close()
  await server.close()
}
