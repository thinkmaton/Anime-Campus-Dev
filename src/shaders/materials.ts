import * as T from 'three'
import { canvasMap, rng } from '../engine/assets'
import palette from '../../data/materials.json'

export const wind = { value: 0 },
  clouds = { value: 0 },
  ripple = { value: 0 }

export function AnimeBuildingMaterial() {
  const material = new T.MeshLambertMaterial({ vertexColors: true })
  material.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec2 metric;\n' +
      s.vertexShader.replace(
        '#include <uv_vertex>',
        '#include <uv_vertex>\nvec3 wp=(modelMatrix*vec4(position,1.)).xyz; vec3 wn=abs(normalize(mat3(modelMatrix)*normal)); metric=vec2(wn.x>wn.z?wp.z:wp.x,wp.y);'
      )
    s.fragmentShader =
      'varying vec2 metric;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      vec3 tint=diffuseColor.rgb;
      if((tint.r>4.05*tint.g && tint.r<4.8*tint.g && tint.g>tint.b)||(tint.r>2.53*tint.g && tint.r<2.76*tint.g && tint.g>1.7*tint.b)){
        vec2 p=metric*vec2(3.55,9.4);
        vec2 edge=fwidth(p);
        p.x+=mod(floor(p.y),2.)*.5;
        vec2 cell=abs(fract(p)-.5)*2.;
        float line=smoothstep(.85,1.,max(cell.y,cell.x*.93));
        float n=fract(52.982*fract(dot(floor(p),vec2(.06711,.00583))));
        diffuseColor.rgb=mix(tint,tint*(.93+.14*n)+vec3(.14,.13,.09)*line,1.-smoothstep(.28,1.,max(edge.x,edge.y)));
      }`
        )
        .replace(
          '#include <opaque_fragment>',
          `
        float side = dot(inverseTransformDirection(normal, viewMatrix), normalize(vec3(-.51,.78,.4)));
        outgoingLight *= mix(vec3(.90,.967,1.075),vec3(1.05,1.02,.98),smoothstep(.08,.32,side));
        #include <opaque_fragment>`
        )
  }
  return material
}
export function AnimeGlassMaterial(sky: T.Texture) {
  const glass = new T.MeshBasicMaterial({ vertexColors: true })
  glass.onBeforeCompile = (s) => {
    s.uniforms.sky = { value: sky }
    s.vertexShader =
      'varying vec3 vRay;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec3 eye=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;
      vRay=reflect(eye,normalize(mat3(modelMatrix)*normal));`
      )
    s.fragmentShader =
      'uniform sampler2D sky; varying vec3 vRay;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec3 r=normalize(vRay);
      vec3 c=texture2D(sky,vec2(atan(r.x,r.z)*.45+.5,.20+abs(r.y)*.79)).rgb;
      diffuseColor.rgb=mix(diffuseColor.rgb,c*vec3(.58,.8,1.),.43)+vec3(.005,.026,.05);`
      )
  }
  return glass
}

export function AnimeGrassMaterial() {
  const random = rng(4822)
  const map = canvasMap(512, 512, (c) => {
    c.fillStyle = palette.ground[0]
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 26000; i++) {
      c.globalAlpha = 0.12 + random() * 0.34
      c.fillStyle = [palette.ground[1], '#dce98c', '#7fbe51', '#a6cf59', '#628f5f'][i % 5]
      const size = i < 1800 ? random() * 24 : random() * 5
      c.beginPath()
      c.ellipse(random() * 512, random() * 512, size, size * 0.38, random() * 3, 0, 7)
      c.fill()
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(96, 96)
  return new T.MeshLambertMaterial({ map })
}
/** Low-cost reflected silhouettes: intersect the rippled viewing ray with the four nearest
 * facades. No mirrored scene, render target or extra pass is required. */
export function AnimeWaterMaterial(
  sky: T.Texture,
  bounds: T.Vector4,
  crossings: T.Vector4,
  facades: T.Vector4[],
  elevations: T.Vector4[]
) {
  return new T.ShaderMaterial({
    uniforms: {
      sky: { value: sky },
      time: ripple,
      base: { value: new T.Color(palette.water) },
      lake: { value: bounds },
      crossings: { value: crossings },
      facades: { value: facades },
      elevations: { value: elevations },
    },
    vertexShader: `varying vec3 point;
      void main(){point=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);}`,
    fragmentShader: `
      uniform sampler2D sky;
      uniform float time;
      uniform vec3 base;
      uniform vec4 lake, crossings, facades[4], elevations[4];
      varying vec3 point;
      void main(){
        vec2 p=point.xz;
        vec3 ray=normalize(point-cameraPosition);
        float broad=sin(dot(p,vec2(.58,2.17))+time*.47)+cos(dot(p,vec2(-1.52,.38))-time*.63);
        float a=sin(dot(p,vec2(2.28,13.3))+broad+time*.94);
        float b=sin(dot(p,vec2(5.32,-22.74))-broad-time*1.21);
        float detail=1.-smoothstep(.06,.46,length(fwidth(p)));
        float wave=(a+b)*.32*detail+broad*.19;
        vec3 upward=vec3(ray.x+.012*b,-ray.y+.046*wave,ray.z+.012*a);
        vec3 c=textureLod(sky,vec2(atan(upward.x,-upward.z)*.31831+.58+wave*.004,
          clamp(upward.y+.13,.015,.79)),2.).rgb;
        vec2 inv=1./(upward.xz+vec2(.00001));
        float best=150.;
        for(int i=0;i<4;i++){
          vec4 shell=facades[i];
          vec2 t0=(shell.xy-p-shell.zw)*inv;
          vec2 t1=(shell.xy-p+shell.zw)*inv;
          vec2 entry=min(t0,t1), exitT=max(t0,t1);
          float hit=max(entry.x,entry.y);
          float height=point.y+hit*upward.y;
          vec4 facade=elevations[i];
          if(hit>0.&&hit<best&&hit<min(exitT.x,exitT.y)&&height<facade.w){
            best=hit;
            vec2 local=p+upward.xz*hit-shell.xy;
            vec2 window=abs(fract(vec2(entry.x>entry.y?local.y:local.x,height)/4.)-.5);
            float glazing=(1.-smoothstep(.20,.29,window.y))*(1.-smoothstep(.30,.37,window.x));
            vec3 tint=mix(facade.rgb,vec3(.13,.31,.39),glazing);
            c=mix(tint,vec3(.022,.18,.17),smoothstep(facade.w-2.,facade.w-1.,height));
          }
        }
        vec2 edge=lake.zw-abs(p-lake.xy);
        vec2 shade=abs(p-crossings.xy)-crossings.zw;
        float bank=smoothstep(.03,3.2,min(edge.x,edge.y)+wave*.22);
        float bridge=smoothstep(-.38,1.98,min(shade.x,shade.y)+wave*.18);
        float glint=smoothstep(.6,.93,wave)*.24*(1.-smoothstep(15.,53.,length(cameraPosition-point)));
        vec3 jade=mix(base,vec3(.047,.294,.194),.77);
        vec3 water=mix(jade,c,.44-.29*abs(ray.y))+vec3(glint+wave*.034);
        water*=mix(.53,1.,bridge)*mix(.52,1.,bank);
        water=mix(water,vec3(.55,.79,.94),smoothstep(68.,210.,distance(point,cameraPosition)));
        gl_FragColor=vec4(water,1.);
        #include <colorspace_fragment>
      }`,
  })
}

/** A sun patch projected through the right-hand classroom glazing.
 * Use common world metres even for meshopt-quantised interior geometry. */
export function studyLight(origin: T.Vector3, half: number, depth: number) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true })
  mat.onBeforeCompile = (s) => {
    s.uniforms.studyOrigin = { value: origin }
    s.uniforms.studyBounds = { value: new T.Vector2(half, depth) }
    s.vertexShader =
      'varying vec3 studyPos; uniform vec3 studyOrigin;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      studyPos=(modelMatrix*vec4(position,1.)).xyz-studyOrigin;
    `
      )
    s.fragmentShader =
      'varying vec3 studyPos; uniform vec2 studyBounds;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float reach=studyBounds.x-studyPos.x;
      vec2 projected=vec2(studyPos.z+.36*reach,studyPos.y+.52*reach);
      float pane=abs(fract(projected.x/(studyBounds.y/8.))-.5);
      float windowLight=(1.-smoothstep(.421,.48,pane))*
        smoothstep(.98,1.18,projected.y)*(1.-smoothstep(3.35,3.57,projected.y))*
        smoothstep(.012,.087,abs(projected.y-2.79))*smoothstep(-.1,.3,projected.x)*
        (1.-smoothstep(studyBounds.y-.15,studyBounds.y+.15,projected.x));
      float room=step(.0,reach)*step(reach,2.*studyBounds.x)*step(.0,studyPos.z)*step(studyPos.z,studyBounds.y);
      vec3 lit=outgoingLight*vec3(1.25,1.23,1.14)+diffuseColor.rgb*vec3(.07,.075,.096);
      lit+=diffuseColor.rgb*(.06+windowLight*.91)*vec3(1.0,.82,.49);
      outgoingLight=mix(outgoingLight,lit,room);
      #include <opaque_fragment>
    `
      )
  }
  return mat
}
