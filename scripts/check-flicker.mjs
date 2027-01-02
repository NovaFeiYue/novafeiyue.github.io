/**
 * 切屏闪烁检查，分电脑和手机两部分，电脑约半分钟，手机约一分半。不在发布流程里，改了首页或网关产品页的动效后手动跑。
 *
 *   npm run build
 *   PLAYWRIGHT=<playwright-core 的 index.js> node scripts/check-flicker.mjs [--dir dist] [--size 1254x683@2] [--out 目录] [--self-test] [--only desktop|phone] [--engine chromium,webkit]
 *
 * 电脑：自动来回滚动首页第二、三、四屏，逐帧取图，查三件事：
 *   1. 海报变成纯色块：浏览器合成器每帧报告的缺图块数，以及同一层图片在一次转场里重画了几次（正常只在进屏时画，逐帧重画迟早赶不上）。
 *   2. 整屏变空：截到的画面大部分没有内容。
 *   3. 闪过别的屏：停稳以后，画面或各幕的透明度和这一屏应有的样子不同。
 * 同时跑两遍：浏览器默认的图块预算，和只有一半的预算（模拟显存紧张）。
 * --self-test 故意制造三种故障，确认都能报出来。
 *
 * 手机：首页三种语言和网关产品页，Chromium、WebKit 都跑。冻住页面时间，一帧一帧往前走，机器快慢不影响结果。查四件事：
 *   1. 一帧内突变：手指拖动、松手、没播完又划，相邻两张的差别远大于前后几张。
 *   2. 停错屏：手势结束后画面停在一屏，页面却以为在另一屏。
 *   3. 抢滚动：手指划动时浏览器自己也在滚页面（只有 Chromium 能发真实触摸）。
 *   4. 视口高度变化（地址栏收起、转屏）时画面跳走，以及固定在滚动内容上的实时模糊。
 *
 * 没有真实显卡时走软件渲染，帧率低，显卡来不及画完一帧就上屏的情况测不出来。
 */
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import sharp from 'sharp'

const flag = name => process.argv.includes(`--${name}`)
const option = (name, fallback) => process.argv[process.argv.indexOf(`--${name}`) + 1 || Infinity] ?? fallback
const root = path.resolve(option('dir', 'dist'))
const out = option('out', '')
const selfTest = flag('self-test')
const [, width, height, scale] = option('size', '1254x683@2').match(/^(\d+)x(\d+)@([\d.]+)$/).map(Number)
const playwright = await import(process.env.PLAYWRIGHT || 'playwright-core').catch(() => {
  console.error('找不到 playwright-core。装在别处时用 PLAYWRIGHT 指定它的 index.js。')
  process.exit(2)
})
const { chromium, webkit } = playwright.default ?? playwright
const only = option('only', selfTest ? 'desktop' : '')
const engines = option('engine', 'chromium,webkit').split(',')

const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', webp: 'image/webp', woff2: 'font/woff2' }
const server = http.createServer((request, response) => {
  let file = path.join(root, decodeURIComponent(request.url.split('?')[0]))
  if (file.endsWith(path.sep)) file += 'index.html'
  fs.readFile(file, (error, data) => {
    response.writeHead(error ? 404 : 200, { 'content-type': types[file.split('.').pop()] ?? 'application/octet-stream', 'cache-control': 'max-age=3600' })
    response.end(data)
  })
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const url = `http://127.0.0.1:${server.address().port}/`

// 1 向下，-1 向上；等待的毫秒数里包含「没播完就反向」「停一下再滚」
const script = [[1, 1250], [1, 1250], [-1, 1250], [1, 260], [-1, 1250], [-1, 1250], [1, 420], [-1, 1250], [1, 1500], [1, 900], [-1, 1500], [-1, 1500]]
// 每层图片一次转场最多画几次：进屏一次，图片解码完再补一两次
const MAX_REDRAW = 3
// 图块预算：Chrome 桌面版默认 512 MB
const budgets = selfTest ? [512] : [512, 256]

async function blocks(jpeg) {
  const cell = 16
  const { data, info } = await sharp(jpeg).resize(416, 224, { fit: 'fill' }).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const list = []
  for (let y = 0; y < info.height; y += cell) {
    for (let x = 0; x < info.width; x += cell) {
      const sum = [0, 0, 0]
      let squares = 0
      for (let j = 0; j < cell; j++) {
        for (let i = 0; i < cell; i++) {
          const at = ((y + j) * info.width + x + i) * 3
          for (let k = 0; k < 3; k++) sum[k] += data[at + k]
          squares += data[at + 1] ** 2
        }
      }
      const mean = sum.map(value => value / cell ** 2)
      list.push({ mean, flat: Math.sqrt(Math.max(0, squares / cell ** 2 - mean[1] ** 2)) < 2.2 })
    }
  }
  return list
}
const share = (list, test) => list.filter(test).length / list.length

async function run(budget) {
  const browser = await chromium.launch({
    channel: 'chromium',
    args: ['--no-sandbox', `--force-device-scale-factor=${scale}`, `--window-size=${width},${height + 87}`, `--force-gpu-mem-available-mb=${budget}`],
  })
  try {
    const page = await (await browser.newContext({ locale: 'zh-CN', viewport: null })).newPage()
    const cdp = await page.context().newCDPSession(page)
    const tracer = await browser.newBrowserCDPSession()
    await page.goto(url)
    await page.waitForFunction(() => window.__fymsScene)
    // 窗口矮时第三屏先滚自己的内容。这里锁住，免得把正常的屏内滚动当成画面跳动
    await page.addStyleTag({ content: '.smart-wall-layer{overflow:hidden!important}' })
    await page.evaluate(() => window.__fymsScene.goTo(1, true))
    // 等图片取完、海报墙逐张亮起的开场播完再录
    await page.waitForLoadState('networkidle')
    await page.waitForFunction(() => window.__fymsScene.getState().wallPhase === 2)
    await page.waitForTimeout(2000)

    const layers = new Map()
    cdp.on('LayerTree.layerTreeDidChange', event => {
      for (const layer of event.layers ?? []) if (layer.backendNodeId) layers.set(+layer.layerId, layer.backendNodeId)
    })
    await cdp.send('LayerTree.enable')

    const shots = []
    cdp.on('Page.screencastFrame', event => {
      shots.push({ at: event.metadata.timestamp * 1000, data: Buffer.from(event.data, 'base64') })
      cdp.send('Page.screencastFrameAck', { sessionId: event.sessionId }).catch(() => {})
    })
    const events = []
    tracer.on('Tracing.dataCollected', event => events.push(...event.value))
    await tracer.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['cc', 'blink.user_timing'], excludedCategories: ['*'] } })
    await page.evaluate(() => {
      const acts = ['.wall-stage', '.smart-wall-scrim', '.smart-wall-layer', '.act-player', '.act-music'].map(name => document.querySelector(name))
      window.__samples = []
      let settledAt = 0
      const sample = () => {
        const state = window.__fymsScene.getState()
        performance.mark(`pos:${(state.scenePos + 1).toFixed(2)}`)
        if (!state.isSettled) settledAt = 0
        else settledAt ||= Date.now()
        window.__samples.push({ at: Date.now(), scene: settledAt && Date.now() - settledAt > 400 ? state.currentScene : 0, acts: acts.map(act => getComputedStyle(act).opacity).join() })
        requestAnimationFrame(sample)
      }
      sample()
    })
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 80, maxWidth: 836, maxHeight: 900, everyNthFrame: 1 })
    await page.mouse.move(width * 0.48, height * 0.5)

    // 页面会把挨得太近的滚轮当成同一次，没换屏就再滚一下
    const target = () => page.evaluate(() => window.__fymsScene.getState().targetScene)
    const turn = async direction => {
      const before = await target()
      for (let i = 0; i < 5; i++) {
        await page.mouse.wheel(0, 120 * direction)
        await page.waitForTimeout(60)
        if (await target() !== before) return
        await page.waitForTimeout(640)
      }
    }
    for (const [index, [direction, wait]] of script.entries()) {
      await page.evaluate(step => performance.mark(`step:${step}`), index)
      await turn(direction)
      if (wait > 1000) {
        await page.waitForFunction(() => window.__fymsScene.getState().isSettled)
        await page.waitForTimeout(wait - 300)
      } else await page.waitForTimeout(wait)
      if (selfTest && index < 3) {
        await page.waitForFunction(() => window.__fymsScene.getState().isSettled)
        await page.waitForTimeout(600)
        const fault = [
          '.smart-wall-scrim,.smart-wall-layer{opacity:0!important}', // 停在第三屏时露出没变暗的海报墙
          'body>*{visibility:hidden!important}body *{visibility:hidden!important}', // 整屏变空
          '', // 逐帧重画的图层
        ][index]
        await page.evaluate(css => {
          const style = Object.assign(document.createElement('style'), { id: 'fault', textContent: css })
          document.head.append(style)
          if (css) return
          const tiles = document.querySelectorAll('.wall-tile, .wall-tile-poster')
          const until = Date.now() + 900
          const redraw = () => {
            for (const tile of tiles) tile.style.outline = `1px solid rgb(${Date.now() % 255},9,9)`
            if (Date.now() < until) requestAnimationFrame(redraw)
          }
          window.__fymsScene.goTo(1)
          redraw()
        }, fault)
        // 机器忙时取图慢，至少等到出了新图
        const taken = shots.length
        for (let i = 0; i < 20 && (i < 8 || shots.length < taken + 2); i++) await page.waitForTimeout(100)
        await page.evaluate(() => document.getElementById('fault').remove())
        await page.waitForTimeout(700)
      }
    }
    await cdp.send('Page.stopScreencast')
    const samples = await page.evaluate(() => window.__samples)
    const traced = new Promise(resolve => tracer.once('Tracing.tracingComplete', resolve))
    await tracer.send('Tracing.end')
    await traced
    events.sort((a, b) => a.ts - b.ts)

    const problems = []
    // 1. 缺图块与重画
    const drawn = events.filter(event => event.name === 'LayerTreeHostImpl::CalculateRenderPasses' && event.args && 'missing tiles' in event.args)
    const missing = []
    let position = ''
    for (const event of events) {
      if (event.name.startsWith('pos:')) position = event.name.slice(4)
      if (drawn.includes(event) && event.args['missing tiles']) missing.push({ count: event.args['missing tiles'], position })
    }
    if (!drawn.length) problems.push('没有取到合成器数据，结果不可信')
    if (missing.length) problems.push(`纯色块：${drawn.length} 帧里有 ${missing.length} 帧缺图块，最多一帧缺 ${Math.max(...missing.map(({ count }) => count))} 块，在第 ${[...new Set(missing.map(item => item.position))].slice(0, 8).join('、')} 屏处`)

    const watched = new Map()
    await cdp.send('DOM.getDocument', { depth: 0 })
    for (const [layer, node] of layers) {
      try {
        const { object } = await cdp.send('DOM.resolveNode', { backendNodeId: node })
        const { result } = await cdp.send('Runtime.callFunctionOn', {
          objectId: object.objectId,
          returnByValue: true,
          functionDeclaration: `function () {
            const el = this.nodeType === 1 ? this : this.parentElement
            return el?.closest('.wall-tile, .smart-poster-item, .player-stage, .smart-wall-scrim') && !el.closest('.wall-tile-meta, .wall-tile-badges, .wall-file-ribbon') ? el.className.split(' ')[0] : ''
          }`,
        })
        if (result.value) watched.set(layer, result.value)
      } catch { /* 图层对应的元素已经移除 */ }
    }
    let step = 0
    const redraws = new Map()
    let tasks = 0
    for (const event of events) {
      if (event.name.startsWith('step:')) step = event.name
      if (event.name !== 'RasterTask') continue
      tasks++
      const { layerId, sourceFrameNumber } = event.args?.tileData ?? {}
      if (!watched.has(layerId)) continue
      const key = `${step} ${layerId}`
      if (!redraws.has(key)) redraws.set(key, { name: watched.get(layerId), frames: new Set() })
      redraws.get(key).frames.add(sourceFrameNumber)
    }
    const most = [...redraws.values()].sort((a, b) => b.frames.size - a.frames.size)[0]
    if (most?.frames.size > MAX_REDRAW) problems.push(`纯色块的前兆：.${most.name} 在一次转场里重画了 ${most.frames.size} 次`)

    // 2、3. 逐帧取图
    const sampleAt = at => samples.findLast(sample => sample.at <= at)?.scene ?? 0
    // 取图比页面状态晚一拍，前后都停着的才比
    const sceneAt = at => sampleAt(at - 400) === sampleAt(at + 150) ? sampleAt(at) : 0
    const pictures = await Promise.all(shots.map(async shot => ({ ...shot, scene: sceneAt(shot.at), blocks: await blocks(shot.data) })))
    const usual = new Map()
    for (const picture of pictures) if (picture.scene) usual.set(picture.scene, [...(usual.get(picture.scene) ?? []), picture])
    const middle = values => values.sort((a, b) => a - b)[values.length >> 1]
    const typical = new Map([...usual].map(([scene, list]) => [scene, list[0].blocks.map((_, i) => [0, 1, 2].map(k => middle(list.map(picture => picture.blocks[i].mean[k]))))]))
    let blank = 0
    let flash = 0
    pictures.forEach((picture, index) => {
      const save = kind => out && fs.writeFileSync(path.join(out, `${budget}-${String(index).padStart(4, '0')}-${kind}.jpg`), picture.data)
      if (share(picture.blocks, block => block.flat) > 0.8) { blank++; save('blank') }
      const reference = typical.get(picture.scene)
      const differs = ({ mean }, i) => mean.some((value, k) => Math.abs(value - reference[i][k]) > 26)
      if (reference && picture.blocks.filter(differs).length / reference.length > 0.12) { flash++; save('flash') }
      else save('ok')
    })
    if (blank) problems.push(`整屏变空：${pictures.length} 帧里有 ${blank} 帧`)
    if (flash) problems.push(`闪过别的屏：停稳后有 ${flash} 帧画面不对`)

    const expected = new Map()
    for (const sample of samples) if (sample.scene) expected.set(sample.scene, sample.acts)
    const strays = samples.filter(sample => sample.scene && sample.acts !== expected.get(sample.scene))
    if (strays.length) problems.push(`闪过别的屏：停稳后有 ${strays.length} 次各幕透明度不对，例如第 ${strays[0].scene + 1} 屏是 ${strays[0].acts}`)

    const visited = [...new Set(samples.filter(sample => sample.scene).map(sample => sample.scene + 1))].sort()
    if (!selfTest && visited.join() !== '2,3,4') problems.push(`只停到了第 ${visited.join('、')} 屏，没滚全`)

    return { budget, problems, summary: `合成 ${drawn.length} 帧，取图 ${pictures.length} 张，重画图块 ${tasks} 次，单层最多 ${most?.frames.size ?? 0} 次` }
  } finally {
    await browser.close()
  }
}

// ---------- 手机 ----------
const PHONE = { width: 390, height: 760 }
const FRAME = 16
// 动作：to 先停到第几屏，end 把屏内长内容滑到底，drag 从 y 拖到 y 用几帧，up 松手，wait 等几帧，size 视口变高多少
const gestures = {
  '从首屏划到第二屏，等它播完': ['drag 560 260 12', 'wait 3', 'up', 'wait 230'],
  '第二屏没播完就往下划': ['drag 560 260 12', 'up', 'wait 60', 'drag 560 260 12', 'up', 'wait 70'],
  '转场中途又往下划': ['drag 560 260 10', 'up', 'wait 20', 'drag 560 300 10', 'up', 'wait 70'],
  '转场中途轻碰一下': ['drag 560 260 10', 'up', 'wait 26', 'drag 560 540 4', 'up', 'wait 70'],
  '转场中途往回划': ['to 1', 'drag 560 260 10', 'up', 'wait 24', 'drag 300 560 10', 'up', 'wait 70'],
  '第二屏往下再一路退回首屏': ['to 1', 'drag 560 260 12', 'up', 'wait 60', 'drag 260 560 12', 'up', 'wait 60', 'drag 260 560 12', 'up', 'wait 60'],
  '第三屏到第四屏再退回': ['to 2', 'end', 'drag 600 300 12', 'up', 'wait 60', 'drag 90 300 12', 'up', 'wait 60'],
  '第五屏到第六屏再退回': ['to 4', 'end', 'drag 560 260 12', 'up', 'wait 60', 'drag 260 560 12', 'up', 'wait 60'],
  '第六屏到末屏再退回': ['to 5', 'end', 'drag 560 260 12', 'up', 'wait 60', 'drag 260 560 12', 'up', 'wait 60'],
  '转场中途视口变高': ['to 1', 'drag 560 260 10', 'up', 'wait 22', 'size 130', 'wait 60'],
  '停着时地址栏收起又展开': ['to 1', 'wait 3', 'size 56', 'wait 30', 'size 0', 'wait 30'],
}
const first = Object.keys(gestures)[0]
const phonePages = [
  { name: '首页简中', path: '', api: '__fymsScene' },
  { name: '首页繁中', path: 'zh-hant/', api: '__fymsScene', only: first },
  { name: '首页英文', path: 'en/', api: '__fymsScene', only: first },
  { name: '网关简中', path: 'gateway/', api: '__gwScene' },
]

const phoneContext = (browser, more) => browser.newContext({ viewport: PHONE, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: 'zh-CN', ...more })

/** 一个手势从头走到尾，返回问题 */
async function gesture(browser, label, { path: where, api }, actions) {
  const context = await phoneContext(browser)
  try {
    const page = await context.newPage()
    await page.clock.install()
    await page.goto(url + where)
    await page.waitForFunction(name => window[name], api)
    await page.evaluate(() => { for (const img of document.images) img.loading = 'eager' })
    await page.clock.runFor(3000)
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(400)
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 2000))
    // 这两秒里可能正好轮到首屏自动换片。等它的淡入放完再开始，免得算成突变
    await page.waitForTimeout(900)
    await page.evaluate(({ api, FRAME }) => {
      // CSS 动画不归假时钟管，逐帧手动推进。冻住以后新开始的从 0 走起
      let frozen = false
      const clocks = new WeakMap()
      window.__frame = () => {
        for (const animation of document.getAnimations()) {
          if (!clocks.has(animation)) {
            clocks.set(animation, frozen ? 0 : Number(animation.currentTime ?? 0))
            animation.pause()
          }
          const time = clocks.get(animation) + FRAME
          clocks.set(animation, time)
          if (time >= animation.effect.getComputedTiming().endTime) animation.finish()
          else animation.currentTime = time
        }
        frozen = true
        const { scenePos, currentScene, isSettled } = window[api].getState()
        return { scenePos, currentScene, isSettled }
      }
      let target = document.body
      window.__touch = (type, y) => {
        if (type === 'touchstart') target = document.elementFromPoint(150, y) ?? document.body
        const event = new Event(type, { bubbles: true, cancelable: true })
        Object.defineProperty(event, 'touches', { value: type === 'touchend' ? [] : [{ clientX: 150, clientY: y }] })
        target.dispatchEvent(event)
      }
    }, { api, FRAME })

    const frames = []
    const step = async (what, count = 1) => {
      let state
      for (let i = 0; i < count; i++) {
        await page.clock.runFor(FRAME)
        state = await page.evaluate(() => window.__frame())
      }
      const image = await page.screenshot({ type: 'jpeg', quality: 70 })
      const pixels = await sharp(image).resize(39, 76, { fit: 'fill' }).removeAlpha().raw().toBuffer()
      frames.push({ ...state, what, image, pixels })
    }
    for (const action of actions) {
      const [kind, a, b, count] = action.split(' ').map((part, i) => i ? Number(part) : part)
      if (kind === 'to') {
        await page.evaluate(([api, scene]) => window[api].goTo(scene, true), [api, a])
        await page.clock.runFor(3500)
        for (let i = 0; i < 40; i++) await page.evaluate(() => window.__frame())
      } else if (kind === 'end') {
        await page.evaluate(api => {
          const scene = window[api].getState().currentScene
          for (const el of document.querySelectorAll(`[data-scene-idx="${scene}"]`)) el.scrollTop = el.scrollHeight
        }, api)
      } else if (kind === 'drag') {
        await page.evaluate(y => window.__touch('touchstart', y), a)
        for (let i = 1; i <= count; i++) {
          await page.evaluate(y => window.__touch('touchmove', y), a + (b - a) * i / count)
          await step('拖动')
        }
      } else if (kind === 'up') {
        await page.evaluate(() => window.__touch('touchend', 0))
        await step('松手')
      } else if (kind === 'size') {
        await page.setViewportSize({ width: PHONE.width, height: PHONE.height + a })
        await step('变高')
      } else for (let i = 0; i < a; i += 2) await step('等待', 2) // 两帧截一张，省一半时间，突变照样看得出
    }

    const change = frames.map(({ pixels }, i) => i ? pixels.reduce((sum, value, k) => sum + Math.abs(value - frames[i - 1].pixels[k]), 0) / pixels.length : 0)
    const light = ({ pixels }) => Math.round(pixels.reduce((sum, value) => sum + value, 0) / pixels.length)
    const problems = []
    frames.forEach((frame, i) => {
      if (!i) return
      const before = frames[i - 1]
      const around = [...change.slice(Math.max(1, i - 4), i), ...change.slice(i + 1, i + 5)].sort((a, b) => a - b)
      // 换了视口高度，内容本来就会挪动，只看转场位置有没有跳
      const jumped = frame.what === '变高'
        ? Math.abs(frame.scenePos - before.scenePos) > 0.15
        : change[i] > 5 && change[i] > around[around.length >> 1] * 3 + 1
      if (!jumped) return
      problems.push(`一帧内突变：第 ${i} 帧（${frame.what}）变化 ${change[i].toFixed(1)}，亮度 ${light(before)}→${light(frame)}，位置 ${before.scenePos.toFixed(2)}→${frame.scenePos.toFixed(2)}`)
      if (out) for (const k of [i - 1, i]) fs.writeFileSync(path.join(out, `${label}-${String(k).padStart(4, '0')}.jpg`), frames[k].image)
    })
    const last = frames.at(-1)
    if (!last.isSettled || last.currentScene !== last.scenePos) problems.push(`停错屏：画面在 ${last.scenePos.toFixed(2)}，页面以为在 ${last.currentScene}`)
    return { frames: frames.length, problems }
  } finally {
    await context.close()
  }
}

/** 真实触摸：浏览器有没有跟着滚页面 */
async function realTouch(browser, { path: where, api }) {
  const context = await phoneContext(browser)
  try {
    const page = await context.newPage()
    const cdp = await context.newCDPSession(page)
    await page.goto(url + where)
    await page.waitForFunction(name => window[name], api)
    await page.waitForLoadState('networkidle')
    const problems = []
    for (const [from, to, place] of [[PHONE.height - 40, 380, '屏幕底部'], [560, 260, '屏幕中间']]) {
      await page.evaluate(api => window[api].goTo(0, true), api)
      await page.waitForTimeout(500)
      const touch = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: 150, y }] })
      await touch('touchStart', from)
      for (let i = 1; i <= 12; i++) {
        await touch('touchMove', from + (to - from) * i / 12)
        await page.waitForTimeout(16)
      }
      const scrolled = await page.evaluate(() => Math.round(scrollY))
      await touch('touchEnd')
      await page.waitForTimeout(1600)
      const scene = await page.evaluate(api => window[api].getState().currentScene, api)
      if (scrolled) problems.push(`抢滚动：从${place}往上划，手指还没松开页面已经滚了 ${scrolled} 像素`)
      if (scene !== 1) problems.push(`从${place}往上划没有到第二屏，停在第 ${scene + 1} 屏`)
    }
    return { problems }
  } finally {
    await context.close()
  }
}

/** 固定在滚动内容上的元素不能实时模糊 */
async function liveBlur(browser, where) {
  const context = await phoneContext(browser)
  try {
    const page = await context.newPage()
    await page.goto(url + where)
    const found = await page.evaluate(() => [...document.querySelectorAll('body *')].filter(el => {
      const style = getComputedStyle(el)
      if (!/blur|url/.test(style.backdropFilter || style.webkitBackdropFilter || '') || !el.getClientRects().length) return false
      for (let at = el; at; at = at.parentElement) if (getComputedStyle(at).position === 'fixed') return true
      return false
    }).map(el => '.' + [...el.classList].join('.')))
    return { problems: found.map(name => `实时模糊：固定元素 ${name} 用了 backdrop-filter`) }
  } finally {
    await context.close()
  }
}

async function runPhone(engine) {
  const browser = await (engine === 'webkit' ? webkit.launch() : chromium.launch({ channel: 'chromium', args: ['--no-sandbox'] }))
  try {
    const jobs = []
    for (const page of phonePages) {
      for (const [name, actions] of Object.entries(gestures)) {
        if (!page.only || page.only === name) jobs.push([`${page.name}，${name}`, () => gesture(browser, `${engine}-${page.name}-${name}`, page, actions)])
      }
      if (engine === 'chromium') jobs.push([`${page.name}，真实触摸`, () => realTouch(browser, page)])
    }
    for (const where of ['', 'gateway/', 'features/', 'start/install/', 'gateway/docs/install/']) jobs.push([`/${where}`, () => liveBlur(browser, where)])
    const report = []
    let next = 0
    await Promise.all(Array.from({ length: 8 }, async () => {
      while (next < jobs.length) {
        const [name, job] = jobs[next++]
        report.push({ name, ...await job().catch(error => ({ problems: [`没跑完：${String(error).split('\n')[0]}`] })) })
      }
    }))
    return report
  } finally {
    await browser.close()
  }
}

if (out) fs.mkdirSync(out, { recursive: true })
const results = only === 'phone' ? [] : await Promise.all(budgets.map(run))
for (const { budget, problems, summary } of results) {
  console.log(`图块预算 ${budget} MB：${problems.length ? '有问题' : '正常'}（${summary}）`)
  for (const problem of problems) console.log(`  - ${problem}`)
}
if (selfTest) {
  const said = results[0].problems.join('\n')
  const missed = ['重画了', '整屏变空', '停稳后有'].filter(word => !said.includes(word))
  console.log(missed.length ? `自检没过，没报出：${missed.join('、')}` : '自检通过，三种故障都报出来了')
  process.exit(missed.length ? 1 : 0)
}

let failed = results.some(({ problems }) => problems.length)
if (only !== 'desktop') {
  await Promise.all(engines.map(async engine => {
    const report = await runPhone(engine).catch(error => error)
    if (report instanceof Error) {
      failed = true
      console.log(`手机 ${engine}：没跑起来（${report.message.split('\n')[0]}）`)
      return
    }
    const bad = report.filter(({ problems }) => problems.length)
    if (bad.length) failed = true
    console.log(`手机 ${engine}：${bad.length ? '有问题' : '正常'}（${report.length} 项，逐帧比对 ${report.reduce((sum, { frames = 0 }) => sum + frames, 0)} 张，${bad.length} 项不对）`)
    for (const { name, problems } of bad) for (const problem of problems) console.log(`  - ${name}：${problem}`)
  }))
}
server.close()
process.exit(failed ? 1 : 0)
