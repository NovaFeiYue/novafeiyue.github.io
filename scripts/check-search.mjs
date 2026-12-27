import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'parse5'
import sharp from 'sharp'
import config from '../site.config.mjs'

const locales = { 'zh-Hans': '', 'zh-Hant': 'zh-hant/', en: 'en/' }
const root = config.origin + config.base + '/'
const seen = { title: new Map(), description: new Map() }
const cards = new Set()
const urls = new Map(Object.keys(locales).map(lang => [lang, new Set()]))
const bad = []
const read = name => readFileSync(join('dist', name), 'utf8')

function* nodes(node) {
  if (node.tagName) yield node
  for (const child of node.childNodes ?? []) yield* nodes(child)
}
const attr = (node, key) => node.attrs.find(a => a.name === key)?.value
const text = node => node.childNodes.map(c => c.value ?? text(c)).join('').trim()

for (const item of readdirSync('dist', { recursive: true })) {
  if (!item.endsWith('.html')) continue
  const path = item.replaceAll('\\', '/').replace(/index\.html$/, '')
  const lang = Object.keys(locales).find(id => locales[id] && path.startsWith(locales[id])) ?? 'zh-Hans'
  const slug = path.slice(locales[lang].length)
  const missing = /^404(\.html|\/)$/.test(slug)
  const all = [...nodes(parse(read(item)))]
  const tags = name => all.filter(n => n.tagName === name)
  const meta = name => tags('meta').filter(n => (attr(n, 'name') ?? attr(n, 'property')) === name).map(n => attr(n, 'content'))
  const links = rel => tags('link').filter(n => attr(n, 'rel') === rel)
  const fail = message => bad.push(`/${path} ${message}`)
  const single = (arr, expected, what) => {
    if (arr.length !== 1 || arr[0] !== expected) fail(`${what} 应为 ${expected}，实际为 ${arr.join(', ')}`)
  }
  for (const [field, values] of [['title', tags('title').map(text)], ['description', meta('description')]]) {
    const one = values[0]?.replace(/\s+/g, ' ').trim()
    if (!one || values.length !== 1) { fail(`${field} 缺失、为空或不止一个`); continue }
    const max = field === 'title' ? 65 : lang === 'en' ? 160 : 95
    const min = field === 'title' ? 7 : lang === 'en' ? 50 : 20
    if (one.length > max || one.length < min) fail(`${field} 的长度为 ${one.length}，应在 ${min} 到 ${max} 之间`)
    const key = one.toLowerCase()
    if (seen[field].has(key)) fail(`${field} 和 /${seen[field].get(key)} 重复`)
    seen[field].set(key, path)
    single(meta('og:' + field), one, 'og:' + field)
    single(meta('twitter:' + field), one, 'twitter:' + field)
  }
  const main = tags('main')[0]
  if (!main) fail('没有 main')
  let previous = 0
  for (const el of main ? nodes(main) : []) {
    if (/^h[1-6]$/.test(el.tagName)) {
      const level = Number(el.tagName[1])
      if (level > previous + 1 || !text(el)) fail(`标题为空或跳级 ${el.tagName} ${text(el)}`)
      previous = level
    }
    if (el.tagName === 'img') {
      const alt = attr(el, 'alt')
      if (alt == null || (alt && !alt.trim()) || /^(undefined|null|image|图片)$|\.(png|webp|jpe?g)$/i.test(alt ?? '')) fail('图片替代文字无效')
      if (!alt && el.parentNode.tagName === 'a' && !text(el.parentNode) && !attr(el.parentNode, 'aria-label')) fail('图片链接没有名称')
    }
  }
  const canonical = links('canonical')
  const alternate = links('alternate').filter(n => attr(n, 'hreflang'))
  const json = tags('script').filter(n => attr(n, 'type') === 'application/ld+json')
  if (missing) {
    if (canonical.length || alternate.length || json.length) fail('404 不应声明规范网址、其他语言或结构化数据')
    if (!tags('a').some(n => attr(n, 'href') === config.base + '/' + locales[lang])) fail('404 没有返回本语言首页的链接')
    continue
  }
  urls.get(lang).add(root + path)
  single(canonical.map(n => attr(n, 'href')), root + path, 'canonical')
  single(meta('og:url'), root + path, 'og:url')
  if (alternate.length !== 4) fail('应有 4 个 hreflang')
  for (const [id, dir] of Object.entries({ ...locales, 'x-default': locales.en })) {
    single(alternate.filter(n => attr(n, 'hreflang') === id).map(n => attr(n, 'href')), root + dir + slug, id)
  }
  if (slug === 'terms/' || slug === 'privacy/') {
    const dates = tags('time').map(el => attr(el, 'datetime'))
    if (dates.length !== 1 || !/^\d{4}-\d{2}-\d{2}$/.test(dates[0])) fail('缺少更新日期')
  }
  const docs = meta('og:type')[0] === 'article'
  const kind = slug.startsWith('gateway/') ? 'gateway' : docs ? 'docs' : slug.startsWith('features/') ? 'features' : 'home'
  const card = `cards/${kind}-${lang}.jpg`
  for (const key of ['og:image', 'twitter:image']) single(meta(key), root + card, key)
  cards.add(card)
  if (json.length !== 1) { fail('缺少 JSON-LD 或重复输出'); continue }
  const graph = JSON.parse(text(json[0]))['@graph']
  const type = name => graph.find(n => n['@type'] === name)
  if (!slug && type('SoftwareApplication')?.offers.price !== 0) fail('缺少软件价格')
  if (slug && type('BreadcrumbList')?.itemListElement.at(-1).item !== root + path) fail('面包屑地址错误')
  if (slug === 'faq/') {
    if (type('FAQPage')?.mainEntity.length !== tags('h3').length) fail('问答数不符')
  } else if (docs && type('TechArticle')?.url !== root + path) fail('文档结构化数据错误')
}
for (const card of cards) {
  const path = join('dist', card)
  if (!existsSync(path)) { bad.push(`缺少 ${card}`); continue }
  const { width, height, format } = await sharp(path).metadata()
  if (width !== 1200 || height !== 630 || format !== 'jpeg' || statSync(path).size > 200 * 1024) bad.push(`${card} 的尺寸、格式或体积不符合要求`)
}
if (cards.size !== 12) bad.push('首页、功能页、文档和网关应各有三种语言的分享图')
const maps = readdirSync('dist').filter(n => /^sitemap.*\.xml$/.test(n))
const robots = read('robots.txt')
if (!config.indexing) {
  if (maps.length || !robots.includes('Allow: /') || robots.includes('Disallow:') || robots.includes('Sitemap:')) bad.push('收录关闭时应允许抓取（不写 Disallow）、不写 Sitemap 且不生成站点地图')
} else {
  if (!robots.includes('Allow: /') || !robots.includes('Sitemap: ' + root + 'sitemap-index.xml')) bad.push('robots.txt 配置错误')
  if (maps.length !== 4) bad.push('应有三份站点地图和一份索引')
  const index = read('sitemap-index.xml')
  for (const [lang, pending] of urls) {
    const file = `sitemap-${lang}.xml`
    if (!index.includes(`<loc>${root}${file}</loc>`)) bad.push(`站点地图索引缺少 ${file}`)
    for (const [, url, date] of read(file).matchAll(/<url><loc>([^<]+)<\/loc>(.*?)<\/url>/g)) {
      if (!pending.delete(url) || !/^<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>$/.test(date)) bad.push(`${file} 地址或日期错误 ${url}`)
    }
    for (const url of pending) bad.push(`${file} 缺少 ${url}`)
  }
}
if (bad.length) { console.error(bad.join('\n')); process.exitCode = 1 }
else console.log(`搜索信息、结构化数据、${cards.size} 张分享图和站点地图检查通过`)
