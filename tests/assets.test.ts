import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { Box3, Vector3, SkinnedMesh } from 'three'

for (const actor of ['hero', 'mage', 'ranger', 'healer', 'dragon']) {
  test('Three.js 可以加载和独立复制 Blender 角色 ' + actor, async () => {
    const bin = await readFile('public/models/' + actor + '.glb')
    const model = await new GLTFLoader().parseAsync(new Uint8Array(bin).buffer, '')
    const names = new Set(model.animations.map((a) => a.name))
    for (const name of ['Idle', 'Walk', 'Attack']) assert.ok(names.has(name), [...names].join(','))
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
    if (actor === 'dragon') {
      for (const name of ['Bell', 'Knot', 'Clasp'])
        assert.ok(
          meshes.some((m) => m.name.startsWith(name)),
          name
        )
    }
  })
}
