// 全站的开关、产品名、镜像地址和版本，只改这一个文件。
//
// 下一个正式版发布后：把 released 改成 true，把 latest 改成那个版本；released 为 false 时，快速开始里会写明 latest 现在缺什么。
// indexing 控制是否允许搜索引擎收录，等换上正式域名后再改成 true。
// 产品名和镜像地址在文档正文里写成 %gateway%、%gateway-image%、%fyms-image%，构建时换成这里的值，见 src/names.mjs。
const gateway = {
  // 改这里全站都变
  name: { 'zh-CN': '飞跃网关', 'zh-TW': '飛躍閘道', en: 'FeiYue Gateway' },
  // 网关最新的正式版，发布后改这里
  latest: { version: '2.1.1', date: '2027-01-02' },
  image: 'novafeiyue/gateway',
  // 以前的镜像地址，已发布的版本仍可使用，升级文档里会提到
  oldImage: 'renzhengfei/emby-gateway',
  releases: 'https://github.com/NovaFeiYue/feiyue-gateway/releases',
  issues: 'https://github.com/NovaFeiYue/feiyue-gateway/issues',
  // 激活码到这个 Telegram 群获取，反馈也以这个群为主
  group: 'https://t.me/EmbyGateway',
}
// 换域名或搬到根目录时只改这里。末尾保留斜杠。
const site = new URL('https://novafeiyue.github.io/')

export default {
  released: true,
  // 等换上正式域名后再改成 true 开放搜索引擎收录。为 false 时全站带 noindex, nofollow、不出站点地图、robots.txt 允许抓取以便搜索引擎读到 noindex。
  indexing: false,
  latest: { version: '1.13.0', date: '2027-01-02' },
  origin: site.origin,
  base: site.pathname.replace(/\/$/, ''),
  repo: 'https://github.com/NovaFeiYue/novafeiyue.github.io',
  issues: 'https://github.com/NovaFeiYue/novafeiyue.github.io/issues',
  plugins: 'https://github.com/NovaFeiYue/fyms-plugins',
  image: 'novafeiyue/fyms',
  oldImage: 'renzhengfei/fyms',
  // 授权只写这四个字，不带句号
  terms: '免费使用',
  gateway,
  // 每个产品一项，第一项是主产品，网址在根目录。root 是产品在网址里的目录，locales 是已经写好的语言，
  // 没写好的语言不出现在导航、语言切换和检查里。加产品的步骤见 docs/site-structure.md
  products: [
    { id: 'fyms', root: '', locales: ['zh-CN', 'zh-TW', 'en'], name: { 'zh-CN': 'FYMS', 'zh-TW': 'FYMS', en: 'FYMS' }, label: { 'zh-CN': 'FYMS', 'zh-TW': 'FYMS', en: 'FYMS' } },
    { id: 'gateway', root: 'gateway/', locales: ['zh-CN', 'zh-TW', 'en'], name: gateway.name, label: { 'zh-CN': '网关', 'zh-TW': '閘道', en: 'Gateway' } },
  ],
}
