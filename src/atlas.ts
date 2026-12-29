import { MAPS, POINTS, objective, visible, type GameState, type Pos } from '../shared/game'
import { destinations } from '../shared/journey'
import { isLand, landReady } from '../shared/lands'
import { actionIcon, button, esc, icon, windowBox, zoneName } from './ui'
import { pointName } from '../shared/roles'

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
  gate: [0, 0.52],
  forestExit: [0, -0.9],
  chimeDoor: [-0.5, -1.11],
  bakerDoor: [0.92, 1.73],
  elderDoor: [1.05, -0.32],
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
const roads: Record<GameState['map'], string> = {
  ridge:
    'M300 338H85L193 270V220Q290 200 510 233V187H300V110H100M300 110H496M300 110L260 75L65 58M260 75L207 23 M260 75L377 23 M260 75L535 43',
  harbor: 'M300 332V26M76 302Q300 332 535 255L529 199L470 148V52H96V266H462M100 146H450M74 93H520',
  grove:
    'M300 335L248 283L105 207Q155 157 295 177L530 227M248 283L437 248L506 121L325 80L132 106L105 207M295 177L325 80V31',
  salt: 'M300 338Q287 250 180 204T166 69H447L523 185L350 276L180 204M166 69L306 156L447 69M306 156L350 276M306 156L533 171',
  capital: 'M500 327L300 284H103V75H512V234H301V284M301 234L103 170H512M301 170V22',
  summit: 'M300 330Q318 230 180 237L112 177L253 122L300 38M112 177L380 202L518 121L395 71L300 38',
  outpost: 'M300 336L444 270H195L105 207L390 180L475 125L225 62L302 28',
  postroad: 'M300 335L130 275Q160 218 326 185L456 105L300 46M326 185L159 111L300 46M326 185L450 266',
  seabed: 'M300 335V262H133V57H456V262H300M133 166H456M300 57V262',
  village:
    'M301 315 Q315 239 284 191 T310 16 M130 200 Q149 148 294 178 T490 217 M289 182 Q421 206 370 250 M145 312 Q309 270 448 312 M131 134 L301 175 L455 124',
  forest:
    'M300 346 Q280 269 204 217 L296 193 V115 Q298 64 300 16 M80 74 Q158 68 300 115 Q445 62 520 74 M294 219 Q459 193 483 246 Q432 331 300 324',
  mill: 'M300 348 Q279 207 200 213 Q158 164 205 142 T408 138 M156 271 Q308 299 414 220 L471 263 M282 191 V61 M191 54 H411',
  tower: 'M302 347 Q359 248 301 181 T304 53 M99 213 Q292 159 502 136',
  church: 'M300 338 L301 74 M301 140 H134 V272 M301 183 H479 V232'
}
function drawing(map: GameState['map'], room?: string) {
  if (room)
    return `<svg aria-hidden="true" class="atlas-art" viewBox="0 0 600 360" preserveAspectRatio="none">
    <g stroke="#c29d66" fill="#654437" stroke-width="4"><path d="M259 337H36V23H564V337H341"/>
    <path d="M77 296H523V64H77Z" fill="#6c5047" stroke-width="1.5"/><circle cx="300" cy="181" r="77" fill="#755749"/>
    <path d="M300 119L361 181L300 243L239 181Z" fill="none"/></g></svg>`
  const indoors = map === 'church' || map === 'tower'
  const water =
    map === 'ridge'
      ? 'M-5 138 Q160 166 300 152 T610 154'
      : map === 'harbor'
        ? 'M-5 31 Q300 0 610 44'
        : map === 'capital'
          ? 'M-5 308 Q200 244 610 304'
          : map === 'seabed'
            ? 'M-5 194 Q160 223 300 185 T610 193'
            : map === 'forest'
              ? 'M-5 152 Q160 117 295 155 T615 158'
              : map === 'mill'
                ? 'M-5 103 Q262 92 605 105'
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
  const tent = s.map === 'salt' && s.entry === 'saltLan'
  const map = s.map === 'summit' && s.flags.summitVillage ? 'village' : s.map
  const extended = !s.room && (isLand(s.map) || (s.map === 'village' && s.flags.dawn))
  if (extended)
    points.sort(
      (a, b) => Number(q.ids.includes(b.id)) - Number(q.ids.includes(a.id)) || a.z - b.z || a.x - b.x
    )
  const coord = (x: number, z: number) => {
    if (tent) return `left:${50 + (x + 7.85) * 9.2}%;top:${50 + (z + 13.43) * 13.8}%`
    if (extended && map !== 'village')
      return `left:${Math.min(95, Math.max(5, 50 + x * 3.56))}%;top:${Math.min(93, Math.max(7, 50 + z * 2.72))}%`
    if (s.room) return `left:${50 + x * 9}%;top:${50 + z * 10}%`
    const top =
      s.map === 'mill'
        ? 55 + z * 3.21
        : map === 'village'
          ? 43 + z * 3.12
          : 50 + z * (s.map === 'forest' ? 2.72 : 3.52)
    return `left:${50 + x * 3.6}%;top:${top}%`
  }
  const pins = points.map((p, index) => {
    if (extended)
      return `<button style="${coord(p.x, p.z)}" title="${esc(pointName(s, p.id))}" aria-label="${esc(pointName(s, p.id))}" class="pin pin-index ${q.ids.includes(p.id) ? 'goldpin' : ''}" data-do="poi:${p.id}">${index + 1}</button>`
    const [dx, dz] = offsets[p.id] || [0, 0]
    return `<button style="${coord(p.x + dx, p.z + dz)}" class="pin ${q.ids.includes(p.id) ? 'goldpin' : ''}" data-do="poi:${p.id}">${icon(actionIcon(p.id), 14)} ${pointName(s, p.id)}</button>`
  })
  const plain = `<div class="atlas-map map-${map}">${drawing(map, tent ? 'tent' : s.room)}<div class="rose">N<br>↑</div>${pins.join('')}<div class="player-dot" style="${coord(pos.x, pos.z)}"></div></div>`
  const key = extended
    ? '<div class="places">' +
      points
        .map(
          (p, i) =>
            `<button class="${q.ids.includes(p.id) ? 'tracked' : ''}" data-do="poi:${p.id}"><b>${i + 1}</b>${icon(actionIcon(p.id), 16)} ${esc(pointName(s, p.id))}</button>`
        )
        .join('') +
      '</div>'
    : ''
  const travel = destinations(s)
    .filter(landReady)
    .map((m) => button('travel:' + m, MAPS[m], 'step', 'tiny'))
  return windowBox(
    zoneName(s) + ' · 区域地图',
    'map',
    `<div class="${extended ? 'chart' : ''}">${plain}${key}</div>
      <p class="atlas-key">◆ 所在位置　·　点选地标前往</p>
      ${travel.length ? '<div class="pick stops"><b>回访</b>' + travel.join('') + '</div>' : ''}`,
    'wide atlas' + (extended ? ' detailed' : '')
  )
}
