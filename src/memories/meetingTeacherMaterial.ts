import type { Material, Matrix4, Vector4 } from 'three'

// The front-facing UVs of the baked portrait encode x and y in a 236 mm
// square. Reconstruct the lip borders from the author's smile, keeping the
// small mark above the upper lip and the edges of the cheeks stationary.
const lips = `
 vec2 p=(vMapUv-vec2(.5,0.))*236.;
 vec4 paint;
 vec2 dx=dFdx(vMapUv), dy=dFdy(vMapUv);
 if(abs(p.x)<41. && p.y>14. && p.y<61.){
   float jaw=voice.x;
   float narrow=voice.y;
   float u=p.x/(.92-.23*narrow);
   float t=clamp(abs(u)/31.1,0.,1.);
   float f=1.-t*t;
   float mid=44.4+6.25*t*t+.53*u/31.1;
   float top=mid+3.2*f, bottom=mid-7.75*f*f;
   float smile=mid-(1.3+3.1*narrow+1.5*jaw)*t*t;
   float a=smile+2.7*jaw*f, b=smile-11.8*jaw*f*(1.+.3*t*t);
   float spread=smoothstep(0.,2.,a-b);
   float y=p.y;
   float remap=y>=smile?top+1.1+max(0.,y-a):bottom-.96+min(0.,y-b);
   // The upper teeth remain on their original curve and have a maximum
   // height, unlike the flexible mouth interior and lower lip.
   float bite=min(6.1,(a-b)*.55)*(1.-smoothstep(15.,25.,abs(u)));
   float teeth=smoothstep(.15,.46,jaw)*smoothstep(0.,.75,a-y)*smoothstep(0.,.62,bite-(a-y));
   if(teeth>0.)remap=top-(a-y);
   float blend=(1.-smoothstep(32.,40.,abs(p.x)))*smoothstep(14.,29.,y)*(1.-smoothstep(54.,61.,y));
   vec2 uv=vMapUv+blend*vec2(u-p.x,remap-y)/236.;
   paint=textureGrad(map,uv,dx,dy);
   float aa=clamp(118.*length(vec2(dx.y,dy.y)),.25,1.6);
   float room=max(b-y,y-a);
   float aperture=(1.-smoothstep(.38-aa,.72+aa,room))*(1.-smoothstep(29.9,31.7,abs(u)));
   vec3 inside=mix(vec3(.23,.041,.065),vec3(.085,.012,.028),spread);
   float tongue=1.-smoothstep(0.,.32*(a-b)+.01,y-b);
   inside=mix(inside,vec3(.69,.185,.194),tongue*spread);
   inside=mix(inside,paint.rgb,teeth);
   paint.rgb=mix(paint.rgb,inside,aperture);
 } else {
   paint=textureGrad(map,vMapUv,dx,dy);
 }
 diffuseColor*=paint;
`

const eyes = `
 vec2 coord=vMapUv;
 float x=fract(coord.x*2.);
 float close=voice.z;
 float interior=(1.-smoothstep(.182,.322,abs(x-.46)))*(1.-smoothstep(.66,.79,coord.y));
 coord.x-=(coord.x<.5?-1.:1.)*voice.w*.042*interior;
 float lid=.355+.082*(1.-pow(abs(2.*x-1.),2.))+.04*x;
 coord.y=(coord.y-lid)/(1.-.88*close)+lid;
 vec4 ink=texture2D(map,coord);
 ink.a*=step(0.,coord.y)*step(coord.y,1.);
 ink.rgb=mix(ink.rgb,vec3(.05,.012,.034),smoothstep(.43,.9,close));
 diffuseColor*=ink;
`

// onBeforeCompile is installed once on each material shared by the tiers.
// The four components drive jaw opening, lip rounding, blink and gaze.
export function animateTeacherMaterial(
  m: Material,
  role: string,
  expression: Vector4,
  chest: Matrix4,
  turn: Matrix4
) {
  if (!['Face', 'Eyes', 'Curls', 'jacket', 'Frame'].includes(role)) return
  m.customProgramCacheKey = () => 'class14.teacher.' + role
  m.onBeforeCompile = (shader) => {
    shader.uniforms.voice = { value: expression }
    shader.uniforms.chest = { value: chest }
    shader.uniforms.turn = { value: turn }
    const declare = 'uniform vec4 voice;\n'
    shader.vertexShader = declare + 'uniform mat4 chest,turn;\n' + shader.vertexShader
    shader.fragmentShader = declare + shader.fragmentShader
    if (role === 'Face') {
      const face = 'varying vec3 faceN; varying vec3 faceToEye; varying float bridge;\n'
      shader.vertexShader =
        face +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
       #include <begin_vertex>
       float influence=(1.-smoothstep(25.,53.,position.y))*smoothstep(5.,74.,position.z);
       transformed.y-=7.4*voice.x*influence;
       transformed.z-=1.35*voice.x*influence;
       faceN=normalize(normalMatrix*normal);
       faceToEye=-(modelViewMatrix*vec4(transformed,1.)).xyz;
       bridge=(1.-smoothstep(6.,13.,abs(position.x)))*smoothstep(61.,68.,position.y)*
          (1.-smoothstep(82.,98.,position.y))*smoothstep(98.,106.,position.z);
     `
        )
      shader.fragmentShader =
        face +
        shader.fragmentShader.replace('#include <map_fragment>', lips).replace(
          '#include <opaque_fragment>',
          `
         vec3 n=normalize(faceN);
         float edge=abs(dot(n,normalize(faceToEye)));
         float light=smoothstep(-.32,.45,dot(n,normalize(vec3(-.44,.66,.53))));
         outgoingLight*=mix(vec3(.95,.81,.83),vec3(1.,1.,.99),light);
         outgoingLight*=mix(vec3(1.),vec3(.55,.27,.20),(1.-smoothstep(.1,.58,edge))*bridge);
         #include <opaque_fragment>
       `
        )
    } else if (role === 'Frame') {
      // The brows share the frame draw. Their vertices are set back from
      // the rims, so the glasses stay fixed even on an emphatic syllable.
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
       #include <begin_vertex>
       if(position.y>124. && position.z<98.){
          float lift=voice.x*1.58-voice.z*1.66;
          transformed.y+=lift*(1.-.57*smoothstep(12.,76.,abs(position.x)));
          transformed.z+=.22*max(0.,lift);
       }
      `
      )
    } else if (role === 'Eyes') {
      shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', eyes)
    } else if (role === 'Curls') {
      const hair = 'varying vec3 curlN;\n'
      shader.vertexShader =
        hair +
        shader.vertexShader.replace(
          '#include <morphtarget_vertex>',
          `
       #include <morphtarget_vertex>
       float hold=smoothstep(1.21,1.45,transformed.y);
       transformed=mix(transformed,(turn*vec4(transformed,1.)).xyz,hold);
       transformed=(chest*vec4(transformed,1.)).xyz;
       curlN=normalize(normalMatrix*mat3(chest)*mix(normal,mat3(turn)*normal,hold));
     `
        )
      shader.fragmentShader =
        hair +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
       vec3 n=normalize(curlN);
       float rim=(1.-smoothstep(.03,.49,abs(n.z)))*smoothstep(-.64,.82,n.y);
       outgoingLight=outgoingLight*1.06+rim*vec3(.046,.032,.046);
       #include <opaque_fragment>
     `
        )
    } else {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
       #include <begin_vertex>
       float rise=smoothstep(.68,1.04,position.y);
       transformed=mix(position,(chest*vec4(position,1.)).xyz,rise);
     `
      )
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
       vec3 base=diffuseColor.rgb;
       vec3 dir=vec3(.24,.64,.12);
       float strength=dot(outgoingLight,dir)/max(.0001,dot(base,dir));
       float sun=smoothstep(.65,1.04,strength);
       vec3 cloth=mix(vec3(.71,.745,.875),vec3(1.,.983,.945),sun);
       outgoingLight=mix(cloth*base,clamp(outgoingLight,base*.43,base*1.08),.245);
       #include <opaque_fragment>
     `
      )
    }
  }
}
