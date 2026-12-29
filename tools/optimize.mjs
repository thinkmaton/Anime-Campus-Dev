import { NodeIO, getBounds, Logger } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { meshopt, dedup, prune } from '@gltf-transform/functions'
import { MeshoptEncoder } from 'meshoptimizer'
import { readdirSync, existsSync, readFileSync, writeFileSync, statSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const raw = 'blender/generated',
  out = 'public/assets/models',
  report = 'docs/models.json'
export async function optimize(ids) {
  await MeshoptEncoder.ready
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.encoder': MeshoptEncoder })
    .setLogger(new Logger(Logger.Verbosity.WARN))
  const stats = existsSync(report) ? JSON.parse(readFileSync(report)) : {}
  const files = readdirSync(raw)
    .filter((f) => f.endsWith('.glb') && (!ids || ids.includes(f.slice(0, -6))))
    .sort()
  if (!files.length) throw Error('没有可优化的源文件，请先运行 npm run generate')
  for (const file of files) {
    const src = raw + '/' + file,
      dst = out + '/' + file,
      doc = await io.read(src)
    const root = doc.getRoot(),
      { min, max } = getBounds(root.listScenes()[0])
    const primitives = root.listMeshes().flatMap((m) => m.listPrimitives())
    const triangles = primitives.reduce(
      (a, p) => a + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3,
      0
    )
    const vertices = primitives.reduce((a, p) => a + p.getAttribute('POSITION').getCount(), 0)
    const budget = [65000, 20000, 6000, 1600][Number(file.at(-5))]
    const before = statSync(src).size
    await doc.transform(
      dedup(),
      prune(),
      meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 16, quantizeTexcoord: 16 })
    )
    await io.write(dst, doc)
    const bytes = statSync(dst).size
    stats[file] = {
      objects: root.listMeshes().length,
      vertices,
      triangles,
      materials: root.listMaterials().length,
      textures: root.listTextures().length,
      sizeMeters: max.map((n, i) => +(n - min[i]).toFixed(3)),
      before,
      bytes,
      savedPercent: +(100 - (100 * bytes) / before).toFixed(1),
      budget,
      overBudget: triangles > budget || bytes > 750000,
    }
    console.log(file, triangles, 'tri', before, '→', bytes)
  }
  writeFileSync(report, JSON.stringify(Object.fromEntries(Object.entries(stats).sort()), null, 2) + '\n')
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) await optimize()
