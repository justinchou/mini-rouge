import * as T from 'three'

export type Point = [number, number, number]
export type Knot = [...Point, number]
export type Weight = string | [string, string, number]
export const { sin, cos, PI, sqrt, abs, pow } = Math
export const tau = 2 * PI
export const range = (n: number) => Array.from({ length: n }, (_, i) => i)
export const sides = [-1, 1] as const
export const side = (s: number) => (s > 0 ? 'L' : 'R')
export const vec = (p: number[]) => new T.Vector3(p[0], p[1], p[2])
export const point = (v: T.Vector3): Point => [v.x, v.y, v.z]
export const mix = (x: number, y: number, t: number) => x + (y - x) * t
export const clamp = (v: number) => Math.min(1, Math.max(0, v))

// 局部样条。半径、颜色和造型沿同一参数插值。
export function spline(path: number[][], t: number) {
  const k = clamp(t) * (path.length - 1)
  const b = Math.min(Math.floor(k), path.length - 2)
  const u = k - b
  const p = path[b],
    q = path[b + 1]
  return p.map((x, j) => {
    const y = q[j],
      d = (y - (path[b - 1] ?? p)[j]) * 0.5
    const e = ((path[b + 2] ?? q)[j] - x) * 0.5
    return x + u * (d + u * (3 * (y - x) - 2 * d - e + u * (2 * (x - y) + d + e)))
  })
}

// 把材料编号、未变形位置和布纹/发束方向一起送给标准光照，蒙皮后细节仍粘在表面。
export const enum Finish {
  Clay,
  Skin,
  Wool,
  Hide,
  Hair,
  Iris,
  Brass,
  Bronze,
  Enamel,
  Scale,
  Silk,
  Glow
}
const varyings = 'varying vec3 bindPoint; varying vec3 fiber;\n'
function pigment() {
  const m = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide })
  m.onBeforeCompile = (shader) => {
    shader.vertexShader =
      varyings +
      'attribute vec3 finish;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n bindPoint=position; fiber=finish;'
      )
    shader.fragmentShader =
      varyings +
      `
      float seed(vec3 p) {
        p=fract(p*.1031); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z);
      }
      float grain(vec3 p) {
        vec3 u=floor(p), v=smoothstep(vec3(0.),vec3(1.),fract(p));
        return mix(mix(mix(seed(u),seed(u+vec3(1,0,0)),v.x),
          mix(seed(u+vec3(0,1,0)),seed(u+vec3(1,1,0)),v.x),v.y),
          mix(mix(seed(u+vec3(0,0,1)),seed(u+vec3(1,0,1)),v.x),
          mix(seed(u+vec3(0,1,1)),seed(u+vec3(1,1,1)),v.x),v.y),v.z);
      }
    ` +
      shader.fragmentShader
        .replace(
          '#include <metalnessmap_fragment>',
          `
        int kind=int(fiber.z+.5);
        vec3 q=bindPoint;
        float metalnessFactor=0.;
        float soft=1.-smoothstep(.001,.014,length(fwidth(q)));
        float g=grain(q*105.);
        float bump=(g-.5)*.05*soft;
        roughnessFactor=.73;
        float edgeGlow=.025;
        if(kind==1) {
          roughnessFactor=.61;
          bump*=.6;
          edgeGlow=.085;
        } else if(kind==2 || kind==10) {
          float stitch=sin(840.*(q.x-q.z*.48+q.y*.6))*cos(920.*(q.y-q.z*.63));
          bump+=soft*stitch*.085;
          roughnessFactor=kind==2?.87:.53;
          edgeGlow=kind==2?.065:.13;
        } else if(kind==3) {
          roughnessFactor=.54+g*.15;
          bump*=2.;
        } else if(kind==4) {
          float strand=fiber.x*6.283185+sin(5.*fiber.y+4.*fiber.x)*.086;
          float w=1.-smoothstep(.045,.25,fwidth(strand));
          bump+=(sin(23.*strand)+.5*sin(39.*strand)+.76*sin(12.*strand))*w*.107;
          roughnessFactor=.568;
          edgeGlow=.125;
        } else if(kind==5 || kind==8) {
          roughnessFactor=kind==5?.23:.35;
          metalnessFactor=kind==5?.0:.23;
          bump=0.;
        } else if(kind==6 || kind==7) {
          roughnessFactor=.325+g*.067;
          metalnessFactor=.39;
          if(kind==7) {
            float stain=grain(q*8.)*.51+grain(q*28.)*.28+g*.21;
            float patina=smoothstep(.56,.678,stain);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.054,.154,.139),patina*.81);
            metalnessFactor-=.23*patina;
            roughnessFactor+=.26*patina;
            bump+=(stain-.5)*.48+sin(458.*q.y)*.026*soft;
          }
          edgeGlow=.16;
        } else if(kind==9) {
          roughnessFactor=.53;
          bump*=1.7;
          edgeGlow=.08;
        }
        diffuseColor.rgb*=1.+bump;
      `
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
        #include <normal_fragment_maps>
        vec2 slope=vec2(dFdx(bump),dFdy(bump));
        normal=normalize(normal+vec3(slope*.65,0.));
      `
        )
        .replace(
          '#include <opaque_fragment>',
          `
        float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
        outgoingLight+=edge*edgeGlow*(sqrt(diffuseColor.rgb)+vec3(.14,.08,.05));
        vec3 back=normalize(vec3(-.71,.53,-.32));
        float rim=pow(max(0.,dot(normal,back)),3.)*(.36+edge);
        outgoingLight+=rim*(sqrt(diffuseColor.rgb)*.62+.035)*vec3(1.34,.78,.35);
        if(kind==4) {
          float silk=pow(max(0.,dot(normal,normalize(vec3(.38,.47,.86)))),6.);
          outgoingLight+=silk*(sqrt(diffuseColor.rgb)+.04)*.13;
        }
        if(kind==1) outgoingLight+=vec3(.07,.014,.009)*diffuseColor.rgb;
        if(kind==6 || kind==7 || kind==8) {
          vec3 ref=reflect(-normalize(vViewPosition),normal);
          outgoingLight+=diffuseColor.rgb*(.05+.18*smoothstep(.25,.65,ref.y));
        }
        if(kind==11) outgoingLight+=diffuseColor.rgb*.78;
        #include <opaque_fragment>
      `
        )
  }
  return m
}

// 特写的接触阴影烘进顶点色。只在装配时按局部尺度查邻域，再沿拓扑平滑。
// 各可拆件独立采样，脱帽、收盾后皮肤和衣物上不会留着原物的影子。
function contactShade(g: T.BufferGeometry) {
  const p = g.getAttribute('position').array
  const norm = g.getAttribute('normal').array
  const color = g.getAttribute('color').array
  const finish = g.getAttribute('finish').array
  const index = g.index!.array
  g.computeBoundingBox()
  const box = g.boundingBox!,
    size = box.getSize(new T.Vector3())
  const scale = 116 / Math.max(size.x, size.y, size.z)
  const N = 128
  const grid = new Uint8Array(N * N * N)
  const cells = new Uint32Array(p.length / 3)
  for (let i = 0, k = 0; i < p.length; i += 3, k++) {
    const x = Math.floor((p[i] - box.min.x) * scale) + 6
    const y = Math.floor((p[i + 1] - box.min.y) * scale) + 6
    const z = Math.floor((p[i + 2] - box.min.z) * scale) + 6
    cells[k] = x + N * (y + N * z)
    grid[cells[k]] = 1
  }
  const shade = new Float32Array(cells.length)
  for (let x = -1; x <= 1; x++)
    for (let y = -1; y <= 1; y++)
      for (let z = -1; z <= 1; z++) {
        const step = x + N * (y + N * z)
        if (!step) continue
        const strength = (1 + 0.26 * y) / (x * x + y * y + z * z)
        for (let k = 0, i = 0; k < cells.length; k++, i += 3) {
          const cosine = norm[i] * x + norm[i + 1] * y + norm[i + 2] * z
          if (cosine < 0.15) continue
          const j = cells[k]
          if (grid[j + step * 2]) shade[k] += strength * cosine
          else if (grid[j + step * 3] || grid[j + step * 4]) shade[k] += 0.48 * strength * cosine
        }
      }
  const sum = new Float32Array(cells.length),
    count = new Uint8Array(cells.length)
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i],
      b = index[i + 1],
      c = index[i + 2]
    const amount = shade[a] + shade[b] + shade[c]
    sum[a] += amount
    sum[b] += amount
    sum[c] += amount
    count[a]++
    count[b]++
    count[c]++
  }
  for (let k = 0, i = 0; k < cells.length; k++, i += 3) {
    if (finish[i + 2] === Finish.Glow || finish[i + 2] === Finish.Iris) continue
    const dark = Math.min(0.53, (sum[k] / Math.max(1, count[k])) * 0.047)
    color[i] *= 1 - dark * 0.79
    color[i + 1] *= 1 - dark
    color[i + 2] *= 1 - dark
  }
}

type Surface = {
  p: Point
  light?: number
  color?: number
  bone?: Weight
}
type Form = (u: number, v: number) => Surface
type Ring = [number, number, number, number, number, number?]

function batch() {
  return {
    pos: [] as number[],
    colors: [] as number[],
    index: [] as number[],
    finish: [] as number[],
    weights: [] as number[],
    skin: [] as number[]
  }
}

// 每种可独立显隐的装备一个蒙皮批次。动作仍采样 GLB 的原版骨骼与片段。
export class Sculpt {
  readonly group = new T.Group()
  readonly bones: T.Bone[] = []
  private ids = new Map<string, number>()
  private colors = new Map<number, T.Color>()
  private meshes = new Map<string, ReturnType<typeof batch>>()
  private part = 'Body'
  bone: Weight = 'Torso'

  constructor(
    source: T.Object3D,
    readonly near: boolean
  ) {
    const root = source.getObjectByName('Root')!.clone()
    this.group.add(root)
    root.traverse((node) => {
      if (node instanceof T.Bone) this.ids.set(node.name, this.bones.push(node) - 1)
    })
  }
  res(n: number, field = Math.max(4, Math.round(n * 0.54))) {
    return this.near ? n : field
  }
  object(name: string, bone: Weight) {
    this.part = name
    this.bone = bone
  }
  private id(name: string) {
    const index = this.ids.get(name)
    if (index === undefined) throw new Error('骨骼未登记 ' + name)
    return index
  }
  joint(name: string, parent: string, at: Point, child?: string) {
    const node = new T.Bone()
    node.name = name
    node.position.set(...at)
    this.group.add(node)
    this.bones[this.id(parent)].attach(node)
    this.ids.set(name, this.bones.push(node) - 1)
    if (child) {
      // 保留 Grip 的原局部平移，避免旧动画中平移关键帧覆盖肘部偏移。
      const origin = new T.Group()
      node.add(origin)
      origin.position.copy(node.position).negate()
      origin.add(this.bones[this.id(child)])
    }
  }
  surface(c: number, f: Finish, n: number, m: number, form: Form, closed = true) {
    let dst = this.meshes.get(this.part)
    if (!dst) {
      dst = batch()
      this.meshes.set(this.part, dst)
    }
    const base = dst.pos.length / 3
    const stride = closed ? n : n + 1
    for (let j = 0; j <= m; j++) {
      for (let i = 0; i < stride; i++) {
        const u = i / n,
          v = j / m
        const { p, light = 1, color = c, bone = this.bone } = form(u, v)
        let rgb = this.colors.get(color)
        if (!rgb) this.colors.set(color, (rgb = new T.Color(color)))
        dst.pos.push(...p)
        dst.colors.push(rgb.r * light, rgb.g * light, rgb.b * light)
        dst.finish.push(u, v, f)
        if (typeof bone === 'string') {
          dst.skin.push(this.id(bone), 0, 0, 0)
          dst.weights.push(1, 0, 0, 0)
        } else {
          const w = clamp(bone[2])
          dst.skin.push(this.id(bone[0]), this.id(bone[1]), 0, 0)
          dst.weights.push(1 - w, w, 0, 0)
        }
        if (j < m && i < n) {
          const a = base + j * stride + i,
            b = a + 1 - (i + 1 === stride ? stride : 0)
          dst.index.push(a, b, b + stride, a, b + stride, a + stride)
        }
      }
    }
  }
  loft(c: number, f: Finish, rings: Ring[], fold = 0, n = this.res(32), levels = 1) {
    const rows = rings.map(([x, y, z, a, b, l = 1]) => [x, y, z, a, b, l])
    this.surface(c, f, n, (rows.length - 1) * levels, (u, v) => {
      const [x, y, z, rx, rz, l] = spline(rows, v),
        a = u * tau
      const pleat = fold * (sin(9 * a + 0.9 * v) + 0.38 * sin(14 * a - 0.7 * v))
      return { p: [x + sin(a) * rx * (1 + pleat), y, z + cos(a) * rz * (1 + pleat)], light: l + pleat * 2.5 }
    })
  }
  oval(c: number, f: Finish, center: Point, r: Point, n = this.res(16, 9), rot = 0) {
    this.surface(c, f, n, Math.max(4, Math.ceil(n * 0.56)), (u, v) => {
      const b = PI * (v - 0.5),
        a = u * tau
      const x = r[0] * cos(b) * sin(a),
        z = r[2] * cos(b) * cos(a)
      return {
        p: [
          center[0] + x * cos(rot) + z * sin(rot),
          center[1] + r[1] * sin(b),
          center[2] + z * cos(rot) - x * sin(rot)
        ],
        light: 0.9 + 0.17 * sin(b)
      }
    })
  }
  // 旋转最小化标架让弯曲的发束、角和织绳在转弯处保持截面朝向。
  sweep(
    c: number,
    f: Finish,
    path: Knot[],
    n = this.res(10, 6),
    steps = 1,
    aspect = 1,
    axis: Point = [1, 0, 0],
    skin?: (t: number) => Weight
  ) {
    const m = (path.length - 1) * steps
    const rows = range(m + 1).map((i) => spline(path, i / m))
    const loop = vec(path[0]).distanceToSquared(vec(path[path.length - 1])) < 1e-10
    let across = vec(axis),
      normal = new T.Vector3()
    this.surface(c, f, n, m + (loop ? 0 : 2), (u, step) => {
      const k = loop ? Math.round(step * m) : Math.round(step * (m + 2)) - 1
      const j = Math.min(m, Math.max(0, k)),
        v = j / m,
        pos = rows[j]
      if (!u) {
        const tangent = vec(rows[j === m && loop ? 1 : Math.min(j + 1, m)])
          .sub(vec(rows[j === 0 && loop ? m - 1 : Math.max(j - 1, 0)]))
          .normalize()
        if (abs(tangent.dot(across)) > 0.995) across.set(0, 0, 1)
        if (abs(tangent.dot(across)) > 0.995) across.set(0, 1, 0)
        normal.crossVectors(tangent, across).normalize()
        across.crossVectors(normal, tangent)
      }
      const a = u * tau,
        r = k === j ? Math.max(0.0001, pos[3]) : 0
      const p = vec(pos)
        .addScaledVector(across, r * cos(a))
        .addScaledVector(normal, r * aspect * sin(a))
      const light =
        f === Finish.Hair
          ? 0.37 + 0.74 * sin(PI * v) ** 0.7 + 0.093 * sin(5 * a + 3 * v)
          : 0.936 + (0.134 * (p.y - pos[1])) / Math.max(0.0001, r)
      return { p: point(p), light, bone: skin?.(v) }
    })
  }
  line(c: number, f: Finish, path: Point[], r: number, steps = 1, n = this.res(7, 4)) {
    this.sweep(
      c,
      f,
      path.map((p) => [...p, r]),
      n,
      steps
    )
  }
  ring(
    c: number,
    f: Finish,
    p: Point,
    w: number,
    h: number,
    r: number,
    a = 0,
    b = tau,
    n = this.res(28, 15)
  ) {
    const path = range(n + 1).map((i) => {
      const t = mix(a, b, i / n)
      return [p[0] + w * sin(t), p[1] + h * cos(t), p[2]] as Point
    })
    this.line(c, f, path, r)
  }
  finish(shared?: T.SkinnedMesh) {
    this.group.updateMatrixWorld(true)
    const skeleton = shared?.skeleton ?? new T.Skeleton(this.bones)
    if (shared && this.bones.some((b, i) => b.name !== skeleton.bones[i]?.name))
      throw new Error('远近景骨骼顺序不一致')
    const material = shared?.material ?? pigment()
    for (const [name, b] of this.meshes) {
      const g = new T.BufferGeometry()
      g.setIndex(b.index)
      g.setAttribute('position', new T.Float32BufferAttribute(b.pos, 3))
      g.setAttribute('color', new T.Float32BufferAttribute(b.colors, 3))
      g.setAttribute('finish', new T.Float32BufferAttribute(b.finish, 3))
      g.setAttribute('skinIndex', new T.Uint16BufferAttribute(b.skin, 4))
      g.setAttribute('skinWeight', new T.Float32BufferAttribute(b.weights, 4))
      g.computeVertexNormals()
      if (this.near && b.pos.length > 1800) contactShade(g)
      const mesh = new T.SkinnedMesh(g, material)
      mesh.name = name
      mesh.bind(skeleton, new T.Matrix4())
      mesh.castShadow = mesh.receiveShadow = true
      mesh.frustumCulled = false
      this.group.add(mesh)
    }
    return this.group
  }
}
