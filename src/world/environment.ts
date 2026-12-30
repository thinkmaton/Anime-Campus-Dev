import { woodedHills } from './hills'
import * as T from 'three'
import { asset, rng } from '../engine/assets'
import { clouds } from '../shaders/materials'
import { waterfront } from './lakes'
import palette from '../../data/materials.json'

function AnimeSkyMaterial(sky: T.Texture) {
  return new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { panorama: { value: sky }, time: clouds },
    vertexShader: `varying vec3 ray;
      void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 ray;uniform sampler2D panorama; uniform float time;
    void main(){
      vec3 d=normalize(ray);
      float angle=atan(d.x,-d.z);
      float h=asin(d.y);
      float u=.58+angle*.31831+time*.00064;
      vec3 col=texture2D(panorama,vec2(u,clamp(h*1.04+.058,.0,1.))).rgb;
      col=mix(col,vec3(.014,.14,.56),smoothstep(.78,1.27,h));
      col=mix(vec3(.76,.9,1.),col,smoothstep(-.04,.16,h));
      float sun=max(0.,dot(d,normalize(vec3(-.61,.85,.49))));
      col+=vec3(1.,.83,.52)*(.35*pow(sun,18.)+.55*pow(sun,156.)+1.3*pow(sun,1800.));
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`,
  })
}

function mountains(scene: T.Scene) {
  const random = rng(863)
  const ranges: T.BufferGeometry[] = []
  // Through the classroom windows a coarser silhouette is sufficient.
  // Reuse vertices and switch only the range drawn from the index buffer.
  const N = 720
  const indices = []
  for (const stride of [1, 4]) {
    for (let i = stride; i <= N; i += stride) {
      for (let j = 0; j < 2; j++) {
        const b = i * 3 + j
        const a = b - 3 * stride
        indices.push(a, b, b + 1, a, b + 1, a + 1)
      }
    }
  }
  const index = new T.Uint16BufferAttribute(indices, 1)
  const full = 12 * N
  for (let k = 0; k < 3; k++) {
    const verts = [],
      colors = []
    const col = new T.Color()
    for (let i = 0; i <= N; i++) {
      const a = (i * Math.PI * 2) / N
      const r = 436 + k * 69 + 19 * Math.sin(6 * a + k * 2)
      const y =
        39 +
        k * 25 +
        13 * Math.sin(7 * a + k * 8) +
        7 * Math.sin(a * 19 + k) +
        Math.cos(a * 34) * 3 +
        random() * 5
      for (let j = 0; j < 3; j++) {
        verts.push(r * Math.cos(a), j === 2 ? y : j === 1 ? y * 0.83 : -6, r * Math.sin(a))
        col
          .set(['#639884', '#619aaa', '#88b5d3'][k])
          .lerp(new T.Color('#c6e7f5'), j === 0 ? 0.76 : j === 1 ? 0.28 : 0.14 + random() * 0.08)
        colors.push(...col.toArray())
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.setIndex(index)
    geo.setDrawRange(0, full)
    ranges.push(geo)
    const hill = new T.Mesh(
      geo,
      new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false })
    )
    hill.position.set(-119, 0, 40)
    scene.add(hill)
  }
  let compact = false
  return (inside: boolean) => {
    if (inside === compact) return
    compact = inside
    for (const geo of ranges) geo.setDrawRange(inside ? full : 0, inside ? full / 4 : full)
  }
}

export async function environment(scene: T.Scene, renderer: T.WebGLRenderer) {
  const texture = await new T.TextureLoader().loadAsync(asset('environments/summer.webp'))
  texture.colorSpace = T.SRGBColorSpace
  texture.wrapS = T.MirroredRepeatWrapping
  const sky = new T.Mesh(new T.SphereGeometry(1020, 48, 24), AnimeSkyMaterial(texture))
  sky.renderOrder = -10
  scene.add(sky)
  scene.fog = new T.FogExp2(palette.fog, 0.006)
  const mountainDetail = mountains(scene)
  woodedHills(scene)
  const lakes = waterfront(scene, texture)
  const sun = new T.DirectionalLight(palette.sun, 2.93)
  const hemi = new T.HemisphereLight(palette.skyLight, palette.bounce, 1.91)
  scene.add(hemi, sun, sun.target)
  const shadow = sun.shadow
  shadow.bias = -0.00031
  shadow.normalBias = 0.032
  shadow.radius = 2
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  let q = -1,
    lastX = Infinity,
    lastZ = Infinity
  function dirty() {
    renderer.shadowMap.needsUpdate = true
  }
  function update(cam: T.Camera, quality: number, inside = false) {
    sky.position.copy(cam.position)
    mountainDetail(inside && quality < 2)
    lakes.update(cam, quality === 0, inside)
    hemi.intensity = inside ? 2.58 : 1.91
    const { x, z } = cam.position
    if (quality === q && Math.abs(x - lastX) < 4 && Math.abs(z - lastZ) < 4) return
    if (quality !== q) {
      q = quality
      const res = [512, 1024, 2048][q],
        r = [19, 25, 33][q]
      renderer.shadowMap.enabled = sun.castShadow = q > 0
      if (shadow.map) {
        shadow.map.dispose()
        shadow.map = null
      }
      shadow.mapSize.set(res, res)
      Object.assign(shadow.camera, { left: -r, right: r, bottom: -r, top: r, near: 1, far: 176 })
      shadow.camera.updateProjectionMatrix()
    }
    lastX = Math.round(x)
    lastZ = Math.round(z)
    sun.position.set(lastX - 41, 62, lastZ + 36)
    sun.target.position.set(lastX, 0, lastZ)
    dirty()
  }
  return { texture, boxes: lakes.boxes, seats: lakes.seats, update, dirty }
}
