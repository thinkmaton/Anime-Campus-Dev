// A reproducible track for each student. All cues use time in seconds: a
// student returning to the frustum does not need to replay any missed frames.
const { sin, cos, floor, PI } = Math
const tau = PI * 2
function smooth(a: number, b: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
function sample(i: number, salt: number) {
  let n = Math.imul((i + 1) ^ salt, 0x45d9f3b)
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
// Move between poses with time to settle at each end.
function shift(time: number, salt: number) {
  const i = floor(time),
    local = time - i
  const a = sample(i, salt),
    b = sample(i + 1, salt)
  return (a + smooth(0.18, 0.76, local) * (b - a)) * 2 - 1
}
function event(time: number, period: number, salt: number, span: number) {
  const n = floor(time / period)
  const point = (period - span - 0.14) * sample(n, salt) + 0.07
  const u = (time - period * n - point) / span
  return smooth(0, 0.29, u) * (1 - smooth(0.65, 1, u))
}
// One blink per variable-length phrase, with a quick close and slower release.
function eyelids(time: number, period: number, salt: number) {
  const i = floor(time / period)
  const t = time - i * period - 0.1 - sample(i, salt) * (period - 0.62)
  const close = (x: number) => smooth(0, 0.064, x) * (1 - smooth(0.089, 0.203, x))
  return 1 - 0.978 * Math.max(close(t), sample(i, 29 ^ salt) < 0.115 ? close(t - 0.266) : 0)
}

export function manner(id: number) {
  const seed = Math.imul(7411, id + 31)
  const phase = sample(3, seed) * 23,
    cadence = sample(7, seed),
    breathHz = 0.199 + 0.083 * sample(11, seed),
    beatPhase = 0.3 * (sample(9, seed) - 0.5),
    preference = sample(1, seed) * 2 - 1
  // Keep phase jitter monotone so gestures never run backwards.
  return (t: number, level: number, signals: Motion) => {
    const a = t + phase
    const transfer = shift(a / (2.8 + cadence), seed)
    const settle = shift(a / (2.45 + cadence * 0.88), seed ^ 912)
    const breath = tau * breathHz * a + 0.24 * sin(0.8 * a)
    const down = event(a, 5.7 + cadence, seed ^ 77, 1.68)
    const glanceT = a / (1.9 + cadence * 0.56)
    const gaze = shift(glanceT, seed ^ 17)
    const pick = event(a, 3.7 + cadence, seed ^ 523, 1.5)
    const beat = 3.53 * t + beatPhase
    signals.breath = sin(breath) - 0.145 * cos(2 * breath)
    signals.raise = sin(breath - 0.35)
    signals.roll = transfer
    signals.settle = settle
    signals.down = down
    signals.attention = event(a + 1, 4.37 + cadence, seed ^ 61, 1.68)
    signals.look = shift(glanceT - 0.072, seed ^ 17)
    signals.focus = gaze
    signals.eyelid = eyelids(a, 3.21 + cadence * 1.33, seed ^ 311)
    signals.pulse = sin(beat) * (0.24 + 0.38 * pick + 0.19 * level)
    // Pause a syllable just before the crest of this student's chest rise.
    const cycle = breath / tau - floor(breath / tau)
    signals.inhale = smooth(0.122, 0.156, cycle) * (1 - smooth(0.193, 0.246, cycle))
    signals.nod = event(a, 3.9 + cadence, seed ^ 381, 0.66)
    signals.pick = pick
    signals.hand = shift(a / (1.52 + 0.6 * cadence), seed ^ 145)
    signals.tilt = preference
    signals.lag = shift(glanceT - 0.185, seed ^ 17)
    signals.hair = cos(breath - 0.64) * 0.22 + transfer * 0.12
    signals.vowel = shift(a * 2.7, seed ^ 191)
    const meal = t / (4.82 + cadence * 1.7) + phase + 0.049 * sin(a * 1.1) + 0.044 * sin(0.37 * a)
    signals.rhythm = meal - floor(meal)
    signals.speak = sample(floor(meal), seed ^ 58)
  }
}
export class Motion {
  breath = 0
  raise = 0
  roll = 0
  settle = 0
  down = 0
  attention = 0
  look = 0
  focus = 0
  eyelid = 1
  inhale = 0
  pulse = 0
  nod = 0
  pick = 0
  hand = 0
  tilt = 0
  lag = 0
  hair = 0
  vowel = 0
  rhythm = 0
  speak = 0
}
