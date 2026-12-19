import type { GameState, Landmark, MapId } from './game'

export const ROOM_NAMES = {
  shop: '松果杂货铺',
  baker: '面包坊',
  elder: '村长家',
  chime: '钟匠小屋',
  inn: '旅人之家',
  post: '邮差家',
  machine: '水轮机房',
  grain: '粮仓'
}
export type RoomId = keyof typeof ROOM_NAMES
export const ROOM_IDS = Object.keys(ROOM_NAMES) as RoomId[]
export const roomMap = (room: RoomId): MapId => (room === 'machine' || room === 'grain' ? 'mill' : 'village')

// 店主、面包师沿用原来的交互和任务记录。每间屋子独立验证交互对象。
export const ROOM_ITEMS = {
  shop: { shop: '店主', mirror: '试衣镜' },
  baker: { baker: '面包师', breadShelf: '面包架' },
  elder: { villageMap: '旧地图', album: '旧相册' },
  chime: { sampleBell: '样钟', letterTray: '钟匠信匣' },
  inn: { hearth: '围炉夜话', guestbook: '留言簿' },
  post: { mailbag: '错投的信', sorting: '信格' },
  machine: { gears: '齿轮模型', gauge: '水位尺' },
  grain: { pawMarks: '麦粒小径', gnawed: '破口的粮袋' }
}
export const ROOM_POINTS: Record<string, Landmark> = {}
export const DOORS: Record<string, RoomId> = {}
const interiors: Record<string, RoomId> = {}
for (const room of ROOM_IDS) {
  const map = roomMap(room)
  const door = room + 'Door',
    exit = room + 'Exit'
  DOORS[door] = room
  ROOM_POINTS[door] = { id: door, map, kind: 'exit', name: ROOM_NAMES[room] }
  interiors[exit] = room
  ROOM_POINTS[exit] = { id: exit, map, kind: 'exit', name: '出门' }
  for (const [id, name] of Object.entries(ROOM_ITEMS[room])) {
    interiors[id] = room
    ROOM_POINTS[id] = {
      id,
      map,
      name,
      kind: id === 'shop' ? 'shop' : id === 'baker' ? 'npc' : 'object'
    }
  }
}

export function roomVisible(s: GameState, id: string) {
  return interiors[id] === s.room
}

export function roomObjective(s: GameState) {
  const room = s.room!
  if (room === 'post' && s.flags.mailbag && !s.flags.mailDelivered)
    return { text: '出门去广场西边的钟匠小屋送信', ids: ['postExit'] }
  if (room === 'chime' && s.flags.mailbag && !s.flags.mailDelivered)
    return { text: '把信放进钟匠的信匣', ids: ['letterTray'] }
  if (room === 'grain' && s.flags.pawMarks) return { text: '沿着麦粒找找牙印', ids: ['gnawed'] }
  const text: Record<RoomId, string> = {
    shop: '到柜台选购，或在镜前试穿',
    baker: s.flags.baker
      ? '和面包师聊聊今天的早餐'
      : s.items.flour
        ? '交给面包师一袋月麦粉'
        : '问问面包师需要什么',
    elder: '在旧地图上找村南的小路',
    chime: '试着敲响样钟',
    inn: s.party.length > 1 ? '和伙伴坐在炉边' : '翻一翻旅人的留言簿',
    post: s.flags.mailDelivered ? '看看邮差留下的字条' : '检查被送错的信',
    machine: '试转水轮模型',
    grain: '追踪散落的麦粒'
  }
  const id = room === 'inn' && s.party.length === 1 ? 'guestbook' : Object.keys(ROOM_ITEMS[room])[0]
  return { text: text[room], ids: [id] }
}

export function mailQuest(s: GameState) {
  return {
    name: '没有门牌的信',
    done: !!s.flags.mailDelivered,
    text: s.flags.mailDelivered
      ? '钟匠收到了信，旧摆钟又走起来了。'
      : s.flags.mailbag
        ? '广场西边 · 把画着铜钟的信放进钟匠信匣'
        : '晨曦村南 · 去邮差家看看'
  }
}
