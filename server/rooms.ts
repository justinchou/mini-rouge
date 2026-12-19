import { ITEMS, SHOP, type GameState, type Panel, type Role } from '../shared/game'
import { DOORS, ROOM_POINTS } from '../shared/rooms'
import { check } from './errors'

function show(s: GameState, point: string, text: string, choices: [string, string][] = [], step = 0) {
  s.panel = {
    point,
    title: ROOM_POINTS[point].name,
    kind: 'dialog',
    text,
    step,
    canClose: true,
    choices: choices.map(([id, label]) => ({ id, label }))
  }
}

function gearModel(s: GameState, turn = 0) {
  const n = ((s.puzzle.gears ?? 4) + turn + 8) % 8
  s.puzzle.gears = n
  const position = ['正北', '东北', '正东', '东南', '正南', '西南', '正西', '西北'][n]
  show(
    s,
    'gears',
    '白色辐条指向' +
      position +
      '。' +
      (n ? '把它转到北极星下。' : '咔哒！北极星和白色辐条对齐了。\n现在试试河边的大水轮吧。'),
    [
      ['plus', '顺推两格'],
      ['minus', '逆拉一格']
    ],
    n
  )
}

function tryOn(s: GameState, index: number, id?: string) {
  const a = s.party[index]
  const weapon = SHOP.find((k) => ITEMS[k].role === a.id)!
  const preview = id && ITEMS[id]
  let text = a.name + '站在镜子前。想试试哪一件？'
  if (preview && (preview.slot === 'weapon' || preview.slot === 'armor')) {
    const old = a[preview.slot]
    const stat = preview.slot === 'armor' ? '防御' : '攻击'
    const value = preview.slot === 'armor' ? a.def : a.atk
    text =
      a.name +
      ' · ' +
      (old ? ITEMS[old].name : '未装备') +
      ' → ' +
      preview.name +
      '\n' +
      stat +
      ' ' +
      value +
      ' → ' +
      (value + preview.power - (old ? ITEMS[old].power : 0)) +
      '　售价 ' +
      preview.price +
      ' 金币'
  }
  const choices: [string, string][] = [
    [weapon, ITEMS[weapon].name],
    ['cape', ITEMS.cape.name]
  ]
  if (s.party.length > 1) choices.push(['switch', '换人'])
  choices.push(['cancel', '结束试穿'])
  show(s, 'mirror', text, choices, index)
  if (id) s.panel!.preview = id
}

function campfire(s: GameState, role?: Role) {
  const mates = s.party.slice(1)
  if (!mates.length) return show(s, 'hearth', '只有火苗轻轻地响。炉边还有三把空椅子，等着未来的旅伴。')
  const mate = mates.find((a) => a.id === role)
  const lines = {
    hero: s.flags.healer
      ? '唱完那首歌，你们都没看见吧？盾牌背后，我偷偷擦了一把眼睛。'
      : '你留意到没？盾牌翻过来，正好能盛四个人的夜宵。',
    mage: s.flags.healer
      ? '我把琴声记在雷晶里了。等天亮，我们再一起听一遍。'
      : '水轮一停，我头一回听见自己的心跳。比那些齿轮还响！',
    healer: '幼龙的那两声呼唤，好像我小时候睡不着，轻轻敲妈妈的门。',
    ranger: s.flags.mage
      ? '水边那串小脚印，和森林里的像极了。它也在找回家的路。'
      : s.flags.bridge
        ? '吊桥放下来，邮差就能回家了。他家的炉火一定也这样暖。'
        : '应该给猎网挂上铃铛。下一个倒霉蛋就不必拼命喊救命了。'
  }
  show(
    s,
    'hearth',
    mate ? mate.name + '说，“' + lines[mate.id] + '”' : '松木噼啪作响。想听谁说说今天的事？',
    mates.map((a) => [a.id, a.name])
  )
}

export function enterRoomPoint(s: GameState, id: string): boolean {
  if (DOORS[id]) {
    s.room = DOORS[id]
    s.entry = s.room + 'Exit'
    s.position = null
    return true
  }
  if (!s.room) return false
  if (id === s.room + 'Exit') {
    s.entry = s.room + 'Door'
    delete s.room
    s.position = null
    return true
  }
  const f = s.flags
  switch (id) {
    case 'mirror':
      tryOn(s, 0)
      break
    case 'breadShelf':
      show(
        s,
        id,
        f.baker
          ? '金黄的面包排成一排，每个都用糖霜画着太阳。旁边贴着孩子们画的笑脸。'
          : '竹篮里只剩几粒面包屑。小纸条上歪歪扭扭写着，“明天的太阳面包，请给我留一个。”'
      )
      break
    case 'villageMap':
      show(
        s,
        id,
        '北边是村门。自广场向南走，穿过提灯和木栅栏之间的小路。\n西边的红顶是邮差家，东边的青顶是旅人之家。'
      )
      break
    case 'album':
      show(s, id, '照片里的孩子们趴在窗边等天亮。背面有一行褪色的小字，“第一次听见晨钟的那天。”')
      break
    case 'sampleBell':
      show(s, id, '两只小铜钟，一高一低。调音台边刻着月亮与小星星。', [
        ['call', '轻敲小钟'],
        ['answer', '拨响大钟']
      ])
      break
    case 'letterTray':
      if (f.mailDelivered) show(s, id, '信匣里放着一张字条。“谢谢你，送信的人。摆钟又走起来了。”')
      else if (f.mailbag)
        show(s, id, '信封上的小铜钟，正好与信匣的黄铜浮雕重合。', [['deliver', '把信投进去']])
      else show(s, id, '空信匣上刻着一口小铜钟。钟匠一直在等邮差的信。')
      break
    case 'hearth':
      campfire(s)
      break
    case 'guestbook':
      show(
        s,
        id,
        '“在这里，我终于喝到了热汤。如果你也独自赶路，别忘了给明天的朋友留一张椅子。”\n—— 一个路过的旅人'
      )
      break
    case 'mailbag':
      if (f.mailDelivered) show(s, id, '邮差留了张字条。“听见滴答声了吗？多亏有你帮忙。”')
      else if (f.mailbag) show(s, id, '信已经收好了。去广场西边，找找挂着小铜钟的屋子。')
      else
        show(s, id, '一封信被错投到了邮差自己家。门牌被雨水打湿，只看得出一口小铜钟。', [
          ['take', '帮忙送信']
        ])
      break
    case 'sorting':
      show(s, id, '邮差的速记：一口铜钟，广场西边的钟匠。两枚麦穗，广场东边的面包师。')
      break
    case 'gears':
      gearModel(s)
      break
    case 'gauge':
      show(s, id, '旧水位尺前三格满是泥沙，第四格的铜环亮得像星星。旁边写着，“水到此处，才好转轮。”')
      break
    case 'pawMarks':
      f.pawMarks = true
      show(s, id, '麦粒之间有一串细小的爪印，朝右边的破粮袋去了。')
      break
    case 'gnawed':
      show(
        s,
        id,
        f.rat
          ? '面粉鼠留下了一小撮麦粒。铁柄已经不在这里了。'
          : '粮袋上的门牙印旁有一条深深的拖痕。面粉鼠把开闸的铁柄拖过桥，往南岸去了！'
      )
      break
    default:
      return false
  }
  return true
}

export function roomChoice(s: GameState, p: Panel, choice: string): boolean {
  if (!s.room || !choice) return false
  switch (p.point) {
    case 'mirror':
      if (choice === 'cancel') s.panel = null
      else if (choice === 'switch') tryOn(s, (p.step + 1) % s.party.length)
      else tryOn(s, p.step, choice)
      break
    case 'hearth':
      campfire(s, choice as Role)
      break
    case 'sampleBell':
      show(
        s,
        p.point,
        choice === 'call' ? '✧　✧　两声清脆的呼唤。' : '━━　━━　━━　三声悠长的回应。',
        p.choices.map((c) => [c.id, c.label]),
        p.step + 1
      )
      s.panel!.cue = choice === 'call' ? 'call' : 'answer'
      break
    case 'mailbag':
      s.flags.mailbag = true
      show(s, p.point, '你把信轻轻收好。信格旁边写着，“铜钟，广场西边。”')
      break
    case 'letterTray':
      check(s.flags.mailbag && !s.flags.mailDelivered, '信已经送到了')
      s.flags.mailDelivered = true
      show(s, p.point, '信里是一根崭新的游丝。钟匠把它装回摆钟，屋子里响起了久违的滴答声。')
      break
    case 'gears':
      gearModel(s, choice === 'plus' ? 2 : -1)
      break
    default:
      return false
  }
  return true
}
