import * as T from 'three'
import type { Gender } from '../online/client'
import type { Travel } from './stride'

export type BallGesture = { bounce: number; release: number }
type Models = typeof import('./studentModel')
let models: Models | undefined

// No NPC assets or canvases are needed for a first-person solo visit.
export function student(gender: Gender) {
  const root = new T.Group()
  root.name = 'Student'
  let disposed = false
  let model = models?.createModel(root, gender)
  if (!models)
    void import('./studentModel').then((module) => {
      models = module
      if (!disposed) model = module.createModel(root, gender)
    })
  return {
    root,
    gender,
    move(
      speed: number,
      grounded: boolean,
      dt: number,
      crouch = 0,
      sit = 0,
      gesture?: BallGesture,
      travel?: Travel
    ) {
      model?.move(speed, grounded, dt, crouch, sit, gesture, travel)
    },
    dispose() {
      disposed = true
      root.removeFromParent()
      model?.dispose()
    },
  }
}
