// 从最终 HTML 取正文和标题，尤其是 FAQ，避免另存一份容易过期的问答。
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from 'parse5'
import config from '../site.config.mjs'
import { parse as place } from '../src/products.mjs'

const locales = {
  'zh-CN': { dir: '', lang: 'zh-Hans' },
  'zh-TW': { dir: 'zh-hant/', lang: 'zh-Hant' },
  en: { dir: 'en/', lang: 'en' },
}
const root = config.origin + config.base + '/'
const attr = (node, name) => node.attrs?.find(a => a.name === name)?.value
function find(node, test) {
  if (test(node)) return node
  for (const child of node.childNodes ?? []) {
    const found = find(child, test)
    if (found) return found
  }
}
const text = node => node.value ?? node.childNodes.map(text).join(/^(ul|ol|tr|thead|tbody|table)$/.test(node.tagName) ? ' ' : '').trim()

function questions(doc) {
  const article = find(doc, n => attr(n, 'class')?.split(' ').includes('sl-markdown-content'))
  const list = []
  let answer
  for (const block of article.childNodes) {
    const heading = find(block, n => /^h[23]$/.test(n.tagName))
    if (heading) {
      answer = undefined
      if (heading.tagName === 'h3') {
        answer = { '@type': 'Answer', text: '' }
        list.push({ '@type': 'Question', name: text(heading), acceptedAnswer: answer })
      }
    } else if (answer && block.tagName) {
      answer.text = (answer.text + ' ' + text(block)).trim()
    }
  }
  if (!list.length || list.some(q => !q.acceptedAnswer.text)) throw Error('FAQ 缺问题或回答')
  return list
}

// GitHub Pages 检出完整历史。无 .git 的源码包使用内容文件本身的修改时间。
function history() {
  const dates = new Map()
  if (existsSync('.git')) {
    const log = execFileSync('git', ['log', '--format=@%cs', '--name-only', '--', 'src', 'site.config.mjs'], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 })
    let day
    for (const line of log.split(/\r?\n/)) {
      if (line.startsWith('@')) day = line.slice(1)
      else if (line && !dates.has(line)) dates.set(line, day)
    }
  }
  return (file) => dates.get(file) ?? statSync(file).mtime.toISOString().slice(0, 10)
}

function modified(date, path, locale, dir) {
  if (!path || path.startsWith('features/')) {
    const section = path ? 'features' : 'home'
    const page = !path ? 'HomeV3' : path === 'features/' ? 'Features' : 'Feature'
    return [date(`src/i18n/${locale}/${section}.ts`), date(`src/components/pages/${page}.astro`)].sort().at(-1)
  }
  if (path === 'gateway/') return [date(`src/i18n/${locale}/gateway.ts`), date('src/components/pages/Gateway.astro')].sort().at(-1)
  const source = 'src/content/docs/' + dir + path.slice(0, -1)
  const file = [source + '.md', source + '.mdx', source + '/index.mdx', source + '/index.md'].find(existsSync)
  if (file) return date(file)
  // 独立 Astro 路由也可以加入站点地图。
  const page = ['src/pages/' + dir, 'src/pages/[lang]/', 'src/pages/[...lang]/']
    .flatMap(folder => [folder + path.slice(0, -1) + '.astro', folder + path + 'index.astro']).find(existsSync)
  if (!page) throw Error(`没有找到 /${dir}${path} 的更新时间来源`)
  return date(page)
}

function describe(doc, location, date) {
  const locale = attr(find(doc, n => n.tagName === 'html'), 'lang')
  const { dir, lang } = locales[locale]
  const path = location.slice(dir.length)
  const product = place(`${config.base}/${location}`).product, name = product.name[locale]
  const url = root + location
  const meta = key => attr(find(doc, n => n.tagName === 'meta' && (attr(n, 'property') ?? attr(n, 'name')) === key), 'content')
  const title = text(find(doc, n => n.tagName === 'title')).replace(` | ${name}`, '')
  const lastmod = ['terms/', 'privacy/'].includes(path)
    ? attr(find(doc, n => n.tagName === 'time'), 'datetime')
    : modified(date, path, locale, dir)
  const common = { url, inLanguage: lang, description: meta('description'), image: meta('og:image') }
  const graph = []
  if (!path) {
    graph.push({ '@type': 'SoftwareApplication', name: 'FYMS', applicationCategory: 'MultimediaApplication',
      offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' }, ...common })
  } else {
    const crumbs = [['FYMS', root + dir]]
    if (path.startsWith('features/') && path !== 'features/') {
      const name = text(find(doc, n => n.tagName === 'a' && attr(n, 'href') === config.base + '/' + dir + 'features/'))
      crumbs.push([name, root + dir + 'features/'])
    }
    if (product.root && path !== product.root) crumbs.push([name, root + dir + product.root])
    crumbs.push([title, url])
    graph.push({ '@type': 'BreadcrumbList', itemListElement: crumbs.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) })
    if (path === 'faq/') graph.push({ '@type': 'FAQPage', ...common, mainEntity: questions(doc) })
    else if (meta('og:type') === 'article') graph.push({ '@type': 'TechArticle', headline: title, dateModified: lastmod, ...common })
  }
  return { lang, url, lastmod, graph }
}

function maps(dir, entries) {
  const xml = str => str.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  function save(name, tag, body) {
    writeFileSync(join(dir, name), `<?xml version="1.0" encoding="UTF-8"?>\n<${tag} xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body.join('\n')}\n</${tag}>\n`)
  }
  const index = Object.values(locales).map(({ lang }) => {
    const pages = entries.filter(one => one.lang === lang)
    const file = `sitemap-${lang}.xml`
    save(file, 'urlset', pages.map(({ url, lastmod }) => `  <url><loc>${xml(url)}</loc><lastmod>${lastmod}</lastmod></url>`))
    return `  <sitemap><loc>${xml(root + file)}</loc></sitemap>`
  })
  save('sitemap-index.xml', 'sitemapindex', index)
}

export function searchMetadata() {
  return {
    name: 'fyms-search',
    hooks: {
      'astro:build:done': ({ dir }) => {
        const out = fileURLToPath(dir)
        const date = history()
        const entries = []
        for (const item of readdirSync(out, { recursive: true, withFileTypes: true })) {
          if (item.name !== 'index.html') continue
          const file = join(item.parentPath, item.name)
          const location = relative(out, file).split(sep).join('/').replace(/index\.html$/, '')
          if (/(^|\/)404\/$/.test(location)) continue
          const html = readFileSync(file, 'utf8')
          const page = describe(parse(html), location, date)
          entries.push(page)
          const data = JSON.stringify({ '@context': 'https://schema.org', '@graph': page.graph }).replaceAll('<', '\\u003c')
          writeFileSync(file, html.replace('</head>', () => `<script type="application/ld+json">${data}</script></head>`))
        }
        if (config.indexing) maps(out, entries)
      },
    },
  }
}
