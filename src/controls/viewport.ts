// The CSS stage is authoritative even when fullscreen / direction locking is
// unavailable. A positive turn is clockwise, a negative turn counterclockwise.
export const viewport = { width: innerWidth, height: innerHeight, rotated: false, turn: 0 }
type Orientation = ScreenOrientation & { lock?: (direction: 'landscape') => Promise<void> }
type Direction = 'landscape' | 'portrait' | 'auto'
const storageKey = 'campus-orientation'

function initialDirection(): Direction {
  if (!matchMedia('(pointer: coarse)').matches) return 'auto'
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved === 'landscape' || saved === 'portrait' || saved === 'auto') return saved
  } catch {
    /* Private browsing may disable persistence. */
  }
  return Math.min(innerWidth, innerHeight) <= 600 ? 'landscape' : 'auto'
}

export function display(resize: () => void) {
  const stage = document.getElementById('stage')!
  const isLandscape = () => stage.hasAttribute('data-landscape')
  const orientation = screen.orientation as Orientation | undefined
  let direction = initialDirection()
  let locked = false
  let ownedFullscreen = false
  let generation = 0

  function update() {
    const width = document.documentElement.clientWidth
    const height = document.documentElement.clientHeight
    const landscape = direction === 'auto' ? width >= height : direction === 'landscape'
    const turn = landscape ? (width < height ? 1 : 0) : width > height ? -1 : 0
    stage.toggleAttribute('data-rotated', !!turn)
    stage.toggleAttribute('data-landscape', landscape)
    const w = stage.clientWidth,
      h = stage.clientHeight
    if (!w || !h) return
    if (w === viewport.width && h === viewport.height && turn === viewport.turn) return
    Object.assign(viewport, { width: w, height: h, rotated: !!turn, turn })
    resize()
  }

  function unlock() {
    if (locked) {
      try {
        orientation?.unlock()
      } catch {
        /* Already released by the browser. */
      }
      locked = false
    }
  }

  async function toggle() {
    const current = ++generation
    direction = isLandscape() ? 'portrait' : 'landscape'
    try {
      localStorage.setItem(storageKey, direction)
    } catch {
      /* The current session still respects the player's choice. */
    }
    update()
    if (direction === 'portrait') {
      unlock()
      if (ownedFullscreen && document.fullscreenElement) await document.exitFullscreen().catch(() => {})
      return
    }
    if (!document.fullscreenElement && document.fullscreenEnabled) {
      try {
        await document.documentElement.requestFullscreen({ navigationUI: 'hide' })
        ownedFullscreen = true
        if (current !== generation) {
          if (!isLandscape() && document.fullscreenElement) await document.exitFullscreen()
          return
        }
      } catch {
        /* The CSS viewport already provides a full landscape view. */
      }
    }
    if (current !== generation) return
    try {
      if (orientation?.lock) {
        await orientation.lock('landscape')
        if (current === generation) locked = true
        else if (!isLandscape()) orientation.unlock()
      }
    } catch {
      /* Keep the CSS rotation on phones that cannot lock orientation. */
    }
    update()
  }
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && ownedFullscreen) {
      ownedFullscreen = false
      unlock()
    }
    update()
  })
  new ResizeObserver(update).observe(stage)
  window.addEventListener('resize', update)
  window.visualViewport?.addEventListener('resize', update)
  window.addEventListener('pageshow', update)
  update()
  return { toggle }
}
