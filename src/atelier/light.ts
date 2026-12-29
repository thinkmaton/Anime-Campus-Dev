import * as T from 'three'

/** The GLB keeps its painted colours. In the turntable a soft key adds
 * contact shadows and a cool rim separates dark strands in silhouette. */
export function lighting(model: T.Group, renderer: T.WebGLRenderer, key: T.DirectionalLight, scene: T.Scene) {
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  key.shadow.bias = -0.00014
  key.shadow.normalBias = 0.0017
  Object.assign(key.shadow.camera, { left: -0.82, right: 0.82, top: 1.02, bottom: -1.02, near: 2, far: 9 })
  key.target.position.set(0, 0.92, 0)
  scene.add(key.target)
  const materials = new Set<T.Material>()
  model.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    o.castShadow = !/Eye|highlights|Flyaways/.test(o.name)
    o.receiveShadow = true
    const m = o.material as T.Material
    if (materials.has(m)) return
    materials.add(m)
    if (o.name === 'Face') {
      const skin = new T.MeshLambertMaterial({
        vertexColors: true,
        map: (m as T.MeshBasicMaterial).map,
        side: T.DoubleSide,
      })
      skin.onBeforeCompile = (shader) => {
        const faceInputs = 'varying vec3 facePoint; varying vec3 faceRight;\n'
        shader.vertexShader =
          faceInputs +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
             facePoint = position;
             #ifdef USE_INSTANCING
               faceRight=normalize(normalMatrix * instanceMatrix[0].xyz);
             #else
               faceRight=normalize(normalMatrix[0]);
             #endif`
          )
        shader.fragmentShader =
          faceInputs +
          shader.fragmentShader
            .replace(
              '#include <shadowmap_pars_fragment>',
              `
     #include <shadowmap_pars_fragment>
     #include <shadowmask_pars_fragment>`
            )
            .replace(
              '#include <opaque_fragment>',
              `
      float lit=.7*getShadowMask()+.3*smoothstep(-.28,.34,dot(normal,normalize(vec3(-.62,.5,.41))));
      // Leave the skin-facing side soft when the painted stroke rotates
      // towards the camera. Keep the crest of the nose legible in profile.
      vec3 view=normalize(vViewPosition);
      float yaw=dot(view,faceRight);
      float nearSide=smoothstep(.14,.76,abs(yaw))*smoothstep(0.,2.,sign(yaw)*facePoint.x);
      float bridge=(1.-smoothstep(9.,14.,abs(facePoint.x)))*smoothstep(68.,74.,facePoint.y)*
                   (1.-smoothstep(91.,99.,facePoint.y))*smoothstep(93.,101.,facePoint.z);
      vec3 complexion=mix(diffuseColor.rgb,vColor.rgb,.73*nearSide*bridge);
      outgoingLight=complexion*mix(vec3(.94,.768,.772),vec3(1.,1.,.99),lit);
      // Follow the visible break of the bridge on either side of the face.
      float within = (1. - smoothstep(7.,13.,abs(facePoint.x))) *
                     smoothstep(63.,69.,facePoint.y)*(1. - smoothstep(82.,96.,facePoint.y)) *
                     smoothstep(99.4,105.,facePoint.z);
      float edge=abs(dot(view,normal));
      float line=1.-smoothstep(.12,.44+min(.14,fwidth(edge)),edge);
      outgoingLight *= mix(vec3(1.),vec3(.53,.235,.21),line*within);
      #include <opaque_fragment>`
            )
      }
      o.material = skin
      m.dispose()
    } else if (m instanceof T.MeshStandardMaterial) {
      m.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
      vec3 paint=diffuseColor.rgb;
      float energy=dot(outgoingLight,vec3(.25,.65,.10))/max(.004,dot(paint,vec3(.25,.65,.10)));
      vec3 shade=mix(vec3(.62,.675,.816),vec3(1.02,.998,.982),smoothstep(.69,.83,energy));
      vec3 cel=shade*paint;
      float glow=1.-smoothstep(.02,.34,abs(dot(normalize(vViewPosition),normal)));
      float key=smoothstep(.35,.91,dot(normal,normalize(vec3(.62,.8,.07))));
      outgoingLight=mix(outgoingLight,cel,.48)+vec3(.136,.13,.12)*glow*key;
      #include <opaque_fragment>`
        )
      }
    } else if (m.name === 'Midnight plum') {
      m.onBeforeCompile = (shader) => {
        shader.vertexShader =
          'varying vec3 angle;\n' +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            `
    #include <begin_vertex>
    #ifdef USE_INSTANCING
      angle=normalize(normalMatrix*mat3(instanceMatrix)*normal);
    #else
      angle=normalMatrix*normal;
    #endif`
          )
        shader.fragmentShader =
          'varying vec3 angle;\n' +
          shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            `
     vec3 n=normalize(angle);
     float contour=1.-smoothstep(0.,.49,abs(n.z));
     float arc=smoothstep(.07,.98,dot(n,normalize(vec3(.83,.76,-.18))));
     outgoingLight.rgb*=.84+.23*smoothstep(-.23,.39,dot(n,vec3(-.6,.45,.35)));
     outgoingLight.rgb+=vec3(.133,.091,.09)*contour*arc+vec3(.024,.035,.063)*contour*max(0.,n.y-.56*n.x);
     #include <opaque_fragment>`
          )
      }
    }
  })
}
