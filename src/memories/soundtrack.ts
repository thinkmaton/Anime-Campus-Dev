import { prefs } from '../ui/view'
import { asset } from '../engine/assets'
import type { DialogueBus } from './meetingVoice'

/** One approved clip ships with the game. User-selected replacements stay in memory. */
export function soundtrack(shared: () => DialogueBus) {
  let pending: AbortController | undefined
  let ownedContext = false
  let bundled = false
  let context: AudioContext | undefined,
    source: AudioBufferSourceNode | undefined,
    volume: GainNode | undefined
  let track: AudioBuffer | undefined,
    origin = 0,
    offset = 0,
    duration = 0,
    running = false
  let levels = new Float32Array()
  function silence() {
    source?.stop()
    source?.disconnect()
    source = undefined
  }
  function now() {
    return track && context ? context.currentTime : performance.now() * 0.001
  }
  function time() {
    return offset + (running ? Math.max(0, now() - origin) : 0)
  }
  function stop() {
    offset = time()
    running = false
    silence()
  }
  function mute() {
    if (context && !prefs.muted && context.state !== 'running') void context.resume().catch(() => {})
    if (volume)
      volume.gain.value = (ownedContext ? (prefs.muted ? 0 : prefs.volume * 0.01) : 1) * (bundled ? 1.3 : 1)
  }
  // Animation time is continuous. Only the repeating local song wraps.
  function resume() {
    if (running) return
    if (track && context && volume) {
      if (context.state !== 'running') void context.resume().catch(() => {})
      source = context.createBufferSource()
      source.buffer = track
      source.loop = true
      source.connect(volume)
      mute()
      source.start(0, offset % duration)
    }
    origin = now()
    running = true
  }
  async function init(song: boolean, file?: File) {
    pending?.abort()
    stop()
    const token = ++version
    offset = 0
    // Keep a working track if a player selects an unreadable file.
    if (!file) {
      track = undefined
      levels = new Float32Array()
      duration = 0
    }
    if (!song) return
    if (!context) {
      const bus = shared()
      ownedContext = !bus
      context = bus?.context ?? new AudioContext()
      volume = context.createGain()
      volume.connect(bus?.output ?? context.destination)
    }
    void context.resume().catch(() => {})
    if (file && file.size > 16 * 1024 * 1024) throw Error('请选用 16 MB 以内的本地文件')
    const request = new AbortController()
    pending = request
    const timeout = setTimeout(() => request.abort(), 12000)
    let bytes: ArrayBuffer
    try {
      if (file) bytes = await file.arrayBuffer()
      else {
        const response = await fetch(asset('audio/class14-song.m4a'), { signal: request.signal })
        if (!response.ok) throw Error('合唱原声加载失败')
        bytes = await response.arrayBuffer()
      }
    } finally {
      clearTimeout(timeout)
      if (pending === request) pending = undefined
    }
    if (token !== version) return
    const decoded = await context.decodeAudioData(bytes)
    if (token !== version) return
    if (decoded.duration > 120 || decoded.duration < 1) throw Error('请选用两分钟以内的原声')
    bundled = !file
    track = decoded
    duration = decoded.duration
    const channel = decoded.getChannelData(0)
    const step = Math.floor(decoded.sampleRate / 40)
    levels = new Float32Array(Math.ceil(channel.length / step))
    for (let i = 0; i < levels.length; i++) {
      let power = 0
      for (let j = i * step; j < Math.min((i + 1) * step, channel.length); j++) power += channel[j] ** 2
      const db = 10 * Math.log10(1e-9 + power / step)
      levels[i] = Math.max(0, Math.min(1, (db + 44) / 28))
    }
  }
  let version = 0
  return {
    init,
    pause: stop,
    resume,
    mute,
    cancel() {
      version++
      pending?.abort()
      pending = undefined
      stop()
      track = undefined
      levels = new Float32Array()
      offset = 0
      duration = 0
      if (context && ownedContext) void context.suspend().catch(() => {})
    },
    get t() {
      return time()
    },
    get playing() {
      return running
    },
    get loaded() {
      return !!track
    },
    get duration() {
      return duration
    },
    level(t: number) {
      if (!track) return 0.54 + 0.31 * Math.sin(t * 7.4) + 0.14 * Math.cos(t * 12.1)
      // Interpolate the smoothed envelope at display rate, including the loop seam.
      const n = levels.length
      const frame = ((t % duration) / duration) * n
      const i = Math.floor(frame)
      const a = levels[(i + n - 1) % n],
        b = levels[i % n],
        c = levels[(i + 1) % n],
        d = levels[(i + 2) % n]
      const left = 0.2 * a + 0.57 * b + 0.23 * c
      return left + (frame - i) * (0.2 * b + 0.57 * c + 0.23 * d - left)
    },
  }
}
