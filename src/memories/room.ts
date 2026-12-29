import * as T from 'three'
import { asset, loader } from '../engine/assets'
import { decorate } from './wallArt'
import { cast } from './actors'
import type { Lesson } from './campus'
import { furnish } from './classSet'
import { roomPlan } from './roomPlan'
import room from '../../data/class14.json'

export async function classroom(scene: T.Group, activity: Lesson, low: boolean) {
  const meal = activity === 'meal'
  const meeting = activity === 'meeting'
  const [model, food, teacher] = await Promise.all([
    loader.loadAsync(asset('models/class14-0.glb')),
    meal ? import('./food') : undefined,
    meeting ? import('./meeting').then((m) => m.speaker(low)) : undefined,
  ])
  const fans = furnish(scene, model.scene, meal, low)
  decorate(scene, meal, meeting)
  const group = new T.Group()
  scene.add(group)
  const walk = roomPlan(room, meal)
  if (activity === 'quiet') walk.people = []
  if (teacher) {
    walk.people = walk.people.filter((p) => p.action !== 'lead').map((p) => ({ ...p, listener: true }))
    walk.boxes.push(teacher.box)
    scene.add(teacher.node)
  }
  const people = walk.people.length ? cast(group, walk.people, low) : undefined
  const steam = food?.banquet(group, low)
  group.traverse((o) => {
    if (o instanceof T.Mesh && !o.material.transparent) {
      o.receiveShadow = true
      o.castShadow = false
    }
  })
  return {
    walk,
    speaker: teacher?.stats,
    update(t: number, level: number, eye: T.Vector3, camera: T.Camera) {
      people?.(t, meeting ? 0 : level, eye, camera)
      teacher?.update(t, level, eye)
      fans(t)
      steam?.(t)
    },
  }
}
