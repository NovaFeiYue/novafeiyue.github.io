# FYMS 官网和文档

[FYMS](https://novafeiyue.github.io/)（FeiYue Media Server）是自建的媒体服务器，管理电影、剧集和音乐，支持 Emby 客户端，免费使用。这个仓库存放官网和文档。

- 安装和使用：[novafeiyue.github.io](https://novafeiyue.github.io/)
- 遇到问题、有建议：[提一个 Issue](https://github.com/NovaFeiYue/novafeiyue.github.io/issues)
- 写插件：[fyms-plugins](https://github.com/NovaFeiYue/fyms-plugins)

## 改文档

正文在 `src/content/docs/`，是 Markdown。写法见 [docs/docs-style.md](docs/docs-style.md)，改完提 PR 就行。

想先在本机看效果，要 Node.js 24：

```bash
npm ci
npm run dev
```

改了简体中文的文档，`zh-hant/` 和 `en/` 里的同一篇也要改，标题的数量和层级要一致。菜单名和按钮名与 FYMS 对应语言的界面一致。

提交前运行 `npm run build && npm run check`，会核对站内链接、锚点、图片、标题字体，三种语言的页面是否齐全，有没有漏翻的文字，以及打开首页时显示的语言。

| 位置 | 内容 |
| --- | --- |
| `site.config.mjs` | 产品名、镜像地址、版本号、能不能被搜索引擎收录，全站只改这一处 |
| `src/i18n/` | 功能页、页头页脚的文字，每种语言一个目录 |
| `src/data/` | 演示画面用的虚构影片、专辑和歌词 |
| `src/content/docs/` | 文档。简体中文直接放在这里，繁体中文在 `zh-hant/`，英文在 `en/`。网关的在各语言的 `gateway/docs/` 里 |
| `src/assets/shots/` | 截图，按「名字-深浅-设备」命名，繁中和英文在最后加 `-zh-hant`、`-en` |
| `src/downloads/`、`public/init-db.sh` | 安装时下载的文件。`docker-compose.yml` 和 `init-db.sh` 与 FYMS 发布时用的一致，`fyms-nas.yml` 给 NAS 用，镜像地址写成 `%fyms-image%` |
| `public/api/` | 接口参考用的 OpenAPI 文件，三种语言，由 FYMS 主仓库生成，不要在这里直接改 |
| `scripts/` | 检查、同步插件文档、裁标题字体 |

改了首页或网关产品页的分屏动效，构建后运行 `node scripts/check-flicker.mjs`。电脑部分自动来回滚动，查海报变成纯色块、整屏变空、闪过别的屏；手机部分用手指划动，查画面一帧内突变、停错屏、浏览器抢着滚页面，以及地址栏收起时画面跳动。全部跑完两三分钟，加 `--only phone` 或 `--only desktop` 只跑一部分。要用到 Playwright 的 Chromium 和 WebKit，用法写在脚本开头。

一个站放了 FYMS 和网关两个产品，网址、侧栏和名字怎么分见 [docs/site-structure.md](docs/site-structure.md)。

插件开发里的四篇以 [fyms-plugins](https://github.com/NovaFeiYue/fyms-plugins) 的 `docs/` 为准，用 `node scripts/sync-plugin-docs.mjs` 同步，不要在这里直接改。繁体中文和英文的译文在本仓库里维护，同步后要跟着更新。标题里用了新的字，先运行 `node scripts/title-chars.mjs --write`，再用 `scripts/fonts.py` 重裁字体。

**发布新的正式版时**：在 `site.config.mjs` 里改 `latest`，把 `released` 改成 `true`，在 `src/content/docs/changelog.md` 最上面加一段。网关的正式版改 `gateway` 里的 `latest`，更新日志在 `src/content/docs/gateway/docs/changelog.mdx`。

### 域名和搜索收录

在 `site.config.mjs` 顶部修改 `site` 的完整网址，末尾带斜杠。搬到域名根目录时去掉项目目录即可。构建会据此生成站内地址、安装命令、规范网址和语言链接。仓库 README 和 GitHub 问题模板是独立的静态文件，搬家时另行更新。

`indexing` 为 `false` 时，每页都带 `noindex, nofollow`，不生成站点地图，`robots.txt` 允许抓取但不列 `Sitemap`（方便搜索引擎读到 `noindex`）。搜索引擎只读取域名根目录下的 `robots.txt`，在项目子目录里要靠页面本身的标记。切到 `true` 后，`sitemap-index.xml` 列出三份语言地图。更新时间取自对应内容文件的 Git 历史，源码包没有 Git 历史时采用文件的修改时间。404 页始终不收录。

三种语言的首页都有静态正文和可直接访问的语言链接，`x-default` 对应英文版。文档的标题、描述来自文章开头的 `title` 和 `description`，常见问题中的每个三级标题和后续回答用于生成问答数据。分享图在 `public/cards/`，使用现有电影画面、站标和标题字体，尺寸为 1200 × 630，JPEG 格式。
