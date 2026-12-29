import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import * as T from 'three'
import { tileScenery } from '../src/scenery'

test('街面与树冠分区共享原顶点，跨格面不消失，卸载只释放一份材质', () => {
  const scene = new T.Scene()
  const source = new T.BufferGeometry()
  source.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [-10, 1, -3, -9, 0, -3, 2, 3, 0, 10, 1, 8, 11, 0, 8, 12, 4, 9, -10, 5, -3, -9, 3, -3, -9, 4, -4],
      3
    )
  )
  const faces = Array.from({ length: 180000 }, (_, i) => i % 9)
  source.setIndex(faces)
  const land = new T.Mesh(source, new T.MeshLambertMaterial())
  scene.add(land)
  const restore = tileScenery(scene)
  assert.ok(restore)
  const count = [0, 0, 0]
  let clean = 0
  land.traverse((node) => {
    assert.ok(node instanceof T.Mesh)
    assert.equal(node.geometry.attributes.position, source.attributes.position)
    assert.equal(node.material, land.material)
    const geo = node.geometry
    geo.addEventListener('dispose', () => clean++)
    const i = geo.index!.getX(0) / 3
    count[i] += geo.index!.count / 3
    assert.deepEqual(
      [...geo.index!.array],
      faces.filter((n) => Math.floor(n / 3) === i)
    )
    for (let v = i * 3; v < i * 3 + 3; v++) {
      const point = new T.Vector3().fromBufferAttribute(geo.attributes.position, v)
      assert.ok(geo.boundingBox!.containsPoint(point))
      assert.ok(geo.boundingSphere!.distanceToPoint(point) < 1e-6)
    }
  })
  assert.deepEqual(count, [20000, 20000, 20000])
  restore()
  assert.equal(clean, 3)
  assert.equal(land.geometry, source)
  assert.equal(land.children.length, 0)
  let disposed = 0
  land.material.addEventListener('dispose', () => disposed++)
  land.material.dispose()
  source.dispose()
  assert.equal(disposed, 1)
})
