import type { Locale } from '../../i18n'

// 网关产品页交互演示的界面微文案（随 locale 切换，核心事实与文案仍来自各语言 gateway.ts）
export interface GatewayUiCopy {
  sceneLabels: [string, string, string, string, string, string, string]
  scrollHint: string
  pathNodes: {
    player: string
    gateway: string
    storage: string
    withGateway: string
    withoutGateway: string
    small: string
    light: string
    upload: string
    playing: string
    lookup: string
    file: string
    match: string
    pool: string
    mapped: string
    link: string
    redirect: string
    video: string
    relay: string
    pause: string
    resume: string
    replay: string
    example: string
  }
  failover: {
    statusNormal: string
    statusFailover: string
    statusSwitching: string
    btnCutPrimary: string
    btnRestorePrimary: string
  }
  limits: {
    heading: string
    modeObserve: string
    modeEnforce: string
    observeHint: string
    enforceHint: string
    tierNormal: string
    tierWhitelist: string
    overPrefix: string
    withinLabel: string
    capUnit: string
    streams: Array<{
      name: string
      client: string
      tier: 'normal' | 'whitelist'
      rawMbps: number
      capMbps: number
    }>
  }
  observe: {
    liveBadge: string
    refreshBtn: string
    justRefreshed: string
    latencyTitle: string
    latencyParts: [string, string, string]
    successRateLabel: string
    sessions: Array<{
      title: string
      yearOrEp: string
      quality: string
      client: string
      backend: string
      routeKind: string
      latencyMs: number
      via: 'direct' | 'backup'
    }>
  }
  ecosystem: {
    tabIslands: string
    tabStorage: string
    tabPair: string
    islandHint: string
    islandMore: string
    islands: Array<{ id: string; landmark: string; storageIdx: number; rayIndex: number }>
  }
  install: {
    heading: string
    copy: string
    copied: string
    cmdLabel: string
  }
}

const UI_COPY: Record<Locale, GatewayUiCopy> = {
  'zh-CN': {
    sceneLabels: ['开场', '播放路线', '主备改道', '限速与封禁', '实时监控', '存储与配合', '破晓安装'],
    scrollHint: '向下滚动',
    pathNodes: {
      player: '播放器',
      gateway: '网关',
      storage: '存储',
      withGateway: '有网关',
      withoutGateway: '无网关',
      small: '登录 · 浏览 · 海报 · 进度',
      light: '只处理小请求',
      upload: '视频占用上行带宽',
      playing: '正在播放',
      lookup: '核对账号，查路径',
      file: '文件路径',
      match: '匹配目录前缀',
      pool: '电影资源池',
      mapped: '存储路径',
      link: '取到直链',
      redirect: '只带地址，不带视频',
      video: '视频直达播放器',
      relay: '媒体服务器推送视频',
      pause: '暂停',
      resume: '继续',
      replay: '重播',
      example: '播放示例',
    },
    failover: {
      statusNormal: '主用返回直链',
      statusFailover: '这次播放使用备用直链',
      statusSwitching: '主用取不到直链，正在尝试备用',
      btnCutPrimary: '停用主用存储',
      btnRestorePrimary: '恢复主用存储',
    },
    limits: {
      heading: '限速与封禁',
      modeObserve: '观察模式',
      modeEnforce: '执行限速',
      observeHint: '仅统计各用户速率并标出超出部分，不改变实际播放速度',
      enforceHint: '普通用户 5 MB/s、白名单 10 MB/s，超出后只降速，不断开',
      tierNormal: '普通 5 MB/s',
      tierWhitelist: '白名单 10 MB/s',
      overPrefix: '超出',
      withinLabel: '未超限',
      capUnit: 'MB/s',
      streams: [
        { name: '客厅电视', client: '盐湖校音日', tier: 'whitelist', rawMbps: 16.4, capMbps: 10.0 },
        { name: '平板客户端', client: '蓝流织灯', tier: 'normal', rawMbps: 12.8, capMbps: 5.0 },
        { name: '手机端', client: '潮灯值夜簿', tier: 'normal', rawMbps: 8.4, capMbps: 5.0 },
        { name: '桌面播放器', client: '盐湖校音日', tier: 'whitelist', rawMbps: 6.2, capMbps: 10.0 },
      ],
    },
    observe: {
      liveBadge: '示例 · 每 5 秒刷新',
      refreshBtn: '立即刷新',
      justRefreshed: '已刷新',
      latencyTitle: '302 链路各步耗时',
      latencyParts: ['查询路径', '匹配规则', '取直链'],
      successRateLabel: '302 成功率',
      sessions: [
        { title: '盐湖校音日', yearOrEp: '2025', quality: '4K HDR', client: '客厅设备', backend: 'S3 对象存储', routeKind: '直链', latencyMs: 18, via: 'direct' },
        { title: '潮灯值夜簿', yearOrEp: 'S01E04', quality: '1080p', client: '移动客户端', backend: '123 网盘', routeKind: '备用切换', latencyMs: 42, via: 'backup' },
        { title: '蓝流织灯', yearOrEp: '2022', quality: '4K', client: '桌面播放器', backend: '阿里云 CDN', routeKind: '直链', latencyMs: 14, via: 'direct' },
      ],
    },
    ecosystem: {
      tabIslands: '常用存储',
      tabStorage: '全部 9 种',
      tabPair: '与 FYMS、Emby 配合',
      islandHint: '点击光路末端的岛屿，查看对应存储的分流方式',
      islandMore: '查看配置文档',
      islands: [
        { id: 'obs', landmark: '天文台', storageIdx: 0, rayIndex: 0 },
        { id: 'gh', landmark: '温室', storageIdx: 1, rayIndex: 1 },
        { id: 'bell', landmark: '钟楼', storageIdx: 3, rayIndex: 2 },
        { id: 'boat', landmark: '船屋', storageIdx: 7, rayIndex: 3 },
      ],
    },
    install: {
      heading: '安装与激活',
      copy: '复制',
      copied: '已复制',
      cmdLabel: '启动命令',
    },
  },
  'zh-TW': {
    sceneLabels: ['開場', '播放路徑', '主備改道', '限速與封鎖', '即時監控', '儲存與搭配', '破曉安裝'],
    scrollHint: '向下捲動',
    pathNodes: {
      player: '播放器',
      gateway: '閘道',
      storage: '儲存空間',
      withGateway: '有閘道',
      withoutGateway: '無閘道',
      small: '登入 · 瀏覽 · 海報 · 進度',
      light: '只處理小型請求',
      upload: '影片佔用上傳頻寬',
      playing: '播放中',
      lookup: '核對帳號，查路徑',
      file: '檔案路徑',
      match: '比對目錄前綴',
      pool: '電影資源池',
      mapped: '儲存路徑',
      link: '取得直接連結',
      redirect: '只有位址，沒有影片',
      video: '影片直達播放器',
      relay: '媒體伺服器傳送影片',
      pause: '暫停',
      resume: '繼續',
      replay: '重播',
      example: '播放範例',
    },
    failover: {
      statusNormal: '主用傳回直接連結',
      statusFailover: '這次播放使用備用連結',
      statusSwitching: '主用取不到連結，正在嘗試備用',
      btnCutPrimary: '停用主用儲存',
      btnRestorePrimary: '恢復主用儲存',
    },
    limits: {
      heading: '限速與封鎖',
      modeObserve: '觀察模式',
      modeEnforce: '執行限速',
      observeHint: '僅統計各使用者速率並標出超出部分，不改變實際播放速度',
      enforceHint: '一般使用者 5 MB/s、白名單 10 MB/s，超出後只降速，不斷開',
      tierNormal: '一般 5 MB/s',
      tierWhitelist: '白名單 10 MB/s',
      overPrefix: '超出',
      withinLabel: '未超限',
      capUnit: 'MB/s',
      streams: [
        { name: '客廳電視', client: '鹽湖校音日', tier: 'whitelist', rawMbps: 16.4, capMbps: 10.0 },
        { name: '平板用戶端', client: '藍流織燈', tier: 'normal', rawMbps: 12.8, capMbps: 5.0 },
        { name: '手機端', client: '潮燈值夜簿', tier: 'normal', rawMbps: 8.4, capMbps: 5.0 },
        { name: '桌面播放器', client: '鹽湖校音日', tier: 'whitelist', rawMbps: 6.2, capMbps: 10.0 },
      ],
    },
    observe: {
      liveBadge: '範例 · 每 5 秒更新',
      refreshBtn: '立即重新整理',
      justRefreshed: '已更新',
      latencyTitle: '302 鏈路各步耗時',
      latencyParts: ['查詢路徑', '比對規則', '取直接連結'],
      successRateLabel: '302 成功率',
      sessions: [
        { title: '鹽湖校音日', yearOrEp: '2025', quality: '4K HDR', client: '客廳裝置', backend: 'S3 物件儲存', routeKind: '直連', latencyMs: 18, via: 'direct' },
        { title: '潮燈值夜簿', yearOrEp: 'S01E04', quality: '1080p', client: '行動用戶端', backend: '123 雲端硬碟', routeKind: '備用切換', latencyMs: 42, via: 'backup' },
        { title: '藍流織燈', yearOrEp: '2022', quality: '4K', client: '桌面播放器', backend: '阿里雲 CDN', routeKind: '直連', latencyMs: 14, via: 'direct' },
      ],
    },
    ecosystem: {
      tabIslands: '常用儲存',
      tabStorage: '全部 9 種',
      tabPair: '與 FYMS、Emby 搭配',
      islandHint: '點選光路末端的島嶼，檢視對應儲存空間的分流方式',
      islandMore: '檢視設定文件',
      islands: [
        { id: 'obs', landmark: '天文台', storageIdx: 0, rayIndex: 0 },
        { id: 'gh', landmark: '溫室', storageIdx: 1, rayIndex: 1 },
        { id: 'bell', landmark: '鐘樓', storageIdx: 3, rayIndex: 2 },
        { id: 'boat', landmark: '船屋', storageIdx: 7, rayIndex: 3 },
      ],
    },
    install: {
      heading: '安裝與啟用',
      copy: '複製',
      copied: '已複製',
      cmdLabel: '啟動指令',
    },
  },
  en: {
    sceneLabels: ['Opening', 'Playback routes', 'Backup Route', 'Limits', 'Live Monitor', 'Storage & Pairing', 'Install'],
    scrollHint: 'Scroll down',
    pathNodes: {
      player: 'Player',
      gateway: 'Gateway',
      storage: 'Storage',
      withGateway: 'Gateway',
      withoutGateway: 'No gateway',
      small: 'Sign-in · Browse · Posters · Progress',
      light: 'Small requests only',
      upload: 'Video uses server upload',
      playing: 'Now playing',
      lookup: 'Check account and find file',
      file: 'File path',
      match: 'Match prefix',
      pool: 'Movies pool',
      mapped: 'Storage path',
      link: 'Direct link',
      redirect: 'Just the address, no video',
      video: 'Video straight to player',
      relay: 'Server streams the video',
      pause: 'Pause',
      resume: 'Resume',
      replay: 'Replay',
      example: 'Playback example',
    },
    failover: {
      statusNormal: 'The primary supplies the link',
      statusFailover: 'This playback uses the backup link',
      statusSwitching: 'Trying the backup…',
      btnCutPrimary: 'Disable primary',
      btnRestorePrimary: 'Restore primary',
    },
    limits: {
      heading: 'Limits and Protection',
      modeObserve: 'Observe mode',
      modeEnforce: 'Enforce limits',
      observeHint: 'Log real speeds and mark overages without throttling playback',
      enforceHint: '5 MB/s for normal users and 10 MB/s on the allowlist, slowed down without cutting playback',
      tierNormal: 'Normal 5 MB/s',
      tierWhitelist: 'Allowlist 10 MB/s',
      overPrefix: 'Over by',
      withinLabel: 'Within cap',
      capUnit: 'MB/s',
      streams: [
        { name: 'Living Room TV', client: 'Salt Lake Tuning Day', tier: 'whitelist', rawMbps: 16.4, capMbps: 10.0 },
        { name: 'Tablet App', client: 'Lamps of the Gyre', tier: 'normal', rawMbps: 12.8, capMbps: 5.0 },
        { name: 'Mobile Client', client: 'Tidehouse Night Logs', tier: 'normal', rawMbps: 8.4, capMbps: 5.0 },
        { name: 'Desktop Player', client: 'Salt Lake Tuning Day', tier: 'whitelist', rawMbps: 6.2, capMbps: 10.0 },
      ],
    },
    observe: {
      liveBadge: 'Example · Every 5s',
      refreshBtn: 'Refresh',
      justRefreshed: 'Updated',
      latencyTitle: '302 step timing',
      latencyParts: ['Path lookup', 'Route match', 'Direct link'],
      successRateLabel: '302 Success',
      sessions: [
        { title: 'Salt Lake Tuning Day', yearOrEp: '2025', quality: '4K HDR', client: 'Living Room', backend: 'S3 object storage', routeKind: 'Direct', latencyMs: 18, via: 'direct' },
        { title: 'Tidehouse Night Logs', yearOrEp: 'S01E04', quality: '1080p', client: 'Mobile App', backend: '123 Cloud Drive', routeKind: 'Backup', latencyMs: 42, via: 'backup' },
        { title: 'Lamps of the Gyre', yearOrEp: '2022', quality: '4K', client: 'Desktop Player', backend: 'Alibaba Cloud CDN', routeKind: 'Direct', latencyMs: 14, via: 'direct' },
      ],
    },
    ecosystem: {
      tabIslands: 'Common storage',
      tabStorage: 'All 9 types',
      tabPair: 'With FYMS and Emby',
      islandHint: 'Click an illuminated island at the end of a beam to inspect its storage route',
      islandMore: 'Read setup guide',
      islands: [
        { id: 'obs', landmark: 'Observatory', storageIdx: 0, rayIndex: 0 },
        { id: 'gh', landmark: 'Conservatory', storageIdx: 1, rayIndex: 1 },
        { id: 'bell', landmark: 'Bell Tower', storageIdx: 3, rayIndex: 2 },
        { id: 'boat', landmark: 'Boathouse', storageIdx: 7, rayIndex: 3 },
      ],
    },
    install: {
      heading: 'Install and Activate',
      copy: 'Copy',
      copied: 'Copied',
      cmdLabel: 'Start command',
    },
  },
}

export const getGatewayUi = (locale: Locale): GatewayUiCopy => UI_COPY[locale] ?? UI_COPY['zh-CN']

/** 清理大标题标点：按逗号/顿号断成无标点视觉短行 */
export function cleanHeadingLines(text: string): string[] {
  const parts = text
    .split(/[，、,]+/)
    .map(s => s.replace(/[。！？.!?]+$/g, '').trim())
    .filter(Boolean)
  return parts.length ? parts : [text.replace(/[，。！？、,.!?]/g, '').trim()]
}

/** 清理单行大标题结尾标点（用于 h1） */
export function stripTitlePunct(text: string): string {
  return text.replace(/[，。！？、,.!?]+$/g, '').trim()
}
