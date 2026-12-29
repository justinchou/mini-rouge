import * as T from 'three'
import { Clay, softTexture, stream, type V, TAU } from './clay'

export function sky(scene: T.Scene, dawn: boolean, title: boolean) {
  const rng = stream(284)
  scene.background = new T.Color(dawn ? 0xffc57c : 0x685c90)
  scene.fog = new T.FogExp2(dawn ? 0xffb880 : 0x354a88, title ? 0.022 : 0.025)
  const ambient = new T.HemisphereLight(dawn ? 0xfff0c7 : 0xb0c5ff, 0xec9d7f, dawn ? 1.9 : 1.35)
  const key = new T.DirectionalLight(dawn ? 0xffc272 : 0xffc288, 2.16)
  key.position.set(-5, 8, 4)
  const edge = new T.DirectionalLight(dawn ? 0xffcb75 : 0x8fc7ff, 1.6)
  edge.position.set(3, 5, -7)
  ambient.name = 'Sky'
  key.name = 'Key'
  edge.name = 'Rim'
  scene.add(ambient, key, edge)

  const horizon = new T.Mesh(
    new T.SphereGeometry(88, 48, 32),
    new T.ShaderMaterial({
      uniforms: { morning: { value: dawn ? 1 : 0 } },
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `
      varying vec3 dir;
      void main(){
        dir=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec3 dir;
      uniform float morning;
      float hash(vec2 p){return fract(sin(dot(mod(p,100.),vec2(127.1,311.7)))*43758.54);}
      float n(vec2 p){
        vec2 i=floor(p), f=smoothstep(vec2(0.),vec2(1.),fract(p));
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec3 d=normalize(dir);
        float h=d.y;
        vec3 rim=mix(vec3(.98,.35,.29),vec3(1.,.56,.23),morning);
        vec3 mid=mix(vec3(.125,.109,.339),vec3(1.,.46,.25),morning);
        vec3 top=mix(vec3(.013,.041,.14),vec3(.29,.65,.92),morning);
        vec3 col=mix(rim,mid,smoothstep(.005,.15,h));
        col=mix(col,top,smoothstep(.08,.36,h));
        col*=1.-smoothstep(.24,.75,h)*.68*(1.-morning);
        vec2 uv=d.xy*vec2(7.,22.);
        float clouds=n(uv)+.45*n(uv*2.)+.18*n(uv*4.)+.085*n(uv*8.);
        col+=vec3(.54,.24,.18)*smoothstep(.86,1.22,clouds)*(1.-smoothstep(.03,.38,h));
        vec2 grid=d.xy*172.;
        float st=hash(floor(grid));
        col+=vec3(.78,.85,1.)*(1.-smoothstep(.005,.19,length(fract(grid)-.5)))*step(.945,st)*smoothstep(.08,.24,h)*(1.-morning);
        vec3 sunDir=normalize(vec3(.111,.235,-1.));
        float dist=length(d-sunDir);
        col+=mix(vec3(.48,.58,.9),vec3(1.,.55,.15),morning)*exp(-dist*13.);
        float disk=1.-smoothstep(.041,.042,dist);
        if(morning<.5) disk*=smoothstep(.035,.036,length(d-normalize(sunDir+vec3(.019,.018,0.))));
        col=mix(col,mix(vec3(.94,.92,1.),vec3(1.,.98,.75),morning),disk);
        col=mix(vec3(.016,.031,.083),col,smoothstep(-.27,-.02,h));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
    })
  )
  // Shade only the pixels that weren't covered by opaque scenery.
  horizon.name = 'Horizon'
  horizon.renderOrder = 5
  scene.add(horizon)

  const distant = new Clay()
  for (let layer = 0; layer < 3; layer++) {
    const range = 65 - layer * 13
    const d = TAU / 280
    const point = (angle: number, y: number): V => [Math.sin(angle) * range, y, -Math.cos(angle) * range]
    let before = 0
    for (let i = -1; i < 280; i++) {
      const a = i * d
      const y =
        range *
        (0.087 -
          layer * 0.042 +
          0.032 * Math.sin(13 * a + 0.9 * layer) +
          0.034 * Math.sin(26 * a) +
          0.012 * Math.sin(57 * a) +
          rng() * 0.023)
      const lt = dawn ? [0xc08a87, 0x827083, 0x3f5064][layer] : [0x685e99, 0x474e87, 0x26375c][layer]
      if (i >= 0) {
        distant.tri(lt, point(a, before), point(a, -18), point(a + d, y), [1, 0.4, 1])
        distant.tri(lt, point(a + d, y), point(a, -18), point(a + d, -18), [1, 0.4, 0.4])
      }
      before = y
    }
  }
  const ridges = distant.mesh(true)
  ridges.name = 'Mountains'
  ridges.material.fog = false
  scene.add(ridges)

  const motes = new T.BufferGeometry()
  const fireflies = new Float32Array(160 * 3)
  const speeds: number[] = []
  for (let i = 0; i < fireflies.length; i += 3) {
    fireflies[i] = rng() * 32 - 16
    fireflies[i + 1] = rng() * 5 + 0.25
    fireflies[i + 2] = rng() * 32 - 16
    speeds.push(0.3 + rng())
  }
  const pos = new T.BufferAttribute(fireflies.slice(), 3)
  motes.setAttribute('position', pos)
  const swarm = new T.Points(
    motes,
    new T.PointsMaterial({
      color: 0xffda66,
      size: 0.147,
      map: softTexture(),
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending
    })
  )
  swarm.name = 'Motes'
  scene.add(swarm)
  return (t: number) => {
    for (let i = 0; i < speeds.length; i++) {
      const tick = t * speeds[i] + i
      pos.setXYZ(
        i,
        fireflies[3 * i] + 0.55 * Math.sin(tick * 0.58),
        fireflies[3 * i + 1] + 0.38 * Math.sin(tick),
        fireflies[3 * i + 2] + 0.32 * Math.cos(tick)
      )
    }
    pos.needsUpdate = true
  }
}

export function halo(scene: T.Scene, p: V, diameter: number, color: number = 0xff8925, alpha = 0.55) {
  const s = new T.Sprite(
    new T.SpriteMaterial({
      color,
      map: softTexture(),
      opacity: alpha,
      blending: T.AdditiveBlending,
      depthWrite: false,
      transparent: true
    })
  )
  s.center.set(0.5, 0.5)
  s.scale.set(diameter, diameter, 1)
  s.position.set(...p)
  s.renderOrder = 4
  scene.add(s)
  return s
}
