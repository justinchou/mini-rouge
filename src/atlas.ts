import { MAPS, POINTS, objective, visible, type GameState, type Pos } from '../shared/game'
import { actionIcon, icon, windowBox } from './ui'

// 路线图与游戏坐标同向。几处挨得近的地标略错开，以便小屏点按。
const offsets: Record<string, [number, number]> = {
  bridge: [0, -2],
  boar: [0.4, 1.15],
  tracks: [-0.6, -1.15],
  net: [-1.8, 1.34],
  mushroom: [0.55, -0.66],
  stump: [-0.55, 1.02],
  toMill: [0.7, 0],
  toChurch: [-0.7, 0],
  gate: [0, 1.3],
  forestExit: [0, -0.9],
  baker: [0.82, 1.4],
  well: [-0.9, -0.4],
  wheel: [-1.1, -1.9],
  mage: [1.2, 0.7],
  hymn: [-0.35, -0.92],
  ghost: [0.38, 0.5],
  guard: [-0.16, -1.5],
  organ: [1.18, -0.54],
  candle: [1.78, 1.1],
  fChest: [-0.35, -1.6]
}
const roads = {
  village: 'M301 340 Q315 239 284 191 T310 16 M38 244 Q149 148 294 178 T560 217 M289 182 Q421 206 370 286',
  forest:
    'M300 346 Q280 269 204 217 L296 193 V115 Q298 64 300 16 M80 74 Q158 68 300 115 Q445 62 520 74 M294 219 Q459 193 483 246 Q432 331 300 324',
  mill: 'M300 348 Q279 207 200 213 Q158 164 205 117 T408 108 M156 271 Q308 299 414 220 L471 263',
  tower: 'M302 347 Q359 248 301 181 T304 53 M99 213 Q292 159 502 136',
  church: 'M300 338 L301 74 M301 140 H134 V272 M301 183 H479 V232'
}
function drawing(map: GameState['map']) {
  const indoors = map === 'church' || map === 'tower'
  const water =
    map === 'forest'
      ? 'M-5 152 Q160 117 295 155 T615 158'
      : map === 'mill'
        ? 'M-5 95 C250 36 300 144 605 73'
        : ''
  const grove = [
    [13, 50],
    [108, 301],
    [563, 303],
    [515, 14],
    [184, 82],
    [404, 50],
    [101, 164],
    [480, 167],
    [25, 265],
    [503, 320]
  ]
  const scenery = indoors
    ? `<g stroke="#dfb86e" stroke-width="2" opacity=".4" fill="none"><path d="M90 319V85 L194 25 H406 L510 85 V319 H90 M104 308V92 L196 37 H404 L496 92V308 Z M110 87H490 M110 268H490 M225 88V267 M375 88V267"/><circle cx="300" cy="176" r="70"/><path d="M300 106L350 226H250Z M300 246L350 126H250Z" /></g>`
    : grove
        .map(
          ([x, y]) =>
            `<g transform="translate(${x},${y})" fill="#86a994" stroke="#182e33" stroke-width="2"><path d="M-20 17L-9 -9L2 17Z M1 18L14 -19L28 18Z M-15 20 L0 -25L14 20Z" /></g>`
        )
        .join('')
  return `<svg aria-hidden="true" class="atlas-art" viewBox="0 0 600 360" preserveAspectRatio="none">
    <g fill="none" stroke="#bad5b6" stroke-width="1" opacity=".22">
    ${[0, 7, 15, 25, 38].map((n) => `<path transform="translate(0 ${n})" d="M-1 43 Q146 97 206 42 T418 12T611 48 M-1 291 Q94 260 152 316 T396 324T618 294"/>`).join('')}
    </g>
    ${scenery}
    <g fill="none" stroke-linecap="round">
    ${water ? `<path d="${water}" stroke="#1f4055" stroke-width="33"/><path d="${water}" stroke="#528594" stroke-width="27"/><path d="${water}" stroke="#addaeb" stroke-width="2" stroke-dasharray="14 27"/>` : ''}
    <path d="${roads[map]}" stroke="#332c25" stroke-width="12" opacity=".42"/>
    <path d="${roads[map]}" stroke="#eed7a0" stroke-width="7" opacity=".46"/>
    <path d="${roads[map]}" stroke="#f6ddaa" stroke-width="1.5" stroke-dasharray="4 6"/>
    </g></svg>`
}
export function atlas(s: GameState, landmarks: (Pos & { id: string })[], pos: Pos) {
  const q = objective(s)
  const points = landmarks.filter(
    (p) => visible(s, p.id) && !(POINTS[p.id].kind === 'chest' && !s.flags[p.id])
  )
  const coord = (x: number, z: number) =>
    `left:${50 + x * 3.6}%;top:${50 + z * (s.map === 'forest' ? 2.72 : 3.52)}%`
  const pins = points.map((p) => {
    const [dx, dz] = offsets[p.id] || [0, 0]
    return `<button style="${coord(p.x + dx, p.z + dz)}" class="pin ${q.ids.includes(p.id) ? 'goldpin' : ''}" data-do="poi:${p.id}">${icon(actionIcon(p.id), 14)} ${POINTS[p.id].name}</button>`
  })
  const plain = `<div class="atlas-map">${drawing(s.map)}<div class="rose">N<br>↑</div>${pins.join('')}<div class="player-dot" style="${coord(pos.x, pos.z)}"></div></div>`
  return windowBox(
    MAPS[s.map] + ' · 区域地图',
    'map',
    plain + '<p class="atlas-key">◆ 所在位置　·　点选地标前往</p>',
    'wide atlas'
  )
}
