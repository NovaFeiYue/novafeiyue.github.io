import { defineConfig } from 'astro/config'
import starlight from '@astrojs/starlight'
import sitemap from '@astrojs/sitemap'
import { searchMetadata } from './scripts/search-metadata.mjs'
import config from './site.config.mjs'
import { names } from './src/names.mjs'
import { parse } from './src/products.mjs'

// 侧栏分组的名字，依次是简中、繁中、英文
const group = (label, tw, en, items) => ({ label, translations: { 'zh-TW': tw, en }, items })
// 网关文档都在 gateway/docs/ 下面，空字符串是第一篇
const docs = (...pages) => pages.map(page => `gateway/docs/${page}`.replace(/\/$/, ''))

export default defineConfig({
  site: config.origin,
  base: config.base || '/',
  trailingSlash: 'always',
  build: { inlineStylesheets: 'auto' },
  integrations: [
    names(),
    // 不让 Starlight 另加默认站点地图，三种语言的地图由 searchMetadata 统一生成。
    sitemap({ filter: () => false }),
    searchMetadata(),
    starlight({
      title: 'FYMS',
      // 简中在根目录，其余语言在各自的目录里：src/content/docs/zh-hant/ 和 src/content/docs/en/
      locales: {
        root: { label: '简体中文', lang: 'zh-CN' },
        'zh-hant': { label: '繁體中文', lang: 'zh-TW' },
        en: { label: 'English', lang: 'en' },
      },
      favicon: '/favicon.svg',
      customCss: ['./src/styles/tokens.css', './src/styles/docs.css'],
      components: {
        SiteTitle: './src/components/docs/SiteTitle.astro',
        Header: './src/components/docs/Header.astro',
        Banner: './src/components/docs/DocsSubnav.astro',
        MobileMenuFooter: './src/components/docs/MobileMenuFooter.astro',
        LanguageSelect: './src/components/docs/LanguageSelect.astro',
        SocialIcons: './src/components/docs/ProductLinks.astro',
        Footer: './src/components/docs/Footer.astro',
      },
      head: [
        { tag: 'meta', attrs: { name: 'theme-color', content: '#0b0d11', media: '(prefers-color-scheme: dark)' } },
        { tag: 'meta', attrs: { name: 'theme-color', content: '#f6f7f9', media: '(prefers-color-scheme: light)' } },
      ],
      disable404Route: true,
      routeMiddleware: './src/route.ts',
      lastUpdated: false,
      pagination: true,
      tableOfContents: { minHeadingLevel: 2, maxHeadingLevel: 3 },
      expressiveCode: { defaultProps: { frame: 'none' }, themes: ['github-dark-default', 'github-light-default'], styleOverrides: { borderRadius: '8px', codeFontSize: '14px' } },
      // 最外层每个产品一组，名字是 site.config.mjs 里的 id。src/route.ts 只留下当前产品的那一组
      sidebar: [
        {
          label: 'fyms',
          items: [
            group('快速开始', '快速開始', 'Getting started', ['start/install', 'start/nas', 'start/first-run', 'start/remote', 'start/upgrade']),
            group('影视', '影視', 'Movies and TV', ['guide/libraries', 'guide/metadata', 'guide/playback', 'guide/subtitles', 'guide/lists', 'guide/clients']),
            group('音乐', '音樂', 'Music', ['guide/music-library', 'guide/music-listen', 'guide/music-online', 'guide/music-apps']),
            group('管理', '管理', 'Administration', ['guide/users', 'guide/activity', 'guide/backup', 'guide/plugins', 'guide/assistant', 'guide/migrate', 'guide/reference']),
            group('插件开发', '外掛開發', 'Plugin development', ['plugins/overview', 'plugins/quickstart', 'plugins/api', 'plugins/permissions', 'plugins/repository']),
            group('API', 'API', 'API', ['api', 'api/auth', 'api/requests', 'api/webhooks', 'api/versions', { label: 'API 参考', translations: { 'zh-TW': 'API 參考', en: 'API reference' }, link: '/api/reference/' }]),
            group('其他', '其他', 'More', ['faq', 'changelog']),
          ],
        },
        {
          label: 'gateway',
          items: [
            group('快速开始', '快速開始', 'Getting started', docs('', 'install', 'connect', 'first-route', 'fyms', 'reverse-proxy', 'upgrade')),
            group('接入存储', '接入儲存', 'Storage', docs('storage', 's3', 'aliyun-cdn', 'pan123', 'pan115', 'pan115-pool', 'google-drive', 'local', 'local-agent', 'resolver')),
            group('路由与媒体库', '路由與媒體庫', 'Routing and libraries', docs('routes', 'path-mapping', 'pools', 'strm', 'browser', 'transcode')),
            group('限流与安全', '限流與安全', 'Limits and security', docs('security', 'streams', 'bandwidth', 'records', 'alerts')),
            group('观测', '觀測', 'Monitoring', docs('dashboard', 'monitoring', 'logs')),
            group('管理', '管理', 'Administration', docs('accounts', 'settings', 'database', 'license', 'cli')),
            group('其他', '其他', 'More', docs('troubleshooting', 'terms', 'changelog')),
          ],
        },
      ],
    }),
  ],
})
