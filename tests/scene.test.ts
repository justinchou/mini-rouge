import assert from 'node:assert/strict'
import { test, after } from 'node:test'
import { BufferGeometry, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { advance } from '../server/engine'
import { createWorld, type World } from '../src/world'
import { environment } from '../src/audio/ambience'
import { waterline } from '../src/world/land'
import { pathTo, distance } from '../src/path'
import { initialState } from '../server/journey'
import type { GameState, Pos } from '../shared/game'
import { points } from '../shared/lands/ridge'

Object.assign(globalThis, {
  document: {
    createElement: () => ({
      getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} })
    })
  }
})
after(() => {
  Reflect.deleteProperty(globalThis, 'document')
})

function walk(w: World, from: Pos, id: string) {
  const p = w.points.find((p) => p.id === id)!
  assert.ok(p, id)
  const route = pathTo(from, p, w.canWalk, 1.72)
  assert.ok(distance(route.at(-1) || from, p) <= 1.72, id + ' 不可达')
  let prev = from
  for (const step of route) {
    assert.ok(w.canWalk((step.x + prev.x) / 2, (step.z + prev.z) / 2), id + ' 抄近路穿过障碍')
    prev = step
  }
  return prev
}

function ridgeState() {
  const s = initialState()
  s.map = 'ridge'
  s.flags.dawn = true
  return s
}

test('北岭三段通路按木梯和护车开放，留存两岸入口，禁止绕过断桥', () => {
  let s = ridgeState()
  const w = createWorld('ridge', 'explore', undefined, s)
  try {
    assert.deepEqual(
      w.points,
      points.filter((p) => p.map === 'ridge')
    )
    const change = (...changes: string[]) => {
      const before = s
      s = structuredClone(s)
      for (const flag of changes) s.flags[flag] = true
      w.syncState!(s, before)
      for (let i = 0; i < 100; i++) w.update(0.02, i * 0.02)
    }
    let p = w.spawn
    for (const id of [
      'ridgeCourier',
      'ridgePass',
      'ridgePine',
      'ridgePass',
      'ridgeSign',
      'ridgeShovel',
      'ridgeLadder'
    ])
      p = walk(w, p, id)
    assert.equal(pathTo(p, w.entries.ridgeFire, w.canWalk, 0.3).length, 0)
    change('ridgeLadder')
    for (const id of [
      'ridgeSlopeChest',
      'ridgeHome',
      'ridgeLadder',
      'ridgeBirds',
      'ridgeLoft',
      'ridgeDesk',
      'ridgePhoto',
      'ridgeDrum',
      'ridgeFire',
      'ridgeBell',
      'ridgeCable',
      'ridgeVise',
      'ridgeRack',
      'ridgeGearChest',
      'ridgeRivets',
      'ridgeEscort'
    ])
      p = walk(w, p, id)
    change('ridgeBridge', 'ridgeRivets', 'ridgeBell', 'ridgeTest2', 'ridgeTest3')
    assert.equal(w.scene.getObjectByName('RaisedDeck')!.rotation.x, 0)
    assert.ok(w.scene.getObjectByName('Record3')!.visible)
    assert.equal(pathTo(p, w.entries.ridgeNorth, w.canWalk, 0.3).length, 0)
    change('ridgeEscort')
    for (const entry of Object.values(w.entries))
      assert.ok(w.canWalk(entry.x, entry.z), JSON.stringify(entry))
    for (const q of w.points.filter((q) => q.z < 0)) p = walk(w, p, q.id)
    for (const q of w.points) walk(w, w.entries.ridgeFork, q.id)
    assert.ok(w.canWalk(0, -2))
    assert.equal(w.surface!({ x: 0, z: -2 }), 'wood')
    assert.ok(!w.canWalk(-8, -2))
    const reload = createWorld('ridge', 'explore', undefined, s)
    assert.equal(reload.scene.getObjectByName('RaisedDeck')!.rotation.x, 0)
    assert.ok(reload.canWalk(0, -2))
    reload.dispose()
  } finally {
    w.dispose()
  }
})

test('投递第一封信需要实际护车，牵引、车损与恢复进度跟随战场', () => {
  const at = (progress: number, misses: number) =>
    ({
      ...ridgeState(),
      battle: { id: 'ridgeEscort', field: { id: 'ridgeEscort', progress, misses } }
    }) as GameState
  const s = at(1, 0)
  const w = createWorld('ridge', 'battle', undefined, s)
  const car = w.scene.getObjectByName('MailCoach')!,
    wheel = w.scene.getObjectByName('Spokes')!
  try {
    const initial = car.position.x,
      angle = wheel.rotation.z
    w.syncState!(at(2, 1), s)
    w.update(0.1, 0.1)
    assert.equal(car.position.x, initial)
    for (let i = 1; i < 70; i++) w.update(0.02, i * 0.02)
    assert.ok(car.position.x > initial)
    assert.ok(wheel.rotation.z < angle)
    assert.ok(w.scene.getObjectByName('CarriageDamage')!.visible)
    w.syncState!(s)
    assert.equal(car.position.x, initial)
    assert.equal(w.scene.getObjectByName('CarriageDamage')!.visible, false)
  } finally {
    w.dispose()
  }
})

test('吊桥在首个答复动作脱环落地，过桥之后可辨两处出口，重连不会再落一次', () => {
  const s = initialState()
  s.map = 'forest'
  const w = createWorld('forest', 'explore', undefined, s)
  try {
    const deck = w.scene.getObjectByName('Drawbridge')!
    assert.ok(deck.rotation.x > 1)
    assert.ok(!w.canWalk(0, -2))
    const mid = { ...s, panel: { point: 'bridge', step: 1 } } as GameState
    w.syncState!(mid, s)
    w.setPointState('bridge', 'active')
    w.update(0.394, 0.394)
    assert.ok(deck.rotation.x > 0)
    w.update(1.3, 1.694)
    assert.equal(deck.rotation.x, 0)
    s.flags.bridge = true
    w.syncState!(s, mid)
    assert.ok(w.canWalk(0, -2))
    assert.ok(!w.canWalk(2, -2))
    walk(w, w.spawn, 'toChurch')
    walk(w, w.spawn, 'toMill')
    assert.ok(w.cameraShot!(s, { x: 0, z: -6 }))
    assert.equal(w.surface!({ x: 0, z: -2.9 }), 'wood')
    const loaded = createWorld('forest', 'explore', undefined, s)
    assert.equal(loaded.scene.getObjectByName('Drawbridge')!.rotation.x, 0)
    loaded.update(1.28, 1.28)
    assert.ok(!loaded.scene.getObjectByName('Dove')!.visible)
    loaded.dispose()
  } finally {
    w.dispose()
  }
})

test('林间引水渠、磨坊及战场的轮叶全程浸水，水声随闸门与水花变化', () => {
  for (const [map, mode] of [
    ['forest', 'explore'],
    ['mill', 'explore'],
    ['mill', 'battle']
  ] as const) {
    const s = initialState()
    s.map = map
    const w = createWorld(map, mode, undefined, s)
    try {
      const rotor = w.scene.getObjectByName('Waterwheel') as Mesh
      const spray = w.scene.getObjectByName('Spray')!
      const { x, y, z } = rotor.position
      w.scene.updateMatrixWorld()
      const down = new Vector3(0, -1, 0)
      const surfaces = w.scene.children.filter((obj) => obj instanceof Mesh)
      for (const dx of [-2.56, 0, 2.56])
        for (const dz of [-0.78, 0.78]) {
          const ray = new Raycaster(new Vector3(x + dx, 0.1, z + dz), down, 0, 0.4)
          const hits = ray.intersectObjects(surfaces, false)
          assert.ok(hits.some((hit) => Math.abs(hit.point.y - waterline) < 0.001))
          assert.ok(hits.every((hit) => hit.object.name !== 'Terrain'))
        }
      const vertices = rotor.geometry.getAttribute('position')
      for (let i = 0; i < 20; i++) {
        w.update(0.04, i * 0.04)
        const a = rotor.rotation.z
        let bottom = y
        for (let j = 0; j < vertices.count; j++)
          bottom = Math.min(bottom, y + vertices.getX(j) * Math.sin(a) + vertices.getY(j) * Math.cos(a))
        assert.ok(bottom < waterline - 0.3)
      }
      assert.ok(spray.visible && rotor.rotation.z < 0)
      if (mode === 'explore') {
        assert.equal(w.canWalk(x, z), false)
        const sources: Pos[] = []
        environment(s, { x, z }, (id, _, x, z) => {
          if (id === 'wheel') sources.push({ x, z })
        })
        assert.deepEqual(sources, [{ x, z }])
      }
      if (map === 'forest') {
        assert.equal(w.canWalk(-10.3, z), true)
        assert.equal(w.surface!({ x: -10.3, z }), 'wood')
        assert.equal(w.canWalk(-8, z), false)
        assert.equal(w.canWalk(-4, z), false)
      }
      const shut = { ...s, flags: { sluice: true }, puzzle: { sluice: 4 } }
      w.syncState!(shut, s)
      for (let i = 0; i < 50; i++) w.update(0.04, i * 0.04)
      assert.equal(spray.visible, false)
      assert.ok(Math.abs(Math.cos(rotor.rotation.z) + 1) < 0.001)
      w.syncState!({ ...shut, flags: { ...shut.flags, mage: true } }, shut)
      const angle = rotor.rotation.z
      w.update(0.1, 2.1)
      assert.ok(spray.visible && rotor.rotation.z < angle)
    } finally {
      w.dispose()
    }
  }
})

test('磨坊铜线、正逆推轮、盾和雷晶对应主角职业与存档', () => {
  let s = initialState('mage')
  s.map = 'mill'
  const w = createWorld('mill', 'explore', undefined, s)
  const obj = (name: string) => w.scene.getObjectByName(name)!
  try {
    assert.ok(obj('Brace').visible)
    assert.ok(!obj('Staff').visible)
    for (const [sluice, wheel] of [
      [3, 4],
      [1, 4],
      [4, 4],
      [4, 6],
      [4, 5],
      [4, 7],
      [4, 0]
    ]) {
      const before = s
      s = structuredClone(before)
      s.puzzle = { sluice, wheel }
      s.flags.sluice = sluice === 4
      w.syncState!(s, before)
      for (let i = 0; i < 100; i++) w.update(0.02, i * 0.02)
      assert.ok(Math.abs(obj('WaterGauge').position.y - 0.21 - sluice * 0.327) < 0.001)
      if (s.flags.sluice) assert.ok(Math.cos(obj('Waterwheel').rotation.z + (wheel * Math.PI) / 4) > 0.9999)
    }
    assert.ok(!obj('Thunder').visible)
    assert.ok(!obj('Brace').visible)
    const stopped = obj('Waterwheel').rotation.z
    w.syncState!({ ...s, flags: { ...s.flags, mage: true, wheel: true } }, s)
    w.update(0.1, 3.6)
    assert.ok(obj('Waterwheel').rotation.z < stopped)
    for (const p of w.points) walk(w, w.spawn, p.id)
  } finally {
    w.dispose()
  }
})

test('清晨保留八扇门与全部旧入口，门闩先于门板，闭合后门缝不再透光', () => {
  let count = 0
  for (const map of ['village', 'mill', 'tower', 'church'] as const) {
    const s = initialState()
    s.flags.dawn = true
    s.map = map
    const w = createWorld(map, 'explore', undefined, s)
    try {
      for (const [id, entry] of Object.entries(w.entries)) {
        assert.ok(w.canWalk(entry.x, entry.z), id)
        if (!id.endsWith('Door')) continue
        count++
        const door = w.scene.getObjectByName(id)!
        const closed = door.rotation.y
        w.openDoor!(id)
        w.update(0.074, 0.074)
        assert.ok(w.scene.getObjectByName(id + 'Latch')!.rotation.z > 0)
        assert.equal(door.rotation.y, closed)
        w.update(0.4, 0.474)
        assert.ok(door.rotation.y < closed - 1)
        assert.ok(w.scene.getObjectByName(id + 'Light')!.visible)
        w.closeDoor!(id)
        w.update(0.5, 0.974)
        assert.equal(door.rotation.y, closed)
        assert.ok(!w.scene.getObjectByName(id + 'Light')!.visible)
      }
      for (const p of w.points) walk(w, w.spawn, p.id)
    } finally {
      w.dispose()
    }
  }
  assert.equal(count, 8)
})

test('星灯依次点亮，银灯保留中性色，龙吟的两短三长可纠错和接续', () => {
  const s = initialState()
  s.map = 'tower'
  s.flags.watcher = true
  advance(s, { type: 'interact', id: 'altar' })
  const w = createWorld('tower', 'explore', undefined, s)
  const mesh = (name: string) => w.scene.getObjectByName(name) as Mesh<BufferGeometry, MeshBasicMaterial>
  const choose = (id: string) => {
    const before = structuredClone(s)
    const action = { type: 'choose', id } as const
    advance(s, action)
    w.syncState!(s, before, action)
    w.update(0.1, 0.1)
  }
  try {
    const lamps = ['GoldLamp', 'SilverLamp', 'BlueLamp'].map(mesh)
    const note = (i: number) => mesh('EchoNote' + i)
    assert.ok(!note(0).visible)
    for (const [step, id] of ['', '1', '2', '0'].entries()) {
      if (id) choose(id)
      assert.deepEqual(
        lamps.map((m) => m.material.color.r > 1),
        [step > 0, step > 1, step > 2]
      )
      const colors = lamps.map((m) => new Vector3().fromBufferAttribute(m.geometry.getAttribute('color'), 0))
      assert.ok(colors[0].x > colors[0].z * 3)
      assert.ok(colors[2].z > colors[2].x * 3)
      assert.ok(colors[1].x / colors[1].z > 0.82 && colors[1].x / colors[1].z < 1.1)
    }
    while (s.panel?.point === 'star') advance(s, { type: 'next' })
    advance(s, { type: 'interact', id: 'echo' })
    w.syncState!(s)
    choose('0')
    assert.ok(note(0).visible && note(0).material.color.r > 1)
    choose('1')
    assert.ok(note(0).material.color.r < 1)
    for (const id of ['0', '0', '1']) choose(id)
    assert.ok(mesh('EchoWave').visible)
    w.syncState!(structuredClone(s))
    w.update(0.05, 0.2)
    assert.ok(!mesh('EchoWave').visible)
    assert.ok(note(2).material.color.r > 1 && note(3).material.color.r < 1)
    choose('1')
    choose('1')
    assert.equal(s.panel?.point, 'stairs')
    assert.ok(note(4).material.color.r > 1)
    assert.ok(w.cameraShot!(s))
  } finally {
    w.dispose()
  }
})
