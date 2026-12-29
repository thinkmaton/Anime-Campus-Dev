import { asset } from '../engine/assets'
import { $, icon, prefs, save } from '../ui/view'

// Stream the long loop. Short one-shots use one unlocked context, so a step
// fired by the render loop never requires a separate media playback gesture.
export function sounds() {
  const music = new Audio()
  music.loop = true
  music.setAttribute('playsinline', '')
  const retry = $('retrySound')
  const clips: AudioBuffer[] = []
  let ctx: AudioContext | undefined, master: GainNode | undefined, bed: GainNode | undefined
  let active = false,
    mix = 1,
    cooldown = 0,
    steps = 0,
    request = 0,
    timer = 0
  const enabled = () => active && !prefs.muted && prefs.volume > 0 && !document.hidden
  const blocked = () => music.paused || !!music.error || (!!ctx && ctx.state !== 'running')

  function check() {
    retry.hidden = !enabled() || !blocked()
    retry.lastElementChild!.textContent = music.error ? '重新加载声音' : '轻触开启声音'
  }

  function prepare() {
    active = true
    // Where supported, request the same playback category as a media player.
    try {
      const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
      if (session) session.type = 'playback'
    } catch {
      /* Optional iOS API. */
    }
    music.src = asset('audio/campus.mp3')
    try {
      const context = new AudioContext()
      const output = context.createGain()
      const ambient = context.createGain()
      context.createMediaElementSource(music).connect(ambient).connect(output).connect(context.destination)
      ctx = context
      master = output
      bed = ambient
      ctx.onstatechange = check
      for (const i of [0, 1]) {
        void fetch(asset('audio/step' + i + '.mp3'))
          .then((r) => r.arrayBuffer())
          .then((bytes) => context.decodeAudioData(bytes))
          .then((clip) => {
            clips[i] = clip
          })
          .catch(() => {
            /* Keep ambience and the other foot available. */
          })
      }
    } catch {
      /* Native MP3 playback still works without Web Audio. */
    }
  }

  function levels() {
    const volume = enabled() ? prefs.volume / 100 : 0
    if (master && bed && ctx) {
      master.gain.value = volume
      bed.gain.setTargetAtTime(mix, ctx.currentTime, 0.08)
    } else if (active) music.volume = volume * mix
    for (const id of ['audio', 'playAudio']) {
      const button = $(id)
      button.innerHTML = icon(prefs.muted ? 'mute' : 'audio')
      button.title = prefs.muted || !active ? '开启声音' : '静音'
      button.setAttribute('aria-label', button.title)
    }
  }

  // A quiet two-note bell gives immediate feedback even on a slow connection.
  function bell() {
    if (!ctx || !master) return
    for (const [delay, pitch] of [
      [0, 659.25],
      [0.135, 987.77],
    ]) {
      const note = ctx.createOscillator(),
        gain = ctx.createGain()
      const t = ctx.currentTime + delay
      note.frequency.value = pitch
      gain.gain.setValueAtTime(0, t)
      gain.gain.linearRampToValueAtTime(0.105, t + 0.012)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.8)
      note.connect(gain).connect(master)
      note.start(t)
      note.stop(t + 0.82)
    }
  }

  function sync() {
    const id = ++request
    clearTimeout(timer)
    levels()
    retry.hidden = true
    if (!enabled()) {
      music.pause()
      return
    }
    // Both calls must happen inside the click, before fullscreen or any await.
    if (ctx && ctx.state !== 'running') void ctx.resume().catch(check)
    if (music.error) music.load()
    if (music.paused) {
      void music.play().catch(() => {
        if (request === id && enabled()) check()
      })
    }
    // Some browsers leave resume() pending after a call or an app switch.
    timer = window.setTimeout(check, 1000)
  }
  function start() {
    const first = !active && !prefs.muted && prefs.volume > 0
    if (first) prepare()
    sync()
    if (first && enabled()) bell()
  }
  function toggle() {
    prefs.muted = active && !prefs.muted
    if (!prefs.volume) prefs.volume = 60
    save()
    start()
  }
  retry.onclick = start
  music.addEventListener('playing', check)
  music.addEventListener('error', check)
  music.addEventListener('pause', check)
  document.addEventListener('visibilitychange', sync)
  window.addEventListener('pageshow', sync)
  function recover(event: Event) {
    if (event.target instanceof Node && retry.contains(event.target)) return
    if (enabled() && blocked() && !music.error) sync()
  }
  document.addEventListener('pointerup', recover, true)
  document.addEventListener('keydown', recover, true)
  levels()
  return {
    start,
    toggle,
    context: () => ctx,
    dialogue() {
      // Muted visitors may open the meeting before playing any other sound.
      if (!active) {
        prepare()
        levels()
      }
      return ctx && master ? { context: ctx, output: master } : undefined
    },
    mix(value: number) {
      mix = value
      levels()
    },
    walk(dt: number, speed: number) {
      cooldown -= dt
      if (cooldown > 0 || speed <= 1.15 || !enabled() || !ctx || !master || ctx.state !== 'running') return
      const clip = clips[steps % 2] ?? clips[1 - (steps % 2)]
      if (!clip) return
      const step = ctx.createBufferSource(),
        gain = ctx.createGain()
      step.buffer = clip
      gain.gain.value = speed > 5 ? 0.37 : 0.28
      step.connect(gain).connect(master)
      step.start()
      steps++
      cooldown = speed > 5 ? 0.24 : 0.39
    },
    stats() {
      return {
        active,
        muted: prefs.muted,
        context: ctx?.state,
        time: music.currentTime,
        paused: music.paused,
        steps,
        mix,
        volume: master?.gain.value ?? music.volume,
      }
    },
  }
}
