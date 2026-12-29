import type { Library } from './game'

export type Mode = 'original' | 'auto' | '0' | '1' | '2' | '3'

// The original sculpture is procedural. Load the separate comparison asset
// on the first game-quality request only, and retry on a subsequent click.
export function selector(choose: (id: Mode) => void) {
  const panel = document.getElementById('quality')!
  const input = panel.querySelector('select')!
  const [original, game] = panel.querySelectorAll('button')
  original.onclick = () => choose('original')
  game.onclick = () => choose(input.value as Mode)
  input.onchange = () => choose(input.value as Mode)
  function refresh(mode: Mode) {
    if (mode !== 'original') input.value = mode
    original.setAttribute('aria-pressed', String(mode === 'original'))
    game.setAttribute('aria-pressed', String(mode !== 'original'))
  }
  let pending: Promise<Library> | undefined
  async function load() {
    const [{ gameLibrary }, response] = await Promise.all([
      import('./game'),
      fetch(import.meta.env.BASE_URL + 'assets/actors/teacher-library.glb'),
    ])
    if (!response.ok) throw Error('Missing teacher library')
    return gameLibrary(await response.arrayBuffer())
  }
  function library() {
    pending ??= load().catch((error) => {
      pending = undefined
      throw error
    })
    return pending
  }
  return { library, refresh }
}
