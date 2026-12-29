import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import * as T from 'three'

export const asset = (key: string) => import.meta.env.BASE_URL + 'assets/' + key
export const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
export function rng(seed: number) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
export function canvasMap(width: number, height: number, paint: (c: CanvasRenderingContext2D) => void) {
  const surface = document.createElement('canvas')
  surface.width = width
  surface.height = height
  paint(surface.getContext('2d')!)
  const map = new T.CanvasTexture(surface)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
