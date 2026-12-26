import config from '../../site.config.mjs'
import type { Locale } from './index'

const { name, group } = config.gateway

export const noticeDates = { terms: '2026-12-27', privacy: '2026-12-27' }

/** 段落里可以写 [文字](网址) */
type Notice = { title: string; description: string; sections: [string, string[]][] }
export const notices: Record<Locale, { terms: Notice; privacy: Notice; feedback: string; updated: string }> = {
  'zh-CN': {
    updated: '更新日期',
    terms: {
      title: '使用条款',
      description: 'FYMS 免费使用。了解添加媒体、插件和外部服务时要确认的权限、升级前的备份建议，以及在哪里查看第三方许可。',
      sections: [
        ['使用 FYMS', ['FYMS（FeiYue Media Server）免费使用。']],
        [`使用${name['zh-CN']}`, [`使用${name['zh-CN']}需要激活码，请到 [Telegram 群](${group}) 获取。`]],
        ['媒体、插件和外部服务', ['由你决定添加哪些媒体、安装哪些插件、连接哪些外部服务。请确认你有权使用它们。']],
        ['升级前备份', ['FYMS 按现状提供。升级前请备份数据。']],
        ['第三方许可', ['FYMS 包含第三方组件，各组件适用各自的许可证。清单见管理后台的「设置 → 关于与第三方许可」。']],
        ['反馈问题', ['请写明 FYMS 版本、操作步骤和实际结果。提交前，先从日志和截图中删去密码、密钥、域名和 IP 地址。']],
      ],
    },
    privacy: {
      title: '隐私说明',
      description: '账号、媒体库和播放进度保存在哪里？检查更新、获取海报、安装插件或激活网关时，会向哪些服务发送什么数据？',
      sections: [
        ['自己的主机上有哪些数据', [
          '按安装文档部署时，PostgreSQL 保存账号、权限、媒体库索引、收藏和播放记录。媒体文件留在挂载的目录里。FYMS 在主机上缓存图片，Redis 也运行在这台主机上。',
          '官网在浏览器中记住你选择的语言，或者你已经关掉了语言提示。',
        ]],
        ['检查更新和安装插件', [
          '检查更新时，FYMS 到 Docker Hub 查询镜像标签。如果指定了 GitHub 仓库，还会到 GitHub 查询发布记录。',
          'FYMS 每 6 小时检查一次已启用的插件仓库，包括托管在 GitHub Pages 的官方仓库。安装或升级时，程序按仓库索引中的地址下载插件包。插件可访问的网站会在安装前列出。',
        ]],
        ['获取影片资料和图片', [
          '手动或自动刮削时，FYMS 用片名、年份或影片编号向 TMDB 等已启用的数据源查询。使用弹幕插件匹配剧集时，插件还可能收到文件名、集数和时长。',
          '通过图片代理查看远程海报时，如果本机没有缓存，FYMS 会请求原图地址并缓存图片。图片网站能看到请求的图片地址和服务器的出口 IP。按姓名从外部网站获取演员头像时，网址里还会包含演员姓名。',
        ]],
        ['按设置连接的服务', [
          '查找电台时，搜索词会发给 Radio Browser。开启听歌记录同步后，歌名、歌手、专辑、歌曲时长和播放时间会发给你连接的 ListenBrainz 或 Last.fm。',
          '用 AI 翻译时，模型服务会收到影片简介。用一句话创建智能片单时，模型服务会收到你输入的那句话和标准类型名。',
          '开启出站通知后，你指定的地址会收到服务器名称和编号，以及所选事件中的影片、用户或播放信息。',
          '开启远程备份后，FYMS 会把加密的备份文件上传到你选择的存储位置。',
        ]],
        ['网关连接的服务', [
          '网关把配置、管理账号、请求日志和播放记录保存在你自己的主机上。使用网关需要激活码：激活时，网关向授权服务发送激活码、实例编号和版本号；之后定期续租，发送授权编号、实例编号、绑定令牌、一次性随机数和版本号。授权服务还能看到主机的出口 IP。媒体、用户和播放记录不会发给它。',
          '取直链时，网关向你添加的网盘、对象存储或解析服务发送文件路径或文件编号。播放器随后直接连接存储，存储服务能看到播放设备的 IP。',
          '为了显示访问来源的归属地，网关把访客的公网 IP 发给 ip9.com.cn 查询，结果默认缓存 30 天。点击「检查更新」时，网关到 GitHub 查询发布记录。开启通知后，你选择的通知渠道会收到告警内容，其中可能包含用户名和 IP。',
        ]],
      ],
    },
    feedback: '在 GitHub Issues 反馈问题',
  },
  'zh-TW': {
    updated: '更新日期',
    terms: {
      title: '使用條款',
      description: 'FYMS 免費使用。瞭解新增媒體、外掛和外部服務時要確認的使用權限、升級前的備份建議，以及在哪裡查看第三方授權。',
      sections: [
        ['使用 FYMS', ['FYMS（FeiYue Media Server）免費使用。']],
        [`使用${name['zh-TW']}`, [`使用${name['zh-TW']}需要啟用碼，請到 [Telegram 群組](${group}) 取得。`]],
        ['媒體、外掛和外部服務', ['由你決定要新增哪些媒體、安裝哪些外掛、連接哪些外部服務。請確認你有權使用這些內容和服務。']],
        ['升級前備份', ['FYMS 依現況提供。升級前請先備份資料。']],
        ['第三方授權', ['FYMS 包含第三方元件，各元件適用各自的授權條款。你可以在管理後台的「設定 → 關於與第三方授權」查看清單。']],
        ['回報問題', ['請註明 FYMS 版本、操作步驟和實際結果。送出前，請先移除日誌和截圖中的密碼、金鑰、網域名稱和 IP 位址。']],
      ],
    },
    privacy: {
      title: '隱私權說明',
      description: '帳號、媒體庫和播放進度存在哪裡？檢查更新、取得海報、安裝外掛或啟用閘道時，會傳送哪些資料給哪些服務？',
      sections: [
        ['自己的主機儲存哪些資料', [
          '依安裝文件部署時，PostgreSQL 會儲存帳號、權限、媒體庫索引、收藏和播放紀錄。媒體檔案留在掛載的目錄裡。FYMS 會在主機上快取圖片，Redis 也在同一台主機上執行。',
          '官網會在瀏覽器中記住你選擇的語言，或是你已關閉語言提示。',
        ]],
        ['檢查更新與安裝外掛', [
          '檢查更新時，FYMS 會向 Docker Hub 查詢映像檔標籤。若有指定 GitHub 存放庫，也會向 GitHub 查詢發行紀錄。',
          'FYMS 每 6 小時檢查一次已啟用的外掛存放庫，包括架設在 GitHub Pages 的官方存放庫。安裝或升級時，程式會依索引中的網址下載外掛套件。外掛可存取的網站會在安裝前列出。',
        ]],
        ['取得影片資料和圖片', [
          '手動或自動抓取資料時，FYMS 會用片名、年份或影片編號向 TMDB 等已啟用的來源查詢。使用彈幕外掛比對影集時，外掛也可能收到檔名、集數和片長。',
          '透過圖片代理服務查看遠端海報時，若本機沒有快取，FYMS 會從原始網址下載並快取圖片。圖片網站能看到請求的圖片網址和伺服器的對外 IP 位址。依姓名從外部網站取得演員頭像時，網址裡也會包含演員姓名。',
        ]],
        ['依設定連線的服務', [
          '搜尋電台時，搜尋字詞會傳送給 Radio Browser。啟用聆聽紀錄同步後，歌名、歌手、專輯、曲長和播放時間會傳送給你連結的 ListenBrainz 或 Last.fm。',
          '使用 AI 翻譯時，模型服務會收到影片簡介。用一句話建立智慧片單時，模型服務會收到你輸入的那句話和標準類型名稱。',
          '啟用對外通知後，你指定的網址會收到伺服器名稱和編號，以及所選事件中的影片、使用者或播放資訊。',
          '啟用遠端備份後，FYMS 會將加密的備份檔上傳到你選擇的儲存位置。',
        ]],
        ['閘道連線的服務', [
          '閘道會把設定、管理帳號、請求日誌和播放紀錄儲存在你自己的主機上。使用閘道需要啟用碼：啟用時，閘道會向授權服務傳送啟用碼、執行個體編號和版本號；之後定期續租，傳送授權編號、執行個體編號、綁定權杖、一次性隨機數和版本號。授權服務也能看到主機的對外 IP 位址。媒體、使用者和播放紀錄不會傳送給它。',
          '取得直接連結時，閘道會向你新增的雲端硬碟、物件儲存或解析服務傳送檔案路徑或檔案編號。播放器接著直接連線到儲存空間，儲存服務能看到播放裝置的 IP 位址。',
          '為了顯示訪客來源的所在地，閘道會把訪客的公開 IP 位址傳送給 ip9.com.cn 查詢，結果預設快取 30 天。點選「檢查更新」時，閘道會到 GitHub 查詢發行紀錄。啟用通知後，你選擇的通知管道會收到警示內容，其中可能包含使用者名稱和 IP 位址。',
        ]],
      ],
    },
    feedback: '在 GitHub Issues 回報問題',
  },
  en: {
    updated: 'Last updated',
    terms: {
      title: 'Terms of use',
      description: 'FYMS is free to use. Read about permissions for media and plugins, backups before upgrades and where to find third-party licenses.',
      sections: [
        ['Using FYMS', ['FYMS (FeiYue Media Server) is free to use.']],
        [`Using ${name.en}`, [`${name.en} requires an activation code. Ask for one in the [Telegram group](${group}).`]],
        ['Media, plugins and external services', ['You choose which media to add, which plugins to install and which services to connect. Make sure you have permission to use them.']],
        ['Before you upgrade', ['FYMS is provided as is. Back up your data before upgrading.']],
        ['Third-party licenses', ['Each third-party component in FYMS is covered by its own license. For the list, go to Settings → About & licenses in the admin dashboard.']],
        ['Reporting a problem', ['Include your FYMS version, the steps you took and what happened. Remove passwords, keys, domain names and IP addresses from logs and screenshots before posting.']],
      ],
    },
    privacy: {
      title: 'Privacy notice',
      description: 'See where FYMS stores accounts and playback history, which services it contacts and what it sends when it checks for updates or downloads artwork.',
      sections: [
        ['What stays on your server', [
          'With the setup in the installation guide, PostgreSQL stores accounts, permissions, the library index, favorites and playback history. Media files stay in the folders you mount. FYMS caches images on the same host, which also runs Redis.',
          'This website remembers your language choice or that you dismissed the language prompt in your browser.',
        ]],
        ['Updates and plugins', [
          'When you check for updates, FYMS looks up image tags on Docker Hub. If you specify a GitHub repository, it also checks GitHub for releases.',
          'Every six hours, FYMS checks enabled plugin repositories, including the official one on GitHub Pages. When you install or update a plugin, FYMS downloads the package from the URL in the repository index. You can see which sites a plugin can access before installing it.',
        ]],
        ['Metadata and artwork', [
          'Manual and automatic metadata lookups send a title, year or media ID to enabled providers such as TMDB. A danmaku plugin may also receive the file name, episode number and duration to match an episode.',
          'When the image proxy serves a remote poster that isn’t cached, FYMS fetches the original and caches it locally. The image host sees the requested URL and your server’s outgoing IP address. If you look up cast photos by name on an external site, the URL includes the actor’s name.',
        ]],
        ['Services you choose to use', [
          'Station searches send your search terms to Radio Browser. If you enable scrobbling, FYMS sends the track title, artist, album, duration and playback time to your connected ListenBrainz or Last.fm account.',
          'When you translate a movie overview with AI, FYMS sends the overview to the model service you configured. When you describe a smart list in a sentence, the model receives your sentence and a list of standard genre names.',
          'Outgoing notifications include the server name and ID, along with media, user or playback details for selected events. FYMS sends them to the address you specify.',
          'If you enable remote backups, FYMS uploads encrypted backup files to the storage location you choose.',
        ]],
        ['Services the gateway contacts', [
          'The gateway keeps its settings, admin accounts, request logs and playback history on your own server. It requires an activation code. When you activate, it sends the code, an instance ID and its version to the license server. It then renews regularly, sending the license ID, instance ID, a binding token, a one-time random value and its version. The license server also sees your server’s outgoing IP address. It doesn’t receive your media, users or playback history.',
          'To get a direct link, the gateway sends a file path or file ID to the cloud drive, object storage or resolver you added. The player then connects to the storage directly, so the storage service sees the IP address of the playback device.',
          'To show where visitors come from, the gateway looks up their public IP addresses at ip9.com.cn and caches the results for 30 days by default. When you select the button to check for updates, it looks up releases on GitHub. If you turn on notifications, the channels you choose receive the alerts, which can include usernames and IP addresses.',
        ]],
      ],
    },
    feedback: 'Report a problem on GitHub Issues',
  },
}
