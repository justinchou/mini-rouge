import * as T from 'three'

// Garden 将整片静态地形烘在一张网格上。沿地面分区，让 Three.js 剔除镜头后的街巷。
// 每个三角形只属于一个区，跨区时仍用三个顶点的真实范围判定，不切割或重算接缝。
export function tileScenery(scene: T.Scene) {
  const land = scene.children.find(
    (node): node is T.Mesh =>
      node instanceof T.Mesh &&
      node.material instanceof T.MeshLambertMaterial &&
      !node.name &&
      !node.children.length &&
      node.geometry.index?.count >= 180000 &&
      !node.geometry.groups.length
  )
  if (!land) return
  const source = land.geometry
  const index = source.index!
  const pos = source.getAttribute('position')
  const point = new T.Vector3()
  // 将树冠、屋顶与街面分层，避免高处枝叶让整块地面在镜外仍被绘制。
  const cell = (value: number) => T.MathUtils.clamp(4 + Math.floor(value / 4), 0, 7)
  const grid = Array.from({ length: 128 }, () => ({ faces: [] as number[], box: new T.Box3() }))
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i)
    const level = pos.getY(a) > 3.5 ? 64 : 0
    const tile = grid[level + cell(pos.getX(a)) + 8 * cell(pos.getZ(a))]
    for (let j = i; j < i + 3; j++) {
      const n = index.getX(j)
      tile.faces.push(n)
      tile.box.expandByPoint(point.fromBufferAttribute(pos, n))
    }
  }
  const parts = grid
    .filter((tile) => tile.faces.length)
    .map(({ faces, box }) => {
      const geometry = new T.BufferGeometry()
      for (const [key, attr] of Object.entries(source.attributes)) geometry.setAttribute(key, attr)
      geometry.setIndex(faces)
      geometry.boundingBox = box
      geometry.boundingSphere = box.getBoundingSphere(new T.Sphere())
      return new T.Mesh(geometry, land.material)
    })
  // 保留原材质、投影纹理和顶点缓冲。整图卸载时原网格负责统一释放材质和纹理。
  land.geometry = parts[0].geometry
  for (const part of parts.slice(1)) land.add(part)
  return () => {
    for (const part of parts) {
      part.removeFromParent()
      part.geometry.dispose()
    }
    land.geometry = source
  }
}
