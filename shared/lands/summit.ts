import type { GameState, Landmark, Pos } from '../game'
import { support } from '../combat'
import { ENDING_NAMES, type Ending, type Region } from '../journey'

function point(
  id: string,
  name: string,
  x: number,
  z: number,
  kind: Landmark['kind'] = 'puzzle'
): Landmark & Pos {
  return { id, name, x, z, kind, map: 'summit' }
}

// 同一座山脊上只铺出所选工地。下山后在原村落的街道上走完最后一程。
export const points: (Landmark & Pos)[] = [
  point('summitRoll', '雨棚下的名单', 0, 12),
  point('summitFire', '整备营火', 4, 6, 'rest'),
  point('summitLan', '阿澜', -9, 13, 'npc'),
  point('summitBeam', '弯道的水光', -9, 9),
  point('summitQing', '青禾', -4, 10, 'npc'),
  point('summitBell', '过门的铃索', -4, 6),
  point('summitShuo', '朔', 9, 13, 'npc'),
  point('summitTent', '背风的一侧', 9, 9),
  point('summitJoint', '来路交接处', 0, 8),
  point('summitBook', '封印台的交班簿', 0, 4),
  point('summitDrill', '四个掌位', 4, 2),
  point('summitHull', '三条船的水痕', -6, 3),
  point('summitRings', '船腰的担架扣', -9, -1),
  point('summitHigh', '上岗的方牌', -9, 0),
  point('summitLow', '下岗的火把', 9, 0),
  point('summitTurn', '山腰转角', -2, 2),
  point('summitFlag', '下岗的旗绳', 7, -3),
  { ...point('summitWatch', '末班交接', 0, -2, 'enemy'), monster: 'sealKeeper' },
  point('summitRelease', '铜门内外', -4, -4),
  point('summitStone', '旧界碑', -9, 4),
  point('summitPost', '试路信箱', -5, 2),
  point('summitMud', '西岸软滩', -10, -1),
  point('summitSpan', '河心双墩', 1, 1),
  point('summitRise', '东岸水尺', 10, -1),
  point('summitCargo', '船尾料架', 8, 3),
  point('summitModel', '渡口沙盘', 4, 1),
  point('summitSigns', '沙盘岔口', 4, -3),
  { ...point('summitRoad', '铺到河心的路', 0, -3, 'enemy'), monster: 'ferryWinch' },
  point('summitPass', '西岸桌边', -7, -3),
  point('summitPedlar', '新路牌', -3, -5),
  point('summitReceipt', '第一位过路人', 8, -4, 'npc'),
  point('summitUp', '上游潮尺', -9, 3),
  point('summitDown', '下游门楣', 9, 3),
  point('summitTides', '六块潮板', 0, 3),
  point('summitAsk', '发问信号窗', -7, 0),
  point('summitReply', '回话信号窗', 7, 0),
  point('summitChart', '孩子的潮图', 3, -2),
  { ...point('summitTide', '只开一潮', 0, -3, 'enemy'), monster: 'tideGate' },
  point('summitDates', '三块潮牌', 8, -4),
  point('summitCalendar', '两边的日历', -6, -4),
  point('summitRecords', '旧室露台', 0, 4),
  point('summitMirrors', '渡工的两面镜', -6, 2),
  point('summitHeads', '双线读头', 6, 2),
  point('summitSafety', '代答保险', 0, 0),
  point('summitWest', '西碑', -10, -2),
  point('summitNorth', '北碑', 0, -5),
  point('summitEast', '东碑', 10, -2),
  { ...point('summitDrum', '越过空岗', 0, -2, 'enemy'), monster: 'replyDrum' },
  point('summitAnswer', '铜片下的空岗', 5, -4),
  point('summitSign', '无名木牌', -3, -8),
  point('summitLoop', '望得见家的路', 2, -9, 'exit'),
  point('summitLamp', '空着的灯座', -1, -10),
  point('summitGuide1', '第一段山路', -6, -12),
  point('summitGuide2', '第二段山路', 0, -13),
  point('summitGuide3', '背风的山路', 5, -12),
  point('summitDescent', '下山的弯道', 9, -15, 'exit'),
  point('summitGate', '北门的阿谷', -1, -6.82, 'npc'),
  point('summitPalm', '屋檐下的两条龙', -3, 0),
  point('summitDoor', '家门前的邮袋', 5, 2),
  point('summitMeal', '四只杯和一只盆', 5.5, 4.7)
]

export const fights = {
  watch: 'summitWatch',
  road: 'summitRoad',
  tide: 'summitTide',
  chorus: 'chorusDrum'
} as const
export const leaders = { harbor: '阿澜', grove: '青禾', salt: '朔' }
export const posts = {
  harbor: ['summitLan', 'summitBeam'],
  grove: ['summitQing', 'summitBell'],
  salt: ['summitShuo', 'summitTent']
}
export function guests(s: GameState) {
  const j = s.journey!
  return j.regions.filter((r) => j.choices[r])
}
export function guides(s: GameState) {
  const first = support(s).map((p) => p.id)
  return [...first, ...guests(s).filter((r) => !first.includes(r))]
}
export function helped(s: GameState, r: Region) {
  const c = s.journey!.choices
  if (r === 'harbor') return c.harbor === 'shore' ? '排队靠岸的船家' : '走偏的渡工'
  if (r === 'grove') return c.grove === 'post' ? '夜里滞留的行人' : '背药篓的一家'
  return c.salt === 'station' ? '换药的伤员' : '盐坡后的两个送水人'
}

const target = (text: string, ...ids: string[]) => ({ text, ids })

function work(s: GameState, ending: Ending) {
  const f = s.flags,
    ferry = s.journey!.core === 'ferry'
  const todo = (...ids: string[]) => ids.filter((id) => !f[id])
  switch (ending) {
    case 'watch':
      if (!f.summitBook) return target('到封印台，翻看交班簿的背面', 'summitBook')
      if (!f.summitDrill) return target('给四个人排练换手', 'summitDrill')
      if (ferry) {
        if (!f.summitHull) return target('比过水痕和船扣，挑一条船', 'summitHull')
        if (!f.summitRings) return target('安担架环，把名册上的人分两批', 'summitRings')
      } else {
        const both = todo('summitHigh', 'summitLow')
        if (both.length) return target('查看两处岗位，找出谁也看不见的地方', ...both)
        if (!f.summitTurn) return target('在转角把两边的信号接起来', 'summitTurn')
        if (!f.summitFlag) return target('带方牌回下岗，试收一次变旗', 'summitFlag')
      }
      if (!f.summitWatch) return target('换人守印，护送两批人', 'summitWatch')
      if (!f.summitRelease) return target('请同伴接班，让闻砚下台阶', 'summitRelease')
      break
    case 'road': {
      if (!f.summitStone) return target('到渡口找一块旧界碑', 'summitStone')
      if (!f.summitPost) return target('寄给自己一封试路信', 'summitPost')
      const banks = todo('summitMud', 'summitSpan', 'summitRise')
      if (banks.length) return target('在两岸和河心插量杆', ...banks)
      if (!f.summitCargo) return target('去船尾挑三件料', 'summitCargo')
      if (!f.summitModel) return target('在沙盘试搭，让水涨一次', 'summitModel')
      if (!f.summitSigns) return target('在歇脚处和接船处摆路标，请生人试走', 'summitSigns')
      if (!f.summitRoad) return target('运料施工，搭过河心', 'summitRoad')
      if (!f.summitPass) return target('独自回西岸，留下通行牌', 'summitPass')
      if (!f.summitPedlar) return target('给头一位过路人转路牌', 'summitPedlar')
      if (!f.summitReceipt) return target('追上货郎，认领试路信', 'summitReceipt')
      break
    }
    case 'tide': {
      const both = todo('summitUp', 'summitDown')
      if (both.length) return target('在上下游分别读一次水痕', ...both)
      if (!f.summitTides) return target('在潮板上找出通行的三格', 'summitTides')
      if (!f.summitAsk) return target('向第一扇窗要两种动作', 'summitAsk')
      if (!f.summitReply) return target('请第二扇窗改掉一个动作', 'summitReply')
      if (!f.summitChart) return target('试收回条，跟孩子画开关闸的图', 'summitChart')
      if (!f.summitTide) return target('按潮窗开门、过人和落闩', 'summitTide')
      if (!f.summitDates) return target('寄出下三次通行的日子', 'summitDates')
      if (!f.summitCalendar) return target('挑一个相见的日子，两边盖章', 'summitCalendar')
      break
    }
    case 'chorus': {
      if (!f.chorusRecords) return target('重放两地的来信，找出空位', 'summitRecords')
      if (ferry && !f.chorusMirrors) return target('让两道镜光落在同一口鼓上', 'summitMirrors')
      if (!ferry && !f.chorusHeads) return target('把两地信号接进不同的读头', 'summitHeads')
      if (!f.chorusSafety) return target('拉下总机的代答保险', 'summitSafety')
      const stones = ['West', 'North', 'East'].filter((k) => !f['chorus' + k]).map((k) => 'summit' + k)
      if (stones.length) return target('比对三块边碑，标出它们的假声', ...stones)
      if (!f.chorusDrum) return target('切断旧带，把光交给幼龙', 'summitDrum')
      if (!f.chorusAnswered) return target('把接上的那一拍送回去', 'summitAnswer')
    }
  }
}

export function objective(s: GameState): { text: string; ids: string[] } {
  const f = s.flags,
    ending = s.journey?.finale
  if (!ending || s.journey?.ending) return target('回信已经送达')
  if (!f.summitRoll) return target('去雨棚核对出发名单', 'summitRoll')
  const [first, second] = support(s)
  for (const { id, name, mark } of [first, second]) {
    if (id === second.id && !f.summitJoint) {
      if (f.summitDisconnected)
        return target('回到' + first.name + '的岗位，校正刚才的记号', posts[first.id][1])
      return target('让' + name + '接过' + first.name + '的记号', 'summitJoint')
    }
    const next = posts[id].find((k) => !f[k])
    if (next) return target('跟' + name + '接应路上的人 · ' + mark, next)
  }
  const task = work(s, ending)
  if (task) return task
  if (!f.summitSign) return target('村子就在山脚。在木牌旁留个记号', 'summitSign')
  if (!f.summitLoop) return target('试着走过下一个路口', 'summitLoop')
  if (!f.summitLamp) return target('让别人看见我们', 'summitLamp')
  for (const [i, r] of guides(s).entries()) {
    const id = 'summitGuide' + (i + 1)
    if (!f[id]) return target('沿着' + leaders[r] + '的记号下山', id)
  }
  if (!f.summitVillage) return target('穿过最后一个弯道', 'summitDescent')
  if (!f.summitGate) return target('在晨曦村北门跟上阿谷', 'summitGate')
  if (!f.summitPalm) return target('去看看屋檐下的铜片', 'summitPalm')
  if (!f.summitDoor) return target('走到家门口，翻过北岭的信封', 'summitDoor')
  return target('回早餐桌去', 'summitMeal')
}

export function visible(s: GameState, id: string) {
  const ending = s.journey?.finale
  if (!ending || s.journey?.ending) return false
  if (id === 'summitFire') return !s.flags[fights[ending]]
  return objective(s).ids.includes(id)
}

export function quests(s: GameState) {
  const end = s.journey?.finale
  if (!end) return []
  const f = s.flags
  const team = support(s)
  return [
    { name: '归途 · ' + ENDING_NAMES[end], text: objective(s).text, done: !!s.journey?.ending },
    {
      name: '谁来接我们',
      text: f.summitRoll
        ? team
            .map(
              ({ name, mark, id }) => name + ' · ' + mark + (f[posts[id][1]] ? '，接到' + helped(s, id) : '')
            )
            .join(' → ')
        : '雨棚里有一本出发名单。',
      done: !!f.summitRoll && team.every(({ id }) => !!f[posts[id][1]])
    }
  ]
}
