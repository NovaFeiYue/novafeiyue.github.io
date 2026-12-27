import type { APIRoute } from 'astro'
import { config, to } from '../lib'
// 放在子目录里时，搜索引擎只看域名根目录的 robots.txt，所以真正管用的是每页的 noindex。换成自己的域名以后，这一份就生效了。
// 收录关闭时仍要允许抓取（不能写 Disallow）：站点曾短暂开放过收录，搜索引擎必须能抓取页面才能读到 noindex，只是不列出 Sitemap。
export const GET: APIRoute = () =>
  new Response(
    config.indexing
      ? `User-agent: *\nAllow: /\nSitemap: ${config.origin}${to('sitemap-index.xml')}\n`
      : 'User-agent: *\nAllow: /\n',
  )
