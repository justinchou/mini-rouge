import { POINTS, type GameState, type Panel } from '../../shared/game'
import { CORE_NAMES, ENDING_NAMES, REGIONS, type Region } from '../../shared/journey'
import { support } from '../../shared/combat'
import { ridgeReply, routes } from '../../shared/lands/ridge'
import { fights, guests, guides, helped, leaders, posts } from '../../shared/lands/summit'
import { begin } from '../battle'
import { check } from '../errors'
import { finishEnding, show, travel } from '../journey'
import { rest } from '../party'

type Options = Record<string, string>
type Step = [text: string, options: Options, answer: string, miss?: string]

function ask(s: GameState, id: string, text: string, options: Options, step = 0) {
  show(s, id, POINTS[id].name, text, {
    kind: 'puzzle',
    canClose: true,
    step,
    choices: Object.entries(options).map(([id, label]) => ({ id, label }))
  })
}

function note(s: GameState, id: string, text: string) {
  show(s, 'summitAside', POINTS[id].name, text)
}

function done(s: GameState, id: string, text: string, key = id) {
  s.flags[key] = true
  note(s, id, text)
}

// 一个地标内的连续操作逐步落档。离开后从上次对准的位置继续。
function steps(s: GameState, id: string, c: string, list: Step[], result: string, key = id) {
  let i = s.puzzle[key] || 0
  let feedback = ''
  if (c) {
    const [, , answer, miss] = list[i]
    if (c === answer) {
      s.puzzle[key] = ++i
      if (i === list.length) return done(s, id, result, key)
    } else if (miss) feedback = miss + '\n'
  }
  ask(s, id, feedback + list[i][0], list[i][1], i)
}

function roster(s: GameState, id: string, c: string) {
  const j = s.journey!,
    p = s.puzzle
  const hidden = j.finale === 'chorus'
  const ready = guests(s)
  check(ready.length >= 2, '名单上还缺一组接班人')
  const names = { harbor: '雾港', grove: '林海', salt: '白盐原' }
  const tools = {
    shore: '岸镜',
    ship: '船镜',
    post: '哨钟',
    cart: '车钟',
    station: '驿站帐杆',
    roam: '移动风墙'
  }
  const label = (r: Region) => leaders[r] + ' · ' + tools[j.choices[r]!]
  const pages = REGIONS.map((r) => names[r] + '　' + (ready.includes(r) ? label(r) : '——')).join('\n')
  const order = hidden ? j.relays : ready
  const n = (r: Region) => REGIONS.indexOf(r) + 1
  if ((!c && !p.summitFirst) || c === 'restore') {
    p.summitFirst = n(order[0])
    p.summitSecond = n(order[1])
  }
  if (c === 'edit') {
    p.summitFirst = 0
    p.summitSecond = 0
    return ask(s, id, '谁在前面留下第一个记号？', Object.fromEntries(ready.map((r) => [r, label(r)])))
  }
  const selected = ready.find((r) => r === c)
  if (selected) {
    if (!p.summitSecond && p.summitFirst) p.summitSecond = n(selected)
    else {
      p.summitFirst = n(selected)
      p.summitSecond = 0
    }
  }
  if (!p.summitSecond)
    return ask(
      s,
      id,
      leaders[REGIONS[p.summitFirst - 1]] + '走在前头。请谁接手？',
      Object.fromEntries(ready.filter((r) => n(r) !== p.summitFirst).map((r) => [r, label(r)]))
    )
  const [a, b, rear] = guides(s)
  const line = leaders[a] + ' → ' + leaders[b] + (rear ? '。' + leaders[rear] + '留后照管伤员。' : '。')
  if (c === 'set')
    return done(s, id, '你在名字旁边按了一枚指印。\n' + line + '\n' + leaders[a] + '已经走进雨里。')
  const opts: Options = { set: '按这份名单出发' }
  if (!hidden) Object.assign(opts, { edit: '重排两支队伍', restore: '按到站先后排' })
  ask(s, id, pages + '\n' + (hidden ? '按两棒送出顺序接应。' : '') + line, opts)
}

const handoffs = {
  harbor: { grove: ['光斑滑过空铃架', '把镜光落在铃架上'], salt: ['铜针背面缺一线亮光', '把镜光穿过针孔'] },
  grove: {
    harbor: ['转弯的船看不清浅滩', '把树灯转给船看'],
    salt: ['帐杆够不到悬着的索头', '把索头系在帐杆上']
  },
  salt: {
    harbor: ['铜针在背面闪，船在水上打转', '让铜针反光照船'],
    grove: ['低铃垂在帐绳旁边', '把绷紧的帐绳接上低铃']
  }
} as const

function aid(s: GameState, id: string, c: string) {
  const [first, second] = support(s)
  const a = first.id,
    b = second.id
  const [problem] = (handoffs[a] as Partial<Record<Region, readonly string[]>>)[b]!
  const f = s.flags,
    choice = s.journey!.choices
  if (f.summitDisconnected) {
    if (c === 'reset') {
      delete f.summitDisconnected
      return note(
        s,
        id,
        first.name + '托起' + first.mark + '，朝你点点头。接头正对着' + second.name + '手里的记号。'
      )
    }
    return ask(s, id, problem + '。两处记号断开了。', { reset: '扶正' + first.mark + '的接头' })
  }
  if (id === 'summitJoint') {
    if (c === b) return done(s, id, first.name + '放手。' + second.name + '接稳了，沿着记号回到队伍前头。')
    if (c) {
      f.summitDisconnected = true
      return note(s, id, problem + '。回到' + first.name + '刚才站的地方校正。')
    }
    return ask(
      s,
      id,
      first.name + '把' + first.mark + '留在岔口。' + second.name + '赶来了。' + problem + '。',
      Object.fromEntries(Object.entries(handoffs[a]).map(([r, v]) => [r, v[1]]))
    )
  }
  const run = (list: Step[], text: string) => steps(s, id, c, list, text)
  switch (id) {
    case 'summitLan':
      return choice.harbor === 'shore'
        ? run(
            [
              [
                '阿澜把掌心贴住塔窗。「西礁的灯又亮了。看，那儿连一朵浪花都没有。」',
                { west: '遮片对准西礁', east: '转到东槽' },
                'east',
                '一束假光在水底原样弹了回来。'
              ]
            ],
            '东槽的浪尖一朵一朵亮起来。去水边，替她把光留住。'
          )
        : run(
            [
              [
                '阿澜站在救援船后舱。「我得把船头空出来转弯。」',
                { bow: '把绳头系上船首', stern: '递给她船尾的引缆' },
                'stern',
                '船头被拴住了，阿澜只得往回摇。'
              ]
            ],
            '船尾在你手里一沉。跟着镜光，去看看弯道后面。'
          )
    case 'summitBeam':
      return choice.harbor === 'shore'
        ? run(
            [
              [
                '岸镜只照到白石脚下，水里还有一道摇晃的倒影。',
                { water: '朝水里的亮点放浮标', peg: '在光束边沿插路钉' },
                'peg',
                '浮标随水漂出去，快到西礁了。'
              ]
            ],
            '小船挨着路钉排起队。最后一艘的桨短了半截，旁边两家一人递了半支。'
          )
        : run(
            [
              [
                '光跟着船身轻摆。石后那汪积水里，一双靴尖在挪动。',
                { open: '照向开阔水面', pool: '牵缆把光引到水洼' },
                'pool',
                '石壁挡住了船灯。'
              ],
              ['一个渡工还在那儿等。他一抬头，雨水顺着帽舌往下淌。', { throw: '抛绳，拉他上船' }, 'throw']
            ],
            '渡工把帽子拧得像根绳。「我数了三遍，原来少的是我。」'
          )
    case 'summitQing':
      return choice.grove === 'post'
        ? run(
            [
              [
                '青禾举起两盏灯。山脚的行人只能看见树冠下沿。',
                { high: '点高灯', low: '点低灯' },
                'low',
                '上面的光全给叶子挡住了。'
              ],
              ['树下的人挥起手臂。', { high: '打开树冠高灯' }, 'high']
            ],
            '高处有铃声，绳子却还松着。青禾叫你去看绳头。'
          )
        : run(
            [
              [
                '弯道上，绳牌挂在车夫看不见的枝顶。',
                { lower: '把绳牌放低', wave: '在树顶摇牌' },
                'lower',
                '车夫一直低头看着路。'
              ]
            ],
            '车灯照见了牌上的药篓。有人拖着一家老小站了起来。'
          )
    case 'summitBell':
      return choice.grove === 'post'
        ? run(
            [
              [
                '旧线上的空铃自己响了。高处的人还在爬梯子。',
                { go: '放行', wait: '等高处的人扯铃' },
                'wait',
                '队伍走到一半停住。上面没人接灯。'
              ],
              [
                '一只手攥紧了软索，低灯闪了一下。',
                { cut: '剪掉旧空铃线，放行', soft: '剪掉软索' },
                'cut',
                '青禾的手正压在这根索上。'
              ]
            ],
            '最后一拨夜行人进了哨所。空铃终于安静，他们可以等到下一班。'
          )
        : run(
            [
              [
                '车门还有一截在树后。最后一张长凳扣在门背。',
                { bench: '放下长凳', wait: '等车钟过门' },
                'wait',
                '树根还挡着门。'
              ],
              ['铃摆从门楣下掠过。', { bench: '翻下最后一张长凳' }, 'bench']
            ],
            '一家人挪到一起，药篓坐在最中间。青禾掂了掂车辕，点头上车。'
          )
    case 'summitShuo':
      return choice.salt === 'station'
        ? run(
            [
              [
                '朔托起两根梁。「水灌满的壶可重了，得找一面没风的墙。」',
                { wind: '撑起迎风梁', lee: '请他扶住背风梁' },
                'lee',
                '风一推，壶口撞到了横木。'
              ]
            ],
            '朔撑住了。背风面露出两根挂杆，担架队就在坡下。'
          )
        : run(
            [
              [
                '旗尖朝南。驮兽打着响鼻，风墙朝哪边才挡得住风？',
                { south: '牵向南面', north: '牵向北面' },
                'north',
                '风从身后掀起整片帐布。'
              ]
            ],
            '驮兽迎风站稳，朔撑开布。队尾传来两下水壶碰在一起的声响。'
          )
    case 'summitTent':
      return choice.salt === 'station'
        ? run(
            [
              [
                '伤员躺着伸手。棚顶高杆离床有一人高。',
                { low: '把壶挂在低杆', high: '把壶挂在高杆' },
                'low',
                '手离壶还有半臂远。'
              ],
              ['朔用脚勾开门帘。', { carry: '搀担架队进棚' }, 'carry']
            ],
            '换完药，伤员挪到固定床位。空下的一副担架又抬出了棚。'
          )
        : run(
            [
              [
                '风墙的影子盖住头车，后面的盐坡仍看不清。',
                { back: '推到队尾', front: '推到头车前' },
                'back',
                '末车的铃声还埋在风里。'
              ],
              [
                '盐坡后伸出两只手，一只抓着水壶，一只还紧紧牵着同伴。',
                { take: '把两名送水人接上末车' },
                'take'
              ]
            ],
            '朔数到最后，伸出两根手指，又在门帘上补了两个水壶。'
          )
  }
}

function watch(s: GameState, id: string, c: string) {
  const p = s.puzzle,
    f = s.flags
  const team = support(s)
  const names = team.map(({ name, id }) => name + '领' + helped(s, id))
  const run = (list: Step[], text: string) => steps(s, id, c, list, text)
  switch (id) {
    case 'summitBook':
      return run(
        [
          [
            '铜门里侧只有一只手印。闻砚又把手伸了进去。「要等到有人来换的。」',
            { hold: '托住他的手肘' },
            'hold'
          ],
          [
            '「来了。」闻砚望向你身后。\n「再往前看一点。」\n' + names.join('。') + '。',
            { read: '翻过交班簿' },
            'read'
          ]
        ],
        '背面是很小的字。「手离印前，下一只手先放上来。」\n门外面，一共有四个位置。'
      )
    case 'summitDrill': {
      const used = String(p.summitDrill || '')
        .split('')
        .map((n) => s.party[Number(n) - 1])
      if (c === 'again') {
        p.summitDrill = 0
        used.length = 0
      }
      const chosen = s.party.findIndex((a) => a.id === c)
      if (chosen >= 0) {
        p.summitDrill = (p.summitDrill || 0) * 10 + chosen + 1
        used.push(s.party[chosen])
      }
      const order = used.map((a) => a.name).join(' → ')
      if (c === 'try')
        return done(s, id, '四枚手印依次亮起来。\n' + order + '。实战可以临时换人，连着两班得是不同的手。')
      const last = used.at(-1)
      const preview =
        f.capitalGesture && used.length > 1
          ? '\n两指向下。' + last!.name + '手心贴实，' + used.at(-2)!.name + '才松开。'
          : ''
      const candidates = Object.fromEntries(
        s.party.filter((a) => !used.includes(a)).map((a) => [a.id, a.name + ' · ' + a.job])
      )
      return ask(
        s,
        id,
        (order || '闻砚往旁边让了半步。谁先上来试？') + preview,
        last
          ? {
              ...(used.length < 4 ? candidates : { try: f.capitalGesture ? '比两指换手' : '喊口令试站' }),
              again: '重新排练'
            }
          : candidates
      )
    }
    case 'summitHull': {
      const marks = {
        seat: '坐人船有一对担架扣，载人后吃水仍浅，船篷低过桥腹。',
        beam: '梁船装满后，红水痕已低过浅滩的沙线。',
        empty: '空艇吃水最浅，船板上连个扣也没有。'
      }
      if (Object.hasOwn(marks, c)) f['summitHull' + c] = true
      const seen = Object.entries(marks).filter(([k]) => f['summitHull' + k])
      if (c === 'sendSeat')
        return done(s, id, '坐人船靠过来。渡工递来两只担架环。「门口那两批，我都记下了。」')
      const fail =
        c === 'sendEmpty'
          ? '渡工指向光溜溜的船板。「往哪儿抬？」\n'
          : c === 'sendBeam'
            ? '梁船的底刮着沙滩，推不动。\n'
            : ''
      const opt: Options = {}
      if (seen.length === 3)
        Object.assign(opt, { sendEmpty: '让空艇先行', sendSeat: '调坐人船', sendBeam: '请梁船过滩' })
      else
        for (const [k, label] of Object.entries({ seat: '看坐人船', beam: '看梁船', empty: '看空艇' }))
          if (!f['summitHull' + k]) opt[k] = label
      return ask(s, id, fail + '两批人都要过浅滩，还得带担架。\n' + seen.map(([, v]) => v).join('\n'), opt)
    }
    case 'summitRings':
      return run(
        [
          ['渡工把担架平放在船腰，先递过近侧的扣。', { near: '扣左环' }, 'near'],
          ['担架还在摇。', { far: '扣右环' }, 'far'],
          [
            names[0] + '。船头太窄，担架要搁在船身最稳的地方。',
            { bow: '挤到船头', middle: '领到船腰' },
            'middle',
            '船头刚有两个人就往下一栽。'
          ],
          [names[1] + '。还有一舱顶上画着第二道杠。', { back: '安排在尾舱候船' }, 'back']
        ],
        '渡工指了指交班簿。「每满两班解一次缆。错过了，下一班补。」'
      )
    case 'summitHigh':
      return run(
        [['上岗只看得见山顶。山腰有一截路被石壁挡住。', { take: '取下传给下岗的方牌' }, 'take']],
        '牌上画着火把，背面有一小块反光的铜。'
      )
    case 'summitLow':
      return run(
        [['下岗的人高举着火把。上岗还在挥旗，这里连旗尖也看不见。', { mark: '在石壁边标出盲区' }, 'mark']],
        '旗影藏在山腰的转角后。下岗答应等光过来才换旗。'
      )
    case 'summitTurn':
      return run(
        [
          [
            s.party.find((a) => a.id === 'hero')!.name + '把盾翻了个面。转角有一线光。',
            { flat: '把盾扣在地上', tilt: '斜举盾面，把光折向下岗' },
            'tilt',
            '光柱断在石壁下。'
          ]
        ],
        '火把闪了一下。回到下岗，看上面的人把旗变成什么样。'
      )
    case 'summitFlag':
      return run(
        [
          [
            '原来是一面红三角。盾面又闪了一次，这回旗尾分作两股。',
            { one: '记三角旗', two: '收双尾旗' },
            'two',
            '三角旗是刚才那面。'
          ],
          ['下岗的人从反光里认出了你。', { give: '交出上岗的方牌' }, 'give']
        ],
        '上岗先报平安，下一班下岗再答。每一来一回送走一批，隔一班也能补。'
      )
    case 'summitRelease': {
      if (!p.summitLeader) {
        const chosen = team.find((t) => t.id === c)
        if (!chosen)
          return ask(
            s,
            id,
            '外侧的手还压着门闩。谁带头接第一班？',
            Object.fromEntries(team.map((t) => [t.id, '请' + t.name + '来']))
          )
        p.summitLeader = REGIONS.indexOf(chosen.id) + 1
        c = ''
      }
      const name = leaders[REGIONS[p.summitLeader - 1]]
      if (c === 'early') {
        f.summitEarly = true
        p.summitRelease = 0
      }
      if (f.summitEarly) {
        if (c !== 'read') return ask(s, id, '闻砚托住你的手背。「还差一点。」', { read: '重读交班簿' })
        delete f.summitEarly
        c = ''
      }
      return run(
        [
          [
            '手离印前，下一只手先放上来。新来的那个人站在门里。',
            { name: '请接班人先报名字', early: '松开外侧印' },
            'name'
          ],
          [
            '「我叫' + name + '。今晚第一班，我来。」',
            { early: '松开外侧印', press: '看着那只手盖住内侧印' },
            'press'
          ],
          ['铜门内外，两只手印同时亮着。', { release: '松开外侧印' }, 'release']
        ],
        '闻砚把钳子放在窗台上。这回他从门外走下了台阶。'
      )
    }
  }
}

function road(s: GameState, id: string, c: string) {
  const f = s.flags,
    p = s.puzzle
  const [a, b] = support(s)
  const run = (list: Step[], text: string) => steps(s, id, c, list, text)
  switch (id) {
    case 'summitStone':
      return run(
        [
          [
            '大船送来三根梁。船上的小孩问「走这条路，也要记得河对面人的名字吗？」',
            { cover: '用布盖住「通行须报家门」' },
            'cover'
          ]
        ],
        '「我们试试。」风鼓起那块布，字一个也看不见了。'
      )
    case 'summitPost':
      return run(
        [
          ['空信封上，收件人写着你自己的名字。', { write: '写上「从这里往前走」' }, 'write'],
          ['空白的寄信地址，只画了一条河。', { post: '投进试路信箱' }, 'post']
        ],
        '信顺着木槽滑到了对岸。渡工递来三支画着白线的量杆。'
      )
    case 'summitMud':
      return run(
        [['西岸平坦，脚下却在冒小气泡。', { probe: '插第一支量杆' }, 'probe']],
        '只按一下，量杆陷下去两道刻度。短桩会淹进软泥里。'
      )
    case 'summitSpan':
      return run(
        [['河心两座桥墩刻着白线。', { probe: '把量杆横在两墩之间' }, 'probe']],
        '量杆只够到深水正中。木梁得同时搭进两条白线才稳。'
      )
    case 'summitRise':
      return run(
        [['东岸台阶上横着两道水印。', { probe: '立杆看水位' }, 'probe']],
        '片刻工夫，水线上下一整格。把板钉死，船一浮起来就能掀翻它。'
      )
    case 'summitCargo':
      return run(
        [
          [
            '西岸。软泥吞了整整两道刻度。',
            { short: '拿短桩', pile: '抽出长桩' },
            'pile',
            '短桩连桩头都露不出来。'
          ],
          [
            '两座桥墩之间隔着一道深水，白线留在两岸。',
            { beam: '扛起长梁', join: '把两块短板对接' },
            'beam',
            '接头落在深水里，没有支点。'
          ],
          [
            '东岸的水线上下动一格。',
            { fixed: '取整块固定板', plank: '卸下带铰链的渡板' },
            'plank',
            '固定板会被上涨的水顶翻。'
          ]
        ],
        '长桩、长梁、铰板，一样一件装船。船尾的小孩把边角料搬到了沙盘。'
      )
    case 'summitModel': {
      const i = p.summitModel || 0
      if (c === 'rise') return done(s, id, '水涨了一格，铰板跟着船头抬起。试走的小人站稳了。')
      if (c === 'ebb') {
        p.summitModel = 2
        c = ''
      }
      const order = ['pile', 'beam', 'plank']
      let wrong = ''
      if (c === 'fixed') f.summitFixed = true
      else if (c === 'lift') {
        delete f.summitFixed
        wrong = '潮水掀翻了固定板。收回这一块，桩和梁还稳着。'
      } else if (c === order[i]) p.summitModel = i + 1
      else if (c) wrong = !i ? '西端陷进软泥里，先稳住它。' : '两墩之间还空着，渡板够不到对岸。'
      if (f.summitFixed) return ask(s, id, '东岸钉死了。试试涨水。', { lift: '推高水位' })
      if (p.summitModel === 3)
        return ask(s, id, '铰链还活动着。试试涨水。', { rise: '推高水位', ebb: '拿回铰板再试' })
      const opt: Options = { pile: '压桩', beam: '落梁', plank: '下渡板' }
      if (p.summitModel) delete opt.pile
      if (p.summitModel === 2) {
        delete opt.beam
        opt.fixed = '把渡板钉死'
      }
      return ask(
        s,
        id,
        wrong +
          '\n' +
          ['西岸软滩、两墩深水、东岸潮线。', '西岸长桩已稳。', '长梁搭进了两条白线。'][p.summitModel || 0],
        opt
      )
    }
    case 'summitSigns': {
      if (c === 'rest') f.summitRest = true
      if (c === 'dock') f.summitDock = true
      if (c === 'walk' && f.summitRest && f.summitDock)
        return done(
          s,
          id,
          '第一次来的人沿着两个记号走出了岔道。闻砚把那块旧牌翻过来，背面是一整块能画图的白木。'
        )
      const opt: Options = { walk: '请生人独自试走' }
      if (!f.summitRest) opt.rest = '歇脚处摆' + a.mark
      if (!f.summitDock) opt.dock = '接船处摆' + b.mark
      return ask(
        s,
        id,
        (c === 'walk' ? '来客在' + (!f.summitRest ? '歇脚处原地转圈。' : '接船处停下来找船。') + '\n' : '') +
          '歇脚处 · ' +
          (f.summitRest ? a.mark : '空') +
          '\n接船处 · ' +
          (f.summitDock ? b.mark : '空'),
        opt
      )
    }
    case 'summitPass':
      return run(
        [
          [
            '同伴都留在东岸。你一个人走回西岸，桌上还有个长方形的凹槽。',
            { leave: '把界碑通行牌留在桌上' },
            'leave'
          ],
          ['远处来了个挑担的生面孔。', { aside: '退到路旁' }, 'aside']
        ],
        '他头一次到王城，仔细端详起桥头那块新牌。'
      )
    case 'summitPedlar':
      return run(
        [
          [
            '货郎从西岸来，路牌画着卧梁、动板和渡口。',
            { east: '把图朝向渡口', west: '把图转向来处' },
            'west',
            '货郎只看到一块白木，刚上桥又折回了西岸。你下桥重摆。'
          ]
        ],
        '他先试了试卧梁，接着连跳两下，挑着担子走过动板。走到渡口才停。'
      )
    case 'summitReceipt':
      return run(
        [['货郎从担子里抽出一只湿信封。「你寄给你自己的？」', { take: '接过试路信' }, 'take']],
        '「我得知道它能不能走到。」\n「能。邮费也是真的。」'
      )
  }
}

const dates = ['下月初五', '下月十五', '下月廿五']
function tide(s: GameState, id: string, c: string) {
  const p = s.puzzle,
    f = s.flags
  const [a, b] = support(s)
  const forms = { harbor: '窗灯', grove: '高铃', salt: '紧结' }
  const full = { harbor: '整面亮', grove: '拉上索', salt: '绷紧绳' }
  const changes = { harbor: '覆半窗', grove: '拉低索', salt: '松绳结' }
  const run = (list: Step[], text: string) => steps(s, id, c, list, text)
  switch (id) {
    case 'summitUp':
      return run(
        [['木板从一浮到六，船底压着上游的浅滩。', { read: '在船底画线' }, 'read']],
        '首尾两格船底碰沙。上游能浮起船的是第 2、3、4、5 格。'
      )
    case 'summitDown':
      return run(
        [
          [
            '孩子站在下游门楣下写牌。「真要每次都这么等，我得知道下回是哪一天。」',
            { read: '对齐门楣刻痕' },
            'read'
          ]
        ],
        '前两格水线越过门楣。第 3、4、5、6 格才看得见门洞。'
      )
    case 'summitTides': {
      const intro = '上游够深　２３４５\n下游露门　　３４５６\n'
      if (c === 'open3')
        return done(s, id, '第 3 格开门过首队，第 4 格带末队，第 5 格关门。第 6 格船底又要搁浅。')
      const valid = ['t3', 't4', 't5']
      if (valid.includes(c)) f['summitTide' + c] = true
      const safe = valid.filter((k) => f['summitTide' + k])
      if (safe.length === 3)
        return ask(
          s,
          id,
          intro +
            (c.startsWith('open') ? '剩下的格子装不下两队和关闸。\n' : '') +
            '开闸同格带首队。再带一队，另留一格关门。',
          { open3: '第三格开', open4: '第四格开', open5: '第五格开' }
        )
      const opt: Options = {}
      for (let i = 1; i <= 6; i++) if (!safe.includes('t' + i)) opt['t' + i] = '试放第' + i + '格'
      return ask(
        s,
        id,
        intro +
          (c === 't1' || c === 't6'
            ? '船底搁浅了。'
            : c === 't2'
              ? '水淹门楣，船篷撞了个大洞。'
              : '把小船放进每一格能通行的水道。') +
          '\n已通过　' +
          (safe.map((k) => k[1]).join('、') || '—'),
        opt
      )
    }
    case 'summitAsk':
      return run(
        [
          [
            a.name + '演了一遍' + forms[a.id] + '，一次' + full[a.id] + '，再一次' + a.signal + '。',
            { ask: '请再做一次，记下变化' },
            'ask'
          ],
          [
            a.name + '用' + a.mark + '打了第二个记号。轮到你回给对面。',
            changes,
            a.id,
            '这个动作碰不到' + a.mark + '。'
          ]
        ],
        '问句定了。第一下用' + a.signal + '，第二下请' + b.name + full[b.id] + '。接着去另一扇窗。'
      )
    case 'summitReply':
      return run(
        [
          [
            b.name + '说「刚才还没等我动，它就回了。咱们换一下。」',
            { one: '改头一下', two: '请改第二下' },
            'two',
            '头一下是' + a.name + '的记号，得留给人认。'
          ],
          [
            '第二个记号从' + full[b.id] + '变了。' + b.name + '做了一次' + b.signal + '。照样回给窗里。',
            changes,
            b.id,
            '对面动的是' + forms[b.id] + '。'
          ]
        ],
        a.signal + '、' + b.signal + '。两个人的手都离开了窗口，过了一格才收到纸条。'
      )
    case 'summitChart': {
      if (c === 'early') f.summitStuck = true
      if (f.summitStuck) {
        if (c !== 'split')
          return ask(s, id, '同格的两片潮板粘在了一起，纸面没有手指按下的凹坑。', { split: '拉开两块板重看' })
        delete f.summitStuck
        c = ''
      }
      return run(
        [
          [
            '问　' + a.signal + '、' + full[b.id] + '\n另一端只改第二下。等亲手压过一格的纸。',
            {
              early: '同格 · ' + b.signal,
              same: '迟一格 · ' + full[b.id],
              late: '迟一格 · ' + b.signal,
              none: '空白回条'
            },
            'late',
            '没有那个新动作。孩子还在等。'
          ],
          ['回条上多了一个松子坑。', { draw: '画下三开带首、四带末、五关闸' }, 'draw']
        ],
        '孩子在最后一格添了枚歪歪的门闩。「关好。下一回还要用。」'
      )
    }
    case 'summitDates':
      return run(
        [
          ['往后的三次潮窗都能过两队。\n' + dates.join('、') + '。', { send: '把三块潮牌都寄过去' }, 'send'],
          ['孩子送回一块。', { flip: '翻看潮牌背面' }, 'flip']
        ],
        '十五那块画着朵花。「这天得替闻砚搬花盆，另两天我都在。」'
      )
    case 'summitCalendar': {
      if (c === 'five' || c === 'last') p.summitDate = c === 'five' ? 1 : 3
      if (!p.summitDate)
        return ask(s, id, '十五画了花。你想在哪一天再见到他们？', { five: dates[0], last: dates[2] })
      const date = dates[p.summitDate - 1]
      if (c === 'stamp')
        return done(s, id, date + '。你盖了一半，孩子在另一边把圆印合上。空着的日子里，让闸门好好睡上一觉。')
      return ask(s, id, '孩子也翻到了' + date + '，把纸推过来一半。', { stamp: '在' + date + '盖章' })
    }
  }
}

const records = { harbor: '开　空　半窗　开', grove: '高　低　空　低', salt: '紧　松　紧　空' }
const objects = { harbor: '围巾的半窗剪影', grove: '握紧的低铃软环', salt: '敲过东南杆的铜针' }
function chorus(s: GameState, id: string, c: string) {
  const [a, b] = s.journey!.relays
  const p = s.puzzle
  const gap = REGIONS.indexOf(a) + 2
  const reply = leaders[b] + '的' + objects[b] + '，落在第 ' + gap + ' 格'
  const run = (list: Step[], text: string) => steps(s, id, c, list, text, 'chorus' + id.slice(6))
  switch (id) {
    case 'summitRecords': {
      const evidence = { watch: '交班簿的西北缺口', road: '水门九号邮戳', tide: '隔声簧片' }[
        s.journey!.story!
      ]
      const listening = c === 'replay' && !p.chorusRecords
      if (c === 'replay') {
        p.chorusRecords = 0
        c = ''
      }
      const head = leaders[a] + '　' + records[a]
      const gapOpts: Options = {
        gap1: '第一格',
        gap2: '第二格',
        gap3: '第三格',
        gap4: '第四格',
        replay: '重新播放'
      }
      return run(
        [
          [
            listening
              ? '一深一浅，两口气。让鼓多转两格，末梢又多了一道上挑的细线。'
              : evidence + '旁边，多了两道从远处赶来的信号。',
            { play: '播放' + leaders[a] + '的第一棒', replay: '再听旧鼓的两口呼吸' },
            'play'
          ],
          [head + '\n按住第一棒留下的空位。', gapOpts, 'gap' + gap, '指腹下已经有了刻纹。'],
          [
            head + '\n第 ' + gap + ' 格空着。把' + leaders[b] + '亲手送回来的东西挂到它下面。',
            { ...objects, replay: '从头重放' },
            b,
            '这件东西没有第二棒的手印。'
          ]
        ],
        reply + '。这一次，两个地方的人都没有抢在对方前面。'
      )
    }
    case 'summitMirrors':
      return run(
        [
          [
            '渡船的机芯带来两面信号镜。把第一棒投向露台。',
            { first: '立起' + leaders[a] + '的镜面' },
            'first'
          ],
          [
            '第一束光停在铜鼓边缘。第二面镜还照着水。',
            { second: '把' + leaders[b] + '的镜面转向第一束光' },
            'second'
          ],
          [
            '两束光都越过鼓心一格。绞盘没装机芯，得自己摇。',
            { more: '顺转一格', back: '倒转一格' },
            'back',
            '光斑跑到鼓架外面了。'
          ]
        ],
        '两道光一前一后，落在同一口铜鼓上。鼓底还有一只保险栓。'
      )
    case 'summitHeads': {
      if (c === 'axis') s.flags.chorusAxis = true
      if (s.flags.chorusAxis) {
        if (c !== 'unplug')
          return ask(s, id, '试纸同格印满。旧下轴的齿模正贴在纸上。', { unplug: '抽掉旧轴的试片' })
        delete s.flags.chorusAxis
        c = ''
      }
      return run(
        [
          [
            '机芯带动两路读头。上层先动。',
            { lower: '把第一路接下层', upper: leaders[a] + '的第一路接上层' },
            'upper',
            '第一路被第二路的纸盖住了。'
          ],
          [
            '第二路要比第一路晚。旧下轴旁还留着一块同刻试片。',
            { axis: '接旧下轴', lower: leaders[b] + '的第二路接下层' },
            'lower'
          ],
          ['第 ' + gap + ' 格里，弹簧正要跳回。', { pin: '插销留住空位' }, 'pin']
        ],
        '下层纸迟了一格，恰好露出第二棒留下的印。'
      )
    }
    case 'summitSafety':
      return run(
        [
          [
            '总机仍连着界碑。下面那根旧轴已经分离。',
            { down: '拉下代答保险，锁住旧下轴', up: '推上发信闸' },
            'down',
            '发信闸一合，两地的光全暗了。'
          ]
        ],
        '总机停住了，三块边碑各自响了一声。去看看它们早就刻好的话。'
      )
    case 'summitWest':
    case 'summitNorth':
    case 'summitEast': {
      const [sample, fault] = {
        summitWest: ['你还没有发问，它就先响了。', 'early'],
        summitNorth: ['第一棒结束，第二棒还没接上，它又响了一遍' + records[a] + '。', 'repeat'],
        summitEast: ['第 ' + gap + ' 格没有停顿，旧齿模把它敲得满满当当。', 'fill']
      }[id]
      const opts = { repeat: '重复', fill: '填满', early: '抢先' }
      return run(
        [
          ['碑背的旧带还在走。', { rub: '取样，把两地真信压在边上' }, 'rub'],
          [
            leaders[a] + '　' + records[a] + '\n' + reply + '。\n' + sample,
            opts,
            fault,
            '真信里没有这道痕。再比一次。'
          ]
        ],
        sample + '这段预刻的声音仍要从碑上切掉。'
      )
    }
    case 'summitAnswer':
      if (!s.flags.chorusSent) {
        if (!c)
          return ask(
            s,
            id,
            '铜片从爪间晃回胸前。越过幼龙左翼上的折痕，对面山岗空着。旧鼓里有一小段漏掉的气音。',
            { send: '把两地接上的第 ' + gap + ' 拍送回去' }
          )
        s.flags.chorusSent = true
        c = ''
      }
      if (c === 'wait') {
        s.flags.chorusAnswered = true
        return note(
          s,
          id,
          '幼龙一只耳朵立起来。第二道山脊外，一片壳慢慢打开。回声里，多了一口换气。\n山口的庞然大物收鳍、侧身，跟着同类的声音游远了。山脚一户一户亮起灯来。'
        )
      }
      return ask(
        s,
        id,
        (c === 'fake' ? '手才碰到槽口，试音里就冒出熟悉的「平安」。幼龙用鼻尖拱开你的手。\n' : '') +
          reply +
          '。最后一拍，山那边还静着。',
        { fake: '替它补上', wait: '等它回答' }
      )
  }
}

const hints = {
  shore: ['阿澜的岸镜对准家门。西边的亮点没有影子。', '顺照在门槛上的镜光走'],
  ship: ['船身掉过头来。弯道后的水洼映出阿澜挥动的手。', '沿弯道追上船光'],
  post: ['哨所的低铃沉下去。树叶背面有根绷紧的吊绳。', '抓住低铃的吊绳'],
  cart: ['车钟绕过树门，泥里留了两道新辙。', '沿邮车轮印下坡'],
  station: ['固定棚的东帘掀开，朔举起灯。低杆的影子贴在门边。', '循东帘下的杆影进棚'],
  roam: ['移动风墙在前面转向，朔把最后一根帐杆高高竖起。', '绕到帐杆的背风面']
} as const
const lastRoad = {
  watch: '跟上刚刚休班的闻砚',
  road: '踩着货郎挑担留下的新辙',
  tide: '举起盖好章的日历，请对岸放行',
  chorus: '让衔着光绕回来的幼龙低飞领路'
}

function home(s: GameState, id: string, c: string) {
  const j = s.journey!,
    end = j.finale!,
    p = s.puzzle,
    f = s.flags
  const run = (list: Step[], text: string) => steps(s, id, c, list, text)
  switch (id) {
    case 'summitSign': {
      const options = { cloth: '系一缕布条', snow: '压一道车印', chalk: '用粉笔画两道眉毛' }
      if (!c) return ask(s, id, '山脊上只剩一块没写地名的木牌。往山脚一看，家门就在那儿。', options)
      p.summitMark = Object.keys(options).indexOf(c) + 1
      return done(
        s,
        id,
        '你在木牌旁' +
          options[c as keyof typeof options] +
          '。' +
          (p.summitMark === p.ridgeMark
            ? '\n' + s.party[1].name + '一眼就认出来了。「在北岭你也这么画的。」'
            : '')
      )
    }
    case 'summitLoop':
      if (!c) return ask(s, id, '路很短。再往前一步，应该就到村里了。', { cross: '迈过路口' })
      travel(s, 'summit', 'summitSign')
      return done(
        s,
        id,
        '鞋帮又蹭过同一块木牌。连' +
          ['', '布条上的结', '车印里的小石子', '那两条歪眉毛'][p.summitMark] +
          '都还在。\n手摸到提灯底座，三角形的槽早就空了。'
      )
    case 'summitLamp':
      return run(
        [
          ['第一次迷路的是幼龙。现在，轮到我们了。', { lift: '展开提灯，举过头顶' }, 'lift'],
          [
            '空槽里漏下一小块星光。远处没有口令。',
            { call: '先喊一声平安', wait: '等下一盏' },
            'wait',
            '山壁只把自己的声音还回来。'
          ]
        ],
        (end === 'chorus' ? '幼龙带着手印铜片，飞过了最后一段无人接应的路。' : '') +
          leaders[guides(s)[0]] +
          '看见了你手里的灯。'
      )
    case 'summitGuide1':
    case 'summitGuide2':
    case 'summitGuide3': {
      const r = guides(s)[Number(id.at(-1)) - 1]
      const key = j.choices[r]!
      const [description, label] = hints[key]
      const falseLead = { harbor: '追西边的假光', grove: '循山谷里的回音', salt: '往迎风的坡顶走' }
      const actions =
        r === 'grove' ? { [key]: label, lost: falseLead[r] } : { lost: falseLead[r], [key]: label }
      return run(
        [[description, actions, key, '脚边又是那块木牌。看清刚才的记号。']],
        leaders[r] + '等到最后一个人也走了过去，才向你挥挥手。'
      )
    }
    case 'summitDescent':
      if (!c) return ask(s, id, '拐弯的地方有一小块晨光。', { go: lastRoad[end] })
      f.summitVillage = true
      travel(s, 'summit', 'summitGate')
      return note(
        s,
        id,
        '晨曦村北门。阿谷正绕着村口那棵树转圈。\n「怎么才回来！你再晚一点，我就又得把它退回去了。」'
      )
    case 'summitGate':
      return run(
        [['阿谷把一封信往邮袋深处塞。「到你家门口才能给你。就差这几步了。」', { walk: '跟上阿谷' }, 'walk']],
        '屋顶探出一只熟悉的脑袋。幼龙颈下，三角铜片荡了一圈，太阳翻到了背面。'
      )
    case 'summitPalm':
      return run(
        [
          ['幼龙低下头来。铜片上，还是你五岁时的手印。', { palm: '伸手托住铜片' }, 'palm'],
          [
            '那只小手躺在你的掌心里，四周还空着一圈。母龙俯身，把一趾按在旁边未干的泥里。',
            { back: '松手，让铜片留在幼龙胸前' },
            'back'
          ]
        ],
        '泥地上多了一枚爪印。幼龙轻轻撞了撞你的空灯座。巷子那头，阿谷又在催。'
      )
    case 'summitDoor': {
      const reply = ridgeReply(s)
      const paw = f.ridgePaw ? '幼龙把爪子举到那枚果酱爪印旁边，比了比大小。' : ''
      return run(
        [
          ['阿谷站在门槛外，双手捧上了北岭收寄的那封信。', { take: '亲手接信' }, 'take'],
          ['封口还有半枚雪松，掌心摸得到那行旧印。' + paw, { turn: '翻过信封' }, 'turn'],
          [
            '「查无此村」。阿谷把新刻的邮戳递过来，在旧印上方留出一点位置。',
            { stamp: '盖下「送达」' },
            'stamp'
          ]
        ],
        '查无此村　→　送达\n' + (reply ? '「' + reply + '」\n' + lastLine(s) : '旧退信终于到了家。')
      )
    }
    case 'summitMeal':
      if (!c)
        return ask(s, id, '四只杯，一只洗衣盆。盆沿多了一把舀果酱的勺。\n幼龙抢先把鼻子伸进了盆里。', {
          breakfast: '坐下来，吃早饭'
        })
      return finishEnding(s, end, epilogue(s))
  }
}

function lastLine(s: GameState) {
  switch (s.puzzle.ridgeReply) {
    case 1:
      return '面包师开门，往你身后数了数。「嗯。四个。今天一个也没少。」'
    case 2:
      return '阿谷把空邮袋翻过来，抖出一张小纸片。「他们问，山这边的人明天在不在家？」'
    case 3:
      return '面包师指着屋外排队的两条龙。「我多烤了一张。烤盘我管铁匠借的。」'
    default:
      return ''
  }
}

function regionPage(s: GameState, r: Region) {
  const j = s.journey!,
    f = s.flags,
    c = j.choices
  if (!c[r] && !j.visited.includes(r)) return routes.find((route) => route.map === r)!.note
  switch (r) {
    case 'harbor': {
      const echo = '阿澜仍想不起妹妹首航时的嗓音。小葵敲了两下碗，姐姐接上第三下。'
      if (c.harbor)
        return (
          (c.harbor === 'ship'
            ? '麦姨把锅焊在船上。阿澜终于喝上了热汤。'
            : '汤铺等到最后一只小船也不关门。') + echo
        )
      if (f.harborMemory) return '镜子还在原架上。' + echo
      if (f.harborTow) return '小满已靠岸，镜子还在原架上。'
      if (f.harborCrab) return '缆盘空了出来，堤边的雾还很浓。'
      return '港口的路图翻开了，塔顶还没有回信。'
    }
    case 'grove': {
      const echo = '岑叔记不起青禾第一声「师父」，听得清今天这声「下班」。'
      if (c.grove)
        return (
          (c.grove === 'cart'
            ? '青禾开着邮车第一次独自倒进院子，只撞掉一只梨。'
            : '夜班人把空床让给小栎。岑叔回家睡了。') + echo
        )
      if (f.groveHome) return '引路钟还没移走。' + echo
      if (f.groveRescue) return '最后一只筐到了，老陶已经从运木架上下来。引路钟还在原处。'
      if (f.groveList) return '换班亭的名册还摊在桌上，纸边压着木屑。'
      return '换班亭的路标还钉在树上。'
    }
    case 'salt': {
      const echo =
        '老梁仍记不起第一场雪。' +
        (f.saltSnow ? '看过新雪，帽子里还留了一根松针。' : '他和小霁订了看雪的车票。')
      if (c.salt)
        return (c.salt === 'roam' ? '车走到哪儿，七块门牌就挂到哪儿。' : '井旁第七只杯，柄朝左。') + echo
      if (f.saltName) return '一家人围坐在一起，去留还没定。' + echo
      if (f.saltWind) return '第七顶帐篷的门帘已经掀开。'
      if (f.saltHerd) return '驮队安静下来，盐坡上还留着蹄印。'
      return '营口数得到六户人家。'
    }
  }
}

function epilogue(s: GameState) {
  const j = s.journey!,
    end = j.finale!,
    f = s.flags,
    core = j.core!,
    ferry = core === 'ferry'
  const page = {
    watch:
      '今天的休班人，闻砚。' +
      leaders[REGIONS[s.puzzle.summitLeader - 1]] +
      '接了第一班。旧路仍有人守着。' +
      (ferry ? '渡船每晚按水位换班。' : '传讯岗每班都收齐两端的签名。'),
    road: '货郎收了第一笔过路邮费。古道关了，大船还在运梁。闻砚教下一班修绞盘。地图上多了一条四季通行的水陆线，沿途没有界碑。',
    tide:
      '下次通行日留在两边的日历上，' +
      dates[s.puzzle.summitDate - 1] +
      '。传讯室送来两枚手印。两边的人亲自开门，闻砚只管校潮尺。',
    chorus:
      '最后一个空岗，今天有龙经过。' +
      (ferry ? '渡船送来的镜子' : '传讯室接上的双线') +
      '把两地的光送到鼓上。远古生物循声游回同类身边。界碑不再代答，铜鼓上被吞去的空白依然空着。'
  }[end]
  const people = {
    ranger: '把回信等到了才拆。' + (f.capitalPie ? '「这回咸得很真。」' : ''),
    mage: '把停杆画在每个人够得到的地方。',
    healer: '最后一个收灯，走在最前。',
    hero: '等孩子自己选坐盾还是走。'
  }
  const team = s.party.slice(1).map((a) => a.name + people[a.id])
  if (f.capitalPie && s.party[0].id === 'ranger') team.push('邮袋里那封沾油的回条还在。「这回咸得很真。」')
  if (f.capitalGesture) team.push('战士和游侠比出两指向下的换手信号，依然想不起那次为什么笑。')
  const reply = ridgeReply(s)
  return [
    ENDING_NAMES[end] + ' · 机芯留在' + CORE_NAMES[core] + '\n' + page,
    ...REGIONS.map((r) => ({ harbor: '雾港', grove: '林海', salt: '白盐原' })[r] + '\n' + regionPage(s, r)),
    team.join('\n') + '\n' + s.party[0].name + '的提灯底座仍空着一小块。',
    '闻砚还是记不起照月的嗓音。窗台上多了一张字条，请明天的人记得浇花。下头有一行小字，今天这份我浇过啦。' +
      (f.capitalFlower ? '南窗的花又长出一片叶子。' : '') +
      '\n北岭两位守铃人也没想起从前的笑话，仍在交换新笑话。',
    '晨曦村 · 送达\n' +
      (reply ? '「' + reply + '」\n' + lastLine(s) + '\n' : '') +
      '四只杯，一只洗衣盆。盆沿多了把装果酱的勺。'
  ]
}

function act(s: GameState, id: string, c: string) {
  const end = s.journey!.finale!
  if (id === 'summitFire') {
    if (!c) return ask(s, id, '雨棚里有一壶刚煮开的热水。', { rest: '全队歇一会儿' })
    rest(s)
    return note(s, id, '围着火喝了杯热水。全队的生命和魔力已恢复。')
  }
  if (id === 'summitRoll') return roster(s, id, c)
  if (id === 'summitJoint' || Object.values(posts).some((pair) => pair.includes(id))) return aid(s, id, c)
  const battle = fights[end]
  if (id === (end === 'chorus' ? 'summitDrum' : battle)) {
    if (c === 'start') return begin(s, battle)
    const [a, b] = support(s)
    const description = {
      watch:
        a.name +
        '与' +
        b.name +
        '守着名册。守印机的手被焊在一起了。轮换守印四班，撤走两批，最后的守印人再交班。',
      road: a.mark + '、' + b.mark + '都立好了。绞盘还在收船。每件料先运一轮，再做一轮。',
      tide: a.signal + '、' + b.signal + '。先问、后收，三开带首、四带末、五关闸。小心驱动杆抢先开门。',
      chorus:
        '远古生物的肋膜舒张，城里安静了一瞬。山口飞来一只幼龙，胸前的手印映在铜鼓上。先护住铜片，按样本切掉三条旧带，再送光。'
    }
    return ask(s, id, description[end], { start: '开始 · ' + POINTS[id].name })
  }
  if (s.flags.summitRelease || s.flags.summitReceipt || s.flags.summitCalendar || s.flags.chorusAnswered)
    return home(s, id, c)
  return { watch, road, tide, chorus }[end](s, id, c)
}

export function enter(s: GameState, id: string) {
  act(s, id, '')
}
export function advancePanel(s: GameState, p: Panel, choice: string) {
  if (p.point !== 'summitAside') act(s, p.point, choice)
}
