import type { GameState, Panel } from '../../shared/game'
import { claimEncounter } from '../../shared/balance'
import { canRelay } from '../../shared/journey'
import {
  evidence,
  homes,
  inspected,
  passage,
  plates,
  ready,
  roaming,
  sites,
  visible
} from '../../shared/lands/salt'
import { roleName } from '../../shared/roles'
import { begin } from '../battle'
import { ApiError, check } from '../errors'
import { completeRegion, completeRelay, show, travel } from '../journey'
import { add, consume, rest, reward } from '../party'

type Options = Record<string, string>

function ask(s: GameState, id: string, title: string, text: string, options: Options) {
  show(s, id, title, text, {
    kind: 'puzzle',
    canClose: true,
    choices: Object.entries(options).map(([id, label]) => ({ id, label }))
  })
}

function note(s: GameState, title: string, text: string) {
  show(s, 'saltAside', title, text)
}

function camp(s: GameState, id: string, a: string) {
  const f = s.flags,
    j = s.journey!,
    lead = s.party[0]
  switch (id) {
    case 'saltStation': {
      if (a === 'ridge') return travel(s, 'ridge', 'ridgeFork')
      if (a === 'capital' && passage(s)) return travel(s, 'capital')
      const options: Options = { ridge: '搭邮车回三路坡' }
      if (passage(s)) options.capital = '随驮队去地下王城'
      return ask(
        s,
        id,
        '南口车站',
        roaming(s)
          ? '封井牌背面多了一行小字。「往东数第二辆车，来喝茶。」'
          : j.choices.salt
            ? '井旁的灯从日落亮到下一班邮车进站。候车室里有七家人织的毯子。'
            : '一脚踩下去，像碾碎了薄瓷。盐地上挤着密密麻麻的车印，到了第七块空地前，忽然绕了个弯。',
        options
      )
    }
    case 'saltStove':
      if (a === 'rest') {
        rest(s)
        return note(
          s,
          '滚热的汤',
          f.saltName
            ? '一只小木杯叮叮当当地来添了三回。全队生命和魔力已恢复。'
            : '老梁把自己的那份拨给你，另一碗还热在锅边。全队生命和魔力已恢复。'
        )
      }
      return ask(
        s,
        id,
        roaming(s) ? '车边的火盆' : '炉火正旺',
        roaming(s)
          ? '石灶收了。朔把火盆挂在车辕上，沿路谁饿了就自己伸勺。'
          : f.saltCount
            ? '炉架排了六块牌。第七只钩上有个小小的凹口，恰好容得下杯耳。'
            : '一旁是水槽，一旁是车道。炉架上垂下两列长绳，各牵着三家的小钩。谁挂好牌，就隔着火堆拉它一下。',
        { rest: '围火喝汤，恢复全队' }
      )
    case 'saltShuo':
      if (!f.saltSpoon) {
        if ((j.core || f.capitalProjection) && !f.saltCall) {
          if (a !== 'call')
            return ask(
              s,
              id,
              '铜筒里的人',
              '朔拧上铜筒的盖子。「听说你们在山里拆过一只大的。帮我叫老梁一声，看看这回谁答？」',
              { call: '双手拢在嘴边，喊老梁' }
            )
          f.saltCall = true
        }
        if (a === 'spoon') {
          f.saltSpoon = true
          const cues = [
            j.choices.harbor && roleName(s, 'healer') + '举起两盏灯。「先让那边的人告诉我们门朝哪儿。」',
            j.choices.grove &&
              roleName(s, 'ranger') + '翻起水袋的边。「一道，旁边还有一道。东脊上大概有条撤离的路。」'
          ].filter(Boolean)
          return note(
            s,
            '请按家数领汤',
            '驮兽自己走到营地末尾，屈膝等人卸货。\n朔把木勺递给你。「两排帐，一家一个图案。看看门前有什么，把牌挂到炉架牵过来的小钩上。」\n' +
              cues.join('\n')
          )
        }
        return ask(
          s,
          id,
          '六顶帐，两根杆',
          (f.saltCall ? '车底下伸出一只手，手里还捏着螺帽。「等我把这个拧完！」\n' : '') +
            '朔刚把一长一短两根杆从驮兽背上卸下来。他数了一遍人，又数了一遍鞋。\n「六家人，六顶帐。剩下一顶谁背来的？」\n' +
            lead.name +
            '「你。」\n「那可奇怪了。我这个人，能少背一根针都不多背。」',
          { spoon: '到炉火边领一只木勺' }
        )
      }
      break
    case 'saltCart':
      break
  }
  const options: Options = {}
  if (canRelay(s, 'salt') && !f.relaySaltStart)
    options.borrow = '借三块新帐布' + (roaming(s) ? '和旧营的杆子' : '')
  if (roaming(s) && f.saltBag && !f.saltTea) options.give = '把补好的水袋交给送水人'
  if (a === 'give') return tea(s)
  if (a === 'borrow') {
    f.relaySaltStart = true
    return note(
      s,
      '风里的门',
      '小霁在盐地上画了一只很大的耳朵。朔卷起一块硬边布、一块兜底布和一块针孔布。\n「照她的图搭，风就听话了。井边有面小旗，先去看看今天的风。」' +
        (roaming(s) ? '他又从车底抽出三根旧杆。「还插在井边原先那三个坑里。」' : '')
    )
  }
  const text = roaming(s)
    ? '朔把七块门牌串在一起，换水车一动，它们就哗啦啦响。「这回是七家，数过了。」'
    : j.choices.salt
      ? '石灶边多了一大捆干柴。「夜里也有客人。我算了算，劈到明年开春，能省一回请人的钱。」'
      : f.saltName
        ? '「你听，小的又叫人给她倒水。她光拿着，舍不得喝。」'
        : f.saltFoot
          ? '「盐会把踩过的东西都封在底下。翻的时候轻点，别把人家的院子摔了。」'
          : '朔扯了扯绳。「发水的规矩写在单背后。我上回抄到半截，睡着了。」'
  const extra = f.relaySaltSent
    ? '\n一只画得很大的耳朵挂在背风处。朔「以后谁说我听不见，就把这个挂上。」'
    : ''
  if (Object.keys(options).length) return ask(s, id, '搭帐师朔', text + extra, options)
  return note(s, '搭帐师朔', text + extra)
}

const families = [
  ['锅', '灶上冒着两缕白汽，一口大铁锅，旁边一口只够煮一颗蛋的小锅。', 2],
  ['蹄', '门上钉着失了左角的蹄铁。三个孩子套上它跳格子，爹在一旁数。', 4],
  ['针', '一只顶针压着两根银针。母女俩咬断同一根线。', 2],
  ['灯', '雪白的纸罩上有一大两小三个剪影，灯芯跟着脚步抖。', 3],
  ['果', '父子俩在分脆梨。扁的给人，圆的给老兽。', 2],
  ['轮', '两位车主扶着木轮。修车的老梁从车底钻出来，也伸手领了一勺。', 3]
] as const

function house(s: GameState, id: string, a: string) {
  const i = homes.indexOf(id),
    [mark, scene, count] = families[i],
    f = s.flags
  const row = i < 3 ? '水槽边' : '车道边'
  if (f[id]) return note(s, row + ' · ' + mark + '家', scene + '\n绳上一个大结，' + count + ' 个小结。')
  if (a === mark) {
    f[id] = true
    return note(
      s,
      mark + '家 · ' + count + ' 人',
      '你一拉绳，炉架上就荡过去一块' +
        mark +
        '牌。' +
        (plates(s) ? '六根绳全绷紧了，末端还有一截垂在地上。' : '绳稍松了松。有人在火那边道谢。')
    )
  }
  const choices: Options = {}
  for (const k of [2, 4, 0, 5, 1, 3]) if (!f[homes[k]]) choices[families[k][0]] = '挂' + families[k][0] + '牌'
  return ask(
    s,
    id,
    row + ' · 帐前的实物',
    (a ? '火边的人把' + a + '牌顺着绳送了回来。' : '') + scene,
    choices
  )
}

function rope(s: GameState, a: string) {
  const f = s.flags
  const panel = (text: string, o: Options) => ask(s, 'saltRope', '发水总绳', text, o)
  if (a === 'weight' || a === 'heavy' || a === 'equal' || a === 'light') {
    if (a === 'equal') {
      f.saltCoat = true
      add(s, 'saltCoat')
      return note(
        s,
        '换下来的压坠',
        '盐袋落稳，六块牌都没晃。朔穿上一双鞋走了两步。「走惯了一脚高一脚低，这下可得重新学。」\n得到叠盐护胸 · 防御 +4，防御或掩护时再加 8。'
      )
    }
    return panel(
      (a === 'heavy' ? '牌子被扯上树梢。' : a === 'light' ? '总绳一松，勺柄碰到了地。' : '压坠是另一只鞋。') +
        '秤杆平放，鞋这头刻着三格。',
      { heavy: '换五格盐袋', light: '换两格盐袋', equal: '换三格盐袋' }
    )
  }
  const o: Options = {}
  if (f.saltShoe && !f.saltCoat) o.weight = '看绳尾的压坠'
  if (!plates(s) || f.saltCount) {
    const msg = f.saltCount
      ? '末尾的一大两小还在。灰蓝织边的断口歪歪扭扭，有一半好像被谁拽走了。'
      : '炉架上还有小钩空着。'
    if (o.weight) return panel(msg, o)
    return note(s, '发水总绳', msg)
  }
  if (a === 'knot') f.saltKnot = true
  if (!f.saltPulled) {
    if (a !== 'pull') {
      if (s.journey?.keepsake === 'knot' && !f.saltKnot) o.knot = '拿随身的旧结比一比'
      o.pull = '沿两列帐顶拉直绳子'
      return panel(
        (f.saltKnot ? '带来的结和这根绳一样，尾巴都朝里，拆开时得从小圈里挑。' : '') +
          '朔打了一个大结，又打三个小的。「一户打一个大的，人头打小的。这样一户三人，分开领也不会丢。」',
        o
      )
    }
    f.saltPulled = true
  }
  if (a === 'turn') f.saltList = true
  if (a === 'pair') {
    f.saltCount = true
    return note(
      s,
      '一家两人',
      '朔对着总绳又数了一遍。「老梁当班，跟车主领水。他家里还有两个人，在等他收工。」\n这户人家，整户都没写在新单上。'
    )
  }
  const lines = [
    '水边　锅 2 · 蹄 4 · 针 2',
    '路边　灯 3 · 果 2 · 轮 3',
    '六排之外　灰蓝织边　● 大　· 小　· 小'
  ]
  if (!f.saltList) o.turn = '翻到发水单背面'
  else {
    lines.push('「随车当班的人跟东家领水。」归巢日到今天，轮家两位车主和修车匠老梁都在册。')
    Object.assign(o, { two: '两家一人', pair: '一家两人', guest: '一个过客' })
  }
  if (a === 'two' || a === 'guest' || a === 'demo')
    lines.push('朔把手指压在锅家和轮家的绳上。「锅家一大两小，轮家一大三小。要多一家，得再有个大结。」')
  o.demo = '在锅家和轮家逐结点数'
  return panel(lines.join('\n'), o)
}

function hook(s: GameState, a: string) {
  const f = s.flags
  if (!f.saltKettle) {
    if (a === 'hang') f.saltHang = true
    if (a === 'read') f.saltLeft = true
    if (a === 'tap') {
      f.saltKettle = true
      const shield =
        s.party[0].id === 'hero'
          ? '\n' +
            s.party[0].name +
            '把盾埋进迎风的地里。诺尔这才发现盾里能坐下一只小兽。莉娅想画下来，米娅已经先用披肩把它裹好了。'
          : ''
      return note(
        s,
        '两道撞痕',
        '叩、叩。北面盐坡也传回两声。老梁盛好了两碗汤，只端走了一碗。\n风把一把铁勺掀到了水槽边。小兽蹦起来，老兽抢先一步把人挡在身后。' +
          shield
      )
    }
    if (!f.saltHang)
      return ask(
        s,
        'saltHook',
        '空过的勺位',
        (a ? '勺子挤在一起，碰掉了别家的牌。' : '') + '前六钩都挂满了。末钩磨得很亮，底下留着半圈汤痕。',
        { first: '挂在第一钩', hang: '把空勺放上末钩' }
      )
    return ask(
      s,
      'saltHook',
      '带嘴的茶壶',
      f.saltLeft
        ? '壶底刻着「先给左边那只手」。壶嘴旁有两道撞痕。'
        : '水槽边的老驮兽衔来一只带嘴的茶壶，放在木勺下面。',
      f.saltLeft ? { tap: '沿撞痕轻叩两下' } : { read: '翻过壶底' }
    )
  }
  if (s.journey?.choices.salt)
    return note(
      s,
      '第七只挂钩',
      roaming(s)
        ? '旧钩上留了一块路标。车站方向画着一只朝左的杯耳。'
        : '第七只杯挂在井灯照得到的地方。左耳旁两笔写歪了，小霁说谁也不许改。'
    )
  if (!ready(s))
    return note(
      s,
      '第七只挂钩',
      f.saltName ? '矮凳上，小霁垫着脚，在杯耳旁刻下了自己的名字。' : '挂钩还在晃。北面有人拿指甲敲碗。'
    )
  const fixed = '旧营常年供水留宿。小聚落要派人来取信。',
    moving = '沿途小聚落能收到信。冬营只留封井和路标。'
  if (a === 'confirmStation' || a === 'confirmRoam') {
    const stay = a === 'confirmStation'
    completeRegion(s, 'salt', stay ? 'station' : 'roam')
    return note(
      s,
      stay ? '井旁的灯' : '第七块门牌',
      (stay
        ? '石灶砌好了。井边亮起灯，朔教夜班的人把风桩钉进旧孔。'
        : '石灶收进车厢，盐地上只剩浅浅的桩印。朔和老梁一家去了南口换水。') +
        '\n朔把换下来的旧结交给你。「谁说多余？这不就找着它的主人了。」\n解锁「多余的绳结」。学会按旧柱洞复原浮桥与哨棚。'
    )
  }
  if (a === 'station' || a === 'roam')
    return ask(
      s,
      'saltHook',
      a === 'station' ? '石灶落地' : '门牌上车',
      (a === 'station' ? fixed : moving) + '\n这次决定将留在本次旅程里。',
      a === 'station'
        ? { confirmStation: '确认建站', back: '收回牌子，再看看' }
        : { confirmRoam: '确认迁徙', back: '收回牌子，再看看' }
    )
  return ask(
    s,
    'saltHook',
    '明年还来吗',
    '朔「牌子只有一面。你拿哪一面朝着路，另一面就得朝着咱们自己。」\n建站 · ' + fixed + '\n迁徙 · ' + moving,
    { station: '试摆固定驿站', roam: '试摆随季节迁徙' }
  )
}

function herd(s: GameState, a: string) {
  const f = s.flags
  if (a === 'fight') return begin(s, 'saltHerd')
  if (a === 'cloth') f.saltCloth = true
  if (a === 'sack') f.saltSack = true
  if (a === 'water') f.saltDrink = true
  const safe = f.saltCloth && f.saltSack && f.saltDrink
  if (a === 'side' && safe) {
    f.saltCalm = true
    return note(
      s,
      '窄蹄和宽蹄',
      '你退到侧面，老兽也跟着挪了一步。小兽踩着盐袋走过去喝水。竖起的甲壳一片片伏下来。\n朔收起刀。「该给它们放个假。它们总觉得我们也才断奶。」\n' +
        claimEncounter(s, 'saltHerd', reward, add)
    )
  }
  const options: Options = {},
    lines: string[] = []
  if (a === 'front') lines.push('老兽拱起额甲，死死拦住你。')
  if (a === 'side' && !safe) lines.push('让开了路，小兽还是缩着不动。')
  if (f.saltDrink && !f.saltSack) lines.push('水就在眼前。小兽的蹄尖探到缝口，又收了回去。')
  lines.push(f.saltCloth ? '两碗之间多了一层布。' : '盐甲里露出两只软耳，铜碗一撞就发抖。')
  lines.push(f.saltSack ? '脚下的裂缝已铺平。' : '两只前足之间有条深缝。')
  if (f.saltDrink) lines.push('水碟搁在缝那头。')
  if (!f.saltCloth) options.cloth = '用布隔开铜碗'
  if (!f.saltSack) options.sack = '在破缝铺空盐袋'
  if (!f.saltDrink) options.water = '放一口水在缝那头'
  Object.assign(options, { front: '站在正前方', side: '退到侧面', fight: '迎战盐甲驮兽' })
  return ask(s, 'saltHerd', '护幼 · 额甲竖起', lines.join('\n'), options)
}

function path(s: GameState, id: string, a: string) {
  const f = s.flags
  switch (id) {
    case 'saltTrack':
      if (f.saltTrack) return note(s, '西沟驮道', '北岔那串宽蹄印，每一步都缺了西边一角。')
      if (a === 'rub') f.saltRub = true
      if (!f.saltRub)
        return ask(
          s,
          id,
          '西沟驮道',
          '两行窄蹄印往南去，一行宽蹄印走到了岔口。老兽抬起脚，往你的手掌里放。',
          { rub: '用布拓下老兽前掌' }
        )
      if (a !== 'north')
        return ask(
          s,
          id,
          '谁走过这里？',
          (a === 'south' ? '往回走了十步，小兽正在舔空水碟。' : '') +
            '面朝北时，老兽的外蹄西边少一角。\n北岔 · 宽蹄，外侧朝西有缺口。\n南岔 · 窄蹄，东边有一道擦痕。',
          { south: '往南岔去', north: '跟上北岔的脚印' }
        )
      f.saltTrack = true
      return note(s, '北岔', '一路走，一路比。最后一枚蹄印比前头的浅，旁边压出了宽宽的膝窝。')
    case 'saltSignal': {
      if (f.saltSignal) return note(s, '两盏灯', '换了点亮顺序，东边低处仍只见高灯。')
      if (a === 'agree') f.saltAgree = true
      if (!f.saltAgree)
        return ask(
          s,
          id,
          '灯坡 · 一高一低',
          roleName(s, 'healer') + '把两只不一样的罩子挂好。「让盐晶照一次，再请对面的人动一动。」',
          { agree: '向坡那边喊「请藏起靠门的一盏」' }
        )
      if (a === 'low') f.saltLow = true
      if (a === 'high') f.saltHigh = true
      if (!f.saltLow || !f.saltHigh) {
        const msg = f.saltLow
          ? '低 → 高。坡顶、坡西原样亮起。东边低处只剩高灯。'
          : f.saltHigh
            ? '高 → 低。坡顶、坡西原样亮起。东边低处只剩高灯。'
            : '镜子只会照原样。试两种顺序，找一个每次都藏起同一盏的地方。'
        const o: Options = {}
        if (!f.saltLow) o.low = '先照低灯再照高灯'
        if (!f.saltHigh) o.high = '先照高灯再照低灯'
        return ask(s, id, '坡上试灯', msg, o)
      }
      if (a !== 'east')
        return ask(
          s,
          id,
          '靠门的是哪一盏？',
          (a === 'top' || a === 'west' ? '两盏都亮着。那片盐和镜子一样，只会照原样。\n' : '') +
            '顺序　 坡顶　坡西　东边低处\n低高　 低高　低高　只留高\n高低　 高低　高低　只留高',
          { west: '找坡西的高灯', east: '找东边消失的低灯', top: '找坡顶的低灯' }
        )
      f.saltSignal = true
      return note(s, '没亮的地方', '东面低灯该亮的地方，一块薄盐片向外拱了一下。')
    }
    case 'saltPouch':
      if (!f.saltPouch && a !== 'turn')
        return ask(
          s,
          id,
          '缝袋摊的旧水袋',
          roleName(s, 'ranger') + '用拇指按住一块发硬的翻边。「有两道凿记，下面还有字。」',
          { turn: '拆开旧翻边' }
        )
      f.saltPouch = true
      return note(s, '旧撤离图', '单凿送人回车站，双凿领人进避风凹地。当年在涸井边，另压了一根门杆备用。')
    case 'saltShelter':
      if (a !== 'double' && !f.saltShelter)
        return ask(
          s,
          id,
          '东脊两岔',
          (a ? '再走几步，就听见车站叫卖热汤的声音。你原路回到了岔口。\n' : '') +
            '水袋图上，避风凹地画了两道凿痕，车站只一道。要去涸井，就得避开直风。',
          { single: '沿单凿走', double: '沿双凿走' }
        )
      f.saltShelter = true
      return note(s, '避风凹地', '风一下子静了。涸井旁有一排齐膝的旧栏。')
  }
}

const proofs = [
  '卧痕开口向东，老兽跪在门外等人卸货。',
  '门布另一面有人拉了一下，开口正对东脊。',
  '旧撤离图上，门外的卸货槽朝日出。'
]
const proofsNames = ['蹄印拓片', '灰蓝门布', '旧撤离图']

function copper(s: GameState, id: string, a: string) {
  const f = s.flags,
    i = evidence.indexOf(id)
  if (f[id]) return note(s, proofsNames[i], proofs[i])
  if (a !== 'take')
    return ask(
      s,
      id,
      ['北岔卧痕', '反光盐片', '涸井矮栏'][i],
      [
        '膝窝里有一线反光，老兽把下巴搁了上去。',
        '那块反光的薄盐下面夹着门布的一角。',
        '摸到矮栏尽头。刻了一刀的备用门杆躺在槽里。'
      ][i],
      { take: ['沿膝窝刨开盐壳', '朝低灯消失处推开盐片', '翻起刻过一刀的门杆'][i] }
    )
  f[id] = true
  if (f.saltFoot) return note(s, proofsNames[i], proofs[i] + '\n铜脚已经找回，收好这份凭据。')
  f.saltFoot = true
  add(s, 'saltFoot')
  const gesture =
    s.party[0].id === 'ranger'
      ? '\n' +
        s.party[0].name +
        '一路倒退着拓老兽的蹄印。雷恩举盾挡风，莉娅转铜针，米娅按住了差一点飞上天的罩子。'
      : ''
  return note(
    s,
    '门杆的铜脚',
    proofs[i] +
      '铜脚侧沿有一道扁槽，正好能做印规。' +
      gesture +
      '\n盐坡拖出紫色的影子。远处火边，老梁还捧着没喝的那碗汤。'
  )
}

const hearth = ['油渍沾上刀背，灶旁有挡灰石', '灶灰带油，留有半块挡灰石', '透光的黑晶，没有挡灰石']
const holes = ['六圆孔，南面有拖木辙', '四圆两扁，东端压有蹄膝印', '四圆两扁，只有货箱拖痕']
const places = ['西地', '中地', '东地']

function plot(s: GameState, id: string, a: string) {
  const f = s.flags,
    i = sites.indexOf(id)
  if (!f[id] && a !== 'pick')
    return ask(s, id, places[i], '盐板松动，边上翘起一道缝。朔「翻的时候轻点，别把人家的院子摔了。」', {
      pick: '用缝袋针挑起松壳'
    })
  f[id] = true
  if (a === 'blow') f[id + 'Dust'] = true
  if (a === 'knife') f[id + 'Ash'] = true
  if (a === 'stamp') f[id + 'Print'] = true
  const lines: string[] = [],
    o: Options = {}
  if (f[id + 'Ash']) lines.push(hearth[i] + '。')
  else if (f[id + 'Dust']) {
    lines.push('黑圈透出来了。会是灶灰吗？')
    o.knife = '用刀背拨开黑圈'
  } else o.blow = '用空水袋吹开浮灰'
  if (f[id + 'Print']) lines.push(holes[i] + '。')
  else o.stamp = '用铜脚作印规，轻压桩孔'
  if (inspected(s, id)) return note(s, places[i] + '拓印', lines.join('\n'))
  return ask(s, id, places[i] + ' · 盐板之下', lines.join('\n') || '有人踩过，有人拖过东西。', o)
}

function compare(s: GameState, a: string) {
  const f = s.flags
  const rows = sites.map(
    (id, i) =>
      places[i] +
      ' · ' +
      (f[id + 'Ash'] ? hearth[i] : '灶待查') +
      '，' +
      (f[id + 'Print'] ? holes[i] : '孔待拓')
  )
  if (f.saltPlot) return note(s, '圈里的中地', rows.join('\n') + '\n两条规矩都合得上。')
  if (!f.saltSample || !sites.every((id) => inspected(s, id)))
    return note(
      s,
      '尚缺一角',
      rows.join('\n') + '\n' + (f.saltSample ? '三片盐板都能揭开。' : '回炉边看看商队的旧帐。')
    )
  if (a === 'ash') f.saltRuleAsh = true
  if (a === 'flat') f.saltRuleFlat = true
  if (!f.saltRuleAsh || !f.saltRuleFlat) {
    const o: Options = {}
    if (!f.saltRuleAsh) o.ash = '压上灶灰与挡灰石'
    if (!f.saltRuleFlat) o.flat = '压上四圆与两扁'
    o.rut = '压上货车辙'
    return ask(
      s,
      'saltMap',
      '帐图上有两块睡垫',
      rows.join('\n') +
        '\n' +
        (a === 'rut'
          ? '货棚也卸车。车辙能证明有人在这里睡过吗？'
          : f.saltRuleAsh
            ? '住人的帐要有灶。'
            : f.saltRuleFlat
              ? '窄门需要两个扁孔。'
              : '把两条验地规矩压上去。'),
      o
    )
  }
  if (a !== 'middle')
    return ask(
      s,
      'saltMap',
      '找出住人的窄门帐',
      rows.join('\n') +
        '\n' +
        (a === 'west'
          ? '围火棚的六个孔都是圆的，门杆放不下。'
          : a === 'east'
            ? '黑晶透光。货棚用扁脚，却从来不生火。'
            : '要能生火，也要放得下那对门脚。'),
      { west: '圈西地', middle: '圈中地', east: '圈东地' }
    )
  f.saltPlot = true
  return note(s, '中地', '四圆、两扁，灶边有挡灰石。朔把一条布带缠在手上。「来，给他们开道门。」')
}

function door(s: GameState, a: string) {
  const f = s.flags
  const panel = (title: string, text: string, o: Options) => ask(s, 'saltDoor', title, text, o)
  if (a === 'flag') f.saltFlag = true
  if (!f.saltFlag)
    return panel('背风开，迎风压', '铜脚上的字已经磨平了半边。你照着沟槽摸，摸出了一个「风」字。', {
      flag: '把朔的布条举到肩高'
    })
  if (a === 'east') f.saltEastDoor = true
  if (!f.saltEastDoor)
    return panel(
      '旗头朝东',
      (a === 'west' ? '掀动的门布把盐全扫进了灶里。' : a ? '杆脚太扁，圆孔卡不住。' : '') +
        '旗布直指东脊，铜脚上刻着「背风开，迎风压」。',
      { west: '朝西插门', north: '朝北插门', east: '朝东插门', south: '朝南插门' }
    )
  if (evidence.includes(a)) f.saltProof = true
  if (!f.saltProof) {
    const o: Options = {}
    for (const [i, id] of evidence.entries()) if (f[id]) o[id] = '贴上' + proofsNames[i]
    return panel('东端复核', '把来时路上的东西拿出来，对着门外看一眼。', o)
  }
  if (!f.saltFrame) {
    if (a !== 'outline')
      return panel(
        '门口等着谁',
        (evidence.includes(a) ? proofs[evidence.indexOf(a)] : '门杆已经对上了。') + '老兽向前挪了两步。',
        { outline: '沿着桩孔用背包带围出帐形' }
      )
    f.saltFrame = true
    return note(
      s,
      '温热的掌印',
      '四个人穿过线框，仍是空地。老兽的头伸进线里，被一只看不见的手从下巴挠到耳根。你摸了摸它颈侧，有个温热的掌印。'
    )
  }
  if (!f.saltShade)
    return note(
      s,
      '背包带里的空地',
      '东面的两只扁孔是门框，风桩用四只圆孔。还得另找两个垫石槽，才能架起一长一短两根脊杆。'
    )
  if (a === 'spoon') f.saltEdging = true
  if (!f.saltEdging)
    return panel('门里有人', '一只手指碰了碰门布，停在木勺那么高的地方。', {
      spoon: '从门缝递进先前领的木勺'
    })
  if (a === 'join') f.saltStools = true
  if (!f.saltStools)
    return panel('绕在勺柄上的东西', '勺子被退了出来，柄上绕着灰蓝织边的另一半，断口刚好能拼上。', {
      join: '把总绳和勺柄上的织边排到一起'
    })
  if (!f.saltBowl) {
    if (a !== 'left')
      return panel(
        '给矮处的小手',
        (a ? '里面的人踮脚也够不着。' : '') + '织边上绣着一左一右两张凳子。左面矮，右面高。',
        { right: '把碗放在右边', left: '把碗放在左边' }
      )
    f.saltBowl = true
    return note(
      s,
      '一只空碗',
      '门里传来女孩的声音。「爹，你怎么把碗放地上啦？」\n灯光下，六条支撑足扎破了盐壳。朔举起锤子。「去灯架！要不，先到帐背试一试风？」'
    )
  }
  if (!f.saltWind) return note(s, '隔着门帘', '盐浪随着鼓起的甲壳涌过来。守住门灯，让朔把东面的横梁托起来。')
  if (a === 'enter') return travel(s, 'salt', 'saltLan')
  if (a === 'needle') {
    f.saltNeedle = true
    return note(s, '横梁上的铜针', '拴在底下的蜡片刻着「归巢日」。结晶井旁有座配套的针架，风停了，针还在动。')
  }
  const o: Options = { enter: '掀帘进帐' }
  if (f.saltName && !f.saltNeedle) o.needle = '取下横梁上的铜针'
  return panel(
    '从里面掀开的帘子',
    f.saltChop
      ? '门内门外都是同一炉汤的香味。'
      : '外帘升起，一只小手从里面掀开第二道帘。矮凳上坐着一个捧碗的小姑娘。她母亲正往炉里添柴，两半挡灰石拼成了一整块。',
    o
  )
}

function poles(s: GameState, a: string) {
  const f = s.flags
  const panel = (title: string, text: string, o: Options) => ask(s, 'saltPoles', title, text, o)
  if (f.saltPoles)
    return note(s, '两段齐平', '西槽吞下长杆两段，东槽吞下短杆一段。铜针在横梁中央安稳地躺着。')
  if (a === 'stone') f.saltStone = true
  if (!f.saltStone)
    return panel(
      '另找两只脊杆槽',
      (a ? '桩孔都要留给风桩和门脚。' : '') + '从两个扁孔中间退一步，脚下踩着半块挡灰石。',
      { round: '试试西墙两个圆孔', stone: '推开挡灰石', flat: '借用扁孔' }
    )
  if (a === 'wall') f.saltWall = true
  if (!f.saltWall)
    return panel('东槽', '垫石上是个浅槽，只有一段磨痕。门框中线一直延伸到对面。', {
      wall: '沿中线摸到西侧后墙'
    })
  if (a === 'long') f.saltLevel = true
  if (!f.saltLevel)
    return panel(
      '脊杆等高',
      (a === 'short' ? '短杆向西只露一段，东边露了三段。铜针往西滑进了灶，朔赶紧取下两杆。\n' : '') +
        '西槽深两段，东槽深一段。杆上的分段等长，长杆四段，短杆三段。让露出的两头一样高。',
      { short: '短杆向西，长杆向东', long: '长杆向西，短杆向东' }
    )
  if (a === 'north') {
    consume(s, 'saltFoot')
    f.saltSocket = true
  }
  if (!f.saltSocket)
    return panel(
      '铜脚归位',
      (a === 'south' ? '南脚已经套着一只，铜碰铜，怎么也套不进。' : '') +
        '脊杆各露两段。东门框南脚闪着铜光，北脚的木头上有一圈旧绿锈。',
      { north: '给东门北脚套铜脚', south: '给东门南脚套铜脚' }
    )
  if (a !== 'beam')
    return panel('最后一道梁', '两只扁孔咬得很牢。朔把绳头抛下来。', { beam: '拉稳绳，架上横梁' })
  f.saltPoles = true
  return note(s, '梁上铜针', '铜针没有再滑。朔「现在能站了。要想睡个好觉，得先把灶里的脏水引出去。」')
}

const drains = ['睡垫', '上游饮水井', '废水坑']
function ditch(s: GameState, a: string) {
  const f = s.flags
  if (f.saltDitch) return note(s, '灶边的水路', '灶水顺着第三道沟，一滴不剩地淌进了废水坑。')
  const o: Options = {},
    lines: string[] = []
  for (const [i, name] of drains.entries()) {
    const key = 'saltBall' + (i + 1)
    if (a === 'roll' + (i + 1)) f[key] = true
    if (f[key]) lines.push('第 ' + (i + 1) + ' 道 → ' + name)
    else o['roll' + (i + 1)] = '在第 ' + (i + 1) + ' 道放盐珠'
  }
  if (!Object.keys(o).length) {
    if (a === 'out3') f.saltOutlet = true
    if (!f.saltOutlet) {
      if (a === 'out1' || a === 'out2')
        lines.push(a === 'out1' ? '一掀睡垫，全是水。' : '守井人接住盐珠。「谁把洗锅水倒进水井了？」')
      Object.assign(o, { out1: '接第一道', out2: '接第二道', out3: '接第三道' })
    } else {
      if (a === 'block1') f.saltBlock1 = true
      if (a === 'block2') f.saltBlock2 = true
      if (f.saltBlock1 && f.saltBlock2) {
        f.saltDitch = true
        return note(s, '过水试验', '睡垫是干的，井水还是甜的。去门边挂上灯吧。')
      }
      lines.push(a === 'block3' ? '废水没了去路，从灶边漫回来了。' : '灶口接上第三道。把旁边的两道堵实。')
      for (const i of [1, 2, 3]) if (!f['saltBlock' + i]) o['block' + i] = '用盐袋堵第 ' + i + ' 道'
    }
  }
  return ask(s, 'saltDitch', '三道沟', '朔「不能把脏水送给上游人喝。」\n' + lines.join('\n'), o)
}

const stakes = ['西背', '北角', '南角']
function wind(s: GameState, a: string) {
  const f = s.flags
  if (f.saltWind) return note(s, '门灯', '三根桩都锁住了。门灯在里帘上映出一只手的影子。')
  if (!f.saltShade) {
    if (a === 'inside') f.saltLightSet = true
    if (!f.saltLightSet)
      return ask(
        s,
        'saltWind',
        '一盏透气的灯',
        (a === 'outside' ? '火苗一跳就灭了。' : a === 'fire' ? '油烟很快熏黑了罩子。' : '') +
          '西风一直往东吹。灯得能透气，又不能直接迎风。',
        { outside: '高挂在帐外', fire: '贴着灶台', inside: '挂在东杆内侧' }
      )
    if (a !== 'cover')
      return ask(s, 'saltWind', '门灯', '灯焰稳住了，细沙却从帘缝里漏进来。', { cover: '装上两面窗罩' })
    f.saltShade = true
    const warm =
      s.party[0].id === 'mage'
        ? '\n' +
          s.party[0].name +
          '拿灯烘化指间的盐霜。雷恩等自己的那份，诺尔也把手塞了进来。米娅「这儿收到四双手，请再开一炉。」'
        : ''
    return note(s, '蓝夜', '天色蓝得像没干的墨水。灯下，东门布上多出一个小小的手印。' + warm)
  }
  if (!f.saltBowl) return note(s, '半扇帘', '把手里的木勺递进东门试一试。')
  if (a === 'start') return begin(s, 'saltWind')
  const brace = stakes[s.puzzle.saltBrace - 1]
  return ask(
    s,
    'saltWind',
    '风眼里的门',
    '盐螯朝哪边转，盐浪就从哪边来。西、北、南，三阵一轮。先扶桩，下一轮落锤。沙袭时护灯，三桩锁住后请朔托梁，掀外帘。\n' +
      (brace ? '朔代守' + brace + '一次。' : '帐背可以试风。') +
      (f.saltLamp ? '老兽会挡第一次沙袭。' : '老兽在等你招呼。'),
    { start: '迎战撑足盐螯' }
  )
}

const directions = ['west', 'north', 'south']
function practice(s: GameState, a: string) {
  const f = s.flags,
    p = s.puzzle
  const panel = (text: string, o: Options) => ask(s, 'saltPractice', '朔的风旗', text, o)
  if (a === 'turn') {
    p.saltGust = (p.saltGust % 3) + 1
    f.saltPress = false
  }
  if (!p.saltGust) p.saltGust = 1
  const gust = p.saltGust - 1
  if (a === 'hammer' && f.saltPress) f.saltTrial = true
  if (!f.saltTrial) {
    if (directions.includes(a)) f.saltPress = directions.indexOf(a) === gust
    const msg = '旗头朝' + ['东', '南', '北'][gust] + '。迎风桩先压上脚，才能敲定。'
    if (f.saltPress)
      return panel(msg + '你脚下的桩纹丝不动。', { hammer: '趁现在落锤', turn: '换一阵风再试' })
    return panel(msg + (a && a !== 'turn' ? '锤子落空，迎风的木桩被掀了起来。' : ''), {
      west: '压西背',
      north: '压北角',
      south: '压南角',
      hammer: '直接敲',
      turn: '换一阵风'
    })
  }
  if (a.startsWith('brace')) {
    p.saltBrace = Number(a.at(-1))
    return note(
      s,
      '替你挡一次',
      '朔拎着锤子坐到了' + stakes[p.saltBrace - 1] + '旁。「我顾不了两头。开打前改主意，来叫我。」'
    )
  }
  return panel(
    '落锤后，风再大也撼不动它了。开打时，朔可以帮你挡一次掀动。' +
      (p.saltBrace ? '现在守着' + stakes[p.saltBrace - 1] + '。' : ''),
    { brace1: '请朔守西背', brace2: '请朔守北角', brace3: '请朔守南角' }
  )
}

function mother(s: GameState, a: string) {
  const f = s.flags
  if (f.saltCups)
    return note(
      s,
      '兰姑',
      f.saltChop
        ? '「每次越过界碑，就看见自家营地落到队尾。我总想，再把火生旺一点，他就看得见。」'
        : '兰姑把手伸到帘外，等老梁把餐具递给她。'
    )
  if (a === 'give') f.saltGiven = true
  if (!f.saltGiven)
    return ask(
      s,
      'saltLan',
      '炉边的女人',
      '「我叫兰姑。这是小霁。上次起行，我男人替轮家扶车去了。我们喊他等等，背后倒有人替我们喊了两声，先走，我们跟上。」',
      { give: '交给她第七只发水勺' }
    )
  if (a !== 'two')
    return ask(
      s,
      'saltLan',
      '家里几位？',
      (a === 'one' ? '小霁把唯一的杯子让给母亲。' : a === 'three' ? '老梁还在外头，跟轮家领过水了。' : '') +
        '兰姑在帘上轻敲。灰蓝织边留在里面，总绳末尾一大两小。只给帘里的人摆杯。',
      { one: '摆一只', three: '摆三只', two: '摆两只' }
    )
  f.saltCups = true
  return note(s, '门边有人', '两只杯子各自碰了一下木勺。老梁从火边站起来，端了自己的那碗，走到门边。')
}

function father(s: GameState, id: string, a: string) {
  const f = s.flags
  if (!f.saltChop) {
    if (a !== 'chop')
      return ask(
        s,
        id,
        '端汤的人',
        '「我赶完工，追着车走了三天，还是没在队尾见到她们。我年年来，在这儿停下来煮两碗汤。」\n他听到里面叫他，低头看手里的碗。',
        { chop: '请他在外面给自己添一双筷子' }
      )
    f.saltChop = true
    return note(
      s,
      '兰姑接过筷子',
      '一双手从布后面伸出来，接走了筷子。界碑两面的刻痕慢慢接成一条直线。门内门外都能走动了。\n小霁「爹，我想喝水。」\n老梁在空中转了转手腕。「我该给她拿哪只杯？」'
    )
  }
  if (!f.saltName)
    return note(s, '老梁', '「壶上写着先给左边那只手。家里有只杯子，我给她递水，总要先在手里转一下。」')
  if (f.saltSnow)
    return note(
      s,
      '老梁和小霁',
      '老梁把帽子倒过来，抖出一根北岭的松针。「头次的那场雪，我还是想不起来。昨天这场，冷得我打了一路喷嚏。」'
    )
  if (f.saltTickets) return note(s, '两张空票', '「票都在你那儿。窗边的位置留给她，别忘了我手里还有把壶。」')
  if (a !== 'tickets')
    return ask(
      s,
      id,
      '看雪的约定',
      '老梁正用手比划两张挨在一起的椅子。小霁把一顶漏水的帽子戴到他头上。' +
        (f.ridgeSeat ? '北岭那对老朋友已经搭过午班车。这是下一班。' : ''),
      { tickets: '向老梁领两张空票' }
    )
  f.saltTickets = true
  return note(s, '第一班去看雪的车', '两张车票，座位还空着。去南口上车板试一试，两个人坐在一起要占多少地方。')
}

const cups = ['大铁杯得用双手端', '细瓷杯右侧烫裂了一道缝', '小木杯左边的把手磨得发亮，底下刻着织边上的矮凳']
function luggage(s: GameState, a: string) {
  const f = s.flags
  if (f.saltCup) return note(s, '空下来的地方', '小木杯已交给老梁，行李中还剩一大一小两圈印。')
  const o: Options = {},
    lines: string[] = []
  for (const [i, label] of ['大铁杯', '细瓷杯', '小木杯'].entries()) {
    const key = 'saltCup' + i
    if (a === 'look' + i) f[key] = true
    if (f[key]) lines.push(cups[i] + '。')
    else o['look' + i] = '翻看' + label
  }
  if (a === 'wood') {
    f.saltCup = true
    return note(s, '旧凹槽', '老梁的拇指不偏不倚，滑进杯底的旧凹槽。坐到小霁对面，让她伸手来接。')
  }
  if (!Object.keys(o).length)
    Object.assign(o, { tin: '交给老梁铁杯', wood: '交给老梁木杯', china: '交给老梁瓷杯' })
  if (a === 'tin' || a === 'china')
    lines.push(
      a === 'tin'
        ? '小霁双手捧住它。她的脸整个藏在杯子后面。'
        : '小霁双手托着瓷杯，手指沿着裂痕绕了一圈。「娘，这只该补啦。」'
    )
  return ask(s, 'saltCases', '她的那一只', lines.join('\n') || '摊开行李。三只杯子的杯底朝着同一个方向。', o)
}

function daughter(s: GameState, a: string) {
  const f = s.flags,
    p = s.puzzle
  if (f.saltName)
    return note(s, '小霁', '「爹每次忘了，我就再讲一回。你知道吗？他那顶帽子，补过的地方也漏。」')
  if (!f.saltCup) return note(s, '矮凳上的女孩', '她右手捧着碗，空出左手来接水。')
  if (a === 'sit') f.saltSat = true
  if (!f.saltSat)
    return ask(s, 'saltJi', '隔着一张小桌', '小霁把碗搁在右边，目不转睛地看着杯子。', { sit: '坐在小霁对面' })
  if (a === 'view') p.saltView = p.saltView ? 0 : 1
  if (a === 'left') f.saltTurn = true
  if (!f.saltTurn) {
    const hand = p.saltView
      ? '从小霁眼里看 · 左边是空手，右边是碗。'
      : '迎面看小霁 · 画面左边是她的右手和碗，右边是她空着的左手。'
    const turn =
      a === 'sit' && s.party[0].id === 'healer'
        ? '\n' +
          s.party[0].name +
          '把杯子转到小霁那面。莉娅试着用左手画图，诺尔伸手去接，雷恩把纸摆正，刚好是一顶歪帽子。'
        : ''
    return ask(
      s,
      'saltJi',
      '先给左边那只手',
      hand + turn + (a === 'right' ? '\n杯柄碰了碗沿。小霁换手来接，袖子差点浸进水里。' : ''),
      { view: p.saltView ? '回到小霁对面' : '换到小霁的视角', right: '柄朝小霁右手', left: '柄朝小霁左手' }
    )
  }
  if (a === 'hat') f.saltHat = true
  if (!f.saltHat)
    return ask(
      s,
      'saltJi',
      '左边的杯柄',
      '水面映着一只眼睛，晃了一下。\n老梁「小霁！……兰姑，水太烫。」\n两个人都答了。他站在门口笑了好一会儿，捧着空壶出去，又捧着空壶进来。\n小霁「爹，我头一次看雪，往你帽子里装了多少？」',
      { hat: '等老梁想一想' }
    )
  if (a !== 'promise')
    return ask(
      s,
      'saltJi',
      '那一场雪',
      '老梁「你等一等。我总该记得那场雪。」\n小霁等了一会儿，伸手比了一圈。「这么多。后来全化了，顺着你脖子往下淌。」\n老梁摘下帽子，倒过来递给她。',
      { promise: '把帽子在小霁掌心里放稳' }
    )
  f.saltName = true
  return note(
    s,
    '下一场',
    '老梁「下一场，装这么多，行吗？」\n小霁「你这顶漏。」\n老梁「那太好了。」\n\n老梁再也想不起那第一场雪了。朔添了一只带耳朵的杯子，小霁自己在左边刻下名字。父女订了北岭的看雪邮车。'
  )
}

function needle(s: GameState, a: string) {
  const f = s.flags,
    j = s.journey!
  const panel = (text: string, o: Options) => ask(s, 'saltNeedle', '结晶井的铜针架', text, o)
  if (f.saltBearing)
    return note(
      s,
      '蜡片上的刻痕',
      '针从白盐原指向东南。' + (j.regions.length === 3 ? '针架上添了一块王城的标志。' : '')
    )
  if (a === 'east') f.saltVane = true
  if (!f.saltVane)
    return panel(
      (a ? '架子顶着风，针在轴里乱打转。' : '') + '旗头伸向东脊。先把针架开口转到风吹去的那一边。',
      { west: '开口朝西', east: '开口朝东', south: '开口朝南' }
    )
  if (a === 'screen') f.saltScreen = true
  if (!f.saltScreen)
    return panel(
      (a === 'trace' ? '风一歇，描的那条线就偏了。' : '') +
        '针尖跟着旗头向东飘。要听清地底的震动，还得想法子隔开风。',
      { trace: '沿针尖描线', screen: '给针架套上挡风罩' }
    )
  if (a === 'day') f.saltWax = true
  if (!f.saltWax)
    return panel(
      (a ? '今天的蜡是软的，没有人刻过字。' : '') +
        '针不再飘。地底传来两声轻响，针尖也跟着敲了两下东南柱。拿界碑出事那天的蜡片复核。',
      { today: '压今天的新蜡', day: '对齐归巢日的旧蜡' }
    )
  if (a !== 'se')
    return panel(
      (a === 'e' ? '那是风吹去的方向。' : a === 'nw' ? '这是盐原的位置。把线从这里往针尖画。' : '') +
        '蜡片缺口扣住北柱，旧刻痕与刚刚敲出的两点完全重合，都在东南柱上。',
      { nw: '沿西北画线', e: '沿正东画线', se: '沿东南画线' }
    )
  f.saltBearing = true
  const lines = ['从旧路图的西北角，沿着针尖往东南，一道线扎进了山腹。']
  if (j.choices.harbor) lines.push(roleName(s, 'healer') + '「回话那么快，为什么还把人丢在身后？」')
  if (j.choices.grove) lines.push(roleName(s, 'ranger') + '「撤离册上有没有这一家？」')
  if (j.regions.length === 2) lines.push('朔把王城的标志钉在针架上。「三条线都指着这儿。」')
  return note(s, '两次同向', lines.join('\n'))
}

function water(s: GameState, id: string, a: string) {
  const f = s.flags
  if (id === 'saltWell') {
    if (roaming(s)) return note(s, '封井', '井口压了石板。朔在封条上写明开春取水的车次。')
    if (f.saltCarry)
      return note(
        s,
        '守井人',
        f.saltWater ? '「你看，夜里也有人要一口水。」' : '「水槽在南边。有个小个子总在天黑后赶到。」'
      )
    if (a !== 'take')
      return ask(s, id, '守井人', '「替我把这一担挑到夜里的水槽，慢点走。路上遇见人，先给他盛一碗。」', {
        take: '接过扁担，挑一趟水'
      })
    f.saltCarry = true
    return note(s, '两桶井水', '杆子在肩上吱呀响。往南走到东脊路边，水槽边的木凳上挂着半截灯芯。')
  }
  if (id === 'saltWater') {
    if (!f.saltWater && a !== 'pour')
      return ask(s, id, '没有脚印的水槽', '灯芯刚烧尽，一只小碗从黑暗里举上来。', {
        pour: '先盛一碗，再把水倒满'
      })
    f.saltWater = true
    return note(
      s,
      '夜里也有人来',
      '小个子的信差摘掉兜帽。「赶不上末班车，我就走夜路。若这里冬天也有人，我娘就肯让我一人出门了。」'
    )
  }
  const spring = id === 'saltSpring'
  const place = spring ? '泉头村' : '沙尾村'
  if (f[id])
    return note(
      s,
      place,
      roaming(s)
        ? '新车牌挂好了，信袋在门边等着。'
        : s.journey?.choices.salt
          ? '村口挂着去驿站取信的轮值牌。'
          : '换下来的空袋晾在门前。'
    )
  if (a !== 'swap')
    return ask(
      s,
      id,
      place + ' · 东脊水路',
      '朔从驮兽背上卸下来一只满水袋。「跟我送一趟吧。每年开春，我头一件事就是来这儿。」',
      { swap: '替这户人家换一袋清水' }
    )
  f[id] = true
  return note(
    s,
    place,
    spring
      ? '老人在水袋里塞了一封信。「等开春捎给菜籽铺。我腿脚不好，过去取一回信就得歇两天。」'
      : '孩子们把旧信叠成了船。「今年车还来吗？上回等了好久，等来的信说弟弟会叫姐姐了。」'
  )
}

function shoes(s: GameState, id: string, a: string) {
  const f = s.flags
  if (id === 'saltBench') {
    if (f.saltCoat) return note(s, '新鞋', '凳下多了双新鞋。针家在两只鞋上分别绣了「左」和「右」。')
    if (!f.saltShoe && a !== 'take')
      return ask(s, id, '歪了一点的凳子', '一条腿底下露出三颗补钉。另一个脚印一直走到发水总绳边。', {
        take: '扶住凳子，抽出旧鞋'
      })
    f.saltShoe = true
    return note(s, '一只鞋', '脚跟钉了三颗钉，内侧有个朔字。另一只去哪儿了？总绳的压坠正在晃。')
  }
  if (f.saltShoes) return note(s, '回头路', '朔倒着扫脚印，鞋尖朝北，人却一步步退到了搭帐凳旁。')
  if (a === 'heel') f.saltHeel = true
  if (!f.saltHeel)
    return ask(
      s,
      id,
      '一双忘在风里的鞋',
      '两排鞋尖都朝北，一排每隔几步，盐粒就向鞋尖堆起来。边上还有一道扫帚痕。',
      { heel: '摸一摸鞋跟补钉' }
    )
  if (a !== 'back')
    return ask(
      s,
      id,
      '朔的旧鞋',
      (a ? '走到水槽，脚印没了。' : '') +
        '三颗补钉，是替大家扫脚印的朔。倒走才不会踩坏刚扫过的地。他一路退到了哪儿？',
      { front: '顺着鞋尖往北', back: '逆着鞋尖往南' }
    )
  f.saltShoes = true
  return note(s, '扫帚的尽头', '草屑落进搭帐凳下的背风处，搭帐凳还在一高一低地晃。')
}

function seam(s: GameState, a: string) {
  const f = s.flags
  if (a === 'pick') {
    f.saltPick = true
    return note(
      s,
      '一根长针',
      '针尖插进盐板底下，轻轻向上一挑。朔「拿水袋吹开灰，再用刀背拨一下。黑的东西，有些见光是透的。」'
    )
  }
  if (a === 'flat') f.saltFlat = true
  if (a === 'hang') f.saltHangBag = true
  if (a === 'lining') f.saltLining = true
  if (a === 'cross') f.saltCross = true
  if (a === 'rehang') {
    f.saltBag = true
    return note(
      s,
      '不会漏的水袋',
      '风把袋子吹得鼓起来，没有一朵盐花。摊主「替我送给' +
        (roaming(s) ? '车站补水的' : '东脊的') +
        '送水人吧。」'
    )
  }
  const o: Options = {}
  if (f.saltFoot && !f.saltPick) o.pick = '借一根挑盐壳的长针'
  let text = '摊主把一只湿透的袋子摊平。「守了半晌，一滴也没漏。偏偏人一上路就湿。」'
  if (f.saltBag) text = '针线都绕回了木轴。补好的袋子兜得住一整袋新水。'
  else if (!f.saltFlat) o.flat = '平放试水'
  else if (!f.saltHangBag) {
    text = '平放不漏。路上它挂在迎风的高杆。'
    o.hang = '挂高，迎风晃一晃'
  } else if (!f.saltLining) {
    text = (a === 'outside' ? '刚缝的外线又湿了。' : '') + '迎风一面冒出一串盐花，从折边里面一直爬到袋口。'
    Object.assign(o, { outside: '在外面缝一排', lining: '翻开内衬' })
  } else if (!f.saltCross) {
    text =
      (a === 'plain' ? '一拉，两针之间又张开了一条缝。' : '') + '内衬两边各有一个针眼，旧线斜斜地交错着。'
    Object.assign(o, { cross: '打交叉结', plain: '打一排直结' })
  } else {
    text = '旧线和新线正好咬在一起。'
    o.rehang = '重新挂起试水'
  }
  if (!Object.keys(o).length) return note(s, '缝袋摊', text)
  return ask(s, 'saltSeam', '缝袋摊', text, o)
}

function tea(s: GameState) {
  check(s.flags.saltBag && !s.flags.saltTea, '水袋已送到')
  s.flags.saltTea = true
  add(s, 'tea')
  return note(s, '第一袋清水', '送水人举起袋子，原地转了一圈，衣襟干干的。「这一杯我请。」\n得到星露茶 ×1。')
}

function tickets(s: GameState, a: string) {
  const f = s.flags,
    p = s.puzzle
  if (f.saltSnow) return note(s, '两只车票印', '票根贴在上车板。空帽子里夹着一根松针，针尖还挂着一点雪水。')
  if (!f.saltTickets)
    return note(
      s,
      '看雪邮车',
      '老梁订了两张票。去' + (roaming(s) ? '换水车旁' : '第七顶帐里') + '找他拿空票，再来试排座位。'
    )
  if (a === 'left' || a === 'right') p.saltSeat = a === 'left' ? 1 : 2
  if (a === 'jug' || a === 'cup') p.saltHand = a === 'jug' ? 1 : 2
  if (a === 'swap') p.saltSeat = 3 - p.saltSeat
  if (a === 'switch') p.saltHand = 3 - p.saltHand
  if (a === 'stamp') {
    f.saltSnow = true
    return note(
      s,
      '两张挨在一起的票',
      '车轮一响，小霁踮起脚，往爹的帽子里装满了北岭的新雪。\n老梁在下车时把帽子摘下来。「上回也是这样顺着脖子淌吗？」\n「这回多了一根松针！」'
    )
  }
  const o: Options = {}
  let text = '左边靠窗，右边是走道。小霁想看雪，老梁得腾出一只手给女儿递杯子，另一只手一直拿着壶。'
  if (!p.saltSeat) Object.assign(o, { right: '小霁坐右座，父亲坐左座', left: '小霁坐左座，父亲坐右座' })
  else if (!p.saltHand) Object.assign(o, { jug: '父亲右手拿壶，左手递杯', cup: '父亲左手拿壶，右手递杯' })
  else {
    const good = p.saltSeat === 1 && p.saltHand === 1
    text +=
      '\n' +
      (p.saltSeat === 2
        ? '父亲挡住了窗，小霁站起来也看不见。'
        : p.saltHand === 2
          ? '水壶隔在中间，父亲得把两只手交叉起来。'
          : '窗边能看雪，水杯也刚好递到她手里。')
    Object.assign(o, { swap: '调换小人座位', switch: '换手拿壶' })
    if (good) o.stamp = '给两张票盖印，一起看雪'
  }
  if (p.saltSeat) text += '\n左窗 ｜ ' + (p.saltSeat === 1 ? '小霁　老梁' : '老梁　小霁') + ' ｜ 走道'
  if (p.saltHand) text += p.saltHand === 1 ? ' · 左杯右壶' : ' · 左壶右杯'
  return ask(s, 'saltTickets', '上车板 · 试摆小人', text, o)
}

const fabrics = ['硬边布挡直风', '兜底布接过堂风', '针孔布对准王城']
const facing = ['north', 'south', 'se']

function relay(s: GameState, id: string, a: string) {
  const f = s.flags,
    p = s.puzzle
  if (id === 'saltPeg') {
    if (f.relaySaltHook) return note(s, '只剩一根绳', '卸下的暗钩还在。旧杆悄无声息。')
    if (a !== 'remove')
      return ask(s, id, '旧杆下的暗钩', '朔已经掐住了新绳，旧杆下还有只暗钩，一下接一下地替人拨针。', {
        remove: '摘掉暗钩'
      })
    f.relaySaltHook = true
    return note(s, '旧杆静了', '从这里起，能牵动铜针的只剩你们手里这一根绳。')
  }
  if (f.relaySaltSent) return note(s, '小霁的耳朵', '三块布都收了起来。那只画得很大的耳朵，被朔卷在最外面。')
  check(canRelay(s, 'salt'), '这次接力已经结束')
  const panel = (text: string, o: Options) => ask(s, 'saltRelay', '风里的门', text, o)
  if (roaming(s) && !f.relaySaltPoles) {
    if (a !== 'plant')
      return panel('封井石旁还留着三个浅坑。朔把换水车上的旧杆递给你。', { plant: '沿原坑插回三根杆' })
    f.relaySaltPoles = true
  }
  const cloth = p.relaySaltCloth || 0
  if (cloth < 3) {
    const put = facing[cloth] === a
    if (put) p.relaySaltCloth = cloth + 1
    const next = put ? cloth + 1 : cloth
    if (next < 3) {
      const wrong =
        a === 'west'
          ? '照平日朝西一张，布立刻贴倒。'
          : a && a !== 'plant' && !put
            ? [
                '硬边没迎上来风，整块布向后翻。',
                '兜口还没张开，布底就被吹扁了。',
                '杆子上没有针座，布孔找不到着力点。'
              ][cloth]
            : ''
      return panel(
        wrong +
          '井边旗头向南。东南是王城，那根杆上套着刻方向的铜针。\n已立 ' +
          next +
          ' / 3 · ' +
          fabrics[next],
        { west: '朝西', se: '朝东南', south: '朝南', north: '朝北' }
      )
    }
  }
  if (a === 'clip') f.relaySaltClip = true
  if (!f.relaySaltClip)
    return panel(
      (a === 'lip' ? '软兜一牵就瘪，得找块硬布。' : '') +
        '北面挡风，南面兜风，东南有针。先给绳头找个稳当的落脚点。',
      { lip: '扣住兜底', clip: '扣在硬边下方' }
    )
  if (a === 'thread') f.relaySaltThread = true
  if (!f.relaySaltThread) return panel('风撑起整只耳朵，针孔张开。', { thread: '把另一端穿过针孔' })
  if (a === 'straight') f.relaySaltLine = true
  if (!f.relaySaltLine)
    return panel(
      (a === 'slack' ? '绳子垂得碰不着针。' : a === 'tight' ? '针被勒住了，动弹不得。' : '') +
        '针得有一指余地才能传振。',
      { slack: '松垂', tight: '勒死', straight: '拉直，留一指' }
    )
  if (!f.relaySaltEcho) {
    if (a !== 'hold')
      return panel('东南杆已在振动，旁边三个旧杆也同时报了平安。', { hold: '请朔按住一小截绳' })
    f.relaySaltEcho = true
    return note(s, '多出来的声音', '手底下那根绳不动了，旧杆却还在报平安。朔「替我摸一摸旧杆底下。」')
  }
  if (!f.relaySaltHook) return note(s, '多出来的声音', '得把旧杆的动静隔开。顺绳摸到旧杆底。')
  return send(s, a)
}

function send(s: GameState, a: string) {
  const p = s.puzzle,
    first = s.journey!.relays[0]
  // 离开井边后别处可能先寄来信。保留搭帐和摘钩，只重排要送出的四格。
  const from = first === 'harbor' ? 2 : first === 'grove' ? 3 : 0
  const changed = p.relaySaltFrom !== from
  if (changed) {
    p.relaySaltFrom = from
    p.relaySaltBeat = 0
  }
  const panel = (text: string, o: Options) => ask(s, 'saltRelay', first ? '接住来信' : '请朔起头', text, o)
  if (from) {
    const line = from === 2 ? '雾港　1 开　2 空　3 半窗　4 开' : '林海　1 高　2 低　3 空　4 低'
    if (a === 'gap' + from) p.relaySaltBeat = from
    if (!p.relaySaltBeat)
      return panel(
        (changed
          ? '井边收到一条新信。照这封信的空处接手。\n'
          : a
            ? '敲在了别人的声音上。松手，再看留白处。\n'
            : '') +
          line +
          '\n在哪一格拉绳？',
        { gap1: '第 1 格', gap2: '第 2 格', gap3: '第 3 格', gap4: '第 4 格' }
      )
    if (a !== 'release')
      return panel(line + '\n你在第 ' + from + ' 格拉住绳。针尖只敲了一下东南杆。', {
        release: '松手，让王城方向的针牌翻开'
      })
  } else {
    const steps = ['pull', 'loose', 'pull', 'press']
    const beat = p.relaySaltBeat
    if (a === steps[beat]) p.relaySaltBeat++
    if (p.relaySaltBeat < 4) {
      const feedback = a && a !== steps[beat] ? '针尖和朔的手指错开了。这一格再来。' : ''
      return panel(
        feedback +
          '朔握拳，松手，再握拳，最后把手压在绳上，铜针停住。\n第 ' +
          (p.relaySaltBeat + 1) +
          ' 格 · ' +
          ['起手', '紧', '紧 · 松', '紧 · 松 · 紧'][p.relaySaltBeat],
        { pull: '拉紧', loose: '放松', press: '按住留空' }
      )
    }
    if (a !== 'send')
      return panel('1 紧　2 松　3 紧　4 空\n朔的手还按在绳上，等下一家把空着的那一格接过去。', {
        send: '请朔把四格亲手送出'
      })
  }
  completeRelay(s, 'salt')
  s.flags.relaySaltSent = true
  return note(
    s,
    '风里的门',
    (from ? '东南杆上的针牌翻开，朝着王城。' : '铜针在第四格停住，等着另一头的人。') +
      '朔收好三块布，只把小霁画的耳朵卷在外面。「以后谁说我听不见，就把这个挂上。」'
  )
}

function interact(s: GameState, id: string, a: string) {
  const f = s.flags
  check(s.map === 'salt' && visible(s, id), '请回到白盐原再试')
  if (homes.includes(id)) return house(s, id, a)
  if (evidence.includes(id)) return copper(s, id, a)
  if (sites.includes(id)) return plot(s, id, a)
  switch (id) {
    case 'saltStation':
    case 'saltCart':
    case 'saltShuo':
    case 'saltStove':
      return camp(s, id, a)
    case 'saltRope':
      return rope(s, a)
    case 'saltHook':
      return hook(s, a)
    case 'saltHerd':
      return herd(s, a)
    case 'saltShoes':
    case 'saltBench':
      return shoes(s, id, a)
    case 'saltSeam':
      return seam(s, a)
    case 'saltCarrier':
      if (a === 'give') return tea(s)
      if (f.saltTea) return note(s, '送水人', '「一整天没漏。我还试着倒挂了一回。」')
      return ask(s, id, '送水人', '送水人低头打量着自己的湿衣襟。', { give: '交还补好的袋子' })
    case 'saltTrack':
    case 'saltSignal':
    case 'saltPouch':
    case 'saltShelter':
      return path(s, id, a)
    case 'saltSample':
      if (a === 'check') f.saltSample = true
      if (!f.saltSample)
        return ask(
          s,
          id,
          '炉边旧帐',
          '朔挑起帐门。「先记住咱们家的人怎么睡觉，才能知道他们把家安在哪儿。」',
          { check: '比一比桩脚、炉灶和旧发水单' }
        )
      return note(
        s,
        '两条验地规矩',
        '睡人的帐必生火，有灶灰和挡灰石。窄门帐是四个圆孔、一对扁孔。货棚也有扁孔，但不生火。\n旧发水单背后画了窄门和两块睡垫。'
      )
    case 'saltMap':
      return compare(s, a)
    case 'saltDoor':
      return door(s, a)
    case 'saltPoles':
      return poles(s, a)
    case 'saltDitch':
      return ditch(s, a)
    case 'saltWind':
      return wind(s, a)
    case 'saltPractice':
      return practice(s, a)
    case 'saltBeast':
      if (a === 'touch') f.saltLamp = true
      if (f.saltLamp) return note(s, '灯下的宽蹄', '老兽把灯架拢在颈甲下面。第一次沙袭由它替你挡。')
      return ask(s, id, '温热的颈甲', '它又屈下前膝，等一只手从下巴挠到耳根。', {
        touch: '摸摸颈甲，请它卧在灯下'
      })
    case 'saltLan':
      return mother(s, a)
    case 'saltLiang':
    case 'saltFamily':
      return father(s, id, a)
    case 'saltCases':
      return luggage(s, a)
    case 'saltJi':
      return daughter(s, a)
    case 'saltCurtain':
      if (a === 'leave') return travel(s, 'salt', 'saltDoor')
      return ask(s, id, '内帘', '向外看，西边是水槽，东边是车道。', { leave: '回到东门外' })
    case 'saltTickets':
      return tickets(s, a)
    case 'saltNeedle':
      return needle(s, a)
    case 'saltWell':
    case 'saltWater':
    case 'saltSpring':
    case 'saltDune':
      return water(s, id, a)
    case 'saltRelay':
    case 'saltPeg':
      return relay(s, id, a)
    default:
      throw new ApiError('请重新选择白盐原地点')
  }
}

export function enter(s: GameState, id: string) {
  interact(s, id, '')
}

export function advancePanel(s: GameState, p: Panel, choice: string) {
  if (p.point === 'saltAside') return
  check(choice, '请重新选择地点')
  interact(s, p.point, choice)
}
