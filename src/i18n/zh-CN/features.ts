/** 功能总览、五个功能页和页内的演示。演示画面里的菜单名、按钮名与 FYMS 界面一致 */
export const features = {
  index: {
    title: '功能总览 | FYMS',
    description: '用同一个账号看电影、听音乐，在手机和电视上继续播放。了解如何整理媒体库、控制访问权限和备份数据。',
    h1: ['用一个服务器', '管理影视和音乐'],
    lead: 'FYMS（FeiYue Media Server）是自建的媒体服务器。电影、剧集和音乐在同一个网页中浏览和播放，使用同一个账号。弹幕、刮削源和备份存储等功能通过插件添加。',
    install: '开始安装',
    docs: '媒体库与目录结构',
    enter: '查看详情',
    versions: '{n} 个版本',
    lossless: '逐字歌词',
    sessions: '播放会话',
    lastBackup: '上次备份',
    backupTime: '今天 04:30',
    held: '等你确认的删除',
    heldNone: '无',
  },
  shared: {
    tabs: '功能分类',
    all: '全部功能',
    facts: '规格和限制',
    related: '相关文档：',
    comma: '、',
    closing: '免费使用，支持 x86 和 ARM 架构的 Linux 主机，用 Docker Compose 部署。',
    install: '安装',
    setup: '首次设置',
    next: '下一项：{name}',
    go: '继续查看',
  },
  pages: [
    {
      slug: 'video',
      name: '影视',
      title: '影视管理与播放',
      h1: ['管理和播放', '电影与剧集'],
      description: '把同一部电影的多个版本放在一起，沿用本地海报和 NFO 文件。播放原始视频时，可以切换字幕、校准时间和按章节跳转。',
      lead: '挂载媒体目录，优先使用目录中的 NFO 和图片。同一部影片的多个版本合并显示，播放时发送原始文件，不转码视频。',
      tags: ['原画播放', '多个版本', '字幕偏移', '章节'],
      highlights: [
        ['原画播放', '影片以原始格式发送给播放器，画质没有损失'],
        ['本地 NFO 优先', '目录中已有的 NFO 和图片优先于刮削结果'],
        ['多版本和分段影片', '同一部影片的版本和分段文件合并为一条记录'],
        ['字幕编码转换', 'GBK 和 UTF-16 编码的字幕自动转换为 UTF-8'],
      ],
      facts: [
        ['视频转码', '不支持。能否播放取决于播放设备的解码能力，网页播放器的增强方式支持 HEVC、AC3 和 DTS'],
        ['多个版本', '放在同一个文件夹中，文件名以文件夹名开头，后面加「 - 版本名」'],
        ['分段影片', '文件名以 cd1、cd2 结尾，全部看完后才标记为已观看'],
        ['季文件夹', '支持 Season 1、S01、第1季、第一季 等写法'],
        ['文本字幕', '支持 SRT、ASS、SSA、VTT、SMI、TTML。不支持自动转换 Big5 编码'],
        ['图形字幕', 'SUP 和 VobSub 在网页中无法显示，要使用支持图形字幕的播放器'],
        ['已观看', '播放到 90% 时标记为已观看，比例可以修改'],
        ['弹幕', '由插件提供，只支持本地影片'],
      ],
      more: [
        ['媒体库与目录结构', 'guide/libraries/'],
        ['元数据刮削', 'guide/metadata/'],
        ['播放', 'guide/playback/'],
        ['字幕', 'guide/subtitles/'],
        ['虚拟库与智能片单', 'guide/lists/'],
      ],
    },
    {
      slug: 'music',
      name: '音乐',
      title: '本地音乐库与无损播放',
      h1: ['本地音乐库', '和无损播放'],
      description: '按歌手和专辑浏览本地音乐，使用 CUE 分轨、逐字歌词和智能歌单，查看自己的收听记录。',
      lead: '扫描本地的 FLAC、APE、DSD 等音乐文件，按歌手和专辑浏览。支持 CUE 分轨、逐字歌词、智能歌单、网络电台和收听统计。',
      tags: ['无损和 CUE', '智能歌单', '网络电台', '收听统计'],
      highlights: [
        ['无损格式和 CUE', '支持 FLAC、APE、WAV、DSD，按照 CUE 把整轨专辑拆分为单曲'],
        ['逐字歌词', '支持 TTML 和增强 LRC，可以显示翻译和罗马音'],
        ['智能歌单和电台', '按条件自动选歌。电台可以填写地址，也可以在「发现」中查找'],
        ['音乐 App', '支持 Feishin、音流、Symfonium 等 Subsonic 客户端'],
      ],
      facts: [
        ['音频格式', 'MP3、AAC、M4A、OGG、Opus、WMA、FLAC、WAV、AIFF、APE、WavPack、TTA、DSF、DFF'],
        ['音乐转码', '浏览器不支持的格式在播放时转码，默认最多同时转码 2 首'],
        ['没有标签的歌曲', '根据文件夹和文件名推断，列在「待整理」中，由管理员确认或修改'],
        ['淡入淡出', '0 到 12 秒，默认关闭。iPhone 的浏览器不支持'],
        ['睡眠定时和倍速', '在播放页底部设置'],
        ['移动文件', '重命名或移动歌曲后，收藏、歌单和播放次数不受影响'],
        ['收听记录', '默认保留 400 天，清理后不影响收听统计'],
        ['记录同步', '支持 ListenBrainz 和 Last.fm，默认关闭'],
      ],
      more: [
        ['本地音乐库', 'guide/music-library/'],
        ['播放音乐', 'guide/music-listen/'],
        ['在线音乐', 'guide/music-online/'],
        ['连接音乐 App', 'guide/music-apps/'],
      ],
    },
    {
      slug: 'plugins',
      name: '插件',
      title: '插件和权限',
      h1: ['通过插件添加', '弹幕和刮削源'],
      description: '安装前查看插件能访问哪些网站。了解如何为弹幕、影片资料和备份配置权限，以及升级时如何确认权限变化。',
      lead: '弹幕、刮削源、备份存储、AI 模型和音乐源由插件提供。安装前列出插件要访问的网站，访问其他网站的请求会被拦截。',
      tags: ['七类扩展点', '网站权限', '插件仓库', 'JavaScript'],
      highlights: [
        ['danmaku', '弹幕'],
        ['metadata', '元数据和图片'],
        ['backup.target', '备份存储'],
        ['ai', 'AI 模型'],
        ['source', '在线影视'],
        ['music', '音乐'],
        ['account', '第三方账号'],
      ],
      facts: [
        ['官方插件', '豆瓣、番组计划和短剧接口随 FYMS 自动安装，其他插件在「发现」中手动安装'],
        ['第三方插件', '添加插件仓库，或安装 .fyp 文件。FYMS 不审核第三方插件，安装前应确认来源可信'],
        ['内网访问', '默认禁止，由管理员为每个插件单独开启'],
        ['更新', '每 6 小时检查一次插件仓库。自动升级默认关闭，新增权限时等待管理员确认'],
        ['自动停用', '1 小时内崩溃 3 次的插件会被停用。升级后 10 分钟内连续崩溃时退回上一个版本'],
        ['卸载', '设置和数据保留 30 天，密钥和登录的账号立即删除'],
        ['开发', '使用 JavaScript 编写，没有构建步骤。提供弹幕、刮削源、备份存储和在线源模板'],
        ['示例代码', '官方插件的源码在 GitHub 的 fyms-plugins 仓库中'],
      ],
      more: [
        ['安装和管理插件', 'guide/plugins/'],
        ['插件开发概述', 'plugins/overview/'],
        ['编写第一个插件', 'plugins/quickstart/'],
        ['权限说明', 'plugins/permissions/'],
        ['搭建插件仓库', 'plugins/repository/'],
      ],
    },
    {
      slug: 'clients',
      name: '客户端',
      title: '第三方播放器和音乐 App',
      h1: ['用第三方播放器', '连接 FYMS'],
      description: '用支持 Emby 的播放器看电影，用支持 Subsonic 的 App 听歌。收藏和播放进度与网页同步。',
      lead: '支持 Emby 的影视播放器和支持 Subsonic 的音乐 App 可以直接连接，不需要安装插件。收藏和播放进度与网页保持一致。',
      tags: ['Emby', 'Subsonic', '浏览器', '外部播放器'],
      highlights: [
        ['影视播放器', '通过 Emby 接口连接。已测试 Infuse、Yamby 和 Emby 官方网页端'],
        ['音乐 App', '通过 Subsonic 接口连接。已测试 Feishin、音流、Symfonium、Tempus 和 Musly'],
        ['浏览器', '电脑、平板和手机的浏览器都能播放，也可以安装到桌面'],
      ],
      facts: [
        ['Infuse', '支持影片，不支持音乐'],
        ['Yamby', '支持影片、音乐和歌词'],
        ['音乐 App', '默认不允许连接，由管理员在「媒体库 → 音乐 → 设置」中开启'],
        ['音乐 App 的密码', '在网页中生成，不使用登录密码。可以为每台设备单独生成和作废'],
        ['外部播放器', '支持 PotPlayer、VLC、Infuse、IINA、nPlayer 和 MX Player'],
        ['不支持的功能', '视频转码、电视直播和 Emby 的插件'],
      ],
      more: [
        ['第三方播放器', 'guide/clients/'],
        ['连接音乐 App', 'guide/music-apps/'],
        ['远程访问与反向代理', 'start/remote/'],
      ],
    },
    {
      slug: 'admin',
      name: '管理',
      title: '用户管理和数据备份',
      h1: ['用户管理', '和数据备份'],
      description: '按账号限制可见的媒体库和同时播放数，查看播放会话，定时把加密备份保存到网盘或 NAS。',
      lead: '在管理后台设置用户权限和访问限额，查看正在播放的会话，定时把加密备份上传到网盘或 NAS。',
      tags: ['播放会话', '用户权限', '加密备份', '误删保护'],
      highlights: [
        ['用户权限', '按用户设置可以访问的媒体库、同时播放数和下载权限'],
        ['加密备份', '设置、账号和观看记录在上传前加密，只有恢复密钥能够解密'],
        ['误删保护', '网盘或硬盘掉线时暂停移除影片，等待管理员确认'],
      ],
      facts: [
        ['访问限额', '默认每个用户每分钟 120 次请求，每个 IP 每分钟 240 次，并行请求 8 个'],
        ['登录限制', '15 分钟内登录失败 10 次后暂时限制登录'],
        ['远程控制', '暂停、停止播放和发送消息，默认关闭。支持网页播放器，多数第三方播放器不支持'],
        ['从 Emby 迁移', '导入 Emby 的用户名和密码，用户继续使用原来的密码'],
        ['备份内容', '不包含影片、歌曲、海报和简介'],
        ['AI 助手', '通过 MCP 连接，按密钥选择允许的操作。可以提交清理建议，不能删除文件'],
        ['任务和日志', '在后台查看扫描、刮削和备份的进度，日志文件保留 7 天'],
        ['多个节点', '一个主动节点负责管理，多个边缘节点分担播放'],
      ],
      more: [
        ['监控与日志', 'guide/activity/'],
        ['用户与权限', 'guide/users/'],
        ['备份与恢复', 'guide/backup/'],
        ['AI 功能与 MCP', 'guide/assistant/'],
        ['配置参考', 'guide/reference/'],
      ],
    },
  ],

  video: {
    versions: {
      title: '一部影片的多个版本',
      text: '同一个文件夹中的 4K 和 1080p 文件合并为一部影片，共用海报、简介和播放进度。播放前在详情页选择版本，播放中在「播放设置」里切换。',
      link: ['多个版本的命名规则', 'guide/libraries/#多个版本'],
      movie: '电影',
      info: '媒体信息',
      pick: '选择版本',
      play: '播放',
      container: '容器',
      video: '视频',
      audio: '音频',
      bitrate: '总码率',
      size: '大小',
      channels: '{n} 声道',
    },
    subtitles: {
      title: '字幕预览和偏移',
      text: '预览窗口显示每句台词的时间，用于判断字幕与影片是否匹配。字幕整体提前或延后时，在播放器中按 0.5 秒调整，也可以使用快捷键 [ 和 ]。',
      points: [
        '自动加载内封字幕和外挂字幕',
        'GBK 和 UTF-16 编码自动转换为 UTF-8',
        '时间差逐渐变大时，说明字幕与影片版本不匹配，应更换字幕',
      ],
      link: ['字幕', 'guide/subtitles/'],
      preview: '字幕预览',
      track: '简体中文',
      code: 'chi',
      count: '{n} 条',
      converted: 'GB18030 → 已转码',
      first: '首条',
      last: '末条',
      runtime: '影片时长',
      coverage: '覆盖',
      average: '平均时长',
      offset: '字幕偏移',
      hint: '字幕比画面早就加，比画面晚就减。',
      reset: '归零',
      cues: ['湖面的盐又长高了一指。', '你听，是同一段求救声。', '这不是回声，回声不会先开口。'],
    },
    chapters: {
      title: '章节列表和缩略图',
      text: '读取片源中的章节，在播放器侧栏列出名称、缩略图和开始时间，点击后跳转。章节中标记了片头片尾的影片，支持手动或自动跳过。',
      link: ['网页播放器', 'guide/playback/#网页播放器'],
      list: '章节 · {n}',
      pick: '选择章节',
      number: '第 {n} 章',
      still: '{title}剧照',
      close: '关闭',
    },
  },

  music: {
    library: {
      title: '无损格式和 CUE 分轨',
      text: '支持 FLAC、APE、WAV 和 DSD。整张专辑为单个文件时，按照同一文件夹中的 CUE 或文件内嵌的 CUE 拆分为单曲。',
      link: ['本地音乐库', 'guide/music-library/'],
      pick: '选择专辑',
      cue: 'CUE 分轨',
      files: '每首一个文件',
    },
    rules: {
      title: '按条件选歌的智能歌单',
      text: '设置条件、排序和歌曲数量，歌单内容随曲库自动更新。',
      points: [
        '条件包括风格、歌手、年份、语言、音质、加入时间、评分和播放次数等',
        '条件可以分组，选择「全部满足」或「满足任一」',
        '自带「最近添加」「很久没听」「常听却没收藏」等模板',
      ],
      link: ['歌单', 'guide/music-listen/#歌单'],
      name: '新建智能歌单',
      rulesLabel: '条件',
      summary: '{n} 首 · {time}',
      filters: ['全部歌曲', '音质：Hi-Res', '年份 2024 到 2026', '时长至少 4 分钟'],
    },
    radio: {
      title: '网络电台',
      text: '在「发现」中按名称、国家、语言和风格查找电台，也可以填写音频流的地址添加。管理员添加的电台可以提供给所有用户。',
      link: ['网络电台', 'guide/music-listen/#网络电台'],
      pick: '选择电台',
      now: '正在播放：{name}',
      stations: [
        { name: '深夜爵士', note: '爵士 · AAC 192k', url: 'https://radio.example.com/jazz.m3u8' },
        { name: '室内乐', note: '古典 · FLAC', url: 'https://radio.example.com/chamber.ogg' },
        { name: '氛围电子', note: '氛围 · Opus 160k', url: 'https://radio.example.com/ambient.opus' },
      ],
    },
  },

  plugins: {
    permissions: {
      title: '安装前确认网站权限',
      text: '安装窗口列出插件要访问的网站和用途，确认后才会安装。插件请求其他网站时会被拦截，以后也可以在插件的「权限」中追加网站。',
      points: [
        '插件不能读取影片文件、数据库和其他插件的设置',
        '默认不能访问内网，由管理员单独开启',
        '插件在单独的进程中运行，出错时不影响播放',
      ],
      link: ['权限说明', 'plugins/permissions/'],
      pick: '选择插件',
      confirm: '确认安装',
      sites: '会访问的网站',
      purpose: '用途：{text}',
      filled: '你在「{field}」里填写的网站',
      more: '更多信息',
      id: '插件编号',
      storage: '装好后最多存 {n} MB 数据',
      cancel: '取消',
      install: '安装',
      list: [
        {
          name: 'TVDB', id: 'fyms.tvdb', version: '1.0.1', storage: 1,
          text: '从 TheTVDB 取剧集的资料、海报和各季海报',
          hosts: [['api4.thetvdb.com', '登录、搜索剧集和取资料']], field: '',
        },
        {
          name: '弹幕（兼容弹弹play）', id: 'fyms.dandanplay', version: '1.0.4', storage: 20,
          text: '自动找弹幕。来源可以是弹弹play 官方，也可以是兼容它接口的服务器',
          hosts: [['api.dandanplay.net', '来源选「弹弹play 官方」时，搜索作品和取弹幕']], field: '服务器地址',
        },
        {
          name: 'WebDAV', id: 'fyms.webdav', version: '1.0.3', storage: 20,
          text: '把 FYMS 的加密备份存到支持 WebDAV 的网盘或 NAS',
          hosts: [], field: 'WebDAV 地址',
        },
      ],
    },
    code: {
      title: '用 JavaScript 编写插件',
      text: '插件由清单文件和一个代码文件组成，没有构建步骤。命令行工具随 FYMS 镜像提供，可以在本地调用插件的方法并查看返回值。',
      link: ['编写第一个插件', 'plugins/quickstart/'],
      pick: '选择示例',
      run: '调用',
      ready: '点击「调用」查看返回值',
      done: '返回值',
      /** 方法名和字段照插件接口文档写 */
      samples: [
        {
          name: '弹幕',
          code: `definePlugin({
  danmaku: {
    match(q) {
      const page = http.fetch(url.resolve(config.server, 'match?title=' + url.queryEscape(q.title)))
      if (page.status !== 200) {
        return { ok: false, error: { code: 'unavailable', message: '服务器返回 ' + page.status } }
      }
      return { ok: true, data: { items: JSON.parse(page.body) } }
    },
    // search、episodes、fetch
  },
  test() {
    return { ok: true, data: { message: '连接正常' } }
  },
})`,
          call: 'danmaku.match {"title":"潮灯值夜簿","season":1,"episode":2}',
          result: `{
  "items": [
    {
      "id": "tidehouse-2",
      "workId": "tidehouse",
      "workTitle": "潮灯值夜簿",
      "title": "两次短闪",
      "season": 1,
      "number": 2
    }
  ]
}`,
        },
        {
          name: '刮削源',
          code: `definePlugin({
  metadata: {
    search(q) {
      const page = http.fetch('https://api.example.com/search?title=' + url.queryEscape(q.title))
      return { ok: true, data: { items: JSON.parse(page.body) } }
    },
    get(q) {
      const page = http.fetch('https://api.example.com/movie/' + q.id)
      if (page.status === 404) {
        return { ok: false, error: { code: 'not_found', message: '没有这部影片' } }
      }
      return { ok: true, data: JSON.parse(page.body) }
    },
  },
})`,
          call: 'metadata.search {"media":"movie","title":"盐湖校音日","year":2025}',
          result: `{
  "items": [
    {
      "providerId": "1024",
      "title": "盐湖校音日",
      "year": 2025
    }
  ]
}`,
        },
        {
          name: '备份存储',
          code: `definePlugin({
  'backup.target': {
    // 文件由 FYMS 加密后直接上传，插件只返回上传地址
    put(q) {
      const target = config.server + '/' + q.name
      return {
        ok: true,
        data: { uploadId: String(q.size), request: { method: 'PUT', url: target } },
      }
    },
    // putDone、list、open、remove
  },
  test() {
    return { ok: true, data: { message: '连接正常' } }
  },
})`,
          call: 'test',
          result: `{
  "message": "连接正常"
}`,
        },
      ],
    },
  },

  clients: {
    connect: {
      title: '连接参数',
      text: '影视播放器使用 FYMS 的用户名和密码登录。音乐 App 使用单独生成的密码，设备丢失时作废对应的密码，不影响其他设备。',
      link: ['第三方播放器', 'guide/clients/'],
      pick: '选择客户端',
      type: '服务器类型',
      address: '服务器地址',
      user: '用户名',
      password: '密码',
      own: 'FYMS 的登录密码',
      copy: '复制',
      copied: '已复制',
      generate: '生成密码',
      once: '只显示这一次。',
      emby: 'Emby 接口',
      subsonic: 'Subsonic 接口',
      apps: [
        { key: 'infuse', name: 'Infuse', platforms: 'iOS、macOS、tvOS', type: 'Emby', music: false, text: '添加服务器时选择 Emby，填写以下内容。支持影片，不支持音乐。' },
        { key: 'yamby', name: 'Yamby', platforms: 'Android', type: 'Emby', music: false, text: '添加服务器时选择 Emby，填写以下内容。支持影片、音乐和歌词。' },
        { key: 'feishin', name: 'Feishin', platforms: '电脑、网页', type: 'Navidrome', music: true, text: '先在网页的「音乐 → 连接音乐 App」中生成密码。支持逐字歌词。' },
        { key: 'streammusic', name: '音流', platforms: 'iOS、Android、电脑', type: 'Navidrome', music: true, text: '先在网页的「音乐 → 连接音乐 App」中生成密码。2.0 以上版本可以直接搜索在线歌曲。' },
        { key: 'symfonium', name: 'Symfonium', platforms: 'Android', type: '(Open)Subsonic', music: true, text: '先在网页的「音乐 → 连接音乐 App」中生成密码。新增歌曲后，要在 App 中重新同步。' },
      ],
    },
    external: {
      title: '用外部播放器打开影片',
      text: '在详情页点击「外部播放」，用本机安装的播放器打开影片，从上次的位置继续播放需要播放器支持。链接包含登录信息，不要分享给他人。',
      link: ['使用外部播放器', 'guide/playback/#使用外部播放器'],
      menu: '外部播放',
      note: '用外部播放器打开当前版本',
      hidden: '登录信息',
    },
  },

  admin: {
    live: {
      title: '查看播放会话',
      text: '「观测 → 实时」显示正在播放的用户、影片和客户端。开启远程控制后，可以暂停、停止播放或发送消息。',
      link: ['监控与日志', 'guide/activity/'],
      rate: '出口速率',
      sessions: '播放会话',
      transfers: '在途传输',
      heading: '播放会话',
      note: '来自客户端播放回报',
      offline: '客户端没有连着，控制不了',
      pause: '暂停',
      play: '继续播放',
      stop: '停止',
      message: '发消息',
      episode: '{series} S01E0{n} {title}',
      viewers: ['林舟', '陈远', '苏禾'],
      paused: '已暂停',
    },
    users: {
      title: '用户权限和访问限额',
      text: '每个用户有独立的收藏、播放进度和歌单。管理员为用户选择可以访问的媒体库，设置同时播放数和访问限额，也可以从 Emby 导入用户名和密码。',
      link: ['用户与权限', 'guide/users/'],
      pick: '选择用户',
      names: ['林舟（管理员）', '陈远', '客厅电视'],
      libraries: '授权媒体库',
      kinds: ['电影', '剧集', '音乐'],
      streams: '同时播放数',
      download: '允许下载内容',
      requests: '每分钟请求数',
      unlimited: '不限',
      on: '开',
      off: '关',
      inherit: '继承全局',
    },
    backup: {
      title: '加密备份和误删保护',
      text: '备份在上传前用 age 格式加密，网盘和插件都无法读取内容。媒体目录掉线时，FYMS 保留影片的记录，等待管理员确认。',
      link: ['备份与恢复', 'guide/backup/'],
      heading: '网盘备份',
      run: '立即备份',
      plan: '每天 04:30 · WebDAV · 保留最近 7 份',
      last: '上次成功 今天 04:30，4.2 MB',
      just: '上次成功 刚刚，4.2 MB',
      steps: [
        ['生成备份', '设置、账号、观看记录和收藏'],
        ['加密', '在 FYMS 主机上完成，用恢复密钥解密'],
        ['上传和核对', '核对无误后，再清理旧备份'],
      ],
      running: ['生成备份', '加密', '上传'],
    },
    holds: {
      title: '等你确认的删除',
      text: '这些目录里的内容突然不见了，多半是网盘或硬盘没挂上，所以没有删，收藏和观看进度都还在。挂好以后再扫一次就会恢复；确实是你删的，再点确认。',
      library: '电影',
      detail: '16 个里有 16 个找不到',
      confirm: '是我删的',
      warning: '会重新扫一遍，仍然找不到的 16 个从库里删掉，收藏和观看进度一起删，不能撤销。',
      cancel: '取消',
      remove: '确认删除',
      removed: '正在扫描',
    },
  },
}
