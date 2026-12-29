import { paintShirt } from './studentShirt'
import * as T from 'three'
import { paintWardrobe } from './actorStyle'
import { paintHair } from './studentHair'
import { paintFace } from './studentFace'
import { paintPants } from './studentPants'

export function studentAtlas() {
  const sheet = document.createElement('canvas')
  sheet.width = sheet.height = 2048
  const g = sheet.getContext('2d')!
  const base = paintWardrobe()
  g.drawImage(base.image, 0, 0)
  base.dispose()
  paintHair(g)
  paintFace(g)
  g.save()
  g.translate(0, 1024)
  paintShirt(g)
  g.translate(512, 0)
  paintPants(g)
  g.restore()
  const texture = new T.CanvasTexture(sheet)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  texture.name = 'Class14_shared_wardrobe'
  return texture
}
