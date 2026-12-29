import * as T from 'three'

// C1 interpolation, with each row keyed by its height or distance from the heel.
export function section(rows: number[][], value: number) {
  let i = 1
  while (i < rows.length - 1 && rows[i][0] < value) i++
  const l = rows[i - 1],
    r = rows[i],
    a = rows[Math.max(0, i - 2)],
    b = rows[Math.min(rows.length - 1, i + 1)]
  const delta = r[0] - l[0],
    u = T.MathUtils.clamp((value - l[0]) / delta, 0, 1)
  return l.slice(1).map((x, j) => {
    const q = j + 1
    const m0 = ((r[q] - a[q]) * delta) / (r[0] - a[0]),
      m1 = ((b[q] - l[q]) * delta) / (b[0] - l[0])
    return T.MathUtils.lerp(x, r[q], u * u * (3 - 2 * u)) + u * (1 - u) * ((1 - u) * m0 - u * m1)
  })
}
