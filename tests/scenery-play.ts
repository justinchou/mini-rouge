import assert from 'node:assert/strict'
import { advance } from '../server/engine'
import type { Action, GameState, Pos } from '../shared/game'
import { STORY_MAP, type Story } from '../shared/journey'
import { distance, pathTo } from '../src/path'
import { createWorld } from '../src/world'
import { team, turn } from './grove-play'

// 从已经解锁的四人队伍开始。每次真实抵达后交互，保留服务端逐步返回给镜头的状态。
export function play(story: Story) {
  const s = team()
  const map = STORY_MAP[story]
  s.map = map
  s.legacy = { endings: [story], nodes: {}, keepsakes: [], epilogues: {} }
  Object.assign(s.journey!, { story, score: true })
  const w = createWorld(map, 'explore', undefined, s)
  let at = w.spawn,
    time = 0
  const seen = new Set<string>()
  const steps: { key: string; state: GameState; action?: Action }[] = []
  function tick(frames = 75) {
    for (let i = 0; i < frames; i++) w.update(0.03, (time += 0.03))
  }
  function record(key: string, action?: Action) {
    const old = steps.at(-1)?.state
    if (action) advance(s, action)
    if (s.map !== map) return
    w.syncState!(s, old, action)
    if (key === 'West-again') {
      tick(22)
      assert.ok(mesh('outpostWest波0').visible && !mesh('outpostWest波1').visible)
      tick(16)
      assert.ok(mesh('outpostWest波0').visible && mesh('outpostWest波1').visible)
    }
    if (key === 'Bridge-lay' && s.flags.postroadBridge) {
      assert.ok(!mesh('落桩水花').visible)
      tick(18)
      assert.ok(mesh('落桩水花').visible)
      w.syncState!(s)
      assert.ok(!mesh('落桩水花').visible, '重连不能再次溅水')
    }
    if (key === 'Lever-play2') {
      tick(4)
      assert.ok(
        !mesh('seabedLeverA响').visible && mesh('seabedLeverB响').visible && mesh('seabedLeverC响').visible
      )
      tick(40)
      assert.ok(mesh('seabedLeverB响').visible && !mesh('seabedLeverC响').visible)
    }
    tick()
    if (s.panel && s.panel.kind !== 'victory') {
      const view = w.cameraShot!(s, at)
      assert.ok(view && view.fov > 0 && view.position.distanceTo(view.target) > 0, key + ' 缺近景')
    }
    steps.push({ key, state: structuredClone(s), action })
  }
  function walk(p: Pos) {
    return pathTo(at, p, w.canWalk, 1.72)
  }
  function visit(...actions: string[]) {
    for (const line of actions) {
      const [name, ...keys] = line.split(' '),
        id = map + name
      const p = w.points.find((q) => q.id === id)!
      assert.ok(p, id)
      const route = walk(p)
      for (const point of route) {
        assert.ok(w.canWalk(point.x, point.z), id + ' 步点')
        assert.ok(w.canWalk((at.x + point.x) / 2, (at.z + point.z) / 2), id + ' 中点')
        at = point
      }
      assert.ok(distance(at, p) <= 1.72, id + ' 不可达 ' + JSON.stringify(at))
      seen.add(id)
      record(name, { type: 'interact', id, position: at })
      for (const k of keys)
        record(name + '-' + k, k === 'close' ? { type: 'close' } : { type: 'choose', id: k })
      if (s.panel && !s.panel.choices.length) record(name + '-next', { type: 'next' })
      assert.ok(!s.panel, line)
    }
  }
  const mesh = (id: string) => {
    const m = w.scene.getObjectByName(id)
    assert.ok(m, id)
    return m
  }
  try {
    assert.ok(w.canWalk(at.x, at.z))
    assert.deepEqual(w.arrivals.church, at)
    record('spawn')
    switch (story) {
      case 'watch': {
        visit(
          'Board sweep',
          'Yu ask',
          'Seat large small',
          'Stove rest',
          'Box take',
          'Bowl',
          'Low try long short',
          'Mid try double',
          'Chip take',
          'Bowl fit trace glue',
          'Stove rest',
          'High try long',
          'Tongue look clip',
          'Axle brick',
          'Lamp start'
        )
        for (const id of ['Low', 'Mid', 'High']) assert.ok(mesh(map + id + '旗').visible)
        assert.ok(mesh('两份面').visible)
        assert.ok(!mesh('木片').visible)
        assert.ok(s.battle)
        const fight = createWorld(map, 'battle', undefined, s)
        try {
          const lamp = fight.scene.getObjectByName('护送雪灯')!
          for (const [i, moves] of [
            ['block', 'flag/short'],
            ['guard', 'guard', 'flag/double', 'shovel'],
            ['flag/long'],
            ['guard', 'guard', 'block', 'badge']
          ].entries()) {
            const old = structuredClone(s)
            turn(s, ...moves)
            record('round' + (i + 1))
            if (!s.battle) break
            fight.syncState!(s, old)
            for (let j = 0; j < 25; j++) fight.update(0.03, (time += 0.03))
            assert.ok(Math.abs(lamp.position.x - (-3.6 + 2.44 * (i + 1))) < 0.001)
          }
        } finally {
          fight.dispose()
        }
        assert.equal(s.panel?.kind, 'victory')
        record('win', { type: 'next' })
        visit(
          'Window open',
          'West insert cover turn turn again insert cover turn turn close',
          'North insert cover turn turn close',
          'East insert cover turn turn close',
          'Window stack sign'
        )
        assert.ok(mesh('outpostWest波0').visible && mesh('outpostWest波1').visible)
        assert.ok(!mesh('outpostEast波0').visible && !mesh('outpostNorth波0').visible)
        assert.ok(mesh('接班手印').visible && mesh('另一只手').visible)
        visit('Yu nw two', 'Seat', 'Board')
        assert.ok(mesh('晾手套').visible)
        assert.equal(w.surface!({ x: -5, z: 3 }), 'metal')
        assert.equal(w.surface!({ x: 5, z: 2 }), 'wood')
        break
      }
      case 'road':
        assert.equal(walk({ x: -4, z: 8 }).length, 0)
        visit(
          'Box listen bag move left right',
          'Qing down carry',
          'Sign flip take',
          'Seat down pour up pour',
          'Bridge board3 lay hold stone board4 lay board6 lay'
        )
        assert.equal(w.surface!({ x: -1, z: 8 }), 'wood')
        assert.ok(w.canWalk(-1, 8) && !w.canWalk(-1, 6))
        assert.ok(mesh('漂木6').visible && !mesh('漂木4').visible && !mesh('漂木3').visible)
        visit(
          'Rope tie',
          'Gate rules old',
          'Duck flip hinge track paper',
          'Yard hinge flip track paper',
          'Wood take',
          'Rail draw high low',
          'Arch flip hinge track dig patch paper side up stamp',
          'Map print turn'
        )
        assert.equal(walk({ x: 0, z: -10 }).length, 0)
        visit(
          'Bench push',
          'Register paper',
          'Send paper',
          'Proxy paper',
          'Inside paper',
          'Hatch open',
          'Inside partner send',
          'Hatch wait catch',
          'Hold put shut rub draw'
        )
        assert.ok(mesh('待领信').visible && !mesh('实信').visible && mesh('新邮戳').visible)
        assert.ok(w.canWalk(0, -7.56))
        break
      case 'tide':
        visit(
          'Lobby walk',
          'Man ask',
          'Cards 2 1 4 3',
          'Fifth shoe lift',
          'Man ring',
          'Gauge rub',
          'Pump pull',
          'East',
          'Well',
          'Sea look',
          'Gate look',
          'Valve look',
          'Model side drain gate drain gate flush close'
        )
        assert.equal(mesh('西井').scale.y, 2)
        assert.ok(mesh('东槽').visible)
        visit('Pump start', 'Sea drain', 'Gate gate', 'Sea drain', 'Gate gate')
        assert.ok(!mesh('西井').visible && mesh('东槽').visible)
        visit('Sea drain')
        assert.ok(s.flags.seabedDry && !mesh('管尾').visible)
        visit(
          'Pump two',
          'Gate gate',
          'Valve flush',
          'Well',
          'Dish fill shade',
          'Shells large5 small3',
          'Lever tap turn turn more off play0 play2 close',
          'Tracks stack a b c keep b keep',
          'Reed wait press press',
          'Fifth wait',
          'Drum cards crank drum crank record'
        )
        assert.ok(!mesh('东槽').visible && !mesh('西井').visible && mesh('管尾').visible)
        assert.ok(Math.abs(mesh('seabedStep销').rotation.z) < 0.0001)
        assert.ok(!mesh('隔声簧片').visible && mesh('记录螺纹').visible)
        assert.ok(mesh('干毛巾4').visible && !mesh('平安章').visible)
        break
    }
    assert.ok(s.journey?.evidence)
    const reload = createWorld(map, 'explore', undefined, structuredClone(s))
    try {
      assert.ok(reload.canWalk(at.x, at.z))
      for (const p of w.points) {
        const r = pathTo(reload.spawn, p, reload.canWalk, 1.72)
        assert.ok(distance(r.at(-1) ?? reload.spawn, p) <= 1.72, '重载后不可达 ' + p.id)
      }
    } finally {
      reload.dispose()
    }
    visit('Back church')
    assert.equal(s.map, 'church')
    assert.equal(seen.size, w.points.length)
    console.log(story, seen.size, '处交互，', steps.length, '次状态核对')
    return steps
  } finally {
    w.dispose()
  }
}
