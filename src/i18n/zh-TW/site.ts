import config from '../../../site.config.mjs'
import type { Copy } from '../zh-CN'

export const site: Copy['site'] = {
  skip: '跳到正文',
  homeLabel: 'FYMS 首頁',
  mainNav: '主導覽',
  footNav: '頁尾導覽',
  menu: '選單',
  language: '選擇語言',
  install: '開始安裝',
  nav: [
    ['功能', 'features/'],
    ['文件', 'guide/libraries/'],
    [config.gateway.name['zh-TW'], 'gateway/'],
  ],
  docsNavLabel: '文件分區',
  docsNav: [
    ['快速開始', 'start/install/'],
    ['使用文件', 'guide/libraries/'],
    ['外掛開發', 'plugins/overview/'],
    ['API', 'api/'],
    ['更新日誌', 'changelog/'],
  ],
  foot: [
    ['功能', 'features/'],
    ['安裝', 'start/install/'],
    ['文件', 'guide/libraries/'],
    ['外掛開發', 'plugins/overview/'],
    ['更新日誌', 'changelog/'],
    ['常見問題', 'faq/'],
    [config.gateway.name['zh-TW'], 'gateway/'],
  ],
  /** 搜索里按产品筛选的名字 */
  product: '產品',
  faq: ['常見問題', 'faq/'],
  feedback: '回報問題',
  about: 'FYMS（FeiYue Media Server）',
  free: '免費使用',
  docWrong: '文件有誤或不清楚？',
  docReport: '回報問題',
  notEmby: '與 Emby 沒有關聯',
  shareAlt: 'FYMS：自建影視與音樂媒體伺服器',
  notFound: {
    title: '頁面不存在 | FYMS',
    description: '這個網址沒有對應的頁面。回到 FYMS 首頁，或從安裝指南和常見問題繼續查找。',
    h1: ['頁面不存在'],
    text: '連結可能有誤，或者頁面已經移動。可以回到首頁，或在文件中搜尋。',
    home: '回到首頁',
    install: '查看安裝文件',
    linksLabel: '常用頁面',
    links: [
      ['功能總覽', 'features/'],
      ['媒體庫與目錄結構', 'guide/libraries/'],
      ['外掛開發概述', 'plugins/overview/'],
      ['常見問題', 'faq/'],
    ],
  },
}
