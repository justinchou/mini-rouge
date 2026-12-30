import { chromium } from 'playwright-core'
import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required']
})
const page = await browser.newPage()
const failures = []
page.on('pageerror', (error) => failures.push(error.message))
await page.route('http://web:5190/src/main.ts*', (r) =>
  r.fulfill({ contentType: 'application/javascript', body: 'export {}' })
)
await page.routeWebSocket(/^ws:\/\/web:5190\//, () => {})
await page.exposeFunction('wav', async (name, encoded, rate, channels) => {
  const bytes = Buffer.from(encoded, 'base64')
  const file = Buffer.alloc(44 + bytes.length)
  file.write('RIFF')
  file.writeUInt32LE(36 + bytes.length, 4)
  file.write('WAVEfmt ', 8)
  file.writeUInt32LE(16, 16)
  file.writeUInt16LE(1, 20)
  file.writeUInt16LE(channels, 22)
  file.writeUInt32LE(rate, 24)
  file.writeUInt32LE(rate * channels * 2, 28)
  file.writeUInt16LE(channels * 2, 32)
  file.writeUInt16LE(16, 34)
  file.write('data', 36)
  file.writeUInt32LE(bytes.length, 40)
  bytes.copy(file, 44)
  await writeFile('local-docs/' + name + '.wav', file)
})
try {
  await page.goto('http://web:5190/')
  const report = await page.evaluate(async () => {
    const { Layer } = await import('/src/audio/mix.ts')
    const { steps } = await import('/src/audio/steps.ts')
    const { interaction } = await import('/src/audio/interaction.ts')
    const { perform, gestures, bodies } = await import('/src/audio/combat.ts')
    const { footfall } = await import('/src/motion/events.ts')
    const at = (map = 'mill') => ({
      map,
      room: undefined,
      entry: '',
      version: 1,
      plays: 1,
      flags: {},
      puzzle: {},
      party: [{ id: 'hero', maxHp: 100 }],
      panel: null,
      battle: null
    })
    const check = (ok, description) => {
      if (!ok) throw new Error(description)
    }
    const rms = (a) => Math.sqrt(a.reduce((s, v) => s + v * v, 0) / Math.max(a.length, 1))
    const stats = {}
    // 浏览器实解每个音轨，逐段核对边界与响度，包含仅在支线或重玩时出现的人物。
    const { Greetings } = await import('/src/audio/greetings.ts')
    const { takes } = await import('/src/audio/voice-cues.ts')
    const greetings = new Greetings(new OfflineAudioContext(1, 1, 44100))
    let clips = 0
    for (const [actor, { ends }] of Object.entries(takes)) {
      const bank = await greetings.load(actor)
      check(bank && bank.numberOfChannels === 1, actor + ' 声轨无法解码')
      const pcm = bank.getChannelData(0)
      let start = 0
      for (const ms of ends) {
        const end = Math.round((ms * bank.sampleRate) / 1000)
        const sample = pcm.subarray(start, end)
        check(end <= pcm.length && rms(sample) > 0.009, actor + ' 反应声缺失 ' + ms)
        check(
          sample.every((x) => Math.abs(x) < 1),
          actor + ' 反应声削波 ' + ms
        )
        check(Math.abs(sample[0]) < 0.02 && Math.abs(sample.at(-1)) < 0.02, actor + ' 反应声切点 ' + ms)
        start = end
        clips++
      }
    }
    stats.dialogue = { speakers: Object.keys(takes).length, clips }
    async function save(name, channels, rate) {
      const n = channels.length
      const data = new Int16Array(n * channels[0].length)
      let peak = 0
      for (const [j, c] of channels.entries()) {
        for (let i = 0; i < c.length; i++) {
          check(Number.isFinite(c[i]), '波形非有限数')
          peak = Math.max(peak, Math.abs(c[i]))
          data[i * n + j] = Math.floor(c[i] * 32767)
        }
      }
      check(peak < 1 && peak > 0.03, name + ' 峰值 ' + peak)
      const bytes = new Uint8Array(data.buffer)
      let raw = ''
      for (let i = 0; i < bytes.length; i += 8192) raw += String.fromCharCode(...bytes.subarray(i, i + 8192))
      await window.wav(name, btoa(raw), rate, n)
      stats[name] = { seconds: channels[0].length / rate, peak, rms: rms(channels[0]) }
    }
    const rate = 20000
    const event = { actor: 'hero', target: 'dummy', kind: 'attack', skill: 'slash', hp: -42, mp: 0, text: '' }
    const battle = at()
    battle.battle = { enemies: [{ id: 'dummy', kind: 'armor', hp: 100, maxHp: 100 }] }
    const story = (id, key = '', extra = {}, flags = {}) => {
      const before = { ...at(), panel: { point: id, step: 0 } }
      const after = { ...before, ...extra, flags, version: 2 }
      return [before, after, key ? { type: 'choose', id: key } : { type: 'interact', id }]
    }
    async function offline(name, duration, compose) {
      const ctx = new OfflineAudioContext(2, rate * duration, rate)
      const layer = new Layer(ctx, ctx.destination)
      const cue = (t) => layer.cue(0, 1, t)
      compose(cue)
      const buffer = await ctx.startRendering()
      const a = buffer.getChannelData(0)
      await save(name, [a, buffer.getChannelData(1)], rate)
      return a
    }
    const bridges = await offline('bridges', 4.6, (cue) => {
      const [old, s] = story('bridge')
      s.panel = { point: 'bridge', step: 1 }
      interaction(cue(0.1), old, s, { type: 'next' })
      interaction(cue(2.53), ...story('ridgeEscort', 'lower', {}, { ridgeBridge: true }))
    })
    check(
      rms(bridges.subarray(rate * 1.12, rate * 1.22)) > rms(bridges.subarray(rate * 0.9, rate * 1.01)),
      '森林落墩力度'
    )
    check(rms(bridges.subarray(rate * 3.3, rate * 3.38)) > 0.015, '北岭接触')
    const surfaces = ['stone', 'wood', 'metal', 'grass', 'dirt', 'sand', 'salt', 'snow', 'water']
    const walk = await offline('footfalls', 9, (cue) => {
      for (const [j, surface] of surfaces.entries())
        for (let i = 0; i < 2; i++)
          steps(cue(0.05 + j * 0.74 + i * 0.298), {
            foot: i ? 'R' : 'L',
            surface,
            kind: i ? 'run' : 'walk',
            variant: 'hero'
          })
      for (const [i, kind] of ['idle', 'jump', 'air', 'land'].entries())
        steps(cue([6.8, 7.49, 7.76, 8.06][i]), { foot: 'both', surface: 'wood', kind, variant: 'ranger' })
    })
    const descriptors = surfaces.map((_, i) => {
      const clip = walk.subarray(rate * (0.05 + i * 0.74), rate * (0.3 + i * 0.74))
      return clip.reduce((a, v, j) => a + Math.abs(v - (clip[j - 1] || 0)), 0) / (clip.length * rms(clip))
    })
    check(new Set(descriptors.map((n) => n.toFixed(3))).size >= 8, '不同材质的瞬态')
    stats.surfaceBrightness = Object.fromEntries(surfaces.map((m, i) => [m, descriptors[i]]))
    await offline('objects', 8.5, (cue) => {
      interaction(cue(0.05), ...story('machineDoor', '', { room: 'machine' }))
      interaction(cue(0.95), { ...at(), room: 'machine' }, at(), { type: 'interact', id: 'machineExit' })
      interaction(cue(1.68), ...story('mushroom', '', {}, { mushroom: true }))
      interaction(cue(2.31), ...story('flour', '', {}, { flour: true }))
      interaction(cue(3.08), ...story('vChest', '', {}, { vChest: true }))
      interaction(cue(3.91), ...story('ridgeBell', 'test2'))
      interaction(cue(5.21), ...story('harborBowl', 'knock'))
      interaction(cue(6.38), ...story('summitDoor', 'stamp'))
      interaction(cue(7.29), ...story('seabedValve', 'flush', { puzzle: { seabedStep: 5 } }))
    })
    await offline('battle', 9.25, (cue) => {
      for (const [i, skill] of [
        'slash',
        'arrow',
        'lightning',
        'glow',
        'charge',
        'steady',
        'prayer'
      ].entries()) {
        const ev = {
          ...event,
          skill,
          actor: ['hero', 'ranger', 'mage', 'healer', 'dummy', 'hero', 'healer'][i]
        }
        if (skill === 'charge') Object.assign(ev, { target: 'hero', guarded: true })
        if (skill === 'prayer') Object.assign(ev, { target: 'hero', kind: 'heal', hp: 40, revived: true })
        if (skill === 'steady') Object.assign(ev, { partner: 'ranger', kind: 'guard', hp: 0 })
        for (const [j, phase] of ['windup', 'release', 'impact'].entries())
          perform(cue(0.06 + 1.23 * i + [0, 0.34, 0.537][j]), ev, phase, battle)
      }
    })
    const hurt = await offline('hurt', 6.1, (cue) => {
      const light = { ...event, actor: 'dummy', target: 'hero', skill: 'hit', hp: -9 }
      const heavy = { ...light, hp: -42 }
      const cases = [
        light,
        heavy,
        { ...light, guarded: true },
        { ...heavy, fell: true },
        { ...light, actor: 'healer', skill: 'prayer', kind: 'heal', revived: true, hp: 42 }
      ]
      cases.forEach((e, i) => perform(cue(0.1 + i * 1.17), e, 'impact', battle))
    })
    const energies = Array.from({ length: 5 }, (_, i) =>
      rms(hurt.subarray((0.1 + i * 1.17) * rate, (1.1 + i * 1.17) * rate))
    )
    stats.injuryRms = energies
    check(energies[1] > energies[0] && energies[3] > energies[0], '轻重伤力度')
    const tags = await offline('salt-tags', 5.6, (cue) => {
      const homes = ['saltPot', 'saltHoof', 'saltPin', 'saltLight', 'saltFruit', 'saltWheel']
      const flags = {}
      interaction(cue(0.05), ...story('saltPot', '针'))
      for (const [i, id] of homes.entries()) {
        flags[id] = true
        interaction(cue(0.85 + i * 0.78), ...story(id, '锅蹄针灯果轮'[i], {}, flags))
      }
    })
    stats.tags = Array.from({ length: 7 }, (_, i) => {
      const t = 0.05 + 0.78 * i
      return rms(tags.subarray(t * rate, (t + 0.64) * rate))
    })
    check(
      stats.tags.every((x) => x > 0.001),
      '绳牌失声'
    )
    await offline('salt-shoes', 2.6, (cue) => {
      interaction(cue(0.09), ...story('saltShoes'))
      interaction(cue(0.63), ...story('saltShoes', 'heel', {}, { saltHeel: true }))
      interaction(cue(1.18), ...story('saltShoes', 'front'))
      interaction(cue(1.74), ...story('saltShoes', 'back', {}, { saltShoes: true }))
    })
    await offline('old-drum', 5.6, (cue) => {
      interaction(cue(0.07), ...story('capitalDrum', 'turn'))
      interaction(cue(1.78), ...story('capitalDrum', 'lift'))
      interaction(cue(2.51), ...story('capitalDrum', 'replay'))
      interaction(cue(3.73), ...story('capitalDrum', 'extend'))
    })
    const records = await offline('summit-records', 5.4, (cue) => {
      const journey = { relays: ['salt', 'grove'] }
      interaction(cue(0.08), ...story('summitRecords', 'replay', { journey }))
      interaction(cue(2), ...story('summitRecords', 'play', { journey }))
      interaction(cue(3.2), ...story('summitRecords', 'grove', { journey }, { chorusRecords: true }))
    })
    stats.records = [0.3, 1, 2.81, 4.01].map((t) => rms(records.subarray(t * rate, (t + 0.15) * rate)))
    const [deep, shallow, gap, reply] = stats.records
    check(deep > 0.001 && shallow > 0.001 && reply > 0.001 && gap < reply / 10, '旧鼓和地方补拍')
    await offline('finale', 8, (cue) => {
      interaction(cue(0.07), ...story('summitRecords', 'play', { journey: { relays: ['grove', 'harbor'] } }))
      interaction(cue(1.46), ...story('summitAnswer', 'send'))
      interaction(cue(3.01), ...story('summitAnswer', 'wait'))
    })
    // 实测真实三相音色，分段渲染，避免把相邻技能尾音混在一起。
    const fingerprints = new Set()
    for (const skill of Object.keys(gestures)) {
      const ctx = new OfflineAudioContext(1, rate * 0.75, rate)
      const layer = new Layer(ctx, ctx.destination)
      for (const [j, phase] of ['windup', 'release', 'impact'].entries())
        perform(layer.cue(0, 1, j * 0.25), { ...event, skill, hp: 0 }, phase, battle)
      const signal = (await ctx.startRendering()).getChannelData(0)
      const profile = Array.from({ length: 15 }, (_, i) =>
        rms(signal.subarray(i * (rate / 20), (i + 1) * (rate / 20)))
      )
      check(profile[0] > 0.0001 && profile[5] > 0.0001 && profile[10] > 0.0001, '空白技能 ' + skill)
      fingerprints.add(profile.map((n) => n.toFixed(6)).join())
    }
    stats.skills = {
      count: Object.keys(gestures).length,
      distinct: fingerprints.size,
      enemies: Object.keys(bodies).length
    }
    check(fingerprints.size === stats.skills.count, '技能同音 ' + JSON.stringify(stats.skills))
    // 真实上下文走游戏入口，采集总线压限后的输出。未启用乐谱，底噪与停播应为零。
    localStorage.setItem('mr-score', '1')
    let ac, processor, holdDecode
    const chunks = [],
      alive = new Set(),
      starts = []
    window.AudioContext = class extends AudioContext {
      constructor() {
        super()
        ac = this
      }
      async decodeAudioData(...args) {
        const buffer = await super.decodeAudioData(...args)
        if (holdDecode) await holdDecode()
        return buffer
      }
      createDynamicsCompressor() {
        const bus = super.createDynamicsCompressor()
        processor = this.createScriptProcessor(1024, 2, 1)
        bus.connect(processor)
        processor.onaudioprocess = (e) => chunks.push(new Float32Array(e.inputBuffer.getChannelData(0)))
        processor.connect(this.destination)
        return bus
      }
      createBufferSource() {
        const src = super.createBufferSource()
        const start = src.start.bind(src)
        src.start = (...args) => {
          alive.add(src)
          starts.push({ at: args[0], offset: args[1], duration: args[2], buffer: src.buffer })
          start(...args)
        }
        src.addEventListener('ended', () => alive.delete(src))
        return src
      }
    }
    const api = await import('/src/music.ts')
    api.resume()
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
    const s = at()
    api.music('explore', s)
    const update = (d) => api.updateAmbience(s, { x: -4.66, z: -6.04 + d }, 0.035)
    const loops = () => [...alive].filter((src) => src.loop).length
    const heard = () => rms(chunks.slice(-8).map(rms))
    await wait(200)
    check(ac.state === 'running' && chunks.length > 0, '实时录音未启动')
    const sweep = []
    for (const d of [13, 9, 6, 3, 0, 3, 6, 9, 13]) {
      for (let i = 0; i < 14; i++) {
        update(d)
        await wait(35)
      }
      sweep.push(heard())
      check(loops() === (d === 13 ? 0 : 1), '水声重复 ' + loops())
    }
    stats.sweep = sweep
    check(
      sweep[0] === 0 &&
        sweep[8] === 0 &&
        sweep[1] < sweep[2] &&
        sweep[2] < sweep[4] &&
        sweep[4] > sweep[6] &&
        sweep[6] > sweep[7],
      '距离衰减 ' + sweep
    )
    update(1)
    await wait(350)
    const run = async (id, key, changes) => {
      const prev = structuredClone(s)
      prev.panel = { point: id, step: 0 }
      Object.assign(s, changes)
      s.version++
      api.playInteraction(prev, structuredClone(s), { type: 'choose', id: key })
      const count = starts.length
      api.playInteraction(prev, structuredClone(s), { type: 'choose', id: key })
      check(starts.length === count, '重试时重复触发')
      update(1)
      await wait(790)
    }
    await run('sluice', '1', { flags: { sluice: true }, puzzle: { sluice: 4 } })
    await run('wheel', '0', { puzzle: { sluice: 4, wheel: 6 } })
    await run('wheel', '0', { puzzle: { sluice: 4, wheel: 0 } })
    api.stopAmbience()
    await wait(430)
    await save('wheel-live', [Float32Array.from(chunks.flatMap((c) => Array.from(c)))], ac.sampleRate)
    async function silent(name) {
      await wait(489)
      stats[name] = { voices: alive.size, rms: heard() }
      check(alive.size === 0 && heard() === 0, name + ' 残响 ' + JSON.stringify(stats[name]))
    }
    await silent('exit')
    const signal = story('saltRelay', 'gap3', { journey: { relays: ['grove'] } })
    const prior = starts.length
    api.playInteraction(...signal)
    api.playInteraction(...structuredClone(signal))
    check(starts.length === prior + 3, '林海来信应只有三声高低铃')
    api.playInteraction(signal[1], { ...signal[1], version: 3, panel: null }, { type: 'close' })
    await silent('relayClosed')
    const elder = { point: 'elder', kind: 'dialog', step: 0, speaker: '村长', text: '你也醒了？' }
    const group = {
      point: 'ridgeAside',
      kind: 'dialog',
      title: '等车',
      text: '禾婶「第一趟。」\n阿谷「等一等！」\n石伯「来啦。」\n禾婶「走吧。」'
    }
    let scene = at('village')
    const next = (panel, type = 'next') => {
      const prev = scene
      scene = { ...prev, version: prev.version + 1, panel }
      api.playInteraction(prev, scene, { type })
    }
    const until = async (ready, message) => {
      const deadline = performance.now() + 4000
      while (!ready()) {
        check(performance.now() < deadline, message)
        await wait(15)
      }
    }
    const narration = { point: 'seal', speaker: '提灯', text: '铜片轻轻一震。' }
    // 在真实 MP3 解码完成后才切页，确保即使资源随后可用，旧对白也不会被补播。
    const cancelLoading = async (speaker, cancel) => {
      const mark = starts.length
      let release
      holdDecode = () => new Promise((resolve) => (release = resolve))
      next({ ...elder, point: 'note', speaker })
      await until(() => release, speaker + ' 未加载人声')
      holdDecode = undefined
      cancel()
      release()
      await wait(60)
      check(starts.length === mark, speaker + ' 在对白取消后补播')
    }
    await cancelLoading('守门人', () => next(narration))
    await cancelLoading('面包师', () => next(null, 'close'))
    await cancelLoading('钟匠奶奶', () => {
      api.toggleMix('effects')
      api.toggleMix('effects')
    })
    const speak = async (panel, count = 1) => {
      const mark = starts.length
      next(panel)
      await until(() => starts.length >= mark + count, '对白未播放 ' + panel.text)
      const queue = starts.slice(mark)
      check(queue.length === count, '同页重复发言 ' + panel.text)
      for (const { offset, duration, buffer } of queue) {
        check(offset >= 0 && duration > 0 && offset + duration <= buffer.duration + 0.001, '语气音截取越界')
        const pcm = buffer
          .getChannelData(0)
          .subarray(offset * buffer.sampleRate, (offset + duration) * buffer.sampleRate)
        check(rms(pcm) > 0.001, '语气音片段空白')
      }
      return queue
    }
    const [first] = await speak(elder)
    const beforeCopy = starts.length
    next({ ...elder })
    await until(() => heard() > 0.001, '村长没有发声')
    check(starts.length === beforeCopy, '同一页重复发言')
    stats.elder = heard()
    const [second] = await speak({ ...elder, step: 7, text: '还记得钟匠奶奶教你的歌吗？' })
    const [joke] = await speak({
      ...elder,
      step: 3,
      text: '前天夜里我喊了一声「起床」，竟然是公鸡回了句「再睡会儿」。'
    })
    check(first.buffer === second.buffer && second.buffer === joke.buffer, '同一人物重复解码')
    check(first.offset !== second.offset && second.offset !== joke.offset, '村长连续使用同一段语气音')
    stats.elderOffsets = [first.offset, second.offset, joke.offset]
    const queue = await speak(group, 3)
    check(new Set(queue.map((v) => v.buffer)).size === 3, '三人共用了同一份录音')
    for (let i = 1; i < queue.length; i++) {
      check(queue[i].at >= queue[i - 1].at + queue[i - 1].duration, '多人发言重叠')
    }
    const [lead] = await speak({ ...elder, step: 1, speakerRole: 'hero' })
    check(lead.buffer !== first.buffer, '取名村长的主角用了村长的声音')
    const beforeNarration = starts.length
    next(narration)
    await silent('fastForward')
    check(starts.length === beforeNarration, '旁白误出声')
    const shop = { kind: 'shop', point: 'shop', step: 0, text: '给远行的人，和每一个会回家的人。' }
    await speak(shop)
    const opened = starts.length
    next({ ...shop, text: '收好了。' }, 'buy')
    await wait(70)
    check(
      starts.slice(opened).every((s) => s.duration == null),
      '购物重复招呼'
    )
    await speak(group, 3)
    next(null, 'close')
    await silent('dialogueClosed')
    const beforeResume = starts.length
    next(elder, 'resume')
    await wait(60)
    check(starts.length === beforeResume, '读档重复发言')
    await speak(group, 3)
    const step = () => footfall({ kind: 'land', foot: 'both', surface: 'wood', variant: 'hero' })
    update(0)
    step()
    api.sound('bell')
    api.toggleMix('effects')
    const n = starts.length
    next(elder)
    update(0)
    step()
    api.battleSound(event, 'impact', battle)
    await silent('effectsOff')
    check(n === starts.length, '静音仍生成音源')
    api.toggleMix('effects')
    next(group)
    update(0)
    check(loops() === 1, '解除静音后未恢复')
    api.toggleAudio()
    await silent('mute')
    api.toggleAudio()
    // 解除静音会响一声确认铃，量完后再单独测跳过战斗。
    await wait(1300)
    api.battleSound(event, 'windup', battle)
    api.battleSound(event, 'release', battle)
    api.battleSound(event, 'impact', battle)
    api.clearBattleSounds()
    await silent('skip')
    next(elder)
    api.sound('reply')
    update(0)
    Object.defineProperty(document, 'hidden', { value: true, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
    await wait(140)
    check(ac.state === 'suspended', '后台未暂停')
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
    await silent('background')
    check(ac.state === 'running', '回前台未恢复')
    update(0)
    api.sound('bell', true)
    api.resetEffects()
    await silent('reload')
    step()
    await wait(151)
    check(heard() > 0.001, '触地未发声')
    stats.land = heard()
    api.resetEffects()
    chunks.length = 0
    api.toggleMix('score')
    await wait(980)
    for (const [kind, surface, delay] of [
      ['walk', 'dirt', 430],
      ['walk', 'dirt', 410],
      ['walk', 'wood', 387],
      ['run', 'wood', 223],
      ['run', 'wood', 238],
      ['run', 'wood', 246],
      ['jump', 'wood', 240],
      ['air', 'wood', 285],
      ['land', 'wood', 407],
      ['walk', 'stone', 457],
      ['walk', 'stone', 1330]
    ]) {
      footfall({ kind, surface, foot: 'both', variant: 'hero', armor: 'mail' })
      await wait(delay)
    }
    await save('mix-live', [Float32Array.from(chunks.flatMap((c) => Array.from(c)))], ac.sampleRate)
    processor.disconnect()
    await ac.close()
    return stats
  })
  console.log(JSON.stringify(report, null, 2))
  await writeFile('local-docs/audio-report.json', JSON.stringify(report, null, 2))
  assert.deepEqual(failures, [])
} finally {
  await browser.close()
}
