import * as T from 'three'
import { eyeTileY } from './studentFace'
import { studentAtlas } from './studentAtlas'

/** A single Lambert shader, uniform atlas and independent matrix rows for all outfits. */
export function crowdMaterial(atlas: T.DataTexture) {
  const material = new T.MeshLambertMaterial({
    map: studentAtlas(),
    vertexColors: true,
    alphaTest: 0.37,
    side: T.DoubleSide,
  })
  // Preserve shadow sampling and remap direct light into two soft cel bands.
  // A narrow sky-facing edge lifts dark hair and cuffs from the background.
  material.onBeforeCompile = (shader) => {
    shader.uniforms.poseAtlas = { value: atlas }
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform highp sampler2D poseAtlas;
         attribute float student;
         attribute float jointSlot;
         attribute vec2 blendJoint;
         attribute vec2 paintZone;
         varying vec2 vPaintZone;
         varying vec3 vIris;
         varying vec3 vFeature;
         varying vec3 vRight;
         vec4 palette(int column) {return texelFetch(poseAtlas,ivec2(column,int(student)),0);}
       `
      )
      .replace(
        '#include <color_vertex>',
        `#include <color_vertex>
         float tintSlot=mod(paintZone.x,8.);
         vPaintZone=vec2(floor(mod(paintZone.x,64.)/8.),paintZone.y);
         if(paintZone.x>=64.){
           vMapUv=vMapUv*2.-vec2(0.,1.);
           vColor.rgb=vColor.rgb*vColor.rgb*1.5625;
         }
         if(tintSlot==1.) vColor.rgb*=palette(0).rgb;
         vec4 locks=palette(1);
         if(tintSlot==2.) vColor.rgb*=locks.rgb;
         // Reuse the same ribbon and flower mesh with different dyed fabrics.
         if(tintSlot==0. && vPaintZone.x==2. && paintZone.x>=64.){
           vec3 dye=locks.a>0.?vec3(.5,.78,1.):vec3(1.,.56,.67);
           vColor.rgb*=mix(vec3(1.),dye,smoothstep(.1,.75,abs(locks.a)));
         }
         int last=textureSize(poseAtlas,0).x;
         vIris=vec3(0.);
         vFeature=vec3(0.);
         vRight=vec3(1.,0.,0.);
         if(tintSlot==6.) {
           vColor.rgb*=palette(0).rgb/vec3(1.,.776,.665);
           vFeature=vec3(palette(last-2).w,palette(last-1).w,position.z);
         }
         if(tintSlot==7.){
           vec4 gaze=palette(last-2);
           vec2 st=vec2(vMapUv.x,1.-vMapUv.y)*1024.-vec2(0.,${eyeTileY}.);
           if(palette(0).a>=.3)st.x-=320.;
           st.x-=sign(position.x)*clamp(gaze.x,-1.,1.)*34.;
           st.y=(st.y-160.)*gaze.z+160.+gaze.y*26.;
           vIris.xy=vec2(position.x<0.?640.:960.,${1024 - eyeTileY}.)+vec2(st.x,-st.y);
           vIris.z=gaze.z;
           vFeature.x=round(palette(0).a*1024./160.);
         }
         if(tintSlot==3.){
           float column=palette(0).a;
           vec4 expression=palette(last-2);
           float kind=round(column*1024./160.);
           vec2 centre=vec2(72.+3.*mod(kind,2.),kind<2.?81.:79.);
           vec2 uv=vec2(vMapUv.x,1.-vMapUv.y)*1024.-centre;
           uv.x-=sign(position.x)*clamp(expression.x,-1.,1.)*18.;
           uv.y=uv.y*expression.z+expression.y*14.;
           vIris.xy=vec2(305.+kind*92.,811.)+vec2(uv.x,-uv.y)*.74;
           vIris.z=expression.z;
           vMapUv.x+=column;
         }
         int k=2+int(jointSlot)*3;
         vec4 jx=palette(k),jy=palette(k+1),jz=palette(k+2);
         if(blendJoint.y>0.){
           int second=2+int(blendJoint.x)*3;
           float f=blendJoint.y/255.;
           jx=mix(jx,palette(second),f);
           jy=mix(jy,palette(second+1),f);
           jz=mix(jz,palette(second+2),f);
         }
         mat3 basis=transpose(mat3(jx.xyz,jy.xyz,jz.xyz));
         if(tintSlot==6.)vRight=normalize(normalMatrix*basis[0]);
       `
      )
      .replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
         objectNormal=basis*objectNormal;`
      )
      .replace(
        '#include <begin_vertex>',
        `vec3 localPoint=position;
         // Close-clipped hair follows the skull without loose-strand motion.
         if(vPaintZone.x==5.) {
           // A few millimetres of variation in the temples and crown use
           // the existing stable, per-student seed. Keep the ears clear.
           float hairline=smoothstep(.036,.089,position.z)*(1.-smoothstep(.18,.219,position.y));
           localPoint.y+=locks.a*(.003*smoothstep(.208,.25,position.y)+.005*hairline);
           localPoint.z-=.002*locks.a*hairline;
         }else if(tintSlot==2.){
           // Keep the roots fitted to the same skull. Vary only the tips.
           float fall=1.-smoothstep(-.13,.12,position.y);
           float part=1.-smoothstep(.095,.22,position.y);
           localPoint.y+=locks.a*fall*.034;
           localPoint.x+=locks.a*(fall*.016+part*.001);
           // The nape and tips lag a turn; do not displace the scalp.
           vec2 swing=palette(last-1).xy;
           localPoint.xz+=swing*fall*vec2(.037,.024);
         }else if(tintSlot==4.){
           // Offset the outer corners more than the centre of the mouth.
           localPoint.y+=palette(last-1).w*.006*smoothstep(.003,.023,abs(position.x));
         }else if(tintSlot==5. && position.y>.123){
           localPoint.y+=palette(last-1).z*(.006-.05*abs(position.x));
         }else if(tintSlot==6. && position.y<.052){
           float lift=palette(last-2).w*(1.-smoothstep(.023,.052,position.y));
           localPoint.y-=.009*lift;
           localPoint.z-=.0015*lift;
         }else if(tintSlot==1. && vPaintZone.x==1. && position.y<.047){
           float jaw=palette(last-2).w*(1.-smoothstep(.009,.047,position.y));
           localPoint.y-=.0045*jaw;
           localPoint.z-=.0018*jaw;
         }
         vec3 transformed=basis*localPoint+vec3(jx.w,jy.w,jz.w);`
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec2 vPaintZone;\nvarying vec3 vIris;
         varying vec3 vFeature;
         varying vec3 vRight;`
      )
      .replace(
        '#include <map_fragment>',
        `
          // Logical UVs use the legacy 1024-pixel scale. The other three
          // quadrants carry the atelier skin, eyes, hair and fabric sheets.
          vec2 uv=vMapUv;
          vec2 faceMM=vec2((uv.x-1.5)*224.,uv.y*224.);
          if(vPaintZone.x==6. && abs(faceMM.x)<28. && abs(faceMM.y-38.)<22.){
            // Articulate the actual lip painting. Keep the teeth narrow
            // while opening the dark inner band independently of the chin.
            float x=faceMM.x;
            float influence=(1.-smoothstep(13.,26.,abs(x)))*(1.-smoothstep(13.,21.,abs(faceMM.y-38.)));
            float t=clamp(abs(x)/19.1,0.,1.);
            float f=1.-t*t;
            float shift=1.65*vFeature.y*smoothstep(6.,19.,abs(x));
            float mid=37.8+3.91*t*t+.24*x/19.1;
            float top=mid+1.38*f, bottom=mid-2.43*f*f;
            float a=top+shift+f*(2.2*vFeature.x-.65);
            float b=bottom+shift+f*(1.4-12.3*vFeature.x);
            float y=faceMM.y;
            float mapped=y>=a?top+y-a:y<=b?bottom+y-b:
                mix(bottom,top,clamp((y-b)/max(.1,a-b),0.,1.));
            if(y<a && y>b && a-b>4.){
              mapped=y>a-1.75?top+y-a:mix(bottom,top-1.75,(y-b)/(a-b-1.75));
            }
            uv.y+=influence*(mapped-y)/224.;
          }
          vec4 painted=texture2D(map,uv*.5+vec2(0.,.5));
          vec2 irisUV=vIris.xy/2048.+vec2(0.,.5);
          vec2 ddx=dFdx(irisUV), ddy=dFdy(irisUV);
          if(vIris.z>0.){
            vec4 iris=textureGrad(map,irisUV,ddx,ddy);
            if(vPaintZone.x==7.){
              vec3 tint=vFeature.x<.5?iris.rgb:vFeature.x<1.5?mix(iris.rgb,iris.bgr,.68)*vec3(.8,.76,.98):
                vFeature.x<2.5?iris.rgb*vec3(.64,.66,.75):mix(iris.rgb,iris.bgr,.69)*vec3(.65,.76,.83);
              iris.rgb=mix(tint,iris.rgb,smoothstep(.7,.95,iris.g));
            }
            float sclera=smoothstep(.22,.54,painted.r);
            painted.rgb=mix(painted.rgb,iris.rgb,sclera*iris.a);
            painted.rgb=mix(vec3(.054,.023,.041),painted.rgb,smoothstep(.08,.35,vIris.z));
          }
          diffuseColor*=painted;
      `
      )
      .replace(
        '#include <color_fragment>',
        `
          #include <color_fragment>
          // UVs on the three student shirt fronts share a left-chest mark.
          // Sample a single larger atlas tile to keep the crest legible up close.
          vec2 panel=vec2(vMapUv.x,1.-vMapUv.y)*1024.;
          vec2 extent=vec2(44.,41.);
          vec2 mark=(vec2(mod(panel.x,336.),panel.y-256.)-vec2(241.,116.5))/extent;
          vec2 dx=dFdx(panel)/extent, dy=dFdy(panel)/extent;
          float distToMark=length(mark);
          if(distToMark<.5 && panel.x<1024.){
            vec2 at=(vec2(880.,130.)+mark*vec2(240.,-240.))/1024.;
            vec2 rate=vec2(240.,-240.)/1024.;
            vec3 pigment=textureGrad(map,at*.5+vec2(0.,.5),dx*rate*.5,dy*rate*.5).rgb;
            float radius=max(.004,max(length(dx),length(dy))*.36);
            float cover=1.-smoothstep(.49-radius,.49+radius,distToMark);
            diffuseColor.rgb=mix(diffuseColor.rgb,pigment*vColor.rgb,cover);
          }
          float seamAngle = vPaintZone.y*.0125;
          float edge = max(.012,fwidth(seamAngle)*.55);
          if(vPaintZone.x>2.5 && vPaintZone.x<4.5){
            bool trousers=vPaintZone.x<3.5;
            float stripeWidth=trousers ? .064 : .21;
            float dist=trousers?abs(seamAngle-.146):seamAngle;
            float layer=1.-smoothstep(stripeWidth-edge,stripeWidth+edge,dist);
            vec3 thread=trousers?vec3(.89,.93,.98):vec3(.017,.032,.079);
            diffuseColor.rgb = mix(diffuseColor.rgb,thread,layer);
          }`
      )
      .replace(
        '#include <opaque_fragment>',
        `
          vec3 base = diffuseColor.rgb;
          float raw = dot(outgoingLight, vec3(.24,.64,.12)) / max(.0001, dot(base,vec3(.24,.64,.12)));
          float hair = (vPaintZone.x==2. || vPaintZone.x==5.) ? 1. : 0.;
          float face = step(.5,vPaintZone.x)-step(1.5,vPaintZone.x);
          float dawn = smoothstep(.647,.79,raw);
          float bright = smoothstep(.86,1.025,raw);
          vec3 fill = mix(vec3(.56,.60,.756),vec3(.786,.817,.923),dawn);
          fill = mix(fill,vec3(1.04,1.0,.966),bright);
          // Smoother cheek lighting helps the inked eyes and nose read up close.
          fill=mix(fill,mix(vec3(.84,.725,.786),vec3(1.,.993,.99),smoothstep(.53,1.12,raw)),face);
          vec3 view = normalize(vViewPosition);
          float rim = 1.-smoothstep(.04,.31,abs(dot(normal,view)));
          float side = clamp(.35+.65*normal.y+.2*normal.x,.0,1.);
          vec3 bounce = vec3(.64,.786,1.)*rim*side;
          vec3 tint = clamp(outgoingLight,max(vec3(0.),base*.4),base*1.1);
          outgoingLight = mix(base*fill,tint,.19);
          outgoingLight += bounce * mix(.105,.04,hair);
          outgoingLight += hair*vec3(.012,.014,.023) * smoothstep(.59,1.13,raw);
          if(vPaintZone.x==6.){
            // Same view-dependent warm bridge contour as the fitting room.
            vec2 p=vec2((vMapUv.x-1.5)*224.,vMapUv.y*224.);
            float z=vFeature.z*1000.;
            float yaw=dot(view,vRight);
            float nearSide=smoothstep(.14,.76,abs(yaw))*smoothstep(0.,2.,sign(yaw)*p.x);
            float bridge=(1.-smoothstep(9.,14.,abs(p.x)))*smoothstep(68.,74.,p.y)*
                    (1.-smoothstep(91.,99.,p.y))*smoothstep(93.,101.,z);
            vec3 skin=mix(base,vColor.rgb,.73*nearSide*bridge);
            // Keep the complexion warm without exaggerating the blush in shade.
            skin=mix(skin,vColor.rgb,.31*smoothstep(23.,45.,abs(p.x)));
            float within=(1.-smoothstep(7.,13.,abs(p.x)))*smoothstep(63.,69.,p.y)*
                    (1.-smoothstep(82.,96.,p.y))*smoothstep(99.4,105.,z);
            float edge=abs(dot(view,normal));
            float line=1.-smoothstep(.12,.44+min(.14,fwidth(edge)),edge);
            outgoingLight=skin*mix(vec3(.56,.25,.22),vec3(1.),1.-line*within);
            outgoingLight*=mix(vec3(.88,.822,.878),vec3(1.,1.,.99),smoothstep(.38,1.04,raw));
          }else if(vPaintZone.x==7.)outgoingLight=base;
          #include <opaque_fragment>`
      )
  }

  material.addEventListener('dispose', () => atlas.dispose())
  return material
}
