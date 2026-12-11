import * as T from 'three'
import { glowMap, V, random } from './cosmos.js'
export function particles(root) {
  const n = 420,
    positions = new Float32Array(n * 3),
    colors = new Float32Array(n * 3),
    vel = [],
    life = new Float32Array(n)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.BufferAttribute(colors, 3))
  const sparks = new T.Points(
    geometry,
    new T.PointsMaterial({
      map: glowMap,
      size: 2.4,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  root.add(sparks)
  sparks.frustumCulled = false
  let cursor = 0,
    active = 0
  return {
    pop(pos, num) {
      active = 1.15
      for (let j = 0; j < num; j++) {
        const i = cursor++ % n
        pos.toArray(positions, 3 * i)
        vel[i] = new V().randomDirection().multiplyScalar(9 + random() * 54)
        life[i] = 0.4 + random() * 0.72
      }
    },
    tick(dt) {
      sparks.visible = active > 0
      if (!sparks.visible) return
      active -= dt
      for (let i = 0; i < n; i++) {
        if (life[i] <= 0) continue
        const l = Math.max(0, (life[i] -= dt))
        positions[3 * i] += vel[i].x * dt
        positions[3 * i + 1] += vel[i].y * dt
        positions[3 * i + 2] += vel[i].z * dt
        colors[3 * i] = l * 2
        colors[3 * i + 1] = l * l
        colors[3 * i + 2] = l * l * 0.38
      }
      geometry.attributes.position.needsUpdate =
        geometry.attributes.color.needsUpdate = true
    },
  }
}

// Stretch the same exhaust profile with throttle. Fade the edges in view
// space so a bank reveals the internal shock cells instead of a solid cone.
export function exhaust() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { time: { value: 0 } },
    vertexShader: `
 varying float u,facing;
 void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   u=uv.y;
   facing=abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)));
   gl_Position=projectionMatrix*p;
 }`,
    fragmentShader: `
 uniform float time;
 varying float u,facing;
 void main(){
   float cell=pow(.5+.5*cos(29.*u+2.*sin(time*13.)*.22),4.);
   float core=exp(-7.*u);
   vec3 c=mix(vec3(.036,.22,1.),vec3(.36,1.5,2.5),core+cell*.3);
   float feather=smoothstep(0.,.65,facing+.17);
   gl_FragColor=vec4(c,(1.-u)*feather*(.72+core+.4*cell));
   #include <colorspace_fragment>
 }`,
  })
}

export function fireball() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { age: { value: 0 } },
    vertexShader: `
 varying vec3 p;
 void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
 uniform float age;
 varying vec3 p;
 float turbulence(vec3 v){
   v+=sin(v.yzx*1.7+age*4.)*.58;
   return dot(sin(v),cos(v.zxy))*.32+.5;
 }
 void main(){
   vec3 q=normalize(p)*3.;
   float fire=turbulence(q)*.65+turbulence(q*2.2)*.24+turbulence(q*5.7)*.11;
   float energy=max(0.,fire+.48-age*1.48);
   vec3 hot=mix(vec3(1.,.065,.008),vec3(2.,.65,.064),smoothstep(.12,.66,energy));
   hot+=vec3(1.,1.4,.95)*smoothstep(.7,1.22,energy);
   gl_FragColor=vec4(hot,smoothstep(.01,.6,energy)*(1.-age));
   #include <colorspace_fragment>
 }`,
  })
}

// Project both ends of the pulse before widening it. At chase-camera angles
// a cylinder would collapse into a dot, especially on guided shots.
const ribbon = new T.PlaneGeometry()
export function laserMaterial(overdrive) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    forceSinglePass: true,
    uniforms: { tint: { value: new T.Color(overdrive ? 0xffae25 : 0x12caff) } },
    vertexShader: `
      varying vec2 point;
      void main(){
        vec3 head=modelViewMatrix[3].xyz;
        vec3 tail=head-normalize(modelViewMatrix[2].xyz)*min(15.,max(0.,-head.z-13.));
        vec2 a=head.xy/max(.1,-head.z), b=tail.xy/max(.1,-tail.z);
        vec2 delta=a-b;
        vec2 axis=length(delta)>.00001?normalize(delta):vec2(0.,1.);
        float width=clamp(.98/max(.1,-head.z),.005,.043);
        float span=max(length(delta),1.4*width);
        vec2 p=a+axis*mix(-span,width,uv.y)+vec2(-axis.y,axis.x)*position.x*width*2.;
        point=vec2(position.x*2.,uv.y);
        gl_Position=projectionMatrix*vec4(p*(-head.z),head.z,1.);
      }`,
    fragmentShader: `
      varying vec2 point;
      uniform vec3 tint;
      void main(){
        float y=point.y;
        float x=abs(point.x)/(.21+.79*y);
        float fade=smoothstep(0.,.52,y)*(1.-smoothstep(.8,1.,y));
        float core=1.-smoothstep(.095,.255,x);
        float glow=exp(-4.9*x*x);
        vec3 c=tint*(glow*1.22+exp(-x*6.0)*1.4)+vec3(1.8)*core;
        gl_FragColor=vec4(c,fade);
        #include <colorspace_fragment>
      }`,
  })
}
export function laserPulse(root, mat) {
  const pulse = new T.Mesh(ribbon, mat)
  pulse.frustumCulled = false
  root.add(pulse)
  return pulse
}
