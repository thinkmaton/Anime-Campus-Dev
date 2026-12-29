// Use the same wardrobe generators as the live cast. Generate shared indices
// offline to keep the WASM simplifier and first-visit optimisation off phones.
import { build } from 'vite'
import { chromium } from 'playwright-core'
import { MeshoptSimplifier as simplify } from 'meshoptimizer'
import { resolve } from 'node:path'
import { writeFileSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const target = 'data/students/indices.json'
const entry = resolve('student-templates.ts')
const { output } = await build({
  configFile: false,
  publicDir: false,
  logLevel: 'error',
  build: {
    write: false,
    target: 'es2022',
    rollupOptions: { input: entry, output: { inlineDynamicImports: true } },
  },
  plugins: [
    {
      name: 'campus-models',
      // Regenerate from scratch, even if the baked index file is absent.
      enforce: 'pre',
      resolveId(id, importer) {
        if (id === entry) return entry
        if (importer?.endsWith('/studentLod.ts') && id.endsWith('/students/indices.json'))
          return '\0empty-student-indices'
      },
      load(id) {
        if (id === '\0empty-student-indices') return 'export default {}'
        if (id === entry)
          return `
   import {prepareCast} from './src/memories/actors.ts'
   import {castList} from './src/memories/roomPlan.ts'
   import room from './data/class14.json'
   const uniforms=[0,2].flatMap(id=>['polo','jacket','blue'].flatMap(outfit=>[true,false].map(longSleeve=>({id,action:'sing',x:0,z:0,yaw:0,outfit,longSleeve}))))
   const specs=[...castList(false,room),...castList(true,room),...uniforms].filter(a=>a.id<48)
   const {wardrobe,poses}=prepareCast(specs,false)
   const bones=poses.find(p=>p.bones.length===Math.max(...poses.map(p=>p.bones.length))).bones
   window.templates=()=>[...wardrobe.parts].map(([key,{model}])=>{
     const g=model.geometry()
     return {key,index:Array.from(g.index.array),bones:bones.map(b=>b.name), ...Object.fromEntries(Object.entries(g.attributes).map(([k,v])=>[k,Array.from(v.array)]))}
   })
 `
      },
    },
  ],
})
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }
)
let templates
try {
  const p = await browser.newPage()
  p.on('pageerror', (e) => console.error(e))
  await p.route('**/*', (r) => r.abort())
  await p.addScriptTag({ content: output.find((o) => o.isEntry).code })
  templates = await p.evaluate(() => window.templates())
} finally {
  await browser.close()
}
await simplify.ready
const result = {},
  metrics = []
for (const part of templates) {
  const { key, index, position, uv, color, jointSlot, tintSlot, blendJoint, bones } = part
  const p = Float32Array.from(position),
    n = jointSlot.length
  assert.ok(n < 65536 && position.every((v) => Math.abs(v) <= 1), key + ' exceeds signed position range')
  assert.ok(
    uv.every((v, i) => v + (i % 2) >= 0 && v + (i % 2) <= 2),
    key + ' exceeds UV range'
  )
  const attr = new Float32Array(n * 6),
    lock = new Uint8Array(n)
  // The animation shader stores positions relative to each joint family.
  // Separate unrelated coincident bind spaces before welding any edges.
  for (let i = 0; i < n; i++) {
    const k = jointSlot[i],
      bone = bones[k],
      x = p[i * 3],
      y = p[i * 3 + 1],
      z = p[i * 3 + 2]
    const side = k < bones.lastIndexOf('Shoulder') ? -1 : 1
    const [u, v] = [uv[i * 2], uv[i * 2 + 1]]
    const paint = color.slice(i * 3, i * 3 + 3)
    let influence = 0
    if (['Shoulder', 'Sleeve', 'Elbow', 'SleeveCrease'].includes(bone)) {
      p[3 * i] += side * 0.197
      p[3 * i + 1] += 0.41
      influence = bone === 'Elbow' ? 1 : bone === 'SleeveCrease' ? 0.5 : 0
    }
    if (['Thigh', 'Knee', 'KneeCrease', 'Shoe'].includes(bone)) {
      p[3 * i] += side * 0.08
      if (bone === 'Shoe') p[3 * i + 1] -= 0.832
      influence = bone === 'Knee' ? 1 : bone === 'KneeCrease' ? 0.5 : 0
    }
    if (bone === 'Hand') p[3 * i] += side * 0.13
    if (bone === 'Eyes') p[3 * i + 1] += 0.107
    if (bone === 'Spine') influence = blendJoint[i * 2 + 1] / 255
    attr.set([u, v, ...paint, influence], i * 6)
    if (key.startsWith('hair-')) {
      if (z > 0.078 && y > 0.091 && y < 0.154 && (i % 2 === 0 || y < 0.13)) lock[i] = 1
      if (Math.abs(u - 1.2425) < 0.0001 && y < 0.197 && z < 0.061 && i % 2 === 0) lock[i] = 1
    }
    if (
      tintSlot[i] === 6 &&
      Math.abs(x) < 0.001 &&
      [34, 37, 39, 68, 72.5, 78, 87].some((h) => Math.abs(y * 1000 - h) < 0.05)
    )
      lock[i] = 1
  }
  function uvtile(i) {
    return uv[i * 2] > 1 ? 'Ribbon' : 'Flower'
  }
  const cap = tintSlot.indexOf(2)
  function group(i) {
    if (key === 'hair-buzz') return 'Buzz'
    if (key.startsWith('hair-')) {
      if (tintSlot[i] !== 2) return uvtile(i)
      if (i < cap + 23 * 9) return 'Crown'
      if ((key === 'hair-long' || key === 'hair-bob') && i < cap + 23 * 9 + 23 * 12) return 'Nape'
    }
    if (key.startsWith('head') && tintSlot[i] === 5 && p[i * 3 + 1] > 0.123) return 'Brow'
    if (
      key.startsWith('shirt') &&
      uv[i * 2] > 0.305 &&
      uv[i * 2] < 0.5 &&
      uv[i * 2 + 1] > -0.2 &&
      uv[i * 2 + 1] < 0
    )
      return 'Crest'

    if (key.startsWith('head'))
      return ['Face', 'Eyes', 'Details'][tintSlot[i] === 6 ? 0 : tintSlot[i] === 7 ? 1 : 2]
    if (key.startsWith('hands')) {
      const bone = bones[jointSlot[i]]
      if (bone === 'Chopsticks' || bone === 'Rice') return bone
      if (bone === 'Bowl') return bone
      return 'Hand'
    }
    return key.split('-')[0]
  }
  const limits = {
    Crest: [32, 12],
    Buzz: [576, 280],
    Crown: [252, 110],
    Nape: [252, 88],
    Brow: [36, 36],
    Flower: [86, 18],
    Ribbon: [98, 22],
    Face: [601, 176],
    Eyes: [190, 74],
    Details: [73, 20],
    shirt: [790, 216],
    pants: [530, 167],
    hair: [712, 186],
    Hand: [255, 72],
    Bowl: [104, 48],
    Rice: [25, 8],
    Chopsticks: [32, 16],
    glasses: [96, 96],
    watch: [48, 0],
  }
  const pieces = {}
  for (let i = 0; i < index.length; i += 3)
    (pieces[group(index[i])] ??= []).push(index[i], index[i + 1], index[i + 2])
  const data = [0, 1].map((level) => {
    const ids = []
    for (const [name, tri] of Object.entries(pieces)) {
      const limit = limits[name][level]
      if (!limit) continue
      if (limit * 3 >= tri.length) {
        ids.push(...tri)
        continue
      }
      // Keep a continuous ring all the way around the scalp. A generic
      // collapse can introduce a slit along the duplicated rear UV seam.
      if (name === 'Crown' || name === 'Nape' || name === 'Buzz') {
        const first = Math.min(...tri)
        const buzz = name === 'Buzz'
        const width = buzz ? 64 : 22
        const end = buzz ? 12 : name === 'Crown' ? 8 : 11
        assert.equal(tri.length, width * end * 6)
        const rows = buzz
          ? level
            ? [0, 1, 3, 5, 7, 9, 11, 12]
            : [0, 1, 2, 3, 4, 5, 6, 8, 10, 12]
          : name === 'Crown'
            ? level
              ? [0, 1, 2, 4, 6, 8]
              : [0, 1, 2, 3, 4, 5, 6, 8]
            : level
              ? [0, 4, 7, 9, 11]
              : [0, 2, 4, 6, 8, 9, 10, 11]
        // Keep the temple corners and ear notch at every distance.
        const cols = buzz
          ? level
            ? [0, 4, 8, 12, 16, 19, 21, 23, 25, 28, 32, 36, 39, 41, 43, 45, 48, 52, 56, 60, 64]
            : Array.from({ length: 33 }, (_, j) => 2 * j)
          : level
            ? [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22]
            : [0, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 20, 22]
        for (let r = 1; r < rows.length; r++) {
          const rise = (width + 1) * (rows[r] - rows[r - 1])
          for (let k = 1; k < cols.length; k++) {
            const a = first + (width + 1) * rows[r - 1] + cols[k - 1],
              b = first + (width + 1) * rows[r - 1] + cols[k]
            ids.push(a, b, b + rise, a, b + rise, a + rise)
          }
        }
        continue
      }
      if (name === 'Eyes') {
        const start = Math.min(...tri)
        assert.equal(tri.length, 2 * 10 * 6 * 6)
        const cols = level ? [0, 2, 4, 6, 8, 10] : [0, 1, 2, 4, 5, 6, 8, 9, 10]
        for (let side = 0; side < 2; side++) {
          const stride = level ? 22 : 11
          for (let j = 0; j < 66; j += stride) {
            for (let k = 1; k < cols.length; k++) {
              const a = start + side * 77 + j + cols[k - 1],
                b = start + side * 77 + j + cols[k]
              if (side === 0) ids.push(a, b + stride, b, a, a + stride, b + stride)
              else ids.push(a, b, b + stride, a, b + stride, a + stride)
            }
          }
        }
        continue
      }
      const [out] = simplify.simplifyWithAttributes(
        Uint32Array.from(tri),
        p,
        3,
        attr,
        6,
        [0.04, 0.04, 0.02, 0.02, 0.02, 0.09],
        lock,
        Math.min(tri.length, limit * 3),
        1,
        ['Nape', 'Crown', 'Flower', 'Ribbon'].includes(name) ? [] : ['Prune']
      )
      assert.ok(out.length && out.length % 3 === 0 && out.every((x) => x < n), key + ' ' + name)
      ids.push(...out)
    }
    assert.ok(ids.length % 3 === 0 && ids.every((i) => i >= 0 && i < n), key + ' invalid indices')
    return ids
  })
  // A delta-coded stream of local vertex indices. Most adjacent vertices
  // share a ring, so the common case fits one byte, including the sign.
  function pack(values) {
    let prev = 0
    const bytes = []
    for (const v of values) {
      const d = v - prev
      prev = v
      let a = d < 0 ? -2 * d - 1 : 2 * d
      while (a >= 128) {
        bytes.push(128 | (a & 127))
        a >>>= 7
      }
      bytes.push(a)
    }
    return Buffer.from(bytes).toString('base64')
  }
  result[key] = [n, index.length, ...data.map(pack)]
  metrics.push({ key, n, high: index.length / 3, mid: data[0].length / 3, far: data[1].length / 3 })
}
console.table(metrics)
const json = JSON.stringify(result, null, 2) + '\n'
if (process.argv.includes('--check'))
  assert.equal(readFileSync(target, 'utf8'), json, 'Regenerate with npm run generate:crowd')
else writeFileSync(target, json)
