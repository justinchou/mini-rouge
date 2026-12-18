import * as T from 'three'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { createEnemy } from './world'

const loader = new GLTFLoader()
const cache = new Map<string, Promise<GLTF>>()
export function model(id: string) {
  const existing = cache.get(id)
  if (existing) return existing
  const load = loader.loadAsync('/models/' + id + '.glb').catch((error) => {
    cache.delete(id)
    throw error
  })
  cache.set(id, load)
  return load
}
const shadow = new T.Mesh(
  new T.CircleGeometry(1, 22),
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader:
      'varying vec2 p;void main(){ p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'varying vec2 p;void main(){gl_FragColor=vec4(.017,.012,.047,.5*(1.-smoothstep(.03,1.,length(p))));}'
  })
)
shadow.rotation.x = -Math.PI / 2
shadow.position.y = 0.043

export class Pawn extends T.Group {
  private body = new T.Group()
  private mixer?: T.AnimationMixer
  private clips: Record<string, T.AnimationAction> = {}
  private playing?: T.AnimationAction
  private disposed = false
  walking = false
  down = false
  rope = true
  lock = true
  freed = false
  bellOnly = false
  readonly ready: Promise<void>
  constructor(
    public variant: string,
    scale = 1
  ) {
    super()
    const shade = shadow.clone()
    shade.name = 'Ground'
    const size = variant === 'dragon' ? 1.87 : 0.76
    shade.scale.set(size, size * 0.8, 1)
    this.add(shade, this.body)
    this.scale.setScalar(scale)
    if (['hero', 'ranger', 'mage', 'healer', 'dragon'].includes(variant)) {
      this.ready = model(variant).then((g) => {
        if (this.disposed) return
        const copy = clone(g.scene)
        this.body.add(copy)
        this.mixer = new T.AnimationMixer(copy)
        for (const clip of g.animations) this.clips[clip.name] = this.mixer.clipAction(clip)
        this.play('Idle')
        this.gear()
      })
    } else {
      this.body.add(createEnemy(variant))
      this.ready = Promise.resolve()
    }
  }
  gear() {
    if (this.variant !== 'dragon') return
    if (this.bellOnly) {
      this.getObjectByName('Ground')!.visible = false
      this.body.position.set(0, -1.405, 0.4)
      this.body.traverse((n) => {
        if (n instanceof T.Mesh) n.visible = n.name.startsWith('Bell')
      })
      return
    }
    this.body.traverse((n) => {
      if (n.name.startsWith('Knot')) n.visible = this.rope
      if (n.name.startsWith('Clasp')) n.visible = this.lock
      if (n.name.startsWith('Bell')) n.visible = !this.freed
    })
  }
  play(key: string) {
    const action = this.clips[key]
    if (!action || (action === this.playing && key !== 'Attack')) return
    this.playing?.fadeOut(0.16)
    this.playing = action
    action.reset().fadeIn(0.13)
    if (key === 'Walk') action.timeScale = 2.25
    if (key === 'Attack') {
      action.setLoop(T.LoopOnce, 1)
      action.timeScale = 1.4
    }
    action.play()
  }
  tick(dt: number, t: number) {
    if (!this.visible) return
    if (this.bellOnly) return
    if (this.mixer) {
      if (this.playing !== this.clips.Attack || !this.playing?.isRunning())
        this.play(this.walking ? 'Walk' : 'Idle')
      this.mixer.update(dt)
    } else {
      this.body.scale.y = 1 + 0.021 * Math.sin(t * 3 + this.id)
      this.body.rotation.y = 0.045 * Math.sin(t * 1.4 + this.id)
    }
    this.body.rotation.z = T.MathUtils.damp(this.body.rotation.z, this.down ? 1.22 : 0, 12, dt)
  }
  dispose() {
    this.disposed = true
    this.mixer?.stopAllAction()
    if (!this.mixer)
      this.body.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose()
          for (const m of [o.material].flat()) m.dispose()
        }
      })
    this.removeFromParent()
  }
}
