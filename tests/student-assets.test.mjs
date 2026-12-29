import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
const read = (p) => JSON.parse(readFileSync(p))
const parts = read('data/students/parts.json')
test('男女动漫底模来源逐项登记，本机原件和授权版本匹配', () => {
  const sources = read('blender/students/sources.json')
  assert.equal(sources.length, 2)
  for (const s of sources) {
    assert.equal(s.license, 'CC0-1.0')
    assert.ok(s.author && s.source.startsWith('https:') && s.download.startsWith('https:'))
    const path = 'references/others/anime-bases/' + s.file
    if (existsSync(path))
      assert.equal(createHash('sha256').update(readFileSync(path)).digest('hex'), s.sha256)
  }
})
test('头部和三种手势的各级网格闭合，索引有效，三角面随距离递减', () => {
  for (const key of ['male', 'female', 'relaxed', 'hold', 'grip']) {
    let previous = Infinity
    for (const suffix of ['', 'Low', 'Far']) {
      const part = parts[key + suffix],
        p = part.p
      const ids = part.i ?? parts.relaxed.i
      assert.ok(!suffix || part.i)
      assert.ok(ids.length < previous && ids.length > 0)
      previous = ids.length
      assert.equal(ids.length % 3, 0)
      assert.equal(p.length % 3, 0)
      assert.ok(p.every((x) => Number.isSafeInteger(x) && Math.abs(x) < 32768))
      const edges = new Set()
      for (let j = 0; j < ids.length; j++) {
        const a = ids[j],
          b = ids[j % 3 === 2 ? j - 2 : j + 1]
        assert.ok(Number.isSafeInteger(a) && a >= 0 && a * 3 < p.length && a !== b)
        assert.ok(!edges.has(a + ',' + b))
        edges.add(a + ',' + b)
      }
      for (const e of edges) assert.ok(edges.has(e.split(',').reverse().join(',')))
    }
  }
  for (const k of ['male', 'female']) {
    assert.equal(parts[k].leg.length, 10)
    assert.ok(parts[k].leg.flat().every((n) => n > 0.05 && n < 0.1))
  }
})
test('张手、托碗与握筷以相同拓扑保存不同姿势', () => {
  for (const m of [parts.hold, parts.grip]) {
    assert.equal(m.p.length, parts.relaxed.p.length)
    assert.notDeepEqual(m.p, parts.relaxed.p)
    assert.ok(!m.i)
  }
})
test('男女头模在近远景都保留鼻梁前的鼻尖轮廓', () => {
  // Coordinates are quantized at 0.01 mm. The painted face plane at the
  // midline is z = 121 mm, well behind the localized tip of the nose.
  for (const head of ['male', 'female']) {
    for (const suffix of ['', 'Low', 'Far']) {
      const { p } = parts[head + suffix]
      let tip = 0
      for (let i = 0; i < p.length; i += 3) {
        if (Math.abs(p[i]) < 2000 && p[i + 1] >= 6200 && p[i + 1] <= 10000) tip = Math.max(tip, p[i + 2])
      }
      assert.ok(tip > 13400 && tip <= 13800, head + suffix)
    }
  }
})
