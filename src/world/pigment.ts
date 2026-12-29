import * as T from 'three'
import { stream } from './clay'

// Small repeatable pigment tile. Each octave is periodic, so brush texture has
// no seam when projected across separate walls, paving stones and branches.
function paper() {
  const w = 256,
    pixels = new Uint8Array(w * w)
  const rng = stream(29761)
  const layers = [2, 4, 8, 16, 32, 64, 128].map((n, i) => {
    const values = Array.from({ length: n * n }, () => rng() - 0.5)
    const at = (x: number, y: number) => values[(x % n) + (y % n) * n]
    return (x: number, y: number) => {
      const u = (x * n) / w,
        v = (y * n) / w,
        a = Math.floor(u),
        b = Math.floor(v)
      const p = T.MathUtils.smoothstep(u - a, 0, 1),
        q = T.MathUtils.smoothstep(v - b, 0, 1)
      return (
        T.MathUtils.lerp(
          T.MathUtils.lerp(at(a, b), at(a + 1, b), p),
          T.MathUtils.lerp(at(a, b + 1), at(a + 1, b + 1), p),
          q
        ) * Math.pow(0.86, i)
      )
    }
  })
  for (let x = 0; x < w; x++)
    for (let y = 0; y < w; y++) {
      const amt = layers.reduce((v, layer) => v + layer(x, y), 0)
      pixels[x + y * w] = Math.round(T.MathUtils.clamp(125 + amt * 78 + (rng() - 0.5) * 33, 0, 255))
    }
  const tex = new T.DataTexture(pixels, w, w, T.RedFormat)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.generateMipmaps = true
  tex.minFilter = T.LinearMipMapLinearFilter
  tex.magFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}
// 把固定建筑和树冠沿主光投到同一张高度图。只在装场时光栅化一次，
// 木板、草地和动态机关共用，不需要每帧再画一遍树林。
export function relief(mesh: T.Mesh, light: T.DirectionalLight) {
  const n = 384
  const height = new Uint8Array(n * n)
  const pos = mesh.geometry.getAttribute('position')
  const indices = mesh.geometry.index!
  const direction = light.position.clone().divideScalar(Math.max(1, light.position.y))
  const shadow = new T.Vector2(direction.x, direction.z)
  const projected = new Float32Array(pos.count * 2)
  for (let i = 0; i < pos.count; i++) {
    projected[i * 2] = (pos.getX(i) - pos.getY(i) * shadow.x) * 8 + n / 2 - 0.5
    projected[i * 2 + 1] = (pos.getZ(i) - pos.getY(i) * shadow.y) * 8 + n / 2 - 0.5
  }
  for (let i = 0; i < indices.count; i += 3) {
    const a = indices.getX(i),
      b = indices.getX(i + 1),
      c = indices.getX(i + 2)
    const h = pos.getY(a),
      hb = pos.getY(b),
      hc = pos.getY(c)
    if (Math.max(h, hb, hc) < 0.17) continue
    const x = projected[a * 2],
      z = projected[a * 2 + 1]
    const u = projected[b * 2],
      v = projected[b * 2 + 1],
      r = projected[c * 2],
      s = projected[c * 2 + 1]
    const det = (u - x) * (s - z) - (v - z) * (r - x)
    if (Math.abs(det) < 0.001) continue
    const left = Math.max(0, Math.ceil(Math.min(x, u, r))),
      right = Math.min(n - 1, Math.max(x, u, r))
    const low = Math.max(0, Math.ceil(Math.min(z, v, s))),
      high = Math.min(n - 1, Math.max(z, v, s))
    for (let j = low; j <= high; j++)
      for (let k = left; k <= right; k++) {
        const p = ((k - x) * (s - z) - (j - z) * (r - x)) / det
        const q = ((j - z) * (u - x) - (k - x) * (v - z)) / det
        if (p < 0 || q < 0 || p + q > 1) continue
        const off = k + n * j
        height[off] = Math.max(height[off], Math.min(255, (h + p * (hb - h) + q * (hc - h)) * 16))
      }
  }
  const texture = new T.DataTexture(height, n, n, T.RedFormat)
  texture.needsUpdate = true
  mesh.material instanceof T.Material && mesh.material.addEventListener('dispose', () => texture.dispose())
  return { texture, shadow }
}

let tile: T.DataTexture
export function brush(mat: T.MeshLambertMaterial, cast?: ReturnType<typeof relief>) {
  tile ??= paper()
  mat.customProgramCacheKey = () => (cast ? 'daylight' : 'pigment')
  mat.onBeforeCompile = (shader) => {
    if (cast) {
      shader.uniforms.uHeight = { value: cast.texture }
      shader.uniforms.uLight = { value: cast.shadow }
      shader.fragmentShader =
        `
      uniform sampler2D uHeight;
      uniform vec2 uLight;
      float shade(vec2 uv,float h){
        float block=texture2D(uHeight,uv).r*15.9375-h;
        return smoothstep(.17,.71,block);
      }
      ` +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
        vec2 uvShadow=(vSurface.xz-vSurface.y*uLight)/48.+.5;
        vec2 stepShadow=vec2(1./384.,0.);
        float penumbra=(2.*shade(uvShadow,vSurface.y)+shade(uvShadow+stepShadow,vSurface.y)
          +shade(uvShadow-stepShadow,vSurface.y)+shade(uvShadow+stepShadow.yx,vSurface.y)
          +shade(uvShadow-stepShadow.yx,vSurface.y))/6.;
        outgoingLight*=mix(vec3(1.),vec3(.54,.65,.83),penumbra);
        #include <opaque_fragment>
      `
        )
    }
    shader.uniforms.uTile = { value: tile }
    shader.vertexShader =
      'varying vec3 vSurface;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurface=position;')
    shader.fragmentShader =
      'uniform sampler2D uTile; varying vec3 vSurface;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 coord=vSurface.xz + vec2(.7,-1.2)*vSurface.y;
      float p=texture2D(uTile,coord*.157).r;
      float grain=texture2D(uTile,coord*vec2(.55,.89)).r;
      float value=mix(.44,1.54,p)*mix(.73,1.27,grain);
      diffuseColor.rgb*=mix(vec3(.94,.97,1.033),vec3(1.07,1.02,.95),p)*value;
      diffuseColor.rgb*=mix(vec3(.76,.83,.94),vec3(1.),smoothstep(.04,.76,vSurface.y));
    `
      )
  }
}
