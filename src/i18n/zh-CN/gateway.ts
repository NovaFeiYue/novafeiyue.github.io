import config from '../../../site.config.mjs'

const name = config.gateway.name['zh-CN']
const docs = 'gateway/docs/'

/** 网关的产品页、页头和页脚。菜单名、按钮名与网关管理界面一致 */
export const gateway = {
  name,
  nav: [
    ['产品介绍', 'gateway/'],
    ['文档', docs],
    ['FYMS', ''],
  ],
  /** 页头里哪一项算当前页 */
  active: (path: string) =>
    path === 'gateway/' ? path : path.startsWith(docs) ? docs : '',
  foot: [
    ['产品介绍', 'gateway/'],
    ['安装', docs + 'install/'],
    ['文档', docs],
    ['问题排查', docs + 'troubleshooting/'],
    ['更新日志', docs + 'changelog/'],
  ],
  install: '开始安装',
  terms: '使用需要激活码',
  feedback: '到 Telegram 群反馈',
  group: 'Telegram 群',
  page: {
    title: `${name}：FYMS 和 Emby 的播放网关`,
    description: '播放器连接网关，照常登录和浏览 FYMS 或 Emby。播放时，网关可以返回直链，让播放器直接从存储下载视频。',
    hero: {
      h1: ['视频从存储直接播放', '不经过媒体服务器'],
      lead: '播放器连到网关，用原来的账号登录 FYMS 或 Emby。影片放在对象存储、网盘或另一台主机上，能取到直链时，播放器就从那里取视频。',
      start: '开始安装',
      how: '工作原理',
      facts: ['Docker、Linux、Windows、macOS', 'SQLite 或 PostgreSQL', '修改配置后立即生效'],
    },
    path: {
      h2: '播放路线',
      lead: '网关把登录、浏览、海报和进度转给 FYMS 或 Emby。直链播放时，存储直接把视频发给播放器。',
      plain: '播放器直接连 FYMS 或 Emby。媒体服务器从存储读取影片，再用自己的上行带宽把整部视频发给播放器。',
      example: '播放示例',
      steps: [
        ['请求播放', 'GET /Videos/…/stream'],
        ['核对账号，查路径', '/mnt/media/movies/tide.mkv'],
        ['取第一条匹配的路由', '/mnt/media/movies → 电影池'],
        ['换算路径，从资源池取直链', 'movies/tide.mkv'],
        ['网关只回地址', 'Location: https://s.example/movies/tide.mkv'],
        ['播放器向存储取视频', 'GET /movies/tide.mkv'],
      ],
      more: ['查看工作原理', docs],
    },
    storage: {
      h2: '支持的存储',
      lead: '不同的目录可以放在不同的存储里，在同一个网关中分流。',
      via: { direct: '播放器直连存储', gateway: '流量经过网关', either: '可选直连或中转' },
      list: [
        ['S3 对象存储', 'AWS S3、MinIO、Cloudflare R2、阿里云 OSS 等', 'direct', 's3/'],
        ['阿里云 CDN', '签发带鉴权的加速地址，可以附带单请求限速', 'direct', 'aliyun-cdn/'],
        ['123 网盘', '开放平台直链，常看的影片可以按需转码', 'direct', 'pan123/'],
        ['115 网盘', '开放平台或 Cookie', 'either', 'pan115/'],
        ['115 分流聚合', '一个主盘和多个附盘，把播放分到多个账号', 'either', 'pan115-pool/'],
        ['Google Drive', '默认经过网关，部署 Worker 后经过 Worker', 'gateway', 'google-drive/'],
        ['本地目录', '网关所在主机上的文件', 'gateway', 'local/'],
        ['Local Agent', '另一台主机上的文件，播放器直接连那台主机', 'direct', 'local-agent/'],
        ['外部解析服务', '由你自己的服务返回播放地址', 'either', 'resolver/'],
      ],
    },
    pools: {
      h2: '换备用存储',
      lead: '每次播放先试主用，取不到直链再用同一路径试备用。直链发出后，网关不会中途换源。',
      points: [
        ['主备都取不到', '通常交给 FYMS 或 Emby 推送。媒体服务器也读不到文件时，播放失败。'],
        ['哪些故障能触发切换', '只在取直链时判断。S3 和 CDN 在网关本地签名，存储宕机不会自动切换。'],
        ['哪些视频经过网关', '本地目录、没用 Worker 的 Google Drive，以及选了网关中转的 115 等。'],
      ],
      more: ['资源池与备用后端', docs + 'pools/'],
    },
    limits: {
      h2: '限速、限流和封禁',
      lead: '示例中的限速针对媒体服务器经网关推送的视频。直链播放不受网关限速。',
      list: [
        ['带宽限速', '同一个用户的所有设备合并计算，超出后只降速，不断开。默认普通用户 5 MB/s，白名单用户 10 MB/s。先用「观察」模式统计几天，再改为「执行」。', 'bandwidth/'],
        ['同时播放数', '限制每个用户同时播放几路，也可以给个别用户单独设置。同一台设备切歌不重复计算。', 'streams/'],
        ['登录失败锁定', '同一个 IP 在 5 分钟内登录失败 5 次，锁定 1 小时。次数和时长可以修改。', 'security/'],
        ['多 IP 封禁', '同一个账号在短时间内从过多 IP 访问时，暂时封禁。', 'security/'],
        ['访问规则', '按 IP、路径、User-Agent 和请求方法放行、拦截或限流。', 'security/'],
        ['告警', '封禁、异常访问和失败率升高时，发送到企业微信、钉钉、Telegram、Bark 或 Server 酱。', 'alerts/'],
      ],
    },
    observe: {
      h2: '看清每一次播放',
      lead: '谁在播放、走了哪个存储、慢在哪一步，都能在管理界面中查到。',
      list: [
        ['实时播放', '正在播放的影片、用户、设备和 IP，每 5 秒刷新。'],
        ['302 链路', '每个存储的尝试次数和成功率，以及查询路径、匹配规则、取直链各用了多久。'],
        ['用户与媒体', '每个用户的播放次数、时长、设备和 IP 数量，以及播放记录。'],
        ['带宽限速', '每个用户的实时速率，今天超出限速最多的用户。'],
      ],
      limit: '播放器直连存储时，视频数据不经过网关，网关不知道实际下载了多少。',
      more: ['播放与流量监控', docs + 'monitoring/'],
    },
    pair: {
      h2: '与 FYMS 或 Emby 配合',
      lead: '两者都不需要安装插件，在网关中填写地址和 API 密钥即可接入。FYMS 会多提供一些信息，因此部分功能只在 FYMS 上可用。',
      head: ['功能', 'FYMS', 'Emby'],
      rows: [
        ['视频直链、备用存储、STRM', '支持', '支持'],
        ['禁用账号后停止播放', '支持', '支持'],
        ['修改密码、撤销登录后立即拒绝旧设备', '支持', '由 Emby 处理'],
        ['每部影片的访问权限', '取直链前向 FYMS 核对', '由 Emby 处理'],
        ['带宽等级', '在 FYMS 的用户设置中选择', '在网关中按用户指定'],
        ['同时播放数', '网关计数，取直链前再由 FYMS 核对', '网关计数'],
        ['音乐 App（OpenSubsonic）的直链', '支持', '不支持'],
      ],
      more: ['与 FYMS 配合', docs + 'fyms/'],
    },
    license: {
      h2: '授权',
      lead: '使用网关需要激活码，请到 Telegram 群获取。',
      join: '打开 Telegram 群',
      need: ['需要激活码', ['返回直链。没有激活时，播放请求会被拒绝', '添加和修改 Emby 源', '添加和使用各类存储，每类单独授权', 'STRM 任务', '访问规则、自动防护和播放限制', '安全告警']],
      free: ['没有激活也能使用', ['账号、权限和操作审计', '路径映射和资源池的编辑与测试', '通知渠道、系统设置和数据库维护', '已有的监控数据、请求日志和系统日志']],
      more: ['激活和续租', docs + 'license/'],
    },
    setup: {
      h2: '安装',
      lead: '一个容器，默认使用 SQLite。需要长期保留请求日志时，换成 PostgreSQL。',
      steps: [
        ['启动容器', '按文档准备 Compose 文件，运行 docker compose up -d。'],
        ['创建管理员', '用一条命令创建第一个后台账号，密码由网关生成。'],
        ['激活并接上媒体服务器', '填写激活码，添加 FYMS 或 Emby 的地址和 API 密钥。'],
        ['接入存储', '添加存储和路由规则，用一部影片验证直链。'],
      ],
      start: '查看安装步骤',
    },
  },
}
export type GatewayCopy = typeof gateway
