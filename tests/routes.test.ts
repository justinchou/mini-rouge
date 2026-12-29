import assert from 'node:assert/strict'
import test from 'node:test'
import { advance } from '../server/engine'
import { availableEndings, canVisitCapital, REGIONS, type Core, type Story } from '../shared/journey'
import {
  Route,
  chapterOne,
  ridge,
  district,
  capital,
  conclude,
  investigate,
  relay,
  orders,
  roles,
  churchSave
} from './route-play'

const cores: Core[] = ['ferry', 'relay']
for (const role of roles)
  test(role + ' 新号从首章到早餐，六组来路各走四种机芯与结局组合', () => {
    const r = new Route()
    chapterOne(r, role)
    ridge(r, role === 'hero' || role === 'mage', role === 'ranger' ? 1 : role === 'hero' ? 3 : 2)
    assert.deepEqual(r.state.journey!.nodes, ['church', 'ridge', 'fork'])
    for (const [a, b] of orders) {
      const q = r.fork()
      district(q, a, role === 'hero' || role === 'healer')
      assert.ok(!canVisitCapital(q.state))
      assert.throws(() => advance(q.state, { type: 'travel', map: 'capital' }))
      district(q, b, role === 'mage' || role === 'healer')
      assert.ok(canVisitCapital(q.state))
      for (const core of cores) {
        const c = q.fork()
        capital(c, core)
        assert.deepEqual(c.state.journey!.nodes, ['church', 'ridge', 'fork', 'capital', 'finale'])
        const plans: Story[] = ['watch', core === 'ferry' ? 'road' : 'tide']
        assert.deepEqual(availableEndings(c.state), plans)
        for (const end of plans) {
          const v = c.fork()
          conclude(v, end)
          assert.deepEqual(v.state.legacy!.endings, [end])
          assert.deepEqual(v.state.journey!.regions, [a, b])
          assert.equal(v.state.plays, 1)
          assert.equal(v.state.party[0].id, role)
        }
      }
    }
  })

for (const story of ['watch', 'road', 'tide'] as const)
  test(story + ' 首通后换职，实地调查、双机芯各六种接力到万家应答', () => {
    const first = new Route()
    chapterOne(first, 'ranger')
    ridge(first, true)
    for (const region of REGIONS) district(first, region, story === 'watch')
    capital(first, story === 'tide' ? 'relay' : 'ferry')
    conclude(first, story)
    const pages = first.state.legacy!.epilogues[story]
    first.act({ type: 'replay', node: 'capital', story, role: 'mage', name: '小月' })
    assert.equal(first.state.party[0].id, 'mage')
    assert.ok(!first.state.journey!.core)
    for (const core of cores) {
      const q = first.fork()
      capital(q, core)
      investigate(q)
      for (const [a, b] of orders) {
        const v = q.fork()
        relay(v, a)
        assert.ok(!availableEndings(v.state).includes('chorus'))
        relay(v, b)
        assert.deepEqual(v.state.journey!.relays, [a, b])
        conclude(v, 'chorus')
        assert.deepEqual(v.state.legacy!.endings, [story, 'chorus'])
        assert.deepEqual(v.state.legacy!.epilogues[story], pages)
        assert.equal(v.state.plays, 2)
      }
    }
  })

test('真实旧版教堂优先存档续过早餐、北岭和两地，重玩当时的双人节点换主角', () => {
  const r = new Route(churchSave())
  chapterOne(r)
  assert.deepEqual(
    r.state.party.map((a) => a.id),
    ['hero', 'ranger', 'healer', 'mage']
  )
  ridge(r, true)
  district(r, 'salt')
  district(r, 'grove')
  capital(r, 'relay')
  conclude(r, 'tide')
  for (const role of roles) {
    const v = r.fork()
    v.act({ type: 'replay', node: 'church', role, name: '夏雨', story: 'tide' })
    assert.equal(v.state.party.length, 2)
    assert.equal(v.state.party[0].id, role)
    chapterOne(v, role)
    assert.equal(v.state.party[0].id, role)
  }
})
