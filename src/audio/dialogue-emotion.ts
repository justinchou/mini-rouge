import type { Panel } from '../../shared/game'
import type { Speaker } from '../dialogue'

export type Emotion = 'neutral' | 'warm' | 'question' | 'alarm' | 'sad'

export function dialogueEmotion(
  speaker: Speaker,
  text: string,
  { point, step }: Pick<Panel, 'point' | 'step'>
): Emotion {
  // 开场的称呼可能是玩家自取的名字。公鸡的笑话和游侠故作正经的回答都没有感叹号。
  if (point === 'elder' && speaker === 'elder') {
    if (step === 0) return 'question'
    if (step === 2) return 'sad'
    if (step === 3 || step === 9) return 'warm'
  }
  if (point === 'net') {
    if (step === 0) return 'alarm'
    if (speaker === 'ranger' && (step === 2 || step === 8)) return 'warm'
    if (speaker === 'ranger' && step === 6) return 'sad'
  }
  if (point === 'gate' && step === 2) return 'warm'
  if (point === 'dragonIntro' && step >= 1 && step <= 3) return 'sad'
  if (point === 'ending' && (step === 6 || step === 8 || step === 11)) return 'warm'

  // 混排对白可能保留姓名前缀。只看本人的引语，避免把署名或回忆里提到的「救命」当作呼救。
  const line = text.trim().replace(/^[^「“，。！？]*[「“]([^」”]*)[」”][。！？，]?$/, '$1')
  if (/(^|[。！？，…])(救命|当心|小心|危险|快跑|别动|快躲|先别过来|别碰|糟糕|不好了|呀！)/.test(line))
    return 'alarm'
  if (/遇见麻烦了|水太烫|惊醒了铜像|井眼明明停了|看着点我的鞋|等等我！/.test(line)) return 'alarm'
  if (/不记得了|想不起|忘了该|又忘一次|没在队尾见到|左翅受伤了|偷偷擦了一把眼睛|对不起|好难过/.test(line))
    return 'sad'
  if (speaker === 'capitalWen' && /她的声音|不知道她怎么叫我/.test(line)) return 'sad'
  if (/[？?]|咦[，！]|奇怪[，。]/.test(line)) return 'question'
  if (/^(早安|好消息|成交|听到了|对啦|哈哈|呵呵)|谢谢|多谢|太好了|齐啦|真漂亮|开玩笑的/.test(line))
    return 'warm'
  if (/刚刚好！|下班了，回家吧|都领到早餐啦|笑得差点|总算能|一个也没少|这回多了一根松针/.test(line))
    return 'warm'
  return 'neutral'
}
