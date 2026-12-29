import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { dressActor, type ActorLook } from '../src/models/index'

const load = async (kind: string) => {
  const bin = await readFile('public/models/' + kind + '.glb')
  return new GLTFLoader().parseAsync(new Uint8Array(bin).buffer, '')
}

function inspect(mesh: T.Group) {
  let triangles = 0
  let min = Infinity
  for (const child of mesh.children) {
    if (!(child instanceof T.SkinnedMesh)) continue
    const g = child.geometry
    for (const key of ['position', 'normal', 'color', 'skinWeight']) {
      const values = g.getAttribute(key).array
      assert.ok(values.every(Number.isFinite), key)
    }
    const skin = g.getAttribute('skinIndex')
    const weights = g.getAttribute('skinWeight')
    const pos = g.getAttribute('position')
    for (let i = 0; i < pos.count; i++) {
      min = Math.min(min, pos.getY(i))
      assert.ok(skin.getX(i) < child.skeleton.bones.length && skin.getY(i) < child.skeleton.bones.length)
      assert.ok(Math.abs(weights.getX(i) + weights.getY(i) - 1) < 1e-5)
    }
    triangles += g.index!.count / 3
  }
  return { triangles, min }
}

const weapons = { hero: 'blade', ranger: 'bow', healer: 'wand', mage: 'staff', dragon: null }
for (const [kind, weapon] of Object.entries(weapons))
  test('蒙皮关节、姿势与独立实例 ' + kind, async () => {
    const glb = await load(kind)
    const look: ActorLook = { id: kind, kind, weapon, lead: true, quality: 'near' }
    const near = dressActor(glb.scene, look)
    const field = dressActor(glb.scene, { ...look, quality: 'field' })
    const hi = inspect(near),
      lo = inspect(field)
    assert.ok(lo.triangles < hi.triangles * 0.7)
    assert.ok(lo.triangles < 55000)
    assert.ok(Math.abs(hi.min) < 0.07 && Math.abs(lo.min) < 0.07)
    for (const name of [
      'Head',
      'Jaw',
      'EyeL',
      'LidR',
      'BrowL',
      ...(kind === 'dragon'
        ? ['Bell', 'Knot', 'Clasp', 'ClaspTongue', 'BellRing', 'Toe0L', 'TailTip', 'Ray1R']
        : [
            'ElbowR',
            'AnkleL',
            'GripR',
            'GripL',
            'Finger0R',
            'Tip4R',
            'WeaponL',
            'WeaponTip',
            ...(kind === 'ranger' ? ['String', 'Reel'] : [])
          ])
    ]) {
      const joint = near.getObjectByName(name)
      assert.ok(joint, name)
      assert.notEqual(joint, field.getObjectByName(name))
      assert.notEqual(joint, glb.scene.getObjectByName(name))
    }
    const mixer = new T.AnimationMixer(near)
    const clip = glb.animations.find((clip) => clip.name === 'Attack')!
    mixer.clipAction(clip).play()
    const joint = near.getObjectByName(kind === 'dragon' ? 'Toe1R' : 'GripR')!
    const at = (phase: number) => {
      mixer.setTime(clip.duration * phase)
      return joint.getWorldPosition(new T.Vector3())
    }
    assert.ok(at(0.05).distanceTo(at(0.45)) > 0.05)
  })

test('龙族与独立晨钟的造型和束缚分开', async () => {
  const glb = await load('dragon')
  const sizes = []
  for (const id of ['baby', 'mother', 'bell']) {
    const model = dressActor(glb.scene, { id, kind: 'dragon', quality: 'near' })
    assert.equal(!!model.getObjectByName('Bell'), id !== 'mother')
    assert.equal(!!model.getObjectByName('Jaw'), id !== 'bell')
    assert.equal(!!model.getObjectByName('KnotEnd'), id === 'baby')
    const { triangles, min } = inspect(model)
    if (id === 'bell') assert.ok(Math.abs(min - 1.405) < 0.02)
    sizes.push(triangles)
  }
  assert.equal(new Set(sizes).size, 3)
  const after = dressActor(glb.scene, { id: 'baby', kind: 'dragon', quality: 'field', keepsake: 'full' })
  assert.ok(after.getObjectByName('Token'))
})

test('餐桌特写与全景共享幼龙的骨架、材质和铜片动作', async () => {
  const glb = await load('dragon')
  const model = dressActor(glb.scene, {
    id: 'baby',
    kind: 'dragon',
    quality: 'near',
    wide: true,
    keepsake: 'full'
  })
  const near = model.getObjectByName('Body') as T.SkinnedMesh
  const wide = model.getObjectByName('WideBody') as T.SkinnedMesh
  assert.equal(wide.skeleton, near.skeleton)
  assert.equal(wide.material, near.material)
  assert.equal(wide.visible, false)
  assert.ok(wide.geometry.index!.count < near.geometry.index!.count * 0.5)
  const token = near.skeleton.bones.findIndex((b) => b.name === 'Token')
  assert.ok(token >= 0 && wide.geometry.getAttribute('skinIndex').array.includes(token))
})

test('披肩、主角身份、空掌与装备不影响共用骨架', async () => {
  const glb = await load('hero')
  const look: ActorLook = {
    id: 'hero',
    kind: 'hero',
    lead: true,
    quality: 'field',
    weapon: 'blade',
    keepsake: 'full'
  }
  const base = dressActor(glb.scene, look)
  const colors = (hero: T.Group) =>
    (hero.getObjectByName('Body') as T.SkinnedMesh).geometry.getAttribute('color').array
  for (const armor of ['mail', 'cape', 'capitalCuff', 'saltCoat', 'groveCape', 'harborRing']) {
    const gear = dressActor(glb.scene, { ...look, armor })
    assert.notDeepEqual(colors(gear), colors(base))
  }
  const empty = dressActor(glb.scene, { ...look, emptyHand: true })
  assert.ok(!empty.getObjectByName('WeaponL')!.visible)
  assert.ok(!empty.getObjectByName('WeaponR')!.visible)
  assert.ok(base.getObjectByName('WeaponR')!.visible)
  assert.notDeepEqual(colors(base), colors(dressActor(glb.scene, { ...look, lead: false })))
  assert.notDeepEqual(colors(base), colors(dressActor(glb.scene, { ...look, keepsake: 'empty' })))
  assert.throws(() => dressActor(glb.scene, { ...look, kind: '?' }))
})
