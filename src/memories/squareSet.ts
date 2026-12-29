import * as T from 'three'
import { Batch, paint } from '../world/outdoorsGeometry'
import { AnimeBuildingMaterial } from '../shaders/materials'
import { flowers } from './squarePerimeter'
import { dining, tiers, stage, court } from './squarePlan'
import { rng } from '../engine/assets'

const ivory = 0xfff1d6,
  bronze = 0x73665a
const sphere = new T.SphereGeometry(1, 8, 5)

function place(scene: T.Group, batch: Batch, x: number, z: number, angle = 0) {
  const mesh = new T.Mesh(batch.finish(), AnimeBuildingMaterial())
  mesh.position.set(x, 0, z)
  mesh.rotation.y = angle
  scene.add(mesh)
}

function letters(
  scene: T.Group,
  text: string,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
  angle = 0,
  ink = '#fff6d7'
) {
  const map = paint(1024, 128, (c) => {
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = ink
    c.font = 'bold 104px "Songti SC","Noto Serif CJK SC",serif'
    c.shadowColor = '#352332'
    c.shadowOffsetX = 3
    c.shadowOffsetY = 7
    c.shadowBlur = 4
    const gap = 1024 / text.length
    for (let i = 0; i < text.length; i++)
      c.fillText(text[i], gap * (i + 0.5), 64, Math.min(gap * 0.96, ((1024 * h) / w) * 0.88))
  })
  const m = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
  )
  m.position.set(x, y, z)
  m.rotation.y = angle
  scene.add(m)
}

function paving(scene: T.Group) {
  const random = rng(446)
  const tex = paint(1024, 1024, (c) => {
    c.fillStyle = '#827d80'
    c.fillRect(0, 0, 1024, 1024)
    for (let i = 0; i < 16; i++)
      for (let j = 0; j < 16; j++) {
        const x = i * 64,
          y = j * 64
        const value = Math.floor(random() * 10)
        c.fillStyle =
          i === 0 || j === 0 || i === 8 || j === 8
            ? 'rgb(' + (181 + value) + ',' + (181 + value) + ',' + (182 + value) + ')'
            : 'rgb(' + (217 + value) + ',' + (212 + value) + ',' + (201 + value) + ')'
        c.fillRect(x + 1, y + 1, 63, 63)
        c.fillStyle = '#faf8f044'
        c.fillRect(x + 1, y + 1, 63, 1)
        c.fillStyle = '#3e4154'
        if (i % 8 === 0) {
          c.fillRect(x, 0, 2, 1024)
          c.fillRect(x + 63, 0, 2, 1024)
        }
        if (j % 8 === 0) {
          c.fillRect(0, y, 1024, 2)
          c.fillRect(0, y + 63, 1024, 2)
        }
      }
    for (const x of [288, 800])
      for (const y of [288, 800]) {
        c.save()
        c.translate(x, y)
        c.rotate(Math.PI * 0.25)
        c.fillStyle = '#9d99a066'
        c.fillRect(-28, -362, 56, 724)
        c.fillRect(-362, -28, 724, 56)
        c.fillStyle = '#954f43'
        c.fillRect(-41, -41, 82, 82)
        c.fillStyle = '#ba6d56'
        c.fillRect(-39, -39, 78, 78)
        c.restore()
      }
    for (let i = 0; i < 26000; i++) {
      c.fillStyle = i % 2 ? '#5e595418' : '#fffef924'
      c.fillRect(random() * 1024, random() * 1024, random() * 3, random() * 3)
    }
  })
  tex.repeat.set(court.w / 9.6, court.d / 9.6)
  const floor = new T.Mesh(new T.PlaneGeometry(court.w, court.d), new T.MeshLambertMaterial({ map: tex }))
  floor.rotation.x = -Math.PI / 2
  scene.add(floor)
}

// Short planters flank the campus dining hall. Keep the main doorway clear.
function forecourt(scene: T.Group) {
  const b = new Batch()
  for (const x of dining.beds) {
    b.box(0xcab8a6, [x, 0.245, 4.49], [2.14, 0.49, 4.84])
    b.box(0xf1dfbd, [x, 0.495, 4.49], [2.17, 0.105, 4.88])
    b.box(0x79a151, [x, 0.565, 4.49], [1.86, 0.09, 4.6])
  }
  for (const x of dining.pillars) {
    b.box(0xc1bcb4, [x, 1.12, 4.68], [1.85, 2.24, 1.82])
    b.box(ivory, [x, 2.24, 4.68], [2.03, 0.2, 2.02])
    b.box(0xddd9c9, [x, 4.18, 4.68], [1.56, 3.7, 1.04])
    b.box(0xb5ad9e, [x, 4.23, 4.53], [1.78, 3.7, 0.68])
    b.beam(bronze, [x, 3.65, 5.19], [x, 3.65, 5.37], 1.21, 24)
    b.beam(0x483e3a, [x, 3.65, 5.35], [x, 3.65, 5.39], 1.06, 24)
    for (let j = -4; j <= 4; j++)
      b.box(
        bronze,
        [x + 0.097 * j, 3.7 + Math.sin(j) * 0.081, 5.396],
        [0.082, 0.68 - Math.abs(j) * 0.085, 0.033]
      )
    b.add(sphere, 0xfff8db, [x, 5.6, 5.19], [0.18, 0.18, 0.18])
  }
  place(scene, b, dining.x, dining.z, -Math.PI / 2)
}

function screen(scene: T.Group) {
  const b = new Batch()
  for (const { x, y, z, w, h, d } of tiers) b.box(0xccc6bc, [x - stage.x, y, z - stage.z], [w, h, d])
  b.box(0x58636b, [0, 3.71, -1], [11.2, 6.11, 0.36])
  b.box(0x273245, [0, 3.71, -0.79], [10.87, 5.79, 0.08])
  for (let i = 0; i < 4; i++) b.box(0x879a98, [0, 6.93 + i * 0.25, -1], [12.72, 0.044, 0.06])
  for (const s of [-1, 1]) {
    const x = 6.03 * s
    for (let j = -1; j <= 1; j += 2) b.beam(0xa5acaf, [x + j * 0.29, 0, -1], [x + j * 0.29, 7.79, -1], 0.076)
    for (let i = 0; i < 11; i++) {
      b.beam(0x89999d, [x - 0.29, 0.73 + i * 0.638, -1], [x + 0.29, 0.73 + i * 0.638, -1], 0.083)
      b.beam(0x959d9e, [x - 0.29, 0.73 + i * 0.638, -1], [x + 0.29, 1.368 + i * 0.638, -1], 0.047)
    }
    b.add(sphere, ivory, [x, 7.74, -1], [0.24, 0.24, 0.24])
    for (let i = 0; i < 3; i++) {
      b.box(0x3f4a53, [x, 6.56 - i * 0.89, -0.76], [0.38, 0.42, 0.57])
      b.box(0xa9babb, [x, 6.56 - i * 0.89, -0.46], [0.31, 0.31, 0.062])
    }
  }
  place(scene, b, stage.x, stage.z)
  const map = paint(512, 256, (c) => {
    const grd = c.createLinearGradient(0, 0, 0, 256)
    grd.addColorStop(0, '#4a5366')
    grd.addColorStop(1, '#203248')
    c.fillStyle = grd
    c.fillRect(0, 0, 512, 256)
    c.fillStyle = '#b8d3e40d'
    c.transform(1, 0, -0.72, 1, 0, 0)
    for (const x of [81, 119, 350, 530]) c.fillRect(x, 0, x === 119 ? 102 : 22, 256)
    c.fillStyle = '#07091819'
    c.resetTransform()
    for (let y = 0; y < 256; y += 3) c.fillRect(0, y, 512, 1)
  })
  const glass = new T.Mesh(new T.PlaneGeometry(10.86, 5.77), new T.MeshBasicMaterial({ map }))
  glass.position.set(-4, 3.71, -17.74)
  scene.add(glass)
  letters(scene, '哲生文化广场', 10.45, 0.87, -4, 7.36, -17.84, 0, '#ea654d')
  // Low motto wall at left of the stage seen in both 2019 and 2022.
  const wall = new Batch()
  wall.box(0xaf4e39, [0, 2.46, 0], [9, 4.92, 1.03])
  wall.box(0x496d59, [0, 4.97, 0], [9.32, 0.23, 1.25])
  for (const x of [-2.7, 0, 2.7]) wall.box(0x735551, [x, 2.55, 0.55], [2.38, 0.73, 0.05])
  place(scene, wall, -15, -15.65)
  letters(scene, '敢为人先', 7, 0.78, -15, 3.71, -15.08)
}

export function plaza(scene: T.Group, low: boolean) {
  paving(scene)
  forecourt(scene)
  screen(scene)
  flowers(scene, low)
}
