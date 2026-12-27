// 构建以后运行：站内链接、锚点、图片和文件都在不在，noindex 对不对，三种语言齐不齐，有没有漏翻。--external 连外部链接也查
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs'
import { join } from 'node:path'
import config from '../site.config.mjs'
import { LANG_DIRS, parse } from '../src/products.mjs'
// 不能出现的词不写在这里，用环境变量 WORDS 传一个正则
const words = process.env.WORDS && new RegExp(process.env.WORDS, 'i')
const root = 'dist', bad = [], outside = new Map(), pages = new Map()
const walk = dir => readdirSync(dir, { withFileTypes: true }).flatMap(one => one.isDirectory() ? walk(join(dir, one.name)) : [join(dir, one.name)])
const files = walk(root).filter(file => file.endsWith('.html'))
const decode = text => text.replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"')

// 语言：网址里的目录对 html 的 lang
const LANGS = Object.fromEntries(Object.entries(LANG_DIRS).map(([lang, dir]) => [dir, lang]))
// 三种语言已统一采用新版一镜到底首页，标题层级完全一致
const DIFFERENT = []
const simplified = new Set(readFileSync('scripts/simplified.txt', 'utf8').trim())
// 大陆说法。繁中里出现就是漏翻
const mainland = /視頻|軟件|硬件|網絡(?!卡)|信息|默認|服務器|用戶(?!端)|設置|登錄|質量|文檔|插件|菜單|鼠標|屏幕|數據(?!機)|緩存|內存|磁盤|硬盤|網盤|端口|域名(?!稱)|反饋|刮削|元數據|字符|字節|歌單|劇集/
// 插件示例把三种语言的消息放在同一份清单里，各语言页面都要保留这些原文。
const demoMessages = /接口 \{version\}，内容语言 \{lang\}|API \{version\}，內容語言 \{lang\}/g
// 本来就要写原文的：[页面, 文字]。命令行工具只有简中输出，FYMS 按这几个简体字识别文件夹，「音流」是 App 的名字
const VERBATIM = [
  ['plugins/api/', demoMessages],
  ['plugins/quickstart/', demoMessages],
  ['plugins/quickstart/', /連線正常，目錄裡有 1 部作品|"(?:接口示例|媒体与备份|登录|API 示範|媒體與備份|登入|示例)"/g],
  ['plugins/quickstart/', /请求|返回|字节|连接正常，目录里有 1 部作品|示例剧|用法：fyms plugin|错误|提醒/g],
  ['guide/libraries/', /「特别篇」/g],
  ['plugins/api/', /「(?:动画|动漫|番剧)」/g],
  ['guide/music-apps/', /音流/g],
]

for (const file of files) {
  const html = readFileSync(file, 'utf8'), url = `${config.base}/${file.slice(root.length + 1).replaceAll('\\', '/').replace(/index\.html$/, '')}`
  pages.set(url, { html, ids: new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(match => decode(match[1]))) })
}
// 还没翻译的产品，框架会用简中的正文生成另外两种语言的页面。导航里没有它们，等翻译好再查
let waiting = 0
const exists = path => { const file = join(root, decodeURIComponent(path.slice(config.base.length))); return existsSync(file) && (statSync(file).isFile() || existsSync(join(file, 'index.html'))) }
for (const [url, { html, ids }] of pages) {
  const { lang, path, product, ready } = parse(url), dir = LANG_DIRS[lang]
  if (!ready) { waiting++; continue }
  const say = text => bad.push(`${url} ${text}`)
  const body = html.replace(/<script[\s\S]*?<\/script>/g, '')
  const links = [...body.matchAll(/\s(?:href|src|data-src)="([^"]*)"/g)].map(match => decode(match[1])).concat([...body.matchAll(/\s(?:srcset|imagesrcset)="([^"]*)"/g)].flatMap(match => match[1].split(/,\s+/).map(one => one.trim().split(' ')[0])))
  for (const link of links) {
    if (/^(data|mailto):/.test(link)) continue
    if (link === '' || link === '#') { say('有空链接'); continue }
    const to = new URL(link, config.origin + url)
    if (to.origin !== config.origin || !to.pathname.startsWith(config.base + '/')) { if (!outside.has(to.href)) outside.set(to.href, url); continue }
    if (!exists(to.pathname)) { say(`链接打不开 ${link}`); continue }
    if (to.hash) { const target = to.pathname === url ? { ids } : pages.get(to.pathname); if (target && !target.ids.has(decodeURIComponent(to.hash.slice(1)))) say(`没有这个锚点 ${link}`) }
    if (!to.pathname.endsWith('/') && !/\.[a-z0-9]+$/.test(to.pathname)) say(`少了末尾的斜杠 ${link}`)
  }
  const missing = /^404(\.html|\/)$/.test(path)
  const shouldIndex = config.indexing && !missing
  if (/name="robots" content="noindex, nofollow"/.test(html) === shouldIndex) say(shouldIndex ? '已开放收录，却还有 noindex' : '没有 noindex, nofollow')
  if ((html.match(/<h1[\s>]/g) ?? []).length !== 1) say('一页要有一个 h1')
  if (/<img(?![^>]*\salt)/.test(body)) say('图片没有 alt')
  for (const need of ['<title>', 'name="description"', 'property="og:image"']) if (!html.includes(need)) say(`缺 ${need}`)
  const text = body.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ')
  if (words && words.test(text)) say(`出现了「${text.match(words)[0]}」`)

  // ---- 产品 ----
  if (/[⟦⟧〘〙]/.test(html)) say('没有换掉的界面名标记')
  if (/%(?:gateway|fyms)[a-z-]*%/.test(html)) say(`没有换掉的名字 ${html.match(/%(?:gateway|fyms)[a-z-]*%/)[0]}`)
  if (!/与 Emby 没有关联|與 Emby 沒有關聯|Not affiliated with Emby/.test(text)) say('页脚没有写明与 Emby 没有关联')
  if (product.id === 'fyms') { if (!/免费使用|免費使用|Free to use/.test(text)) say('没有授权说明') }
  else {
    // 网关只写需要激活码
    const sale = text.match(/免费|收费|价格|试用|免費|收費|價格|試用|\bpric|\btrial\b/i)
    if (sale) say(`不该出现「${sale[0]}」`)
    if (!html.match(/<title>([^<]*)/)?.[1].includes(product.name[lang])) say('标题里没有产品名')
  }

  // ---- 语言 ----
  if (!html.includes(`<html lang="${LANGS[dir]}"`)) say(`lang 应该是 ${LANGS[dir]}`)
  if (!missing) {
    if (!dir) {
      const shape = page => [...page.html.matchAll(/<h([1-4])[\s>]/g)].map(match => match[1]).join('')
      for (const other of Object.keys(LANGS).filter(one => one && product.locales.includes(LANGS[one]))) {
        const twin = pages.get(`${config.base}/${other}${path}`)
        if (!twin) say(`没有 ${LANGS[other]} 的页面`)
        else if (!DIFFERENT.includes(path) && shape(twin) !== shape({ html })) say(`${LANGS[other]} 的标题数量或层级不一样`)
      }
    }
  }
  if (!dir) continue
  // 切换语言用的链接和提示本来就是别的语言，先去掉。页面数据和属性里的文字也要看
  // 网关界面上的名字保留简中原文，标了 lang="zh-CN"
  const own = html.replace(/<(span|code)(?=[^>]*\slang="zh-CN")[^>]*>[\s\S]*?<\/\1>/g, '').replace(/<aside class="lang-hint[\s\S]*?<\/aside>/g, '').replace(/<a [^>]*data-lang="[\s\S]*?<\/a>/g, '').replace(/<link rel="alternate"[^>]*>/g, '').replace(/<style[\s\S]*?<\/style>/g, '')
  for (const [, href] of own.matchAll(/<a [^>]*?href="([^"#]+)/g)) {
    const to = new URL(decode(href), config.origin + url)
    if (to.origin === config.origin && to.pathname.startsWith(config.base + '/') && !to.pathname.startsWith(`${config.base}/${dir}`) && !/\.\w+$/.test(to.pathname)) say(`链接到了别的语言 ${href}`)
  }
  let read = decode(own.replace(/<script(?! id="fyms|[^>]*type="application\/json")[\s\S]*?<\/script>/g, '').replace(/<(?:div|span)[^>]*class="(?:ec-line|code)"[^>]*>/g, '\n').replace(/<\/?(?:span|a|em|strong|code|mark)\b[^>]*>/g, ''))
  for (const [page, one] of VERBATIM) if (page === path) read = read.replace(one, '')
  const chars = dir === 'en/' ? read.match(/[\u3400-\u9fff\u3001\u3002\uff01-\uff5e]+/g) : [...read].filter(char => simplified.has(char))
  if (chars?.length) say(`漏翻：${[...new Set(chars)].slice(0, 12).join(' ')}`)
  const term = dir === 'zh-hant/' && read.match(new RegExp(`.{0,8}(${mainland.source}).{0,8}`))
  if (term) say(`大陆说法：${term[0].trim()}`)
}

// ---- 名字和镜像地址只写在 site.config.mjs 里 ----
const literal = new RegExp([config.image, config.oldImage, config.gateway.image, config.gateway.oldImage, ...config.products.filter(one => one.root).flatMap(one => Object.values(one.name))].join('|'))
const text = dir => readdirSync(dir, { withFileTypes: true }).flatMap(one => one.isDirectory() ? text(join(dir, one.name)) : /\.(mdx?|astro|ts|mjs|json|ya?ml|css|sh)$/.test(one.name) ? [join(dir, one.name)] : [])
// 插件开发的四篇从插件仓库同步，里面的镜像地址以那边为准
for (const file of [...text('src'), ...text('public')]) {
  if (/[\\/]plugins[\\/]quickstart\.md$/.test(file)) continue
  const found = readFileSync(file, 'utf8').match(literal)
  if (found) bad.push(`${file} 直接写了「${found[0]}」，换成 site.config.mjs 里的值`)
}

// ---- 旧文档站的网址对照表 ----
for (const [from, to] of Object.entries(JSON.parse(readFileSync('docs/gateway-redirects.json', 'utf8')))) if (!pages.has(`${config.base}/${to}`)) bad.push(`对照表里 ${from} 指向的 ${to} 不存在`)
if (process.argv.includes('--external')) {
  await Promise.all([...outside].filter(([href]) => /^https?:/.test(href) && !href.startsWith(config.origin + config.base)).map(async ([href, from]) => {
    try { const answer = await fetch(href, { headers: { 'User-Agent': 'Mozilla/5.0 link check' }, signal: AbortSignal.timeout(20000) }); if (answer.status >= 400 && ![403, 429].includes(answer.status)) bad.push(`${from} 外部链接 ${href} 返回 ${answer.status}`) } catch (error) { bad.push(`${from} 外部链接 ${href} ${error.message}`) }
  }))
}
console.log([...new Set(bad)].join('\n') || '没有问题')
if (waiting) console.log(`${waiting} 页还没有翻译，没有查：${config.products.filter(one => one.locales.length < Object.keys(LANG_DIRS).length).map(one => one.id).join('、')}`)
console.log(`查了 ${pages.size - waiting} 页，${outside.size} 个外部链接`)
process.exit(bad.length ? 1 : 0)
