// 发布到 GitHub Pages 前调用：以线上当前内容为准，保留被新版换下的 _astro 文件 24 小时，
// 避免页面 HTML 缓存（10 分钟）或刚打开的旧标签页请求旧哈希样式表、脚本时 404。
// 每次发布生成 dist/_astro/manifest.json 记录当前文件与各旧文件的「换下时间」；
// 首次发布线上还没有清单时，从线上页面 HTML 及其引用的样式、脚本中递归发现当前在用的 _astro 文件。
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import config from '../site.config.mjs'

const distDir = process.env.KEEP_ASSETS_DIST || 'dist'
const distAstro = join(distDir, '_astro')
const baseUrl = (process.env.KEEP_ASSETS_ORIGIN || `${config.origin}${config.base}/`).replace(/\/?$/, '/')
const astroUrlPrefix = `${baseUrl}_astro/`
const now = process.env.KEEP_ASSETS_NOW ? Number(process.env.KEEP_ASSETS_NOW) : Math.floor(Date.now() / 1000)
const ttlSeconds = 24 * 60 * 60
const timeoutMs = 10000
const manifestName = 'manifest.json'

// 只接受 _astro 目录下的普通文件名，拒绝路径分隔符、..、隐藏文件和清单本身
const SAFE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/
const isSafeName = name =>
  typeof name === 'string' &&
  name.length > 0 &&
  name.length <= 200 &&
  name !== manifestName &&
  !name.includes('..') &&
  SAFE_NAME.test(name)

async function fetchRes(url) {
  try {
    return await fetch(url, {
      headers: { 'User-Agent': 'fyms-site-publish/1' },
      signal: AbortSignal.timeout(timeoutMs),
    })
  } catch (err) {
    return { ok: false, status: 0, error: err?.message || String(err) }
  }
}

async function runPool(items, limit, worker) {
  let idx = 0
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (idx < items.length) {
      const item = items[idx++]
      await worker(item)
    }
  })
  await Promise.all(runners)
}

function listHtmlRoutes(dir) {
  const routes = []
  const walk = current => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const full = join(current, entry.name)
      if (entry.isDirectory()) walk(full)
      else if (entry.name.endsWith('.html')) {
        const rel = relative(dir, full).split(sep).join('/')
        routes.push(rel === 'index.html' ? '' : rel.replace(/\/index\.html$/, '/'))
      }
    }
  }
  walk(dir)
  return routes
}

function extractAstroRefsFromHtml(html) {
  const found = new Set()
  for (const m of html.matchAll(/\/_astro\/([A-Za-z0-9][A-Za-z0-9._-]*)/g)) {
    const name = m[1]
    if (isSafeName(name) && /\.(?:css|js|mjs|woff2?|ttf|otf|svg|png|webp|jpe?g)$/i.test(name)) {
      found.add(name)
    }
  }
  return found
}

function extractAstroRefsFromAsset(text) {
  const found = new Set()
  for (const m of text.matchAll(/\/_astro\/([A-Za-z0-9][A-Za-z0-9._-]*)/g)) {
    if (isSafeName(m[1])) found.add(m[1])
  }
  // 样式和脚本里常见的相对引用，如 url(./font.woff2)、import"./chunk.js"
  for (const m of text.matchAll(/["'(]\.\/([A-Za-z0-9][A-Za-z0-9._-]*\.(?:css|js|mjs|woff2?|ttf|otf|svg|png|webp|jpe?g))["')]/gi)) {
    if (isSafeName(m[1])) found.add(m[1])
  }
  return found
}

async function discoverLiveWithoutManifest(currentSet) {
  const routes = listHtmlRoutes(distDir)
  const queue = []
  const seen = new Set()
  const downloaded = new Map()
  let htmlOk = 0
  let htmlFail = 0

  const enqueue = name => {
    if (!isSafeName(name) || seen.has(name)) return
    seen.add(name)
    queue.push(name)
  }

  await runPool(routes, 16, async route => {
    const res = await fetchRes(baseUrl + route)
    if (!res.ok) {
      htmlFail++
      return
    }
    htmlOk++
    const html = await res.text()
    for (const name of extractAstroRefsFromHtml(html)) {
      if (/\.(?:css|js|mjs)$/i.test(name)) enqueue(name)
    }
  })

  if (htmlOk === 0) {
    console.warn(`提醒：无法从线上 ${baseUrl} 读取页面 HTML（失败 ${htmlFail} 个），跳过旧版资源保留`)
    return { downloaded, discovered: 0 }
  }

  // 递归扫描样式和脚本里再引用的 _astro 文件
  while (queue.length) {
    const batch = queue.splice(0, 16)
    await runPool(batch, 16, async name => {
      let buf = null
      if (currentSet.has(name)) {
        // 同名内容哈希文件与本地一致，直接读本地扫描其引用
        buf = readFileSync(join(distAstro, name))
      } else {
        const res = await fetchRes(astroUrlPrefix + name)
        if (!res.ok) {
          console.warn(`提醒：线上旧资源 _astro/${name} 读取失败（状态 ${res.status || res.error}），已跳过`)
          return
        }
        buf = Buffer.from(await res.arrayBuffer())
        downloaded.set(name, buf)
      }
      if (/\.(?:css|js|mjs)$/i.test(name)) {
        for (const ref of extractAstroRefsFromAsset(buf.toString('utf8'))) enqueue(ref)
      }
    })
  }

  return { downloaded, discovered: seen.size }
}

async function main() {
  if (!existsSync(distAstro)) {
    console.warn(`提醒：未找到 ${distAstro}，跳过旧版资源合并`)
    return
  }

  const currentFiles = readdirSync(distAstro, { withFileTypes: true })
    .filter(e => e.isFile() && isSafeName(e.name))
    .map(e => e.name)
    .sort()
  const currentSet = new Set(currentFiles)
  const nextRetired = {}
  let kept = 0
  let expired = 0

  try {
    const manifestRes = await fetchRes(astroUrlPrefix + manifestName)
    let liveManifest = null
    if (manifestRes.ok) {
      try {
        const parsed = await manifestRes.json()
        if (parsed && Array.isArray(parsed.current) && typeof parsed.retired === 'object' && parsed.retired !== null) {
          liveManifest = parsed
        } else {
          console.warn('提醒：线上 _astro/manifest.json 格式不符合预期，改用页面扫描方式')
        }
      } catch (err) {
        console.warn(`提醒：解析线上 _astro/manifest.json 失败（${err?.message || err}），改用页面扫描方式`)
      }
    }

    if (liveManifest) {
      // 候选保留列表：1) 上一版正在使用但被本次换下的文件（换下时间记为 now）；2) 之前已换下且未超过 24 小时的文件（沿用原换下时间）
      const candidates = new Map()
      for (const name of liveManifest.current) {
        if (!isSafeName(name) || currentSet.has(name)) continue
        candidates.set(name, now)
      }
      for (const [name, retiredAtRaw] of Object.entries(liveManifest.retired)) {
        if (!isSafeName(name) || currentSet.has(name) || candidates.has(name)) continue
        const retiredAt = Number(retiredAtRaw)
        if (!Number.isFinite(retiredAt) || retiredAt <= 0 || retiredAt > now + 300) continue
        if (now - retiredAt <= ttlSeconds) candidates.set(name, retiredAt)
        else expired++
      }

      await runPool([...candidates.entries()], 16, async ([name, retiredAt]) => {
        const res = await fetchRes(astroUrlPrefix + name)
        if (!res.ok) {
          console.warn(`提醒：线上旧资源 _astro/${name} 读取失败（状态 ${res.status || res.error}），已跳过`)
          return
        }
        const buf = Buffer.from(await res.arrayBuffer())
        writeFileSync(join(distAstro, name), buf)
        nextRetired[name] = retiredAt
        kept++
      })
      console.log(`依据线上清单：当前 ${currentFiles.length} 个文件，保留旧版 ${kept} 个，清理超期 ${expired} 个`)
    } else {
      console.log(`线上尚无 _astro/manifest.json（状态 ${manifestRes.status || manifestRes.error}），从线上页面扫描当前在用的样式和脚本`)
      const { downloaded, discovered } = await discoverLiveWithoutManifest(currentSet)
      for (const [name, buf] of downloaded) {
        writeFileSync(join(distAstro, name), buf)
        nextRetired[name] = now
        kept++
      }
      console.log(`首次页面扫描：发现线上引用 ${discovered} 个，保留被换下的旧版文件 ${kept} 个`)
    }
  } catch (err) {
    console.warn(`提醒：保留旧版 _astro 资源过程出错（${err?.message || err}），继续发布新版`)
  }

  mkdirSync(distAstro, { recursive: true })
  const sortedRetired = Object.fromEntries(Object.entries(nextRetired).sort(([a], [b]) => a.localeCompare(b)))
  writeFileSync(join(distAstro, manifestName), JSON.stringify({ current: currentFiles, retired: sortedRetired }, null, 2) + '\n')
}

await main()
