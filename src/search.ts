import { getCopy, getGateway, LOCALES } from './i18n'
import { alternates, config, linkTo, localeOf, productOf, to } from './lib'
import { fillNames } from './names.mjs'

const languages = { 'zh-CN': 'zh-Hans', 'zh-TW': 'zh-Hant', en: 'en' }
const captions = {
  'zh-CN': { features: 'FYMS 影视与音乐', docs: 'FYMS 安装与设置' },
  'zh-TW': { features: 'FYMS 影視與音樂', docs: 'FYMS 安裝與設定' },
  en: { features: 'FYMS movies, TV and music', docs: 'FYMS installation and setup' },
}

export function metadata(here: string, title: string, text: string, docs = false) {
  const locale = localeOf(here)
  const main = productOf(here).id === 'fyms'
  const description = fillNames(text, locale)
  const path = here.slice(linkTo(locale)().length)
  const missing = /^404(\.html|\/)?$/.test(path)
  const kind = !main ? 'gateway' : docs ? 'docs' : path.startsWith('features/') ? 'features' : 'home'
  const image = config.origin + to(`cards/${kind}-${languages[locale]}.jpg`)
  const alt = kind === 'gateway' ? getGateway(locale).page.title : kind === 'home' ? getCopy(locale).site.shareAlt : captions[locale][kind]
  const page = config.origin + here
  const links = missing ? [] : [
    { rel: 'canonical', href: page },
    ...alternates(here).map(({ id, href }) => ({ rel: 'alternate', hreflang: languages[id], href: config.origin + href })),
    { rel: 'alternate', hreflang: 'x-default', href: config.origin + linkTo('en')(path) },
  ]
  const properties = {
    'og:type': docs ? 'article' : 'website', 'og:site_name': main ? 'FYMS' : getGateway(locale).name, 'og:locale': LOCALES[locale].og,
    'og:title': title, 'og:description': description, 'og:url': page,
    'og:image': image, 'og:image:type': 'image/jpeg', 'og:image:width': '1200', 'og:image:height': '630', 'og:image:alt': alt,
  }
  const names = {
    description,
    ...(!config.indexing || missing ? { robots: 'noindex, nofollow' } : {}),
    'twitter:card': 'summary_large_image', 'twitter:title': title, 'twitter:description': description,
    'twitter:image': image, 'twitter:image:alt': alt,
  }
  return { links, properties, names }
}
