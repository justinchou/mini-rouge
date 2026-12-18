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
let tile: T.DataTexture
export function brush(mat: T.MeshLambertMaterial) {
  tile ??= paper()
  mat.onBeforeCompile = (shader) => {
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
