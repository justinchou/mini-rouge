import type { GameState, Panel } from '../../shared/game'
import { claimEncounter } from '../../shared/balance'
import { roleName } from '../../shared/roles'
import { availableRoutes, replies, ridgeReply, routes } from '../../shared/lands/ridge'
import { begin } from '../battle'
import { check, ApiError } from '../errors'
import { checkpoint, show, travel, unlockKeepsake } from '../journey'
import { add, consume, rest, reward } from '../party'

type Options = Record<string, string>

function ask(s: GameState, point: string, title: string, text: string, options: Options, step = 0) {
  show(s, point, title, text, {
    kind: 'puzzle',
    canClose: true,
    step,
    choices: Object.entries(options).map(([id, label]) => ({ id, label }))
  })
}

function note(s: GameState, title: string, text: string) {
  show(s, 'ridgeAside', title, text)
}

function breakfast(s: GameState, action: string) {
  const f = s.flags
  if (action === 'paw') {
    f.ridgePaw = true
    return note(s, '红色的签名', '幼龙舔了舔指尖的果酱，在信封背面按下一只比邮戳还大的爪印。')
  }
  if (f.ridgeBreakfast) {
    if (f.ridgeSeat)
      return note(s, '午班的客人', '禾婶和石伯并肩坐在长凳上。一个人撕开饼，另一个就开始讲笑话。')
    if (!f.ridgePaw && !f.ridgeStamp)
      return ask(s, 'ridgeBreakfast', '桌边的幼龙', '幼龙用指尖蘸了蘸果酱，眼巴巴地看着空信封。', {
        paw: '请它签个名'
      })
    if (f.ridgeOpen) return note(s, '面包师', '北岭的车铃又响啦！我今天特地腾了半间仓房。')
    return note(s, '面包师', '信封借给你，欠条我得留好。山那边可还欠着两袋麦呢。')
  }
  const name = s.party[0].name
  if (!action)
    return show(
      s,
      'ridgeBreakfast',
      '第二天 · 多备一份早餐',
      '四只杯子，一盆清水。屋檐下落了一片巨大的影子。母龙用爪尖推开洗衣盆，幼龙从她身后挤了进来。脖子上的手印铜片闪闪发亮。'
    )
  if (action === 'wheat') {
    rest(s)
    add(s, 'ridgeEnvelope')
    f.ridgeBreakfast = true
    return note(
      s,
      '查无此村',
      '每封信背面都是同一天的退件章。面包师拆出馅饼铺的欠条。「上回借的两袋麦，等你们的车来就还。」\n' +
        '「欠条倒给我寄到了。村子给我寄没了。」\n' +
        name +
        '「借我信封用一天。我们去把地址改回来。」\n获得北岭退信封。早餐恢复了全队生命与魔力。'
    )
  }
  const text =
    action === 'read'
      ? '面包师「你昨天只说，多来一个小朋友。」\n' +
        name +
        '「它确实是最小的那个。」\n「那外面排队的是谁？」\n「……送它来的人。」'
      : action === 'sack'
        ? '你拍掉面袋上的浮粉，袋口绣着两支交叉的麦穗。'
        : '面包师把店牌翻过来。两支麦穗交叉在一起，和面粉袋上一模一样。'
  ask(
    s,
    'ridgeBreakfast',
    '给面包坊的退信',
    text + '\n幼龙叼来一袋信，齿印刚好绕过封蜡。哪一张该交给面包师？',
    { bell: '转过铜钟信封', wheat: '转过双麦穗信封', dove: '转过白鸽信封', sack: '查看面粉袋' }
  )
}

function station(s: GameState, point: string, action: string) {
  const f = s.flags
  if (action === 'rest') {
    rest(s)
    return note(s, '篝火边', '茶水刚好不烫了。全队的生命和魔力已完全恢复。')
  }
  if (action === 'snow') {
    f.ridgeSnow = true
    add(s, 'tea')
    return note(
      s,
      '谁把路铲回来的',
      '雪从阿谷靴底融出一个小水洼。\n「反正每次都得从这儿回来。不如顺手再铲一遍。万一有人从那头来呢？」\n禾婶往你手里塞了一杯星露茶。'
    )
  }
  if (action) {
    const stops: Record<string, string> = { pass: 'ridgeHome', south: 'ridgeFire', north: 'ridgeNorth' }
    if (action === 'village') return travel(s, 'village', 'ridgeGate')
    return travel(s, 'ridge', stops[action])
  }
  if (point === 'ridgeGate' && !f.ridgeBirds)
    return travel(s, 'ridge', f.ridgeLadder ? 'ridgeLadder' : 'ridgeHome')
  if (point === 'ridgeHome' && !f.ridgeBirds) return travel(s, 'village', 'ridgeGate')
  const options: Options = {}
  if (point === 'ridgeFire' || point === 'ridgeNorth') options.rest = '休息，恢复全队'
  if (point === 'ridgeFire' && f.ridgeWindow && !f.ridgeSnow) options.snow = '查看炉边的融雪'
  if (point !== 'ridgeFire') options.south = '南岸 · 驿站炉边'
  if (point !== 'ridgeNorth' && f.ridgeEscort) options.north = '北岸 · 邮车总站'
  if (point !== 'ridgeHome') options.pass = '回头坡 · 山口近道'
  if (point !== 'ridgeGate') options.village = '回晨曦村'
  const text =
    point === 'ridgeNorth'
      ? '从北面看得见晨曦村的炊烟。阿谷把车辕上三道挤在一起的刻痕描成了三支麦穗。'
      : point === 'ridgeFire' && !f.ridgeBell
        ? '禾婶「屋里就我一个。多烤一张？习惯了。先烤烤手吧，别冻着。」'
        : f.ridgeEscort
          ? '邮路已通，搭车不收钱。'
          : '木梯抄近道，直通南岸。'
  ask(s, point, f.ridgeEscort ? '北岭邮车' : '回头坡近道', text, options)
}

const marks = ['', '打成兔耳朵的布条', '雪里两道歪歪扭扭的车印', '界碑上一高一低的眉毛']

function slope(s: GameState, point: string, action: string) {
  const f = s.flags
  const lead = s.party[0]
  switch (point) {
    case 'ridgeCourier': {
      if (f.ridgeCourier) return note(s, '阿谷', '车上都是桥板。等我把北岸那封老信送了，再回头帮你们搬麦子。')
      if (action === 'letter') {
        f.ridgeCourier = true
        const story =
          s.journey?.keepsake === 'ticket'
            ? '\n「这两孔是我那把缺了口的钳子打的！我也给副座上那封信打过一张。禾婶写给石伯的，写的是明天，我却送了这么多年。」'
            : s.journey?.keepsake === 'knot'
              ? '\n「你带着的绳结和这邮袋上的一模一样。过去走盐路的人，怕少捆一件，总多打一个结。」'
              : ''
        return note(
          s,
          '邮差阿谷',
          '「半枚雪松印。这是北岸总站退的。上车吧，这趟路我闭着眼都能走。」阿谷把信封交还给你。' + story
        )
      }
      return ask(
        s,
        point,
        '车铃声从背后赶来',
        (lead.id === 'ranger'
          ? '阿谷瞧了眼邮戳。「北岭馅饼铺，错不了。」'
          : '诺尔「这油纸！师父总用它包馅饼，纸角得往里折两回。」') +
          '\n车辕上挤着三道短线，最末一刀把木头刻穿了。',
        { letter: '请阿谷核对退件章' }
      )
    }
    case 'ridgePass':
      if (f.ridgeProof) return note(s, '北岭界碑', '那条路还在绕圈。走歪松旁的旧辙吧。')
      if (f.ridgeLoop && !s.puzzle.ridgeMark) return note(s, '阿谷', '等一等，先在歪松附近留个记号。')
      travel(s, 'ridge', 'ridgeCourier')
      if (!f.ridgeLoop) {
        f.ridgeLoop = true
        return note(
          s,
          '怎么又是你',
          '界碑、歪松、山口。车铃又从背后响起。\n「上车吧，这趟路我闭着眼都……」\n阿谷从袖口拈下一根松针。「实话说，这是第四回了。」' +
            (s.journey?.keepsake === 'mirror' ? '\n小传讯镜里，北岸一盏灯正忽明忽暗。有人在试灯？' : '')
        )
      }
      f.ridgeProof = true
      return note(
        s,
        '还是这里',
        marks[s.puzzle.ridgeMark] +
          '，就在原来的地方。' +
          roleName(s, 'ranger') +
          '蹲下拨开积雪。三道车辙重合得像一条，只有一行旧辙在树根旁拐了弯。\n阿谷「好消息，我没走错路。」\n' +
          lead.name +
          '「坏消息呢？」\n「路走错了。」'
      )
    case 'ridgePine':
      if (f.ridgeShovel && !f.ridgePine) {
        f.ridgePine = true
        return note(s, '第一道铲痕', '树根下的凹槽比车轮还宽，边缘少了一小块。铲过的路一直通到工棚窗前。')
      }
      if (s.puzzle.ridgeMark)
        return note(s, '歪松', marks[s.puzzle.ridgeMark] + (f.ridgeProof ? '，还在老地方。' : '，再过一遍山口就知道了。'))
      if (!action)
        return ask(s, point, '给山路做个记号', '阿谷翻遍口袋，摸出一截粉笔和一条红布。', {
          cloth: '在歪松上系布',
          snow: '在雪里压车印',
          chalk: '给界碑画眉毛'
        })
      s.puzzle.ridgeMark = ['cloth', 'snow', 'chalk'].indexOf(action) + 1
      return note(s, '记住了', marks[s.puzzle.ridgeMark] + '。阿谷把车赶回界碑前。')
    case 'ridgeSign':
      if (f.ridgeSign) return note(s, '歪松下的岔路', '「南岸」两个字朝着木梯，再厚的雪也压不倒路牌了。')
      f.ridgeSign = true
      return note(
        s,
        '歪松下的岔路',
        '扶正倒下的路牌，露出「南岸」两个字。云隙里探出半截石桥，驿站烟囱里冒着白烟。'
      )
    case 'ridgeLadder':
      if (f.ridgeLadder) return note(s, '回头坡近道', '木梯架得很稳。循旧辙走，几步就能到南岸。')
      f.ridgeLadder = true
      travel(s, 'ridge', point)
      checkpoint(s, 'ridge')
      return note(
        s,
        '南岸旧驿站',
        '木梯落进雪里，连回山口。屋里忽然飞出一团白羽。两只雪翎鸟正争着叼走分信台上的铜夹。'
      )
    case 'ridgeShovel':
      f.ridgeShovel = true
      return note(
        s,
        '比车轮还宽的雪铲',
        (f.ridgeEscort ? '旁边多了一辆孩子们用雪堆的小邮车。' : '') +
          (f.ridgeSnow ? '阿谷的名字刻在铲柄上。' : '铲刃上崩了个口子。歪松底下也有一道这样的缺口。')
      )
  }
}

const signs: Record<string, [string, string, string]> = {
  ridgeBreadSign: ['wheat', '面包坊', '墙角的面袋绣着交叉的麦穗。'],
  ridgeChimeSign: ['bell', '钟匠小屋', '门楣上的小铜钟迎风摆动。'],
  ridgeLoft: ['dove', '驿站鸟棚', '梁头雕着一只白鸽。']
}

function hangSign(s: GameState, point: string, action: string) {
  const f = s.flags
  const [answer, place, clue] = signs[point]
  const sound = point === 'ridgeChimeSign' && f.mailDelivered ? '屋里传来熟悉的摆钟声。' : ''
  if (f[point]) return note(s, place, '新门牌在风里轻轻晃着。' + sound)
  if (action !== answer) {
    const options: Options = { bell: '挂铜钟', wheat: '挂双麦穗', dove: '挂白鸽' }
    for (const [id, [mark]] of Object.entries(signs)) if (f[id]) delete options[mark]
    return ask(s, point, '盖错的印 · ' + place, (action ? '钉孔对不上。' : '') + clue + sound, options)
  }
  f[point] = true
  if (!Object.keys(signs).every((id) => f[id])) return note(s, place, '小铜钉正好嵌进旧孔。' + sound)
  s.gold += 12
  add(s, 'ridgeCard')
  note(
    s,
    '盖错的印',
    '三只门牌都物归原主。阿谷从随车的酬金袋里数出十二枚金币，夹在一张印花明信片里。' + sound
  )
}

function birds(s: GameState, point: string, action: string) {
  const f = s.flags
  if (point === 'ridgeLoft') {
    if (f.ridgeBirds) return hangSign(s, point, action)
    if (action !== 'beam')
      return ask(
        s,
        point,
        '幼鸟的家',
        action ? '幼鸟仍探着头，朝上方的屋梁叽叽直叫。' : '最高的横梁上，几根巢草还在风里颤。',
        {
          box: '垫进木箱',
          beam: '送回屋梁',
          shelf: '铺在窗台'
        }
      )
    check(f.ridgeNest && !f.ridgeBirds, '先找到巢草')
    const income = claimEncounter(s, 'ridgeBirds', reward, add)
    return note(
      s,
      '雪翎鸟的误会',
      '大鸟松了口，' +
        roleName(s, 'healer') +
        '解开幼鸟脚上的麻绳。铜夹叮一声落地，内间伸出一把沾满面粉的锅铲。\n' +
        income
    )
  }
  if (action === 'fight') return begin(s, 'ridgeBirds')
  if (action === 'feet') f.ridgeFeet = true
  if (action === 'bag') {
    f.ridgeNest = true
    return note(s, '夹在袋口的巢草', '铜夹下压着一束巢草。幼鸟费力地仰着头，看向分信台后面的鸟棚。')
  }
  if (action === 'whistle')
    return note(
      s,
      '刻痕木哨',
      '一声短哨，老鸟落下来。它脚环上刻着「南岸」。它带回来的邮袋，原来是从自家门口寄出去的。'
    )
  const choices: Options = { fight: '赶走两只大鸟' }
  if (s.journey?.keepsake === 'whistle') choices.whistle = '吹木哨，看看脚环'
  if (!f.ridgeFeet) choices.feet = '查看鸟脚'
  else if (!f.ridgeNest) choices.bag = '检查袋口'
  ask(
    s,
    point,
    '雪翎鸟的误会',
    f.ridgeFeet
      ? '幼鸟的脚被麻绳缠住了！两只大鸟想啄开的，正是绳子另一头的袋口。'
      : '一只鸟冲向最前面的队员，另一只死死咬住邮袋上的铜夹。羽毛底下好像还有什么东西在动。',
    choices
  )
}

function desk(s: GameState, action: string) {
  const f = s.flags
  if (!f.ridgeBirds)
    return note(s, '缺角的值班簿', '抽屉里有几张残页，窗缝里的风一吹就散了。分信台上原本放着一把铜夹。')
  if (action === 'book') {
    f.ridgeDesk = true
    return note(
      s,
      '两个人的值班簿',
      '铜夹下的两行字合在一起。「一人摇三下，空下一格。隔山的人，只补这一格。」' +
        (f.ridgeBell ? '' : '\n禾婶「旧铃筒碰巧也能猜对。你肯定有人在听？」') +
        (f.ridgeLetter ? '\n今天添了一行新墨。「今日两岸有人，笑话已收到。」' : '')
    )
  }
  if (action === 'signs') {
    f.ridgeSigns = true
    return note(
      s,
      '盖错的印',
      '三只门牌被当成了寄来的印章。去钟匠小屋、面包坊和驿站鸟棚，看一看屋外还留下什么记号。'
    )
  }
  const options: Options = { book: f.ridgeDesk ? '重读值班簿' : '用铜夹夹起断页' }
  if (!f.ridgeSigns) options.signs = '接下三只脱落的门牌'
  const memory =
    s.party[0].id === 'ranger'
      ? '雷恩把盾翻过来给小鸟落脚，露出当年被小熊撞出的那道缝。'
      : roleName(s, 'hero') + '扶稳桌角。'
  ask(
    s,
    'ridgeDesk',
    '分信台',
    f.ridgeDesk
      ? '铜夹牢牢扣着值班簿。'
      : '脚上的麻绳解开了。' + memory + '铜夹碰得桌面叮当响，惊动了烤饼的禾婶。',
    options
  )
}

function chest(s: GameState, point: string) {
  if (s.flags[point]) return note(s, '打开的宝箱', '箱底只剩一束用来垫底的巢草。')
  s.flags[point] = true
  if (point === 'ridgeGearChest') return note(s, '棘齿轮', '棘爪可以咬住绳轮，替邮车挡一次漏拦。到台钳换装。')
  add(s, 'herb', 2)
  return note(s, '木梯背后', '箱角冒出一簇绿芽。获得回春草 ×2。')
}

export function enter(s: GameState, id: string) {
  handle(s, id, '', 0)
}

export function advancePanel(s: GameState, p: Panel, choice: string) {
  if (p.point === 'ridgeAside') return
  handle(s, p.point, choice || 'read', p.step)
}

// 点位先经共享可见性校验，操作只处理当前面板已展示的选项。
function handle(s: GameState, id: string, action: string, step: number) {
  switch (id) {
    case 'ridgeBreakfast':
      return breakfast(s, action)
    case 'ridgeGate':
    case 'ridgeHome':
    case 'ridgeFire':
    case 'ridgeNorth':
      return station(s, id, action)
    case 'ridgeChimeSign':
    case 'ridgeBreadSign':
      return hangSign(s, id, action)
    case 'ridgeCourier':
    case 'ridgePass':
    case 'ridgePine':
    case 'ridgeSign':
    case 'ridgeShovel':
    case 'ridgeLadder':
      return slope(s, id, action)
    case 'ridgeSlopeChest':
    case 'ridgeGearChest':
      return chest(s, id)
    case 'ridgeBirds':
    case 'ridgeLoft':
      return birds(s, id, action)
    case 'ridgeDesk':
      return desk(s, action)
    case 'ridgePhoto':
    case 'ridgeDrum':
      return inspect(s, id, action)
    case 'ridgeBell':
      return bell(s, action)
    case 'ridgeCable':
    case 'ridgeVise':
    case 'ridgeRack':
    case 'ridgeRivets':
      return workshop(s, id, action)
    case 'ridgeEscort':
      return bridge(s, action, step)
    case 'ridgeLetter':
    case 'ridgePress':
    case 'ridgeTrace':
      return north(s, id, action)
    case 'ridgeSeat':
      return seat(s, action, step)
    case 'ridgePost':
      return post(s, action, step)
    case 'ridgeFork':
      return fork(s, action)
    default: {
      const route = availableRoutes(s).find((r) => r.id === id)
      if (!route) throw new ApiError('这条路还没有开通')
      if (routes[s.puzzle.ridgeRoute - 1] !== route) return fork(s, route.map)
      delete s.puzzle.ridgeRoute
      travel(s, route.map)
    }
  }
}

function inspect(s: GameState, point: string, action: string) {
  const f = s.flags
  if (point === 'ridgePhoto') {
    if (action === 'pier') {
      f.ridgePhoto = true
      return note(
        s,
        '桥腹工棚',
        '合上半截桥墩的轮廓，照片里的楼梯正对着东边的小门！石桥早已塌了，旁边那副吊桥倒还立着。' +
          (f.ridgeBell ? '趁对岸有人，去看看能不能放下来。' : '隔岸没有人拉绳，光靠这头可放不下来。')
      )
    }
    if (f.ridgePhoto)
      return note(
        s,
        '桥腹工棚',
        '照片上的楼梯沿东边小门向下，折回桥头。老石桥中间那一段，只有在照片里才看得到了。'
      )
    return ask(
      s,
      point,
      '把旧照片举到窗前',
      (action ? '山口的界碑移过位，怎么也拼不上。' : f.ridgeBell ? '阿谷帮你擦净窗上的雾气。' : '') +
        '照片里完整的石桥横跨峡谷。现在窗外还留着半截桥墩，压着一角石阶。',
      {
        stone: '对正两岸界碑',
        pier: '对正石桥的桥墩'
      }
    )
  }
  const mage = roleName(s, 'mage')
  if (action === 'stop') {
    f.ridgeDrum = true
    const line =
      s.party[0].id === 'mage'
        ? '雷恩用盾撑住松开的齿轮。「这次我先问一句。它停下来以后，我能松手吗？」'
        : '莉娅把拨片画在水轮那一页旁，补上一句「先找停机的地方」。'
    return note(s, '空屋也会答铃', mage + '按住停杆，铃声少了一股。松开，指针又从头走了四格。\n' + line)
  }
  ask(s, point, '墙边的回铃筒', '三根线穿墙而过。拨片底下的远线根本没接上，指针却每走四格就响一次。', {
    stop: mage + '按住停杆，再松开'
  })
}

function bellRecords(s: GameState) {
  const f = s.flags
  return [
    f.ridgeTest2 && '■□■■　空 2  →  松枝 2　麦穗 2　羽毛 3',
    f.ridgeTest3 && '■■□■　空 3  →  松枝 2　麦穗 3　羽毛 3'
  ]
    .filter(Boolean)
    .join('\n')
}

function bell(s: GameState, action: string) {
  const f = s.flags
  const p = s.puzzle
  const askBell = (title: string, text: string, options: Options) => ask(s, 'ridgeBell', title, text, options)
  if (action === 'beat4') {
    f.ridgeBell = true
    return show(
      s,
      'ridgeBell',
      '北岸亮灯',
      '第四格铜片立起来。铃柄自己轻轻抬起，两座界碑上的刻线连成一条路。云散了，桥面还缺一段。\n石伯「禾姐？……你那边，饼是不是又烤焦了？」\n禾婶忙从火上挪开锅。锅里有两张饼。'
    )
  }
  if (action === 'signal') {
    f.ridgeSignal = true
    return note(
      s,
      '通行信号',
      '□■■■　这次停在第 1 格。北岸灯光一闪。\n石伯「听到了！上桥时摇铃，我下一轮就替你们叫住铜卫。」'
    )
  }
  if (action === 'later')
    return note(s, '禾婶', '你们先去修桥。出发前来得及约信号。就算忘了，也能在桥上观察石伯的旗语。')
  if (f.ridgeBell) {
    if (f.ridgeEscort || f.ridgeSignal)
      return note(
        s,
        '两岸铃房',
        (f.ridgeEscort
          ? '旧铃筒停了。对岸这次响起来的，是石伯讲新笑话的声音。'
          : '约好了，第一格停顿。上桥就能摇铃。') +
          '\n试线记录\n' +
          bellRecords(s)
      )
    const answer =
      action === 'read'
        ? '禾婶「你隔着这么大的山谷也闻得见？」\n石伯「闻不见。我刚想起来，你一接铃就忘了翻面。」\n'
        : ''
    return askBell(
      '要不要约个只用一次的通行信号？',
      answer + '现在试一次，上桥就能摇铃。也可以在桥上看旗语。',
      {
        signal: '现在试一次',
        later: '先去修桥'
      }
    )
  }
  if (action === 'wheat') f.ridgeWire = true
  if (f.ridgeWire) {
    const healer = roleName(s, 'healer')
    const line =
      s.party[0].id === 'healer'
        ? '雷恩裹住铠甲上会响的铁片。「母亲以前也这样，隔着墙敲门，等我回她一下。」'
        : s.party[0].id === 'hero'
          ? '诺尔差点抢答，赶紧捂住嘴，等那边先把话说完。'
          : ''
    const text = action.startsWith('beat')
      ? '两声撞在一起。石伯又举起三根手指，在最后一格摊开手掌。'
      : '麦穗线接通。' + healer + '举起灯，请北岸先出题。' + line
    return askBell(
      '轮到我们补一拍',
      text + '\n第 1 格　　第 2 格　　第 3 格　　第 4 格\n■ 响　　　■ 响　　　■ 响　　　□ 空',
      {
        beat1: '补第 1 格',
        beat2: '补第 2 格',
        beat3: '补第 3 格',
        beat4: '补第 4 格',
        replay: '再听一次'
      }
    )
  }
  if (action === 'test2') f.ridgeTest2 = true
  if (action === 'test3') f.ridgeTest3 = true
  const opts: Options = {
    test2: (f.ridgeTest2 ? '✓ 重放' : '') + '空第 2 格',
    test3: (f.ridgeTest3 ? '✓ 重放' : '') + '空第 3 格'
  }
  let hint = '摇三下，空一格。看看哪根线只补你空出的那一格。\n■ 响　□ 空'
  if (f.ridgeTest2 && f.ridgeTest3) {
    Object.assign(opts, { pine: '接松枝', wheat: '接麦穗', feather: '接羽毛' })
    hint = '哪一根线两次都刚好补上了空格？'
    if (action === 'pine' || action === 'feather') {
      p.ridgeMistakes = Math.min((p.ridgeMistakes || 0) + 1, 2)
      hint =
        action === 'pine'
          ? '空第 3 格，松枝却补了【2】。再比一次。'
          : '空第 2 格，羽毛却补了【3】。再比一次。'
    }
    if (p.ridgeMistakes >= 2) opts.overlay = '叠放两张记录'
    if (action === 'overlay') hint = '两次空拍从 2 变成 3。松枝两次都是 2，羽毛两次都是 3。'
  } else if (f.ridgeTest2 || f.ridgeTest3) {
    hint = '禾婶「有两个都接上了。你想让他们换个地方试试吗？」'
  }
  askBell('四格试线板 · 铜片立起的位置', hint + '\n' + bellRecords(s), opts)
}

function workshop(s: GameState, point: string, action: string) {
  const f = s.flags
  const ranger = roleName(s, 'ranger')
  const warrior = roleName(s, 'hero')
  switch (point) {
    case 'ridgeCable': {
      if (action === 'thread') {
        f.ridgeArrow = true
        return note(
          s,
          '学会牵引箭',
          ranger +
            '把细线射过铜环，阿谷将线尾接上粗绳。石伯用细线把粗绳拉过峡谷，系牢北端。南端的木桩却慢慢歪了。'
        )
      }
      if (!f.ridgeArrow) {
        const lamp =
          s.party[0].id === 'healer'
            ? s.party[0].name + '提灯照亮弓弦。'
            : '米娅提灯走在桥腹最前面。「每拐一次弯，最后的人都答我一声，好吗？」第二次转弯，她先回头照亮了大家。'
        return ask(
          s,
          point,
          '把承重绳送过峡谷',
          action === 'rope'
            ? '箭只飞了两步。阿谷拿帽子量了量。「两顶半。还差大概三百顶。」他跑去把绳子捡了回来。'
            : lamp + '\n阿谷扛来一盘比手腕还粗的绳子，旁边还剩一团细线。',
          {
            rope: '把粗绳挂在箭上',
            thread: ranger + '先射细线'
          }
        )
      }
      if (action !== 'shield')
        return ask(
          s,
          point,
          '南岸的锚点',
          action === 'wood'
            ? '绳一收紧，木桩连根翘了起来。好在旁边还有一道牢固的石槽。'
            : '承重绳拖着木桩一点点滑向谷底。旁边的石槽，正好能嵌进一面盾。',
          {
            wood: '在木桩上再绕一圈',
            shield: warrior + '把盾卡进石槽'
          }
        )
      f.ridgeAnchor = true
      return note(
        s,
        '学会协作 · 稳索',
        warrior +
          '用盾卡住石槽，' +
          ranger +
          '把绳尾绕过盾柄，阿谷拉紧最后一个结。\n两人各用一次行动，同时拉满牵引和卡住绞盘。阿谷送来普通绳轮。'
      )
    }
    case 'ridgeVise': {
      if (action === 'window') {
        f.ridgeWindow = true
        return note(s, '第二道铲痕', '窗下的雪刚铲过，浅浅一道，还留着铲刃的缺口。湿脚印往南岸炉边去了。')
      }
      if (action === 'plain' || action === 'ratchet') {
        f.ridgeRatchet = action === 'ratchet'
        return note(
          s,
          '阿谷拧紧最后一颗螺帽',
          f.ridgeRatchet ? '棘齿轮装好了，每场能自动挡住第一次漏拦。' : '换回普通绳轮。'
        )
      }
      const options: Options = {}
      if (f.ridgePine && !f.ridgeWindow) options.window = '对照工棚窗前的铲痕'
      if (f.ridgeGearChest && f.ridgeAnchor) {
        if (f.ridgeRatchet) options.plain = '换普通绳轮'
        else options.ratchet = '换棘齿轮'
      }
      const tool = f.ridgeAnchor
        ? '已装' + (f.ridgeRatchet ? '棘齿轮' : '普通绳轮') + '。'
        : '等南端系牢就能装上绳轮。'
      const text = tool + (f.ridgeGearChest ? '台钳随时能换回另一只。' : '上层的原料架后好像还有零件。')
      if (!Object.keys(options).length) return note(s, '工棚台钳', text)
      return ask(s, point, '工棚台钳', text, options)
    }
    case 'ridgeRack':
      if (!action)
        return ask(s, point, '折梯垂在头顶', '梯背留了一道和对岸一样的铜环。', {
          pull: ranger + '用牵引箭拉环'
        })
      f.ridgeRack = true
      return note(s, '折梯落地', '折梯一节一节展开，原料架后面露出一只小箱子。')
    case 'ridgeRivets':
      if (action === 'start') return begin(s, point)
      return ask(
        s,
        point,
        '工棚重新开工',
        '回铃筒突然带动了两台铆钉机！一台要拔走刚钉好的板，另一台正冲向前排。\n每轮压板一块，压住拨杆阻止拔板。固定三块或停掉两台机器，都能让桥面合拢。',
        {
          start: '上前保护施工'
        }
      )
  }
}

function bridge(s: GameState, action: string, step: number) {
  const f = s.flags
  const askBridge = (title: string, text: string, options: Options, round = 0) =>
    ask(s, 'ridgeEscort', title, text, options, round)
  if (!f.ridgeBridge) {
    if (!action)
      return askBridge('固定桥板 3 / 3', '阿谷把最后一根护栏系紧。断裂的旧石桥旁，两座石墩刚好能托住吊桥。', {
        lower: '扳下绞盘，放平吊桥'
      })
    f.ridgeBridge = true
    return note(
      s,
      '第一班邮车',
      '吊桥缓缓放平，阿谷把一封旧信系在空副座上。三只铜铃依次停下，封桥灯亮了。\n铜卫「对岸已无人值守。按例收桥。」\n石伯用力挥旗。阿谷「劳驾，先让那位没人的老先生把手放下来。他快把腰闪了。」'
    )
  }
  if (action === 'start') return begin(s, 'ridgeEscort')
  if (!action) {
    const tool = f.ridgeRatchet ? '棘齿轮能挡一次漏拦。' : '普通绳轮，靠大家亲手卡盘。'
    const signal = f.ridgeSignal ? '约好了，上桥就能摇铃。' : '还没约信号。可回铃房，或在桥上观察旗语。'
    return askBridge(
      '桥头 · 护送邮车',
      '每段攒满两点牵引，挡住收桥和横风。受阻两次就得退回。\n' + tool + signal,
      { drill: '在桥头演练', start: '护送第一班邮车' }
    )
  }
  // 在阿谷的模型车上排练，不操作背包或登记手铃情报。
  if (action === 'drill' || step === 1) {
    if (action !== 'observe' && action !== 'ring') {
      const options: Options = { observe: '先看对岸旗语' }
      if (f.ridgeSignal) options.ring = '按约定摇铃'
      options.wait = '等铜卫自己停手'
      return askBridge(
        '演练 · 桥头',
        (action === 'wait' ? '铜卫听不见阿谷喊话。' : '阿谷摆出一辆小木车。') +
          '两人拉索走完桥头。想让石伯帮忙，另一人现在怎么做？',
        options,
        1
      )
    }
    if (action === 'observe')
      return askBridge(
        '演练 · 桥心',
        '看清了！现在才能摇铃，下一轮才有回应。两个人拉索，一个人摇铃。铜卫这轮就要收桥，剩下一人呢？',
        {
          pull: '继续拉索',
          lock: '卡住绞盘'
        },
        2
      )
  }
  if (step === 2 && action !== 'lock') {
    return askBridge(
      '演练 · 桥心',
      '拉满也挡不住收桥。小木车退回桥心，再试一次。',
      { pull: '继续拉索', lock: '卡住绞盘' },
      2
    )
  }
  if (step === 3 && action === 'lock')
    return note(
      s,
      '演练结束',
      '车轮稳稳咬在桥上。最后一段风平了，石伯指挥铜卫搭手，一个队员拉索就够了。\n阿谷收起木车。「哪怕没约铃，咱们手动也过得去。」'
    )
  askBridge(
    '演练 · 风口',
    (step === 3 ? '横风刮翻了木车。' : '石伯应铃了！铜卫接手拉车。') +
      '风照样会刮。一个队员帮着拉索，另一个要怎么做？',
    { guard: '掩护队友', lock: '卡住绞盘' },
    3
  )
}

function north(s: GameState, point: string, action: string) {
  const f = s.flags
  if (point === 'ridgeLetter') {
    if (f.ridgeSeat) return note(s, '午班代班人', '他们俩搭同一班车去村里吃饭了。接班牌背面多了两只小鸟。')
    if (f.ridgeLetter)
      return note(
        s,
        '又到交班时',
        '「今天，两个人一起修钟……」石伯才刚开了个头，禾婶就笑弯了腰。当年的那个笑话，他们一直没能想起。'
      )
    if (action === 'give')
      return show(
        s,
        point,
        '迟到了许多年的明天',
        '石伯解开那封旧信。纸上只有一只小鸟和一句话。\n「我听完你那个笑话了。明天换我讲。」\n禾婶从南岸走过来，一眼就认出了自己的字。'
      )
    if (action === 'read') {
      f.ridgeLetter = true
      return note(
        s,
        '已送达',
        '禾婶「我还记得你来接班的时候，笑得差点掉下桥去。」\n石伯「我想不起那个笑话了。」\n「我也是。」她把多烤的那张饼分成两半。「今天倒有个新的。一个邮差，一早上翻了三次山……」\n阿谷「我能先把车停远一点吗？」'
      )
    }
    return ask(
      s,
      point,
      '北岸守铃人',
      '石伯攥着接班牌，背面密密麻麻全是小鸟。车停稳了，副座上那封信还在风里扑动。',
      {
        give: '解开旧信，交给石伯'
      }
    )
  }
  if (point === 'ridgePress') {
    if (f.ridgePress) return note(s, '晨曦村', '铜牌已移开。「晨曦村」三个字终于又在地址簿上露出来了。')
    if (!f.ridgeStamp) {
      if (action !== 'stamp')
        return ask(s, point, '地址簿', '「晨曦」开头的那行被整块铜牌遮住了。旁边的验印槽上有半枚雪松。', {
          stamp: '塞入面包坊的退信封'
        })
      check(s.items.ridgeEnvelope > 0, '还缺一只退信封')
      f.ridgeStamp = true
    }
    if (action === 'lift') {
      f.ridgePress = true
      add(s, 'ridgePrint')
      return note(
        s,
        '两个年代的痕迹',
        '铜牌后露出一截传讯支线。断口内侧有合拢的钳齿印，外侧早已生了绿锈。有人从屋内剪断了它。\n拓下剪痕。墙边的记录鼓还在转。'
      )
    }
    return ask(
      s,
      point,
      '自动退件章',
      (f.ridgePaw ? '阿谷先在签收人一栏按了个墨爪。' : '') +
        '雪松两半合拢，「查无此村」的凹口分毫不差。阿谷抽回信封。',
      { lift: '移开铜牌，拓下背面的痕迹' }
    )
  }
  if (f.ridgeTrace) return note(s, '记录鼓', '山壁仍在轻颤。谁剪断了这根线？山腹里又是谁在发信？')
  if (action !== 'last')
    return ask(
      s,
      point,
      '不靠铜线的记录鼓',
      (action ? '第一圈的日期比这截绿锈还老。' : '') +
        '记录针紧贴山壁，靠震动刻痕。鼓心的年号早已磨平，鼓沿还粘着新铜屑。哪一道能记下最近的呼唤？',
      {
        first: '拓下内圈刻度',
        last: '拓下外圈刻度'
      }
    )
  f.ridgeTrace = true
  note(
    s,
    '新刻度',
    '锈迹是旧的，震痕却很新。' +
      s.party[0].name +
      '认出了那天的日子。正是幼龙坠山、晨钟失踪的那一天。\n阿谷「信号从山腹里来。先报个平安，我把旧路图找给你们。」'
  )
}

function seat(s: GameState, action: string, step: number) {
  const f = s.flags
  if (f.ridgeSeat) return note(s, '结伴出发', '两只票根挨在一起。留下代班的人，也在接班牌上添了一只小鸟。')
  if (!f.ridgeTickets) {
    if (action !== 'take')
      return ask(s, 'ridgeSeat', '第一班车的空座', '车座缝里露出了两角硬纸。', { take: '拾起两枚车票' })
    f.ridgeTickets = true
  }
  const choices: Options = { morning: '早班', noon: '午班', evening: '晚班' }
  if (step === 2 && action === 'noon') {
    f.ridgeSeat = true
    unlockKeepsake(s, 'ticket')
    return note(
      s,
      '纪念物 · 双孔车票',
      '咔哒两声。阿谷给午班票各打一个孔。\n石伯「这回你总肯坐下吃张热饼了吧？」\n禾婶把围裙解下来。「你请。」'
    )
  }
  let hint = ''
  let selected = step
  if (action === 'reset') selected = 0
  else if (step) hint = action === 'morning' ? '早班石伯没人替。' : '车次错开了。一起吃饭得坐同一班车。'
  else if (action === 'evening') hint = '晚班禾婶没人替。'
  else if (action === 'morning' || action === 'noon') selected = action === 'morning' ? 1 : 2
  if (selected) choices.reset = '把票都取下来'
  ask(
    s,
    'ridgeSeat',
    selected ? '石伯搭哪班？' : '给禾婶夹第一张票',
    hint +
      '\n替班表　禾婶 · 早、午　石伯 · 午、晚' +
      (selected ? '\n禾婶的票在' + (selected === 1 ? '早班' : '午班') + '。' : '\n想让两人坐同一班车回村。'),
    choices,
    selected
  )
}

function post(s: GameState, action: string, step: number) {
  if (s.flags.ridgeOpen)
    return note(s, '收寄', '「' + ridgeReply(s) + '」\n阿谷把信装进回程袋。袋口的结打了两次。')
  if (action === 'send') {
    check(
      s.flags.ridgeBell && s.flags.ridgeRivets && s.flags.ridgeEscort && replies[step - 1],
      '等第一班邮车到站再寄回信'
    )
    consume(s, 'ridgeEnvelope')
    add(s, 'ridgeMap')
    s.puzzle.ridgeReply = step
    s.flags.ridgeOpen = true
    travel(s, 'ridge', 'ridgeFork')
    checkpoint(s, 'fork')
    return note(
      s,
      '收寄 · 致晨曦村',
      '「' +
        ridgeReply(s) +
        '」\n阿谷盖好收寄章，把信放进回程袋。「我留在这里把邮路接起来。至于这张路图……你们看，上头已经有人在等了。」'
    )
  }
  if (action.startsWith('write')) {
    const index = Number(action.slice(5))
    return ask(
      s,
      'ridgePost',
      '把信放进回程袋？',
      '「' + replies[index - 1] + '」\n阿谷把邮戳悬在信封上。',
      {
        send: '交给阿谷收寄',
        change: '换一句'
      },
      index
    )
  }
  ask(
    s,
    'ridgePost',
    '在退信封背面写给面包师',
    '明天早上，他掀开门帘的时候，最想听哪句话？',
    Object.fromEntries(replies.map((text, i) => ['write' + (i + 1), text]))
  )
}

function fork(s: GameState, action: string) {
  const ready = availableRoutes(s)
  if (action) {
    const route = ready.find((r) => r.map === action)
    check(route, '这条路还没有开通')
    s.puzzle.ridgeRoute = routes.indexOf(route) + 1
    return note(
      s,
      '铅笔在图上画了一小道',
      route.path + '，前往' + route.name + '。\n路还长，想换方向，随时可以回到车辕旁。'
    )
  }
  const lines = routes.slice(0, 3).map((r) => r.name + '「' + r.note + '」')
  const options: Options = {}
  for (const r of ready) {
    const visited = s.journey?.visited.includes(r.map)
    if (r.map === 'capital') lines.push(r.note)
    options[r.map] = (visited ? '再访' : '追踪') + r.name
  }
  const directions = { harbor: '雾港 → 东', grove: '林海 → 西南', salt: '白盐原 → 东南' }
  const traced = s.journey?.regions.map((r) => directions[r])
  if (traced?.length) lines.push('方向线　' + traced.join('　'))
  if (!ready.length) return note(s, '三路坡 · 求助便条', lines.join('\n'))
  ask(s, 'ridgeFork', '三路坡 · 铺开旧路图', lines.join('\n'), options)
}
