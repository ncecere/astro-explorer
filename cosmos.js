import { lens } from './singularity.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import * as T from 'three'
export const V = T.Vector3
let seed = 713
export function random() {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
export function mesh(parent, geo, mat, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(geo, mat)
  parent.add(o)
  o.position.set(x, y, z)
  return o
}
const canvas = document.createElement('canvas')
canvas.width = canvas.height = 256
const ctx = canvas.getContext('2d'),
  grad = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
for (const [r, a] of [
  [0, 1],
  [0.075, 0.75],
  [0.2, 0.32],
  [0.45, 0.1],
  [1, 0],
])
  grad.addColorStop(r, 'rgba(255,255,255,' + a + ')')
ctx.fillStyle = grad
ctx.fillRect(0, 0, 256, 256)
export const glowMap = new T.CanvasTexture(canvas)
export function glow(parent, color, size, x, y, z, opacity = 1) {
  const o = new T.Sprite(
    new T.SpriteMaterial({
      map: glowMap,
      color,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      opacity,
    }),
  )
  parent.add(o)
  o.position.set(x, y, z)
  o.scale.setScalar(size)
  return o
}
const noiseMap = new T.DataTexture(
  Uint8Array.from({ length: 256 * 256 }, () => random() * 256),
  256,
  256,
  T.RedFormat,
)
noiseMap.wrapS = noiseMap.wrapT = T.RepeatWrapping
noiseMap.minFilter = noiseMap.magFilter = T.LinearFilter
noiseMap.needsUpdate = true
const vertexShader = `
varying vec3 v; varying vec3 eyeVec;
void main(){v=position;eyeVec=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
const common = `
varying vec3 v; varying vec3 eyeVec;
uniform sampler2D tex;
float n(vec3 p){
 vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
 vec2 uv=i.xy+f.xy+vec2(37,17)*i.z+.5;
 return mix(texture2D(tex,uv/256.).r,texture2D(tex,(uv+vec2(37,17))/256.).r,f.z);
}
float fb(vec3 p){
 float a=.5,s=0.;
 for(int i=0;i<5;i++){s+=a*n(p);p=p.yzx*2.07+8.;a*=.52;}
 return s;
}`
export function cosmos(renderer, scene) {
  const sky = new T.Scene()
  mesh(
    sky,
    new T.SphereGeometry(4, 32, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      uniforms: { tex: { value: noiseMap } },
      vertexShader,
      fragmentShader:
        common +
        `
 void main(){
 vec3 d=normalize(v);
 vec3 p=d*3.+vec3(8,3,6);
 float a=fb(p*1.7);
 float b=fb(p*4.+a*3.);
 float dust=fb(p*13.+b*3.);
 float fine=fb(p*55.+dust*2.);
 float band=exp(-4.7*abs(d.y-.69*d.x+.19+.51*(a-.5)));
 float filaments=smoothstep(.24,.76,dust+.28*(fine-.52));
 float cloud=band*pow(max(0., b+.35*dust-.32),2.)*3.;
 vec3 c=vec3(.001,.002,.005)+vec3(.002,.005,.01)*a;
 vec3 tint=mix(vec3(.023,.071,.146),vec3(.28,.37,.47),smoothstep(.35,.76,a+.2*d.x));
 c+=tint*cloud*(.45+fine*.9);
 c+=vec3(.19,.105,.072)*pow(cloud,2.6)*.5;
 c*=1.-.95*filaments*smoothstep(.22,.68,band);
 c+=vec3(.045,.092,.123)*band*pow(fine,3.)*.54;
 gl_FragColor=vec4(c,1.);
 }`,
    }),
  )
  const target = new T.WebGLCubeRenderTarget(1024, {
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  new T.CubeCamera(0.1, 10, target).update(renderer, sky)
  scene.environment = target.texture
  scene.environmentIntensity = 0.72
  const backdrop = new T.Group()
  scene.add(backdrop)
  const well = new T.Vector4()
  for (let j = 0; j < 3; j++) {
    const pts = [],
      cols = []
    for (let i = 0; i < [23000, 4200, 450][j]; i++) {
      // Sky culling varies per load. Keep star brightness off the arena RNG.
      const d = new V().randomDirection().multiplyScalar(8000)
      if (
        d.z < 0 &&
        d.x / d.z > -0.67 &&
        d.x / d.z < 0.76 &&
        Math.abs(d.y / d.z) < 0.4 &&
        i % 3
      )
        continue
      pts.push(...d.toArray())
      cols.push(
        ...new T.Color([0xc7eaff, 0xffdfca, 0xaaaaff, 0xffffff][i % 4])
          .multiplyScalar(0.25 + Math.random() * 0.75)
          .toArray(),
      )
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(cols, 3))
    backdrop.add(
      new T.Points(
        g,
        new T.PointsMaterial({
          vertexColors: true,
          size: [1, 1.7, 3][j],
          sizeAttenuation: false,
          transparent: true,
          opacity: [0.55, 0.8, 1][j],
          blending: T.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    )
    backdrop.children[j].material.onBeforeCompile = (shader) => {
      shader.uniforms.well = { value: well }
      shader.vertexShader =
        'uniform vec4 well;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
        #include <project_vertex>
        if(well.z>0. && dot(normalize(position),normalize(vec3(well.xy,-1.)))>inversesqrt(1.+well.z*well.z*1.55))
          gl_Position=vec4(2.,2.,2.,1.);
      `,
        )
    }
  }
  const planets = []
  function planet(x, y, z, r, gas) {
    const p = mesh(
      backdrop,
      new T.SphereGeometry(r, 76, 48),
      new T.ShaderMaterial({
        uniforms: { tex: { value: noiseMap }, gas: { value: gas } },
        vertexShader,
        fragmentShader:
          common +
          `
 uniform bool gas;
 void main(){
 vec3 d=normalize(v), eye=normalize(eyeVec);
 float l=dot(d,normalize(vec3(gas?-.85:.85,.54,-.32)));
 float rim=1.-max(0.,dot(d,eye));
 float a=fb(d*6.);
 float b=fb(d*22.+a*3.);
 float c=fb(d*80.+b*5.);
 vec3 col=mix(vec3(.015,.09,.24),vec3(.1,.65,.74),pow(a,2.));
 col=mix(col,vec3(.09,.2,.24)+c*.24,smoothstep(.61,.64,a+.2*b));
 col=mix(col,vec3(.86,.97,1.),smoothstep(.52,.79,b*.7+c*.3+.14*a));
 vec3 air=vec3(.13,.64,1.);
 if(gas){
 float h=dot(d,normalize(vec3(-.29,1.,.05)))*35.+.8*a+.25*b;
 col=mix(vec3(.54,.14,.08),vec3(1.,.78,.53),fb(vec3(h,3.,1.))+.15*sin(h*4.));
 air=vec3(1.,.44,.18);
 }
 col=col*max(0.,l)+vec3(.004,.006,.021)+air*pow(rim,4.)*(.11+max(l,0.)*1.9);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`,
      }),
      x,
      y,
      z,
    )
    planets.push(p)
    mesh(
      p,
      new T.SphereGeometry(r * 1.045, 64, 40),
      new T.ShaderMaterial({
        vertexShader,
        side: T.BackSide,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        fragmentShader: `varying vec3 v;varying vec3 eyeVec;void main(){
        float edge=abs(dot(normalize(v),normalize(eyeVec)));
        gl_FragColor=vec4(${gas ? '1.,.48,.17' : '.12,.61,1.'},pow(min(1.,edge*3.42),4.)*.6);
      }`,
      }),
    )
    if (gas) {
      const rings = mesh(
        p,
        new T.RingGeometry(r * 1.29, r * 2.3, 192),
        new T.ShaderMaterial({
          side: T.DoubleSide,
          transparent: true,
          depthWrite: false,
          vertexShader,
          fragmentShader: `
 varying vec3 v; varying vec3 eyeVec;
 void main(){float t=(length(v)/${r.toFixed(1)}-1.29);float a=.35+.22*sin(t*124.)+.09*sin(t*255.);
 if(t>.62&&t<.69)discard;
 gl_FragColor=vec4(1.,.73,.52,a*(1.-smoothstep(.75,1.,t)));}`,
        }),
      )
      rings.rotation.order = 'ZXY'
      rings.rotation.set(1.36, 0, 0.29)
    }
  }
  planet(-3400, -840, -4100, 2540, false)
  planet(2450, 1070, -4800, 540, true)
  glow(backdrop, 0xffa364, 1600, 1530, 480, 5200)
  glow(backdrop, 0xffebbf, 380, 1530, 480, 5200)
  // Local-space erosion stays locked to each rotating asteroid. Fade
  // microrelief as the pixel footprint grows to avoid sparkling in flight.
  const basalt = new T.ShaderMaterial({
    vertexColors: true,
    uniforms: { tex: { value: noiseMap } },
    vertexShader: `varying vec3 v,eyeVec,N;varying float ao;
    void main(){
     mat4 m=modelMatrix*instanceMatrix;
     vec4 world=m*vec4(position,1.);
     v=position+fract(instanceMatrix[3].xyz*.137)*19.;
     N=mat3(m)*normal;ao=color.r;
     eyeVec=cameraPosition-world.xyz;
     gl_Position=projectionMatrix*viewMatrix*world;
    }`,
    fragmentShader:
      common +
      `
    varying vec3 N;varying float ao;
    void main(){
      vec3 a=dFdx(v), b=dFdy(v);
      float detail=1.-smoothstep(.03,.24,max(length(a),length(b)));
      float vein=abs(fb(v*4.)-.47);
      float grit=n(v*42.)-.5;
      float height=vein+.08*grit*detail;
      vec3 normal=normalize(N),x=-dFdx(eyeVec),y=-dFdy(eyeVec);
      vec3 slope=normalize(x)*dFdx(height)+normalize(y)*dFdy(height);
      normal=normalize(normal-slope*(2.5+5.*detail));
      float key=max(0.,dot(normal,normalize(vec3(-1.,.63,-.34))));
      float fill=max(0.,dot(normal,normalize(vec3(.8,.55,.15))));
      vec3 c=vec3(.012,.016,.026)+vec3(.53,.314,.169)*key+vec3(.057,.091,.142)*fill;
      c*=ao*(.57+vein*3.5+grit*detail*.52);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  })
  const rocks = []
  for (let k = 0; k < 5; k++) {
    const raw = new T.IcosahedronGeometry(1, 4)
    raw.deleteAttribute('normal')
    raw.deleteAttribute('uv')
    const geo = mergeVertices(raw),
      pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const d = new V().fromBufferAttribute(pos, i)
      d.multiplyScalar(
        0.92 +
          0.12 * Math.sin(7 * d.x + k) * Math.cos(5 * d.y) +
          0.09 * Math.sin(4 * d.z + k) +
          0.046 * Math.cos(14 * d.y + 5 * d.x) * Math.sin(11 * d.z),
      )
      pos.setXYZ(i, d.x, d.y, d.z)
    }
    geo.computeVertexNormals()
    const colors = []
    for (let i = 0; i < pos.count; i++) {
      const p = new V().fromBufferAttribute(pos, i)
      const shade = 0.32 + 0.6 * (p.length() - 0.7) + random() * 0.23
      colors.push(shade, shade * 0.92, shade * 0.94)
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    const batch = new T.InstancedMesh(geo, basalt, 96)
    const o = new T.Object3D()
    for (let i = 0; i < batch.count; i++) {
      const x = random() * 2200 - 1100,
        z = random() * 1800 - 1100
      o.position.set(x, 0.16 * x + (random() - 0.5) * 280 - 78, z)
      const r = 1 + random() ** 5 * 25
      o.scale.set(r, r * 0.73, r * 0.82)
      o.rotation.set(random() * 6, random() * 6, 0)
      if (Math.abs(x) < 65 && Math.abs(o.position.y) < 65)
        o.scale.setScalar(0.01)
      o.updateMatrix()
      batch.setMatrixAt(i, o.matrix)
    }
    scene.add(batch)
    // Keep the original transforms for culling. Upload only visible instances.
    const transforms = Array.from({ length: batch.count }, (_, i) => {
      const matrix = new T.Matrix4()
      batch.getMatrixAt(i, matrix)
      return {
        matrix,
        bounds: new T.Sphere(
          new V().setFromMatrixPosition(matrix),
          1.3 * matrix.getMaxScaleOnAxis(),
        ),
      }
    })
    batch.frustumCulled = false
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
    rocks.push({ batch, transforms })
  }
  const frustum = new T.Frustum(),
    mvp = new T.Matrix4()
  backdrop.userData.rocks = rocks
  backdrop.userData.cull = (camera) => {
    camera.updateMatrixWorld()
    for (const { batch, transforms } of rocks) {
      batch.updateMatrixWorld()
      mvp
        .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
        .multiply(batch.matrixWorld)
      frustum.setFromProjectionMatrix(mvp)
      batch.count = 0
      for (const { matrix, bounds } of transforms) {
        if (frustum.intersectsSphere(bounds))
          batch.setMatrixAt(batch.count++, matrix)
      }
      batch.instanceMatrix.needsUpdate = true
    }
  }
  const star = glow(backdrop, 0xff7033, 6300, 800, 700, -5500)
  const disk = glow(backdrop, 0xffdec1, 2200, 800, 700, -5500)

  const clock = { value: 0 }
  backdrop.userData.animate = (t, title, aspect) => {
    clock.value = t
    if (title) well.set(aspect < 1.14 ? -0.22 : 0.129, -0.121, 0.134, 0.235)
    else if (warp.material.uniforms.zone.value === 0)
      well.set(-0.48, 0.095, 0.162, 0.225)
    else if (warp.material.uniforms.zone.value === 4)
      well.set(0.34, 0.12, 0.215, -0.28)
    else well.z = 0
  }
  const warp = mesh(
    scene,
    new T.BoxGeometry(1, 1, 1),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        env: { value: target.texture },
        zone: { value: 0 },
        grain: { value: noiseMap },
        well: { value: well },
        seconds: clock,
      },
      vertexShader: `varying vec3 d;void main(){d=position;gl_Position=(projectionMatrix*viewMatrix*vec4(d,0.)).xyww;}`,
      fragmentShader: `uniform samplerCube env;uniform int zone;varying vec3 d;
   ${lens}
   void main(){vec3 c=horizon(normalize(d));
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`,
    }),
  )
  warp.frustumCulled = false
  warp.renderOrder = -10
  scene.background = null
  backdrop.userData.region = (n) => {
    warp.material.uniforms.zone.value = n
    star.visible = disk.visible = n === 1 || n === 5
    planets[0].visible = [2, 3].includes(n)
    planets[1].visible = [1, 5].includes(n)
    planets[0].position.set(
      ...(n === 2 ? [2430, 1430, -4100] : [-3400, -840, -4100]),
    )
    planets[1].position.set(
      ...(n === 1 ? [-2180, -960, -3900] : [2450, 1070, -4800]),
    )
    if (n === 3) planets[0].position.set(900, -3200, -3900)
    if (n === 5) planets[1].position.set(-2120, 950, -4600)
    planets[1].scale.setScalar(n === 1 ? 2.3 : 1)
    for (const { batch: rock } of rocks)
      rock.rotation.z = [0, 0.66, -0.9, 1.45, 0.13, -0.45][n]
  }
  return backdrop
}
