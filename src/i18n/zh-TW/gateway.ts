import config from '../../../site.config.mjs'
import type { GatewayCopy } from '../zh-CN/gateway'

const name = config.gateway.name['zh-TW']
const docs = 'gateway/docs/'

/** 閘道的產品頁、頁頭和頁尾。與簡中頁結構相同 */
export const gateway: GatewayCopy = {
  name,
  nav: [
    ['產品介紹', 'gateway/'],
    ['文件', docs],
    ['FYMS', ''],
  ],
  /** 頁頭裡哪一項算目前頁 */
  active: (path: string) =>
    path === 'gateway/' ? path : path.startsWith(docs) ? docs : '',
  foot: [
    ['產品介紹', 'gateway/'],
    ['安裝', docs + 'install/'],
    ['文件', docs],
    ['疑難排解', docs + 'troubleshooting/'],
    ['更新日誌', docs + 'changelog/'],
  ],
  install: '開始安裝',
  terms: '使用需要啟用碼',
  feedback: '到 Telegram 群組回報',
  group: 'Telegram 群組',
  page: {
    title: `${name}：FYMS 和 Emby 的播放閘道`,
    description: '播放器連到閘道，照常登入和瀏覽 FYMS 或 Emby。播放時，閘道可以傳回直接連結，讓播放器直接從儲存空間下載影片。',
    hero: {
      h1: ['影片從儲存空間直接播放', '不經過媒體伺服器'],
      lead: '播放器連到閘道，用原本的帳號登入 FYMS 或 Emby。影片放在物件儲存、雲端硬碟或另一台主機上，取得直接連結後，播放器就從那裡下載影片。',
      start: '開始安裝',
      how: '工作原理',
      facts: ['Docker、Linux、Windows、macOS', 'SQLite 或 PostgreSQL', '修改設定後立即生效'],
    },
    path: {
      h2: '播放路線',
      lead: '閘道把登入、瀏覽、海報和進度轉給 FYMS 或 Emby。使用直接連結時，儲存空間直接把影片傳給播放器。',
      plain: '播放器直接連到 FYMS 或 Emby。媒體伺服器從儲存空間讀取影片，再用自己的上傳頻寬把整部影片傳給播放器。',
      example: '播放範例',
      steps: [
        ['請求播放', 'GET /Videos/…/stream'],
        ['核對帳號，查路徑', '/mnt/media/movies/tide.mkv'],
        ['採用第一條符合的路由', '/mnt/media/movies → 電影池'],
        ['轉換路徑，從資源池取連結', 'movies/tide.mkv'],
        ['閘道只傳回位址', 'Location: https://s.example/movies/tide.mkv'],
        ['播放器向儲存空間請求影片', 'GET /movies/tide.mkv'],
      ],
      more: ['檢視工作原理', docs],
    },
    storage: {
      h2: '支援的儲存空間',
      lead: '不同的目錄可以放在不同的儲存空間裡，在同一個閘道中分流。',
      via: { direct: '播放器直連儲存空間', gateway: '流量經過閘道', either: '可選直連或轉送' },
      list: [
        ['S3 物件儲存', 'AWS S3、MinIO、Cloudflare R2、阿里雲 OSS 等', 'direct', 's3/'],
        ['阿里雲 CDN', '簽發帶簽章驗證的加速位址，可以附帶單一請求限速', 'direct', 'aliyun-cdn/'],
        ['123 雲端硬碟', '開放平台直接連結，常看的影片可以按需轉碼', 'direct', 'pan123/'],
        ['115 雲端硬碟', '開放平台或 Cookie', 'either', 'pan115/'],
        ['115 分流聚合', '一個主帳號和多個分流帳號，把播放分到多個帳號', 'either', 'pan115-pool/'],
        ['Google Drive', '預設經過閘道，部署 Worker 後經過 Worker', 'gateway', 'google-drive/'],
        ['本機目錄', '閘道所在主機上的檔案', 'gateway', 'local/'],
        ['Local Agent', '另一台主機上的檔案，播放器直接連那台主機', 'direct', 'local-agent/'],
        ['外部解析服務', '由你自己的服務傳回播放位址', 'either', 'resolver/'],
      ],
    },
    pools: {
      h2: '換備用儲存',
      lead: '每次播放先試主用，取不到直接連結再用相同路徑試備用。送出連結後，閘道不會中途切換。',
      points: [
        ['主備都取不到', '通常交給 FYMS 或 Emby 傳送。媒體伺服器也讀不到檔案時，播放失敗。'],
        ['哪些故障會觸發切換', '只在取得連結時判斷。S3 和 CDN 在閘道本機簽章，儲存服務中斷不會自動切換。'],
        ['哪些影片經過閘道', '本機目錄、沒用 Worker 的 Google Drive，以及選了閘道轉送的 115 等。'],
      ],
      more: ['資源池與備用後端', docs + 'pools/'],
    },
    limits: {
      h2: '限速、限流和封鎖',
      lead: '範例中的限速適用於媒體伺服器經閘道傳送的影片。使用直接連結時，不受閘道限速。',
      list: [
        ['頻寬限速', '同一個使用者的所有裝置合併計算，超出後只降速，不斷開。預設一般使用者 5 MB/s，白名單使用者 10 MB/s。先用「觀察」模式統計幾天，再改為「執行」。', 'bandwidth/'],
        ['同時播放數', '限制每個使用者同時播放幾路，也可以給個別使用者單獨設定。同一台裝置切歌不重複計算。', 'streams/'],
        ['登入失敗鎖定', '同一個 IP 在 5 分鐘內登入失敗 5 次，鎖定 1 小時。次數和時長可以修改。', 'security/'],
        ['多 IP 封鎖', '同一個帳號在短時間內從過多 IP 存取時，暫時封鎖。', 'security/'],
        ['存取規則', '按 IP、路徑、User-Agent 和請求方法放行、攔截或限流。', 'security/'],
        ['警示', '封鎖、異常存取和失敗率升高時，傳送到企業微信、釘釘、Telegram、Bark 或 Server 醬。', 'alerts/'],
      ],
    },
    observe: {
      h2: '看清每一次播放',
      lead: '誰在播放、走了哪個儲存空間、慢在哪一步，都能在管理介面中查到。',
      list: [
        ['即時播放', '正在播放的影片、使用者、裝置和 IP，每 5 秒重新整理。'],
        ['302 鏈路', '每個儲存空間的嘗試次數和成功率，以及查詢路徑、比對規則、取直接連結各用了多久。'],
        ['使用者與媒體', '每個使用者的播放次數、時長、裝置和 IP 數量，以及播放紀錄。'],
        ['頻寬限速', '每個使用者的即時速率，今天超出限速最多的使用者。'],
      ],
      limit: '播放器直連儲存空間時，影片資料不經過閘道，閘道不知道實際下載了多少。',
      more: ['播放與流量監控', docs + 'monitoring/'],
    },
    pair: {
      h2: '與 FYMS 或 Emby 搭配',
      lead: '兩者都不需要安裝外掛，在閘道中填寫位址和 API 金鑰即可接入。FYMS 會多提供一些資訊，因此部分功能只在 FYMS 上可用。',
      head: ['功能', 'FYMS', 'Emby'],
      rows: [
        ['影片直接連結、備用儲存空間、STRM', '支援', '支援'],
        ['停用帳號後停止播放', '支援', '支援'],
        ['修改密碼、撤銷登入後立即拒絕舊裝置', '支援', '由 Emby 處理'],
        ['每部影片的存取權限', '取直接連結前向 FYMS 核對', '由 Emby 處理'],
        ['頻寬等級', '在 FYMS 的使用者設定中選擇', '在閘道中按使用者指定'],
        ['同時播放數', '閘道計數，取直接連結前再由 FYMS 核對', '閘道計數'],
        ['音樂 App（OpenSubsonic）的直接連結', '支援', '不支援'],
      ],
      more: ['與 FYMS 搭配', docs + 'fyms/'],
    },
    license: {
      h2: '授權',
      lead: '使用閘道需要啟用碼，請到 Telegram 群組取得。',
      join: '開啟 Telegram 群組',
      need: ['需要啟用碼', ['傳回直接連結。沒有啟用時，播放請求會被拒絕', '新增和修改 Emby 來源', '新增和使用各類儲存空間，每類單獨授權', 'STRM 任務', '存取規則、自動防護和播放限制', '安全警示']],
      free: ['沒有啟用也能使用', ['帳號、權限和操作稽核', '路徑對應和資源池的編輯與測試', '通知管道、系統設定和資料庫維護', '已有的監控資料、請求日誌和系統日誌']],
      more: ['啟用和續租', docs + 'license/'],
    },
    setup: {
      h2: '安裝',
      lead: '一個容器，預設使用 SQLite。需要長期保留請求日誌時，換成 PostgreSQL。',
      steps: [
        ['啟動容器', '按文件準備 Compose 檔案，執行 docker compose up -d。'],
        ['建立管理員', '用一條指令建立第一個後台帳號，密碼由閘道產生。'],
        ['啟用並接上媒體伺服器', '填寫啟用碼，新增 FYMS 或 Emby 的位址和 API 金鑰。'],
        ['接入儲存空間', '新增儲存空間和路由規則，用一部影片驗證直接連結。'],
      ],
      start: '查看安裝步驟',
    },
  },
}
