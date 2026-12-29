import type { GameState } from '../../shared/game'
import { Scene, type Round } from './round'
import { forecastRidge, resolveRidge } from './ridge'
import { forecastRegion, resolveRegion } from './regions'
import { forecastCapital, resolveCapital } from './capital'
import { forecastStory, resolveStory } from './story'
import { forecastFinale, resolveFinale } from './finale'

export function forecastEncounter(s: GameState) {
  const r = new Scene(s)
  if (r.f.id.startsWith('summit') || r.f.id === 'chorusDrum') return forecastFinale(r)
  if (r.f.id.startsWith('ridge')) return forecastRidge(r)
  if (r.f.id.startsWith('capital')) return forecastCapital(r)
  if (r.f.id === 'relayGroveBattle' || r.f.id === 'outpostLamp') return forecastStory(r)
  forecastRegion(r)
}

export function resolveEncounter(r: Round) {
  if (r.f.id.startsWith('summit') || r.f.id === 'chorusDrum') return resolveFinale(r)
  if (r.f.id.startsWith('ridge')) return resolveRidge(r)
  if (r.f.id.startsWith('capital')) return resolveCapital(r)
  if (r.f.id === 'relayGroveBattle' || r.f.id === 'outpostLamp') return resolveStory(r)
  return resolveRegion(r)
}

export function resultText(id: string, won: boolean) {
  switch (id) {
    case 'summitWatch':
      return won
        ? '两批人都走完了。下一只手稳稳按到了印上。'
        : '接班人托住了守印台。有效班次要换人，防守和撤离各占一人。'
    case 'summitRoad':
      return won
        ? '铰板随水位轻轻一动，第一双脚踩上了东岸。'
        : '渡工驶回深水区。先防偏移，一轮送料，下一轮再施工。'
    case 'summitTide':
      return won
        ? '末队回头时，闸门已稳稳合上。'
        : '安全闩落下。发问、辨回条、开闸带首队、带末队、关闸，逐格来。'
    case 'chorusDrum':
      return won ? '没有旧回声了。' : '幼龙带着铜片折回露台。把三份样本与西、北、东三碑再对一遍。'
    case 'capitalLock':
      return won ? '小艇拖上了干阶，最小的那双脚印还在滴水。' : '渡工拉回小艇。反压时先解阀，回灌时要塞右管。'
    case 'capitalEcho':
      return won
        ? '纸上多了个松子坑。孩子亲手补上了手印。'
        : '闻砚切回练习槽。摘带后尽快锁下轴，手摇发片，再等回信。'
    case 'outpostLamp':
      return won
        ? '阿榆接过交班牌，低头看了看空出来的另一只手。'
        : '阿榆护住火种。三岗的旗高不同，接灯还得换手。'
    case 'relayGroveBattle':
      return won ? '对面的手指合拢了。青禾松开绳，铃还在响。' : '青禾收回软环。割缆时垫木，摆钩时挡钩。'
    case 'harborCrab':
      return won ? '折帆蟹退出一件旧衣裳，铜引线露出来了。' : '卷帆时先打断，绷索时还能放绳。'
    case 'harborTow':
      return won
        ? '小满稳稳靠岸。麦姨从船头把引缆抛给了阿澜。'
        : '麦姨退回礁后。先举灯辨船，松缆、压舷，回卷前别住棘轮。'
    case 'grovePounce':
      return won
        ? '青禾割断了猎套，炭工的肩铃从猞猁脚边滚了下来。'
        : '猞猁专扑后排。蓄跳时击落悬枝，或让战士掩护。'
    case 'groveRescue':
      return won
        ? '老陶最后一个上岸，两手还紧紧攥着索。'
        : '青禾放下了软网。记得先扶扫击的一侧，遇到锁轮就拨齿。'
    case 'saltHerd':
      return won ? '老兽把小兽顶回盐袋，松开了紧绷的缰绳。' : '从侧面牵制直冲，或让战士掩护整列。'
    case 'saltWind':
      return won
        ? '帘子掀起来了。朔低下头，里面有人递出一只旧杯子。'
        : '朔折起帐布护住里面的人。沙来时先护灯，迎风扶桩要压脚。'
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
