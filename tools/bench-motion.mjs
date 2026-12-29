// node tools/bench-motion.mjs [source-root] [output.json] [baseline.json]
// Exercise actual poses with a deterministic synthetic voice. No audio or photos.
import { build } from 'vite'
import { chromium } from 'playwright-core'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import assert from 'node:assert/strict'

const [source = '.', file = 'test-results/motion.json', baseline] = process.argv.slice(2)
const root = resolve(source)
const entry = resolve(root, 'motion-entry.ts')
const bundle = await build({
  root,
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
      name: 'motion-probe',
      resolveId(id) {
        if (id === entry) return id
      },
      load(id) {
        if (id === entry)
          return `
        import * as T from 'three'
        import { cast } from './src/memories/actors.ts'
        import { castList } from './src/memories/roomPlan.ts'
        import { lineup } from './src/memories/square.ts'
        import room from './data/class14.json'
        window.motionProbe={T,cast,lists:[castList(false,room),castList(true,room),lineup(false)]}`
      },
      transform(code, id) {
        if (id === resolve(root, 'src/memories/square.ts') && /\nfunction lineup\(/.test(code))
          return code + '\nexport {lineup}'
      },
    },
  ],
})
const script = bundle.output.find((c) => c.isEntry).code
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }
)
try {
  const page = await browser.newPage()
  await page.route('**/*', (r) => r.abort())
  await page.addScriptTag({ content: script })
  const report = await page.evaluate(measure)
  report.browser = browser.version()
  const old = baseline && JSON.parse(readFileSync(baseline))
  if (old) {
    assert.deepEqual(report.input, old.input, 'Cannot compare different sample sets')
    console.table(
      Object.keys(report.metrics).map((metric) => ({
        metric,
        before: old.metrics[metric],
        after: report.metrics[metric],
      }))
    )
  } else console.table(report.metrics)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, JSON.stringify(report, null, 2) + '\n')
  if (old) checkRegression(report, old.metrics)
} finally {
  await browser.close()
}

// Only apply the corrected rig's thresholds when explicitly comparing against
// the archived baseline. Keep failing metrics and peak frames for diagnosis.
function checkRegression({ metrics: m, input, extremes }, old) {
  const errors = []
  function range(key, min, max, point) {
    const value = m[key]
    if (!Number.isFinite(value) || value < min || value > max)
      errors.push(
        `${key} = ${value} outside [${min}, ${max}] ${point ? JSON.stringify(extremes[point]) : ''}`
      )
  }
  const count = input.rosters.flat().length
  range('actorsWithNeck', count, count)
  range('maxNeckDegrees', 1, 50)
  for (const key of ['wrist', 'roll']) {
    range(key + 'MovingCount', old[key + 'MovingCount'], old[key + 'MovingCount'])
    range(key + 'RepetitionMedian', -1, Math.min(0.9, old[key + 'RepetitionMedian']))
  }
  range('blinkIntervalStdSecondsMedian', 0.05, 10)
  for (const part of ['UpperArm', 'Forearm']) {
    for (const edge of ['Min', 'Max'])
      range('seated' + part + 'Scale' + edge, 0.75, 1.2, (part === 'UpperArm' ? 'upper' : 'fore') + edge)
  }
  // At 60 Hz a 20 mm frame step is 1.2 m/s for a seated elbow. A lunge
  // moves the entire body so permit faster movement before flagging a pop.
  range('seatedElbowMaxFrameMm', 0, 20, 'singElbow')
  for (const key of ['lead', 'meal', 'stretch']) range(key + 'ElbowMaxFrameMm', 0, 60, key + 'Elbow')
  range('stretchBothFeetAirborneMaxMm', 0, 3, 'airborne')
  range('stretchRearToeDriftMaxMm', 0, 3)
  range('seatedHipVerticalMaxMm', 0, 5)
  range('seatedHeelDriftMaxMm', 0, 3)
  range('standingHeelDriftMaxMm', 0, 3)
  range('worstClosestVisibleBiteToMouthMm', 0, 15)
  assert.equal(errors.length, 0, errors.join('\n'))
}

function measure() {
  const { T, cast, lists } = window.motionProbe
  const hz = 60,
    duration = 31.275
  const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length
  const median = (a) => {
    if (!a.length) return null
    const b = a.slice().sort((x, y) => x - y)
    return (b[(b.length - 1) >> 1] + b[b.length >> 1]) * 0.5
  }
  const std = (a) => {
    const avg = mean(a)
    return Math.sqrt(mean(a.map((v) => (v - avg) ** 2)))
  }
  // Maximum normalized autocorrelation over 1.5–6s at 20 Hz. A high score
  // indicates a recurring trajectory, not whether the motion looks natural.
  function periodicity(values) {
    const a = values.filter((_, i) => !(i % 3)),
      avg = mean(a)
    let best = -1,
      period = 0
    for (let lag = 30; lag <= 120; lag++) {
      let xy = 0,
        xx = 0,
        yy = 0
      for (let j = lag; j < a.length; j++) {
        const x = a[j - lag] - avg,
          y = a[j] - avg
        xx += x * x
        yy += y * y
        xy += x * y
      }
      if (xx * yy < 1e-15) continue
      const corr = xy / Math.sqrt(xx * yy)
      if (corr > best) {
        best = corr
        period = lag / 20
      }
    }
    return period ? { corr: best, period } : null
  }
  const metrics = {}
  const input = {
    hz,
    duration,
    rosters: lists.map((a) => a.map((p) => p.id)),
    squareSeed: 614,
    autocorrelation:
      '20 Hz trace, peak over 1.5–6 s. Strong group uses interior peak >= 0.95 and identical 50 ms lag bin.',
    voice: '0.52 + 0.29 sin(6.93t) + 0.14 cos(11.72t)',
    stretchContact:
      'Rear toe drift at 2–4 s. Both-feet clearance across the full 9.54 s cycle uses the lower of the two (0, -0.088, 0.15) shoe contact points.',
    arms: 'Local scale.y of Sleeve and Elbow on both seated arms. Elbow travel between successive 60 Hz samples is in world space.',
  }
  const samples = []
  let neckAngle = 0,
    neckCount = 0,
    matrices = 0,
    maxTip = 0,
    bites = 0,
    worstBite = 0
  let seatedFoot = 0,
    seatedHip = 0,
    standingFoot = 0,
    stretchToe = 0,
    bothFeet = 0,
    upperMin = Infinity,
    upperMax = 0,
    foreMin = Infinity,
    foreMax = 0
  const elbowStep = { sing: 0, meal: 0, stretch: 0, lead: 0 }
  const extremes = {}
  const point = new T.Vector3(),
    anchor = new T.Vector3()
  function drift(a, b) {
    return Math.hypot(a.x - b.x, a.z - b.z) * 1000
  }
  for (const list of lists) {
    const update = cast(new T.Group(), list, false)
    const actors = update.roots.map((root, i) => {
      const all = []
      root.traverse((o) => all.push(o))
      const byName = (n) => all.find((o) => o.name === n)
      const a = {
        ...list[i],
        all,
        shoulders: all.filter((o) => o.name === 'Sleeve'),
        elbows: all.filter((o) => o.name === 'Elbow'),
        previous: [new T.Vector3(), new T.Vector3()],
        chin: [],
        body: byName('Spine'),
        head: byName('Head'),
        neck: byName('Neck'),
        hand: byName('Hand'),
        eyes: byName('Eyes'),
        lips: byName('Mouth'),
        shoes: all.filter((o) => o.name === 'Shoe'),
        sticks: byName('Chopsticks'),
        rice: byName('Rice'),
        fixed: [],
        roll: [],
        yawTrack: [],
        wrist: [],
        blinks: [],
        minDistance: Infinity,
      }
      if (a.shoes.length !== 2 || a.shoulders.length !== 2 || a.elbows.length !== 2)
        throw Error('Limb joint count')
      if (a.neck) neckCount++
      if (a.action === 'sing') samples.push(a)
      return a
    })
    const end = list[0].action === 'stretch' ? 9.54 : duration
    for (let frame = 0; frame / hz < end; frame++) {
      const t = frame / hz
      update(t, 0.52 + 0.29 * Math.sin(6.93 * t) + 0.14 * Math.cos(11.72 * t))
      for (const a of actors) {
        for (const bone of a.all) {
          matrices++
          if (!bone.matrixWorld.elements.every(Number.isFinite))
            throw Error(`Nonfinite ${bone.name} at ${t}s, actor ${a.id}`)
        }
        if (a.neck)
          neckAngle = Math.max(
            neckAngle,
            (2 * Math.acos(Math.min(1, Math.abs(a.neck.quaternion.w))) * 180) / Math.PI
          )
        for (let i = 0; i < 2; i++) {
          point.setFromMatrixPosition(a.elbows[i].matrixWorld)
          const dist = point.distanceTo(a.previous[i]) * 1000
          if (frame && dist > elbowStep[a.action]) {
            elbowStep[a.action] = dist
            extremes[a.action + 'Elbow'] = { id: a.id, side: i, frame }
          }
          a.previous[i].copy(point)
          if (a.action === 'sing') {
            const u = a.shoulders[i].scale.y,
              f = a.elbows[i].scale.y
            if (u < upperMin) {
              upperMin = u
              extremes.upperMin = { id: a.id, side: i, frame }
            }
            if (u > upperMax) {
              upperMax = u
              extremes.upperMax = { id: a.id, side: i, frame }
            }
            if (f < foreMin) {
              foreMin = f
              extremes.foreMin = { id: a.id, side: i, frame }
            }
            if (f > foreMax) {
              foreMax = f
              extremes.foreMax = { id: a.id, side: i, frame }
            }
          }
        }
        if (a.action === 'sing') {
          a.roll.push(a.body.rotation.z)
          // Head origin is at the underside of the jaw, above both arm roots.
          // This is a posed height difference, not an anatomical neck length.
          const e = a.head.matrixWorld.elements
          a.chin.push((e[13] - mean(a.shoulders.map((o) => o.matrixWorld.elements[13]))) * 1000)
          a.yawTrack.push(Math.atan2(e[8], e[10]) - a.yaw)
          point.setFromMatrixPosition(a.hand.matrixWorld)
          a.wrist.push((point.x - a.x) * Math.sin(a.yaw) + (point.z - a.z) * Math.cos(a.yaw))
          const shut = a.eyes.scale.y < 0.3
          if (shut && !a.shut) a.blinks.push(t)
          a.shut = shut
          const y = a.body.matrixWorld.elements[13]
          if (!frame) a.hip = y
          seatedHip = Math.max(seatedHip, 1000 * Math.abs(y - a.hip))
        }
        if (a.action === 'meal' && a.rice.scale.x > 0.5) {
          // Tip midpoint in actorUniform.serving(), including its 2 mm offset.
          point.set(0, 0.002, 0.153).applyMatrix4(a.sticks.matrixWorld)
          anchor.setFromMatrixPosition(a.rice.matrixWorld)
          maxTip = Math.max(maxTip, point.distanceTo(anchor) * 1000)
          bites++
          point.set(0, 0, a.lips.userData.depth ?? 0.1221).applyMatrix4(a.lips.matrixWorld)
          a.minDistance = Math.min(a.minDistance, point.distanceTo(anchor) * 1000)
        }
        if (a.action === 'lead') continue
        for (const [i, shoe] of a.shoes.entries()) {
          if (a.action === 'stretch') {
            point.set(0, -0.088, 0.15).applyMatrix4(shoe.matrixWorld)
            if (i === 0) {
              anchor.set(0, -0.088, 0.15).applyMatrix4(a.shoes[1].matrixWorld)
              const clearance = 1000 * (Math.min(point.y, anchor.y) - (a.y ?? 0))
              if (clearance > bothFeet && clearance > 1e-6) {
                bothFeet = clearance
                extremes.airborne = { id: a.id, frame }
              }
            }
            if (i !== 0 || t < 2 || t > 4) continue
          } else point.set(0, -0.088, -0.044).applyMatrix4(shoe.matrixWorld)
          a.fixed[i] ??= point.clone()
          const d = drift(point, a.fixed[i])
          if (a.action === 'stretch') stretchToe = Math.max(stretchToe, d)
          else if (a.action === 'meal') standingFoot = Math.max(standingFoot, d)
          else seatedFoot = Math.max(seatedFoot, d)
        }
      }
    }
    for (const a of actors) if (a.action === 'meal') worstBite = Math.max(worstBite, a.minDistance)
  }
  for (const key of ['roll', 'yawTrack', 'wrist']) {
    const peaks = samples.map((a) => periodicity(a[key])).filter(Boolean)
    const counts = new Map()
    // A slow drift can give a maximum right at the minimum lag. Only count
    // strong interior maxima when reporting the largest shared period group.
    for (const { period, corr } of peaks) {
      if (corr >= 0.95 && period > 1.5 && period < 6) counts.set(period, (counts.get(period) ?? 0) + 1)
    }
    metrics[key + 'RepetitionMedian'] = median(peaks.map((p) => p.corr))
    const mode = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]
    metrics[key + 'MostCommonStrongLagSeconds'] = mode?.[0] ?? null
    metrics[key + 'MaxSameStrongLagCount'] = mode?.[1] ?? 0
    metrics[key + 'MovingCount'] = peaks.length
  }
  const blinkSD = samples
    .filter((a) => a.blinks.length > 2)
    .map((a) => std(a.blinks.slice(1).map((t, i) => t - a.blinks[i])))
  Object.assign(metrics, {
    blinkIntervalStdSecondsMedian: median(blinkSD),
    pupilsWithThreeBlinks: blinkSD.length,
    maxNeckDegrees: neckCount ? neckAngle : null,
    actorsWithNeck: neckCount,
    seatedShoulderToChinMmMedian: median(samples.map((a) => mean(a.chin))),
    seatedUpperArmScaleMin: upperMin,
    seatedUpperArmScaleMax: upperMax,
    seatedForearmScaleMin: foreMin,
    seatedForearmScaleMax: foreMax,
    seatedElbowMaxFrameMm: elbowStep.sing,
    mealElbowMaxFrameMm: elbowStep.meal,
    leadElbowMaxFrameMm: elbowStep.lead,
    stretchElbowMaxFrameMm: elbowStep.stretch,
    stretchBothFeetAirborneMaxMm: bothFeet,
    seatedHipVerticalMaxMm: seatedHip,
    seatedHeelDriftMaxMm: seatedFoot,
    standingHeelDriftMaxMm: standingFoot,
    stretchRearToeDriftMaxMm: stretchToe,
    tipToVisibleFoodMaxMm: maxTip,
    worstClosestVisibleBiteToMouthMm: worstBite,
  })
  if (!bites || !Number.isFinite(worstBite) || maxTip > 5)
    throw Error('Chopstick-to-food separation, mm: ' + maxTip)
  for (const k of Object.keys(metrics)) {
    if (metrics[k] === null) continue
    if (!Number.isFinite(metrics[k])) throw Error('Invalid pose metric ' + k)
    metrics[k] = +metrics[k].toFixed(4)
  }
  return { input, metrics, extremes, matricesChecked: matrices, visibleFoodSamples: bites }
}
