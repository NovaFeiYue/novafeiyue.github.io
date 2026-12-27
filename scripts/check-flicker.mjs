/**
 * 首页转场闪烁检查：自动来回滚动第二、三、四屏，逐帧取图，约一分钟跑完。不在发布流程里，改了首页动效后手动跑。
 *
 *   npm run build
 *   PLAYWRIGHT=<playwright-core 的 index.js> node scripts/check-flicker.mjs [--dir dist] [--size 1254x683@2] [--out 目录] [--self-test]
 *
 * 查三件事：
 *   1. 海报变成纯色块：浏览器合成器每帧报告的缺图块数，以及同一层图片在一次转场里重画了几次（正常只在进屏时画，逐帧重画迟早赶不上）。
 *   2. 整屏变空：截到的画面大部分没有内容。
 *   3. 闪过别的屏：停稳以后，画面或各幕的透明度和这一屏应有的样子不同。
 * 同时跑两遍：浏览器默认的图块预算，和只有一半的预算（模拟显存紧张）。
 * --self-test 故意制造三种故障，确认都能报出来。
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
const { chromium } = playwright.default ?? playwright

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

if (out) fs.mkdirSync(out, { recursive: true })
const results = await Promise.all(budgets.map(run))
server.close()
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
process.exit(results.some(({ problems }) => problems.length) ? 1 : 0)
