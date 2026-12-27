import config from '../../../site.config.mjs'
import type { Copy } from '../zh-CN'

export const site: Copy['site'] = {
  skip: 'Skip to content',
  homeLabel: 'FYMS home',
  mainNav: 'Main navigation',
  footNav: 'Footer navigation',
  menu: 'Menu',
  language: 'Choose a language',
  install: 'Install',
  nav: [
    ['Features', 'features/'],
    ['Docs', 'guide/libraries/'],
    [config.gateway.name.en, 'gateway/'],
  ],
  docsNavLabel: 'Documentation sections',
  docsNav: [
    ['Get started', 'start/install/'],
    ['Guide', 'guide/libraries/'],
    ['Plugins', 'plugins/overview/'],
    ['API', 'api/'],
    ['Changelog', 'changelog/'],
  ],
  foot: [
    ['Features', 'features/'],
    ['Install', 'start/install/'],
    ['Docs', 'guide/libraries/'],
    ['Plugin development', 'plugins/overview/'],
    ['Changelog', 'changelog/'],
    ['FAQ', 'faq/'],
    [config.gateway.name.en, 'gateway/'],
  ],
  /** 搜索里按产品筛选的名字 */
  product: 'Product',
  faq: ['FAQ', 'faq/'],
  feedback: 'Report an issue',
  about: 'FYMS (FeiYue Media Server)',
  free: 'Free to use',
  docWrong: 'Found a mistake or something unclear?',
  docReport: 'Report an issue',
  notEmby: 'Not affiliated with Emby',
  shareAlt: 'FYMS: a self-hosted media server for movies, TV shows and music',
  notFound: {
    title: 'Page not found | FYMS',
    description: 'This FYMS page may have moved. Return to the home page, open the installation guide or browse frequently asked questions.',
    h1: ['Page not found'],
    text: 'The link may be wrong, or the page has moved. Go back to the home page, or search the docs.',
    home: 'Go to the home page',
    install: 'Installation guide',
    linksLabel: 'Popular pages',
    links: [
      ['Features', 'features/'],
      ['Libraries and folder structure', 'guide/libraries/'],
      ['Plugin development', 'plugins/overview/'],
      ['FAQ', 'faq/'],
    ],
  },
}
