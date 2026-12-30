import type { Copy } from '../zh-CN'

export const features: Copy['features'] = {
  index: {
    title: '功能總覽 | FYMS',
    description: '用同一個帳號看電影、聽音樂，在手機和電視上接著播放。瞭解如何整理媒體庫、管理存取權限和備份資料。',
    h1: ['用一個伺服器', '管理影視和音樂'],
    lead: 'FYMS（FeiYue Media Server）是自建的媒體伺服器。電影、影集和音樂在同一個網頁中瀏覽和播放，使用同一個帳號。彈幕、抓取來源和備份儲存等功能透過外掛新增。',
    install: '開始安裝',
    docs: '媒體庫與目錄結構',
    enter: '查看詳細資料',
    versions: '{n} 個版本',
    lossless: '逐字歌詞',
    sessions: '播放工作階段',
    lastBackup: '上次備份',
    backupTime: '今天 04:30',
    held: '等你確認的刪除',
    heldNone: '無',
  },
  shared: {
    tabs: '功能分類',
    all: '全部功能',
    facts: '規格和限制',
    related: '相關文件：',
    comma: '、',
    closing: '免費使用，支援 x86 和 ARM 架構的 Linux 主機，用 Docker Compose 部署。',
    install: '安裝',
    setup: '首次設定',
    next: '下一項：{name}',
    go: '繼續查看',
  },
  pages: [
    {
      slug: 'video',
      name: '影視',
      title: '影視管理與播放',
      h1: ['管理和播放', '電影與影集'],
      description: '同一部電影的不同版本會合併顯示，也能沿用本機海報與 NFO 檔案。播放原始影片時可切換字幕、校正時間或跳到指定章節。',
      lead: '掛載媒體目錄，優先使用目錄中的 NFO 和圖片。同一部影片的多個版本合併顯示，播放時傳送原始檔案，不轉碼影片。',
      tags: ['原始畫質', '多個版本', '字幕偏移', '章節'],
      highlights: [
        ['原始畫質', '影片以原始格式傳送給播放器，畫質沒有損失'],
        ['本機 NFO 優先', '目錄中已有的 NFO 和圖片優先於抓取結果'],
        ['多版本和分段影片', '同一部影片的版本和分段檔案合併為一條紀錄'],
        ['字幕編碼轉換', 'GBK 和 UTF-16 編碼的字幕自動轉換為 UTF-8'],
      ],
      facts: [
        ['影片轉碼', '不支援。能否播放取決於播放裝置的解碼能力，網頁播放器的增強方式支援 HEVC、AC3 和 DTS'],
        ['多個版本', '放在同一個資料夾中，檔名以資料夾名開頭，後面加「 - 版本名」'],
        ['分段影片', '檔名以 cd1、cd2 結尾，全部看完後才標記為已觀看'],
        ['季資料夾', '支援 Season 1、S01、第1季、第一季 等寫法'],
        ['文字字幕', '支援 SRT、ASS、SSA、VTT、SMI、TTML。不支援自動轉換 Big5 編碼'],
        ['圖形字幕', 'SUP 和 VobSub 在網頁中無法顯示，要使用支援圖形字幕的播放器'],
        ['已觀看', '播放到 90% 時標記為已觀看，比例可以修改'],
        ['彈幕', '由外掛提供，只支援本機影片'],
      ],
      more: [
        ['媒體庫與目錄結構', 'guide/libraries/'],
        ['中繼資料抓取', 'guide/metadata/'],
        ['播放', 'guide/playback/'],
        ['字幕', 'guide/subtitles/'],
        ['虛擬媒體庫與智慧片單', 'guide/lists/'],
      ],
    },
    {
      slug: 'music',
      name: '音樂',
      title: '本機音樂庫與無損播放',
      h1: ['本機音樂庫', '和無損播放'],
      description: '依歌手和專輯瀏覽本機音樂，使用 CUE 分軌、逐字歌詞和智慧播放清單，查看自己的聆聽紀錄。',
      lead: '掃描本機的 FLAC、APE、DSD 等音樂檔案，依歌手和專輯瀏覽。支援 CUE 分軌、逐字歌詞、智慧播放清單、網路電台和收聽統計。',
      tags: ['無損和 CUE', '智慧播放清單', '網路電台', '收聽統計'],
      highlights: [
        ['無損格式和 CUE', '支援 FLAC、APE、WAV、DSD，依照 CUE 把整軌專輯拆分為單曲'],
        ['逐字歌詞', '支援 TTML 和增強 LRC，可以顯示翻譯和羅馬音'],
        ['智慧播放清單和電台', '依條件自動選歌。電台可以填寫網址，也可以在「探索」中尋找'],
        ['音樂 App', '支援 Feishin、音流、Symfonium 等 Subsonic 用戶端'],
      ],
      facts: [
        ['音訊格式', 'MP3、AAC、M4A、OGG、Opus、WMA、FLAC、WAV、AIFF、APE、WavPack、TTA、DSF、DFF'],
        ['音樂轉碼', '瀏覽器不支援的格式在播放時轉碼，預設最多同時轉碼 2 首'],
        ['沒有標籤的歌曲', '根據資料夾和檔名推斷，列在「待整理」中，由管理員確認或修改'],
        ['淡入淡出', '0 到 12 秒，預設關閉。iPhone 的瀏覽器不支援'],
        ['睡眠定時和播放速度', '在播放頁底部設定'],
        ['移動檔案', '重新命名或移動歌曲後，收藏、播放清單和播放次數不受影響'],
        ['收聽紀錄', '預設保留 400 天，清理後不影響收聽統計'],
        ['紀錄同步', '支援 ListenBrainz 和 Last.fm，預設關閉'],
      ],
      more: [
        ['本機音樂庫', 'guide/music-library/'],
        ['播放音樂', 'guide/music-listen/'],
        ['線上音樂', 'guide/music-online/'],
        ['連接音樂 App', 'guide/music-apps/'],
      ],
    },
    {
      slug: 'plugins',
      name: '外掛',
      title: '外掛和權限',
      h1: ['透過外掛新增', '彈幕和抓取來源'],
      description: '安裝前查看外掛能存取哪些網站。瞭解如何為彈幕、影片資料和備份設定權限，以及升級時如何確認權限變更。',
      lead: '彈幕、抓取來源、備份儲存、AI 模型和音樂來源由外掛提供。安裝前列出外掛要存取的網站，存取其他網站的請求會被攔截。',
      tags: ['七類擴充點', '網站權限', '外掛存放庫', 'JavaScript'],
      highlights: [
        ['danmaku', '彈幕'],
        ['metadata', '中繼資料和圖片'],
        ['backup.target', '備份儲存'],
        ['ai', 'AI 模型'],
        ['source', '線上影視'],
        ['music', '音樂'],
        ['account', '第三方帳號'],
      ],
      facts: [
        ['官方外掛', '豆瓣、番組計畫和短劇 API 隨 FYMS 自動安裝，其他外掛在「探索」中手動安裝'],
        ['第三方外掛', '新增外掛存放庫，或安裝 .fyp 檔案。FYMS 不審核第三方外掛，安裝前應確認來源可信'],
        ['區域網路存取', '預設禁止，由管理員為每個外掛單獨開啟'],
        ['更新', '每 6 小時檢查一次外掛存放庫。自動更新預設關閉，新增權限時等待管理員確認'],
        ['自動停用', '1 小時內當機 3 次的外掛會被停用。升級後 10 分鐘內連續當機時退回上一個版本'],
        ['解除安裝', '設定和資料保留 30 天，金鑰和登入的帳號立即刪除'],
        ['開發', '使用 JavaScript 撰寫，沒有建置步驟。提供彈幕、抓取來源、備份儲存和線上來源範本'],
        ['範例程式碼', '官方外掛的原始碼在 GitHub 的 fyms-plugins 存放庫中'],
      ],
      more: [
        ['安裝和管理外掛', 'guide/plugins/'],
        ['外掛開發概述', 'plugins/overview/'],
        ['撰寫第一個外掛', 'plugins/quickstart/'],
        ['權限說明', 'plugins/permissions/'],
        ['架設外掛存放庫', 'plugins/repository/'],
      ],
    },
    {
      slug: 'clients',
      name: '用戶端',
      title: '第三方播放器和音樂 App',
      h1: ['用第三方播放器', '連接 FYMS'],
      description: '用支援 Emby 的播放器看電影，用支援 Subsonic 的 App 聽歌。收藏與播放進度會和網頁同步。',
      lead: '支援 Emby 的影視播放器和支援 Subsonic 的音樂 App 可以直接連線，不需要安裝外掛。收藏和播放進度與網頁保持一致。',
      tags: ['Emby', 'Subsonic', '瀏覽器', '外部播放器'],
      highlights: [
        ['影視播放器', '透過 Emby API 連線。已測試 Infuse、Yamby 和 Emby 官方網頁端'],
        ['音樂 App', '透過 Subsonic API 連線。已測試 Feishin、音流、Symfonium、Tempus 和 Musly'],
        ['瀏覽器', '電腦、平板和手機的瀏覽器都能播放，也可以安裝到桌面'],
      ],
      facts: [
        ['Infuse', '支援影片，不支援音樂'],
        ['Yamby', '支援影片、音樂和歌詞'],
        ['音樂 App', '預設不允許連線，由管理員在「媒體庫 → 音樂 → 設定」中開啟'],
        ['音樂 App 的密碼', '在網頁中產生，不使用登入密碼。可以為每台裝置單獨產生和撤銷'],
        ['外部播放器', '支援 PotPlayer、VLC、Infuse、IINA、nPlayer 和 MX Player'],
        ['不支援的功能', '影片轉碼、電視直播和 Emby 的外掛'],
      ],
      more: [
        ['第三方播放器', 'guide/clients/'],
        ['連接音樂 App', 'guide/music-apps/'],
        ['遠端存取與反向代理', 'start/remote/'],
      ],
    },
    {
      slug: 'admin',
      name: '管理',
      title: '使用者管理和資料備份',
      h1: ['使用者管理', '和資料備份'],
      description: '依帳號限制可見的媒體庫和同時播放數，查看播放工作階段，定時將加密備份儲存到雲端硬碟或 NAS。',
      lead: '在管理後台設定使用者權限和存取限額，查看正在播放的工作階段，定時把加密備份上傳到雲端硬碟或 NAS。',
      tags: ['播放工作階段', '使用者權限', '加密備份', '誤刪保護'],
      highlights: [
        ['使用者權限', '依使用者設定可以存取的媒體庫、同時播放數和下載權限'],
        ['加密備份', '設定、帳號和觀看紀錄在上傳前加密，只有還原金鑰能夠解密'],
        ['誤刪保護', '雲端硬碟或硬碟斷線時暫停移除影片，等待管理員確認'],
      ],
      facts: [
        ['存取限額', '預設每個使用者每分鐘 120 次請求，每個 IP 每分鐘 240 次，並行請求 8 個'],
        ['登入限制', '15 分鐘內登入失敗 10 次後暫時限制登入'],
        ['遠端控制', '暫停、停止播放和傳送訊息，預設關閉。支援網頁播放器，多數第三方播放器不支援'],
        ['從 Emby 移轉', '匯入 Emby 的使用者名稱和密碼，使用者繼續使用原來的密碼'],
        ['備份內容', '不包含影片、歌曲、海報和簡介'],
        ['AI 助手', '透過 MCP 連線，依金鑰選擇允許的操作。可以提交清理建議，不能刪除檔案'],
        ['任務和日誌', '在管理後台查看掃描、抓取和備份的進度，日誌檔案保留 7 天'],
        ['多個節點', '一個主要節點負責管理，多個邊緣節點分擔播放'],
      ],
      more: [
        ['監控與日誌', 'guide/activity/'],
        ['使用者與權限', 'guide/users/'],
        ['備份與還原', 'guide/backup/'],
        ['AI 功能與 MCP', 'guide/assistant/'],
        ['設定參考', 'guide/reference/'],
      ],
    },
  ],

  video: {
    versions: {
      title: '一部影片的多個版本',
      text: '同一個資料夾中的 4K 和 1080p 檔案合併為一部影片，共用海報、簡介和播放進度。播放前在詳細資料頁選擇版本，播放中在「播放設定」裡切換。',
      link: ['多個版本的命名規則', 'guide/libraries/#多個版本'],
      movie: '電影',
      info: '媒體資訊',
      pick: '選擇版本',
      play: '播放',
      container: '容器',
      video: '影片',
      audio: '音訊',
      bitrate: '總位元率',
      size: '大小',
      channels: '{n} 聲道',
    },
    subtitles: {
      title: '字幕預覽和偏移',
      text: '預覽視窗顯示每句台詞的時間，用於判斷字幕與影片是否相符。字幕整體提前或延後時，在播放器中以 0.5 秒為單位調整，也可以使用快速鍵 [ 和 ]。',
      points: [
        '自動載入內嵌字幕和外掛字幕',
        'GBK 和 UTF-16 編碼自動轉換為 UTF-8',
        '時間差逐漸變大時，說明字幕與影片版本不相符，應更換字幕',
      ],
      link: ['字幕', 'guide/subtitles/'],
      preview: '字幕預覽',
      track: '簡體中文',
      code: 'chi',
      count: '{n} 條',
      converted: 'GB18030 → 已轉碼',
      first: '第一條',
      last: '最後一條',
      runtime: '影片長度',
      coverage: '涵蓋',
      average: '平均時間',
      offset: '字幕偏移',
      hint: '字幕比畫面早就加，比畫面晚就減。',
      reset: '歸零',
      cues: ['湖面的鹽又長高了一指。', '你聽，是同一段求救聲。', '這不是回聲，回聲不會先開口。'],
    },
    chapters: {
      title: '章節清單和縮圖',
      text: '讀取片源中的章節，在播放器側邊欄列出名稱、縮圖和開始時間，點選即可跳轉。章節中標記了片頭片尾的影片，支援手動或自動略過。',
      link: ['網頁播放器', 'guide/playback/#網頁播放器'],
      list: '章節 · {n}',
      pick: '選擇章節',
      number: '第 {n} 章',
      still: '{title}劇照',
      close: '關閉',
    },
  },

  music: {
    library: {
      title: '無損格式和 CUE 分軌',
      text: '支援 FLAC、APE、WAV 和 DSD。整張專輯為單個檔案時，依照同一資料夾中的 CUE 或檔案內嵌的 CUE 拆分為單曲。',
      link: ['本機音樂庫', 'guide/music-library/'],
      pick: '選擇專輯',
      cue: 'CUE 分軌',
      files: '每首一個檔案',
    },
    rules: {
      title: '依條件選歌的智慧播放清單',
      text: '設定條件、排序和歌曲數量，播放清單內容隨曲庫自動更新。',
      points: [
        '條件包括曲風、歌手、年份、語言、音質、加入時間、評分和播放次數等',
        '條件可以分組，選擇「全部符合」或「符合任一」',
        '內建「最近新增」「很久沒聽」「常聽卻沒收藏」等範本',
      ],
      link: ['播放清單', 'guide/music-listen/#播放清單'],
      name: '新增智慧播放清單',
      rulesLabel: '條件',
      summary: '{n} 首 · {time}',
      filters: ['全部歌曲', '音質：Hi-Res', '年份 2024 到 2026', '長度至少 4 分鐘'],
    },
    radio: {
      title: '網路電台',
      text: '在「探索」中依名稱、國家、語言和曲風尋找電台，也可以填寫音訊串流的網址新增。管理員新增的電台可以提供給所有使用者。',
      link: ['網路電台', 'guide/music-listen/#網路電台'],
      pick: '選擇電台',
      now: '正在播放：{name}',
      stations: [
        { name: '深夜爵士', note: '爵士 · AAC 192k', url: 'https://radio.example.com/jazz.m3u8' },
        { name: '室內樂', note: '古典 · FLAC', url: 'https://radio.example.com/chamber.ogg' },
        { name: '氛圍電子', note: '氛圍 · Opus 160k', url: 'https://radio.example.com/ambient.opus' },
      ],
    },
  },

  plugins: {
    permissions: {
      title: '安裝前確認網站權限',
      text: '安裝視窗列出外掛要存取的網站和用途，確認後才會安裝。外掛請求其他網站時會被攔截，以後也可以在外掛的「權限」中新增網站。',
      points: [
        '外掛不能讀取影片檔案、資料庫和其他外掛的設定',
        '預設不能存取區域網路，由管理員單獨開啟',
        '外掛在獨立的處理程序中執行，出錯時不影響播放',
      ],
      link: ['權限說明', 'plugins/permissions/'],
      pick: '選擇外掛',
      confirm: '確認安裝',
      sites: '網站存取權',
      purpose: '用途為{text}',
      filled: '在「{field}」填寫的網站',
      more: '更多資訊',
      id: '外掛編號',
      storage: '安裝後最多可儲存 {n} MB 資料',
      cancel: '取消',
      install: '安裝',
      list: [
        {
          name: 'TVDB', id: 'fyms.tvdb', version: '1.0.1', storage: 1,
          text: '從 TheTVDB 取影集的資料、海報和各季海報',
          hosts: [['api4.thetvdb.com', '登入、搜尋影集和取資料']], field: '',
        },
        {
          name: '彈幕（相容彈彈play）', id: 'fyms.dandanplay', version: '1.0.4', storage: 20,
          text: '自動找彈幕。來源可以是彈彈play 官方，也可以是相容它 API 的伺服器',
          hosts: [['api.dandanplay.net', '來源選「彈彈play 官方」時，搜尋作品和取彈幕']], field: '伺服器位址',
        },
        {
          name: 'WebDAV', id: 'fyms.webdav', version: '1.0.3', storage: 20,
          text: '把 FYMS 的加密備份存到支援 WebDAV 的雲端硬碟或 NAS',
          hosts: [], field: 'WebDAV 網址',
        },
      ],
    },
    code: {
      title: '用 JavaScript 撰寫外掛',
      text: '外掛由資訊清單檔和一個程式碼檔案組成，沒有建置步驟。命令列工具隨 FYMS 映像檔提供，可以在本機呼叫外掛的方法並查看回傳值。',
      link: ['撰寫第一個外掛', 'plugins/quickstart/'],
      pick: '選擇範例',
      run: '呼叫',
      ready: '點選「呼叫」查看回傳值',
      done: '回傳值',
      samples: [
        {
          name: '彈幕',
          code: `definePlugin({
  danmaku: {
    match(q) {
      const page = http.fetch(url.resolve(config.server, 'match?title=' + url.queryEscape(q.title)))
      if (page.status !== 200) {
        return { ok: false, error: { code: 'unavailable', message: '伺服器回傳 ' + page.status } }
      }
      return { ok: true, data: { items: JSON.parse(page.body) } }
    },
    // search、episodes、fetch
  },
  test() {
    return { ok: true, data: { message: '連線正常' } }
  },
})`,
          call: 'danmaku.match {"title":"潮燈值夜簿","season":1,"episode":2}',
          result: `{
  "items": [
    {
      "id": "tidehouse-2",
      "workId": "tidehouse",
      "workTitle": "潮燈值夜簿",
      "title": "兩次短閃",
      "season": 1,
      "number": 2
    }
  ]
}`,
        },
        {
          name: '抓取來源',
          code: `definePlugin({
  metadata: {
    search(q) {
      const page = http.fetch('https://api.example.com/search?title=' + url.queryEscape(q.title))
      return { ok: true, data: { items: JSON.parse(page.body) } }
    },
    get(q) {
      const page = http.fetch('https://api.example.com/movie/' + q.id)
      if (page.status === 404) {
        return { ok: false, error: { code: 'not_found', message: '沒有這部影片' } }
      }
      return { ok: true, data: JSON.parse(page.body) }
    },
  },
})`,
          call: 'metadata.search {"media":"movie","title":"鹽湖校音日","year":2025}',
          result: `{
  "items": [
    {
      "providerId": "1024",
      "title": "鹽湖校音日",
      "year": 2025
    }
  ]
}`,
        },
        {
          name: '備份儲存',
          code: `definePlugin({
  'backup.target': {
    // 檔案由 FYMS 加密後直接上傳，外掛只回傳上傳網址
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
    return { ok: true, data: { message: '連線正常' } }
  },
})`,
          call: 'test',
          result: `{
  "message": "連線正常"
}`,
        },
      ],
    },
  },

  clients: {
    connect: {
      title: '連線參數',
      text: '影視播放器使用 FYMS 的使用者名稱和密碼登入。音樂 App 使用單獨產生的密碼，裝置遺失時撤銷對應的密碼，不影響其他裝置。',
      link: ['第三方播放器', 'guide/clients/'],
      pick: '選擇用戶端',
      type: '伺服器類型',
      address: '伺服器位址',
      user: '使用者名稱',
      password: '密碼',
      own: 'FYMS 的登入密碼',
      copy: '複製',
      copied: '已複製',
      generate: '產生密碼',
      once: '只會顯示這一次。',
      emby: 'Emby API',
      subsonic: 'Subsonic API',
      apps: [
        { key: 'infuse', name: 'Infuse', platforms: 'iOS、macOS、tvOS', type: 'Emby', music: false, text: '新增伺服器時選擇 Emby，填寫以下內容。支援影片，不支援音樂。' },
        { key: 'yamby', name: 'Yamby', platforms: 'Android', type: 'Emby', music: false, text: '新增伺服器時選擇 Emby，填寫以下內容。支援影片、音樂和歌詞。' },
        { key: 'feishin', name: 'Feishin', platforms: '電腦、網頁', type: 'Navidrome', music: true, text: '先在網頁的「音樂 → 連接音樂 App」中產生密碼。支援逐字歌詞。' },
        { key: 'streammusic', name: '音流', platforms: 'iOS、Android、電腦', type: 'Navidrome', music: true, text: '先在網頁的「音樂 → 連接音樂 App」中產生密碼。2.0 以上版本可以直接搜尋線上歌曲。' },
        { key: 'symfonium', name: 'Symfonium', platforms: 'Android', type: '(Open)Subsonic', music: true, text: '先在網頁的「音樂 → 連接音樂 App」中產生密碼。新增歌曲後，要在 App 中重新同步。' },
      ],
    },
    external: {
      title: '用外部播放器開啟影片',
      text: '在詳細資料頁點選「外部播放」，用本機安裝的播放器開啟影片，從上次的位置繼續播放需要播放器支援。連結包含登入資訊，不要分享給他人。',
      link: ['使用外部播放器', 'guide/playback/#使用外部播放器'],
      menu: '外部播放',
      note: '用外部播放器開啟目前版本',
      hidden: '登入資訊',
    },
  },

  admin: {
    live: {
      title: '查看播放工作階段',
      text: '「監測 → 即時」顯示正在播放的使用者、影片和用戶端。開啟遠端控制後，可以暫停、停止播放或傳送訊息。',
      link: ['監控與日誌', 'guide/activity/'],
      rate: '輸出速率',
      sessions: '播放工作階段',
      transfers: '進行中的傳輸',
      heading: '播放工作階段',
      note: '來自用戶端的播放回報',
      offline: '用戶端沒有連線，無法控制',
      pause: '暫停',
      play: '繼續播放',
      stop: '停止',
      message: '傳送訊息',
      episode: '{series} S01E0{n} {title}',
      viewers: ['林舟', '陳遠', '蘇禾'],
      paused: '已暫停',
    },
    users: {
      title: '使用者權限和存取限額',
      text: '每個使用者有獨立的收藏、播放進度和播放清單。管理員為使用者選擇可以存取的媒體庫，設定同時播放數和存取限額，也可以從 Emby 匯入使用者名稱和密碼。',
      link: ['使用者與權限', 'guide/users/'],
      pick: '選擇使用者',
      names: ['林舟（管理員）', '陳遠', '客廳電視'],
      libraries: '授權媒體庫',
      kinds: ['電影', '影集', '音樂'],
      streams: '同時播放數',
      download: '允許下載內容',
      requests: '每分鐘請求數',
      unlimited: '不限',
      on: '開',
      off: '關',
      inherit: '沿用全域',
    },
    backup: {
      title: '加密備份和誤刪保護',
      text: '備份在上傳前用 age 格式加密，雲端硬碟和外掛都無法讀取內容。媒體目錄斷線時，FYMS 保留影片的紀錄，等待管理員確認。',
      link: ['備份與還原', 'guide/backup/'],
      heading: '雲端備份',
      run: '立即備份',
      plan: '每天 04:30 · WebDAV · 保留最近 7 份',
      last: '上次成功 今天 04:30，4.2 MB',
      just: '上次成功 剛剛，4.2 MB',
      steps: [
        ['產生備份', '設定、帳號、觀看紀錄和收藏'],
        ['加密', '在 FYMS 主機上完成，用還原金鑰解密'],
        ['上傳和核對', '核對無誤後，再清理舊備份'],
      ],
      running: ['產生備份', '加密', '上傳'],
    },
    holds: {
      title: '等你確認的刪除',
      text: '這些目錄裡的內容突然不見了，多半是雲端硬碟或硬碟沒有掛載好，所以沒有刪除，收藏和觀看進度都還在。掛載好以後再掃描一次就會恢復。如果真的是你刪的，再按確認。',
      library: '電影',
      detail: '16 個裡有 16 個找不到',
      confirm: '是我刪的',
      warning: '會重新掃描一次，仍然找不到的 16 個會從媒體庫刪除，收藏和觀看進度也會一起刪除，無法復原。',
      cancel: '取消',
      remove: '確認刪除',
      removed: '正在掃描',
    },
  },
}
