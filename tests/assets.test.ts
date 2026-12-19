import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { Box3, Vector3, SkinnedMesh, AnimationMixer } from 'three'
import { createEnemy, poseCreature } from '../src/world/creatures'

const actions = {
  hero: ['Slash', 'Cover'],
  ranger: ['Arrow', 'Shoot'],
  mage: ['Lightning', 'Spark'],
  healer: ['Prayer', 'Glow'],
  dragon: ['Ready', 'Charge', 'Relief']
}
for (const [actor, special] of Object.entries(actions)) {
  test('Three.js 可以加载和独立复制 Blender 角色 ' + actor, async () => {
    const bin = await readFile('public/models/' + actor + '.glb')
    const model = await new GLTFLoader().parseAsync(new Uint8Array(bin).buffer, '')
    const names = new Set(model.animations.map((a) => a.name))
    const human = actor === 'dragon' ? [] : ['Guard', 'Recoil', 'Rise', 'Item', 'Untie']
    for (const name of ['Idle', 'Walk', 'Attack', ...special, ...human])
      assert.ok(names.has(name), [...names].join(','))
    const body = clone(model.scene)
    const meshes: SkinnedMesh[] = []
    body.traverse((obj) => {
      if (obj instanceof SkinnedMesh) meshes.push(obj)
    })
    assert.ok(meshes.length)
    const original = model.scene.getObjectByName(meshes[0].name) as SkinnedMesh
    assert.notEqual(meshes[0].skeleton.bones[0], original.skeleton.bones[0])
    const box = new Box3().setFromObject(body)
    assert.ok(Math.abs(box.min.y) < 0.18, String(box.min.y))
    const height = box.getSize(new Vector3()).y
    assert.ok(height > 1.4 && height < 2.7, String(height))
    const mixer = new AnimationMixer(body)
    const poses = new Set<string>()
    for (const name of ['Attack', ...special, ...human]) {
      const clip = model.animations.find((clip) => clip.name === name)!
      const action = mixer.clipAction(clip).play()
      const sample = (t: number) => {
        mixer.setTime(clip.duration * t)
        return meshes[0].skeleton.bones
          .flatMap((b) => b.quaternion.toArray().map((x) => x.toFixed(3)))
          .join('/')
      }
      const rest = sample(0)
      const pose = sample(0.33) + '|' + sample(0.56)
      assert.notEqual(pose, rest + '|' + rest, name + ' 只有静帧')
      assert.ok(!poses.has(pose), name + ' 与其他技能共用关键姿势')
      poses.add(pose)
      action.stop()
    }
    if (actor !== 'dragon') {
      assert.ok(body.getObjectByName('GripL'))
      assert.ok(body.getObjectByName('GripR'))
    }
    if (actor === 'ranger') assert.ok(body.getObjectByName('String'))
    if (actor === 'dragon') {
      for (const name of ['Bell', 'Knot', 'Clasp'])
        assert.ok(
          meshes.some((m) => m.name.startsWith(name)),
          name
        )
    }
  })
}

test('普通敌人独立部件能做出蓄力、重击、受击并回到待机姿势', () => {
  for (const kind of ['boar', 'wolf', 'rat', 'armor', 'guard', 'sentinel', 'ghost', 'watcher']) {
    const model = createEnemy(kind)
    const pose = (motion: string, phase: number) => {
      poseCreature(model, kind, motion, phase, 0.5)
      model.updateMatrixWorld(true)
      return model.children.flatMap((n) => n.matrixWorld.elements.map((v) => v.toFixed(2))).join('/')
    }
    assert.ok(model.children.length >= 4)
    const idle = pose('Idle', 0)
    const states = [idle, pose('Ready', 0), pose('Charge', 0.56), pose('Recoil', 0.24)]
    assert.equal(new Set(states).size, 4, kind)
    assert.equal(pose('Idle', 0), idle, kind)
  }
})
