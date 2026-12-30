import * as T from 'three'
import { playerGender } from './client'

// Use the same actors and wardrobe as roaming. The previews never need a photo,
// a second WebGL context or a persistent render loop.
export function guestForm(solo = false) {
  const option = (id: 'male' | 'female', label: string) => `<label class="visitorChoice">
    <canvas aria-hidden="true" width="304" height="310"></canvas>
    <span><input type="radio" name="gender" value="${id}" ${playerGender() === id ? 'checked' : ''}>${label}</span>
  </label>`
  return `<div id="guestChoice" role="radiogroup" aria-labelledby="guestTitle">
    <strong id="guestTitle">${solo ? '选择角色性别' : '选择游客角色性别'}</strong>
    <div id="uniform">${option('male', '男生')}${option('female', '女生')}</div>
    <small>${solo ? '角色选择保存在本机。你可以随时回到标题页更换校服。' : '游客无需注册。同场玩家能看到你的校服和临时编号。'}</small>
    <button class="primary" id="guest">${solo ? '保存角色' : '以游客身份进入'}</button>
  </div>`
}

export async function portraits(renderer: T.WebGLRenderer) {
  const slots = document.querySelectorAll<HTMLCanvasElement>('.visitorChoice canvas')
  if (!slots.length) return
  const { createModel } = await import('../player/studentModel')
  if (!slots[0].isConnected) return
  const { width, height } = slots[0]
  const scene = new T.Scene()
  const light = new T.DirectionalLight(0xfff5e6, 2.15)
  light.position.set(3, 6, -5)
  scene.add(light, new T.HemisphereLight(0xfffeff, 0xffdfc5, 2.12))
  const camera = new T.PerspectiveCamera(29, width / height, 0.08, 12)
  const target = new T.WebGLRenderTarget(width, height)
  target.texture.colorSpace = T.SRGBColorSpace
  const prev = renderer.getRenderTarget()
  const color = renderer.getClearColor(new T.Color()),
    alpha = renderer.getClearAlpha()
  const actors = Array.from(slots, (_, index) => {
    const root = new T.Group()
    const model = createModel(root, index === 0 ? 'male' : 'female')
    scene.add(root)
    root.rotation.y = index === 0 ? 0.29 : -0.35
    root.visible = false
    return { root, model }
  })
  try {
    renderer.setRenderTarget(target)
    renderer.setClearColor(0, 0)
    const pixels = new Uint8Array(width * height * 4)
    slots.forEach((canvas, index) => {
      const actor = actors[index]
      actor.root.visible = true
      camera.position.set(0, index === 0 ? 1.39 : 1.31, -1.68)
      camera.lookAt(0, camera.position.y, 0)
      actor.model.move(0, true, 0.2)
      renderer.render(scene, camera)
      renderer.readRenderTargetPixels(target, 0, 0, width, height, pixels)
      const ctx = canvas.getContext('2d')!
      const img = ctx.createImageData(width, height)
      for (let y = 0; y < height; y++)
        img.data.set(pixels.subarray(y * width * 4, (y + 1) * width * 4), (height - y - 1) * width * 4)
      ctx.putImageData(img, 0, 0)
      actor.root.visible = false
    })
  } finally {
    renderer.setRenderTarget(prev)
    renderer.setClearColor(color, alpha)
    target.dispose()
    actors.forEach(({ model }) => model.dispose())
  }
}
