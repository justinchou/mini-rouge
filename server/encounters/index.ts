import type { GameState } from '../../shared/game'
import { Scene, type Round } from './round'
import { forecastRidge, resolveRidge } from './ridge'

export function forecastEncounter(s: GameState) {
  const r = new Scene(s)
  forecastRidge(r)
}

export function resolveEncounter(r: Round) {
  return resolveRidge(r)
}

export function resultText(id: string, won: boolean) {
  switch (id) {
    case 'ridgeBirds':
      return won ? '铜夹落回桌上。小鸟脚上的麻绳也解开了。' : '先打断啄袋，再护住被俯冲点名的人。'
    case 'ridgeRivets':
      return won ? '三块桥板都已钉牢，去桥头放下吊桥。' : '保住施工的人，另一人压住准备拔板的拨杆。'
    case 'ridgeEscort':
      return won
        ? '第一班邮车到岸了！去找石伯，递出那封旧信。'
        : '阿谷用安全索拉回了车。收桥和横风都得卡盘，漏拦时牵引会保留。'
  }
  return won ? '任务完成。' : '退后整备，再试一次。'
}
