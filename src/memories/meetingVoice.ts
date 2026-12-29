import data from '../../data/meeting.json'
import { prefs } from '../ui/view'
import type { Vector3 } from 'three'
import { asset } from '../engine/assets'
import type { sounds } from '../systems/audio'

export type DialogueBus = ReturnType<ReturnType<typeof sounds>['dialogue']>

const { phrases, gap } = data
type Line = { start: number; end: number }
const volume = () => (prefs.muted ? 0 : prefs.volume * 0.01)

// The in-game dialogue is an original performance. Never substitute an
// outdated recording when an editor has changed a line or added new material.
const recorded = new Map([
  ['阳光自信，全力以赴', 'encourage.mp3'],
  ['每一科都有容易和难的题，你们要学会放弃', 'choices.mp3'],
])
async function gameLines(ctx: AudioContext, signal: AbortSignal) {
  if (!phrases.every((line) => recorded.has(line))) return
  const pending = new AbortController()
  const abort = () => pending.abort()
  signal.addEventListener('abort', abort, { once: true })
  const timeout = setTimeout(abort, 15000)
  try {
    return await Promise.all(
      phrases.map(async (line) => {
        const r = await fetch(asset('audio/' + recorded.get(line)), { signal: pending.signal })
        if (!r.ok) throw Error('Dialogue unavailable')
        const buffer = await ctx.decodeAudioData(await r.arrayBuffer())
        if (buffer.duration < 1 || buffer.duration > 15) throw Error('Invalid dialogue')
        return buffer
      })
    )
  } finally {
    clearTimeout(timeout)
    signal.removeEventListener('abort', abort)
    abort()
  }
}

// One buffer and one clock keep speech, mouth movement, pauses, and wrap
// points sample-aligned. The silent lead-in is part of the last gap.
function sequence(ctx: AudioContext, clips: AudioBuffer[]) {
  const rate = ctx.sampleRate
  const silence = Math.round(rate * gap)
  const total = clips.reduce((sum, clip) => sum + clip.length + silence, 0)
  const buffer = ctx.createBuffer(1, total, rate)
  let cursor = Math.round(0.38 * rate)
  const lines: Line[] = clips.map((clip) => {
    const start = cursor
    buffer.copyToChannel(clip.getChannelData(0), 0, cursor)
    cursor += clip.length + silence
    return { start: start / rate, end: (start + clip.length) / rate }
  })
  const samples = buffer.getChannelData(0)
  const step = Math.round(rate / 50)
  const levels = new Float32Array(Math.ceil(total / step))
  for (let i = 0; i < levels.length; i++) {
    let sum = 0
    for (let k = i * step; k < Math.min(total, (i + 1) * step); k++) sum += samples[k] * samples[k]
    levels[i] = Math.min(0.96, Math.max(0, (10 * Math.log10(1e-9 + sum / step) + 46) / 38))
  }
  return {
    lines,
    buffer,
    level(t: number) {
      const i = Math.floor((t * rate) / step)
      return 0.55 * (levels[i] ?? 0) + 0.21 * (levels[i - 1] ?? 0) + 0.24 * (levels[i + 1] ?? 0)
    },
  }
}

// If dialogue files fail to load or a line was edited, request a Mandarin
// voice from the device. Only completion of the current line queues the next.
function deviceVoice(signal: AbortSignal) {
  const synth = window.speechSynthesis
  const supported = !!synth && !!window.SpeechSynthesisUtterance
  let current: SpeechSynthesisUtterance | undefined
  let index = 0,
    start = 0.38,
    end = -1,
    now = 0,
    speaking = false,
    confirmed = false,
    blocked = false,
    missingVoice = false,
    cycles = 0

  function stop() {
    if (!current) return
    current.onstart = current.onend = current.onerror = null
    current = undefined
    synth.cancel()
    speaking = false
    start = now
    end = -1
  }

  // The first list on Android can arrive before the Chinese voice pack.
  // Reconsider a missing language on the next active frame, never while paused.
  synth?.addEventListener?.(
    'voiceschanged',
    () => {
      if (missingVoice) blocked = missingVoice = false
    },
    { signal }
  )

  // On mobile the album click is the only guaranteed user gesture. Warm the
  // speech queue now, before downloading the teacher. Never read text early.
  if (supported && volume() && navigator.maxTouchPoints > 0 && navigator.userActivation?.isActive !== false) {
    try {
      synth.getVoices()
      const prime = new SpeechSynthesisUtterance('')
      prime.lang = 'zh-CN'
      prime.volume = 0
      synth.speak(prime)
      synth.cancel()
    } catch {
      // Some engines reject empty requests. Check the real line below.
    }
  }

  function failed(noVoice = false) {
    current = undefined
    confirmed = speaking = false
    blocked = true
    missingVoice = noVoice
    start = now
  }
  function speak() {
    try {
      const voices = synth.getVoices()
      const choices = voices.filter((v) =>
        /^(?:zh$|zh[-_](?:CN|Hans|SG|TW|Hant)(?:[-_]|$)|cmn(?:[-_]|$))/i.test(v.lang)
      )
      // An empty list can just mean the platform is still loading voices.
      // If the list is populated, avoid reading Chinese with an English voice.
      if (voices.length && !choices.length) return failed(true)
      const u = new SpeechSynthesisUtterance(phrases[index])
      const local = choices.filter((v) => v.localService)
      const preferred = local.length ? local : choices
      u.voice = preferred.find((v) => /^zh[-_](CN|Hans)/i.test(v.lang)) ?? preferred[0] ?? null
      u.rate = 0.91
      u.lang = 'zh-CN'
      u.volume = Math.min(1, volume() / 0.6)
      u.onstart = () => {
        if (current !== u) return
        confirmed = speaking = true
        start = now
      }
      u.onend = () => {
        if (current !== u) return
        if (!speaking) return failed()
        speaking = false
        end = now
        current = undefined
      }
      u.onerror = (event) => {
        if (current === u)
          failed(event?.error === 'language-unavailable' || event?.error === 'voice-unavailable')
      }
      current = u
      synth.speak(u)
    } catch {
      failed()
    }
  }
  function retry(t: number) {
    if (!supported || !volume()) return
    stop()
    blocked = missingVoice = false
    start = now = t
    end = -1
    // Keep this call in the click handler, including after a failed attempt.
    speak()
  }
  function tick(t: number) {
    now = t
    if (end >= 0 && t >= end + gap) {
      if (++index === phrases.length) {
        index = 0
        cycles++
      }
      start = t
      end = -1
    }
    const duration = 0.55 + phrases[index].length * 0.265
    if (current && now - start > (speaking ? Math.max(8, duration * 2 + 2) : 3)) {
      stop()
      failed()
    }
    if (end < 0 && t >= start && !current) {
      if (supported && !blocked && volume() > 0) speak()
      else if (t >= start + duration) end = t
    }
    // Captions and mouth animation continue even if the device stays silent.
    const talking = end < 0 && now >= start && (speaking || !current || now - start > 1)
    const level = talking ? 0.44 + 0.22 * Math.sin((t - start) * 22) + 0.18 * Math.sin((t - start) * 11.4) : 0
    return { index, cycles, level }
  }
  return {
    stop,
    tick,
    retry,
    supported,
    get available() {
      return confirmed
    },
    get speaking() {
      return speaking
    },
    get blocked() {
      return blocked
    },
    get missingVoice() {
      return missingVoice
    },
  }
}

export function meetingVoice(bus?: DialogueBus) {
  const controller = new AbortController()
  let ctx: AudioContext | undefined,
    source: AudioBufferSourceNode | undefined,
    gain: GainNode | undefined,
    pan: StereoPannerNode | undefined
  let pcm: ReturnType<typeof sequence> | undefined, device: ReturnType<typeof deviceVoice> | undefined
  let origin = 0,
    offset = 0,
    playing = false
  let index = 0,
    cycles = 0,
    level = 0
  const clock = () => (pcm && ctx ? ctx.currentTime : performance.now() * 0.001)
  const time = () => offset + (playing ? Math.max(0, clock() - origin) : 0)
  function pause() {
    offset = time()
    playing = false
    if (source) {
      source.stop()
      source.disconnect()
      source = undefined
    }
    device?.stop()
  }
  async function init() {
    if (typeof location !== 'undefined') {
      try {
        ctx = bus?.context ?? new AudioContext()
        void ctx.resume().catch(() => {})
        const clips = await gameLines(ctx, controller.signal).catch(() => undefined)
        if (controller.signal.aborted) return
        if (clips) {
          pcm = sequence(ctx, clips)
          gain = ctx.createGain()
          const output = bus?.output ?? ctx.destination
          gain.connect(output)
          if (ctx.createStereoPanner) {
            pan = ctx.createStereoPanner()
            pan.connect(gain)
          }
          return
        }
      } catch {
        pcm = undefined
      }
    }
    if (controller.signal.aborted) return
    if (ctx && !bus) void ctx.close().catch(() => {})
    ctx = undefined
    device = deviceVoice(controller.signal)
  }
  function retry() {
    if (!playing || !volume()) return
    if (ctx && ctx.state !== 'running') void ctx.resume().catch(() => {})
    device?.retry(time())
  }
  function mute() {
    if (gain) gain.gain.value = (bus ? 1 : volume()) * (pan ? 1.2 : 1)
    if (volume()) retry()
    else device?.stop()
  }
  function resume() {
    if (playing || controller.signal.aborted) return
    if (pcm && ctx && gain) {
      void ctx.resume().catch(() => {})
      source = ctx.createBufferSource()
      source.buffer = pcm.buffer
      source.loop = true
      source.connect(pan ?? gain)
      mute()
      source.start(0, offset % pcm.buffer.duration)
    }
    origin = clock()
    playing = true
  }
  function tick(pos: Vector3) {
    if (!playing) return
    const t = time()
    if (pcm && ctx) {
      // Keep both channels audible even far from the lectern or facing away.
      if (pan) pan.pan.value = (0.25 * pos.x) / Math.max(1, Math.hypot(pos.x, pos.z))
      const progress = t % pcm.buffer.duration
      index = pcm.lines.findIndex((l) => progress < l.end + gap * 0.64)
      if (index < 0) index = phrases.length - 1
      cycles = Math.floor(t / pcm.buffer.duration)
      level = pcm.level(progress)
    } else if (device) ({ index, cycles, level } = device.tick(t))
  }
  return {
    init,
    resume,
    mute,
    retry,
    replay() {
      if (!playing || !volume()) return
      if (!pcm) return retry()
      pause()
      offset = cycles * pcm.buffer.duration + Math.max(0, pcm.lines[index].start - 0.06)
      resume()
    },
    get needsRetry() {
      return playing && volume() > 0 && (pcm ? ctx?.state !== 'running' : !!device?.blocked)
    },
    get unsupported() {
      return !!device && !device.supported
    },
    get missingVoice() {
      return !!device?.missingVoice
    },
    pause,
    tick,
    cancel() {
      controller.abort()
      pause()
      pan?.disconnect()
      gain?.disconnect()
      if (ctx && !bus) void ctx.close().catch(() => {})
      pcm = undefined
    },
    get t() {
      return time()
    },
    get playing() {
      return playing
    },
    get duration() {
      return pcm?.buffer.duration ?? 0
    },
    get loaded() {
      return !!pcm || !!device?.available
    },
    get index() {
      return index
    },
    get amplitude() {
      return level
    },
    stats() {
      return {
        index,
        cycles,
        text: phrases[index],
        source: pcm ? 'dialogue' : device?.available ? 'browser' : 'captions',
        speaking:
          playing && volume() > 0 && (pcm ? ctx?.state === 'running' && level > 0.025 : !!device?.speaking),
      }
    },
  }
}
