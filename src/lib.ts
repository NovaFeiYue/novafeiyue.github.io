import config from '../site.config.mjs'
import { LOCALES, localeIds, type Locale } from './i18n'
import { parse } from './products.mjs'

/** 站内地址，带上子目录。图片、下载文件不分语言，用这个 */
export const to = (path = '') => `${config.base}/${path}`.replace(/(?<!:)\/{2,}/g, '/')
/** 某种语言里的页面地址 */
export const linkTo = (locale: Locale) => (path = '') => to(LOCALES[locale].path + path)

/** 从网址看出是哪种语言 */
export const localeOf = (pathname: string): Locale => parse(pathname).lang as Locale
/** 从网址看出是哪个产品 */
export const productOf = (pathname: string) => parse(pathname).product
/** 同一页在各种语言里的地址。404 和还没翻译的产品没有对应的页面，给首页 */
export function alternates(pathname: string) {
  const { path, product } = parse(pathname)
  const same = path.replace(/^404(\.html|\/)?$/, '')
  return localeIds.map(id => {
    const ready = product.locales.includes(id)
    return { id, name: LOCALES[id].name, href: linkTo(id)(ready ? same : ''), ready }
  })
}

const FYMS_DOCS_PREFIXES = ['start/', 'guide/', 'plugins/', 'api/', 'faq/', 'changelog/']

/** FYMS 顶部导航当前项判断：所有文档分区统一高亮「文档」 */
export function fymsNavActive(pathname: string, itemPath: string) {
  const { path } = parse(pathname)
  if (itemPath === 'guide/libraries/') return FYMS_DOCS_PREFIXES.some(prefix => path.startsWith(prefix))
  return Boolean(itemPath) && path.startsWith(itemPath.split('/')[0] + '/')
}

/** FYMS 文档二级菜单当前项判断：返回对应二级菜单项的 path */
export function fymsDocsSection(pathname: string) {
  const { path } = parse(pathname)
  if (path.startsWith('start/')) return 'start/install/'
  if (path.startsWith('guide/')) return 'guide/libraries/'
  if (path.startsWith('plugins/')) return 'plugins/overview/'
  if (path.startsWith('api/')) return 'api/'
  if (path.startsWith('changelog/')) return 'changelog/'
  return ''
}

export { config }
