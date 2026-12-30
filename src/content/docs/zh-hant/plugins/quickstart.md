---
title: 撰寫第一個外掛
description: 從範本建立一個彈幕外掛，修改資訊清單，在本機除錯，然後檢查、封裝和安裝。
editUrl: https://github.com/NovaFeiYue/fyms-plugins/blob/main/docs/quickstart.md
---

外掛由資訊清單檔 `plugin.json` 和程式碼檔案 `main.js` 組成，都是文字檔，不需要安裝相依套件，也沒有建置步驟。本頁以彈幕外掛為例，介紹從建立到發布新版本的完整流程。抓取來源、備份儲存和線上來源外掛的開發步驟相同。

## 準備開發環境

- Docker：用 FYMS 映像檔中的命令列工具檢查、除錯和封裝外掛，不用啟動 FYMS 服務和資料庫。
- 程式碼編輯器：建議使用 VS Code，它會讀取範本中的型別檔，提供程式碼補齊。
- Python 3：僅在使用範本內建的範例資料除錯時使用。

定義一個指令別名，後續步驟都會用到：

```bash
fp() { docker run --rm -it --user "$(id -u):$(id -g)" --network host -v "$PWD:/work" -w /work novafeiyue/fyms:sha-c8dc967@sha256:cef7f3e3c90b2451de2777af5032c3e2e0d605afc76ebd2845b5632a8a04226b plugin "$@"; }
```

在 Windows 的 PowerShell 中使用：

```powershell
function fp { docker run --rm -it -v "${PWD}:/work" -w /work novafeiyue/fyms:sha-c8dc967@sha256:cef7f3e3c90b2451de2777af5032c3e2e0d605afc76ebd2845b5632a8a04226b plugin @args }
```

執行 `fp help`，輸出「用法：fyms plugin」表示設定成功。

這些範例和外掛存放庫的自動檢查使用相同的映像檔，設定在 `.github/config.sh` 中。`@sha256:` 後面是多平台映像檔的摘要，即使標籤指向新版本，下載的仍是這裡指定的版本。

## 1. 複製範本

範本位於 [templates](https://github.com/NovaFeiYue/fyms-plugins/tree/main/templates/) 目錄：

| 目錄 | 用途 |
| --- | --- |
| `danmaku` | 彈幕來源 |
| `metadata` | 抓取來源 |
| `backup` | 備份儲存 |
| `source` | 線上來源 |

在 [fyms-plugins](https://github.com/NovaFeiYue/fyms-plugins) 存放庫根目錄執行以下指令。保留目錄結構，編輯器就能找到型別檔。

```bash
cp -r templates/danmaku plugins/my-danmaku
```

## 2. 修改資訊清單

開啟 `plugins/my-danmaku/plugin.json`，至少修改以下欄位：

| 欄位 | 說明 |
| --- | --- |
| `id` | 外掛的唯一識別碼，建議以自己的名字開頭，例如 `zhangsan.danmaku`。只能使用小寫字母、數字和連字號，各段用點分隔。發布後不能修改，修改後會被視為另一個外掛 |
| `name`、`description`、`author` | 顯示給使用者的名稱、說明和作者 |
| `permissions.http` | 外掛需要存取的網站和原因。未宣告的網站無法存取。使用者在 `url` 類型的設定中填寫的網址不需要宣告 |

然後把 `icon.png` 替換為自己的圖示，格式要求見[API 參考](../api/#圖示)。

## 3. 除錯

範本的 `sample/` 目錄中有範例資料。開啟一個終端機視窗，在本機的 8000 連接埠提供這些資料：

```bash
python3 -m http.server 8000 -d plugins/my-danmaku/sample
```

Windows 上沒有 `python3` 指令時，使用 `py`。

在外掛目錄中新增 `settings.local.json`，內容相當於使用者在設定頁面填寫的值。這個檔案不會封裝到外掛中。如果其中包含金鑰，不要提交到程式碼存放庫：

```json
{ "catalog": "http://127.0.0.1:8000/catalog.json" }
```

在 Windows 和 macOS 上，容器中的 `127.0.0.1` 不指向主機，要改為 `http://host.docker.internal:8000/catalog.json`。

啟動除錯。範例資料在本機上，因此用 `-lan` 允許存取區域網路：

```bash
fp dev plugins/my-danmaku -lan
```

輸入方法名和參數即可呼叫。擴充點的方法寫成「擴充點.方法」，頂層方法直接寫方法名：

```text
> test
{
  "message": "连接正常，目录里有 1 部作品",
  "message_i18n": { "code": "plugin.text", "texts": {
    "en": "Connected. The catalog has 1 title.",
    "zh-TW": "連線正常，目錄裡有 1 部作品"
  } }
}
> danmaku.match {"title":"示例剧","season":1,"episode":1}
> danmaku.search {"keyword":"示例"}
> danmaku.episodes {"workId":"demo"}
> danmaku.fetch {"episodeId":"demo-1.xml"}
```

修改程式碼後不用重新啟動，再次呼叫時會使用新的程式碼。`log(...)` 的輸出也會顯示在這裡。`store` 中的資料只在本次除錯期間有效，結束後清空。

- 請求的網址不顯示 `?` 之後的內容，因為其中可能包含金鑰。顯示的耗時包括限速排隊的時間。
- 回傳值的欄位不正確時會顯示說明。「错误」表示 FYMS 無法讀取回傳值，會依呼叫失敗處理；「提醒」表示部分內容會被忽略。

只呼叫一次時，使用 `-call` 和 `-args`，完成後自動結束，呼叫失敗時結束碼為 1。`-timeout` 設定單次呼叫的逾時時間，預設 20 秒。

```bash
fp dev plugins/my-danmaku -lan -call danmaku.fetch -args '{"episodeId":"demo-1.xml"}'
```

## 4. 撰寫程式碼

保留範本的四個方法。先修改 `match` 的比對條件，再用上一節的指令確認回傳的 `id` 能傳給 `fetch`。`test` 呼叫 `fyms.t` 回傳連線結果，`fp dev` 會一併顯示 `message` 和 `message_i18n`。見[多種語言](../api/#多種語言)。

撰寫時有三個常見的錯誤：

1. **混淆「沒有結果」和「請求失敗」。** 沒有結果時回傳空清單或錯誤代碼 `not_found`，FYMS 會快取這個結果，一段時間內不再查詢。網站無法存取、回傳 500 或內容無法解析屬於請求失敗，應當使用 `unavailable`，FYMS 會稍後重試。
2. **在頂層程式碼中傳送請求。** 每次呼叫都會重新執行一遍 `main.js`，請求和計算應當放在方法中。使用者尚未填寫設定時，頂層程式碼也必須能夠正常執行。
3. **使用不存在的函式。** 執行環境中沒有 `fetch`、`setTimeout` 和 `require`，可用的函式見[API 參考](../api/#可用的函式)。`http.fetch` 直接回傳結果，不需要 `await`。

## 5. 檢查和封裝

```bash
fp check plugins/my-danmaku
fp pack plugins/my-danmaku
```

封裝後，目前目錄中會產生安裝檔，檔名由 `id` 和版本號組成，例如 `zhangsan.danmaku-1.0.0.fyp`。

在 FYMS 管理後台開啟「系統 → 外掛」，點選「安裝 .fyp 檔案」，選擇這個檔案。確認需要存取的網站後完成安裝，填寫設定，然後點選「測試連線」。

不同擴充點在安裝後還有以下操作：

| 擴充點 | 安裝後的操作 |
| --- | --- |
| `danmaku` | 在外掛中新增來源並測試連線。播放本機影片時依設定順序查詢 |
| `metadata` | 自動啟用，排在同類資料來源的最後。在「設定 → 資料來源與優先順序」中調整順序 |
| `backup.target` | 在「系統 → 維護 → 備份與還原」新增雲端硬碟備份時選擇它 |
| `source` | 在「線上媒體 → 網站」新增網站，類型選擇外掛提供的名稱 |

## 6. 發布新版本

修改 `plugin.json` 中的 `version`，在 `CHANGELOG.md` 頂部新增 `## 新版本號` 和更新內容，然後重新封裝。外掛內容有變化時必須修改版本號，FYMS 只根據版本號判斷是否需要更新。

要讓使用者在外掛頁面直接安裝並接收更新，把外掛發布到[外掛存放庫](../repository/)。

## 離線範例

在目前目錄下建立 `demo` 資料夾，將以下兩個檔案放入。範例用固定資料示範 API 1.8 的呼叫格式，不會連線至服務、寫入帳號或上傳備份。範例網址只用來展示回傳值。不要安裝到正式伺服器。

### plugin.json

```json
{
  "schema": 1, "id": "example.reference", "version": "1.0.0",
  "name": "API demo", "runtime": "js", "engines": { "host": ">=1.8" },
  "provides": [
    { "type": "danmaku", "api": 1, "options": {} },
    { "type": "metadata", "api": 1, "options": {
      "stableKey": "demo_meta", "label": "Demo", "media": ["movie"],
      "kinds": ["movie"], "lookupKinds": ["tmdb"], "status": true
    } },
    { "type": "backup.target", "api": 1, "options": {} },
    { "type": "ai", "api": 1, "options": {} },
    { "type": "source", "api": 1, "options": {
      "engine": "demo-video", "label": "Demo", "capabilities": ["live_resolve"],
      "fields": [{ "key": "endpoints", "label": "URL", "type": "lines" }]
    } },
    { "type": "music", "api": 1, "options": {
      "stableKey": "demo_audio", "label": "Demo", "types": ["track", "artist", "playlist"],
      "search": ["track"], "mv": { "search": true, "auth": "optional" },
      "browse": [{ "node": "tracks", "label": "Tracks" }],
      "lyrics": { "timing": ["line"], "roles": ["original"] },
      "links": ["files.example.com"],
      "write": ["favorite.track", "playlist.create", "playlist.delete", "playlist.add", "playlist.remove"]
    } },
    { "type": "account", "api": 1, "options": { "label": "Demo", "scopes": ["site"] } }
  ],
  "permissions": { "http": [
    { "hosts": ["files.example.com"], "reason": "Media and backups" },
    { "hosts": ["push.example.com"], "reason": "Sign-in", "ws": true }
  ] },
  "i18n": {
    "zh-CN": { "name": "接口示例", "permissions": { "http": ["媒体与备份", "登录"] },
      "messages": { "ready": "接口 {version}，内容语言 {lang}" } },
    "zh-TW": { "name": "API 示範", "permissions": { "http": ["媒體與備份", "登入"] },
      "messages": { "ready": "API {version}，內容語言 {lang}" } },
    "en": { "name": "API demo", "messages": { "ready": "API {version}, content language {lang}" } }
  }
}
```

### main.js

```js
const ok = data => ({ ok: true, data })
const items = (...items) => ok({ items })
const base = 'https://files.example.com/'
const episode = { id: 'e1', workId: 'w', workTitle: 'Rain', title: 'Rain 1', number: 1 }
const film = { externalId: 'f', name: 'Rain', kind: 'movie' }
const track = { ref: { type: 'track', id: 't' }, title: 'Rain', artists: [{ name: 'Sky' }], mv: 'v' }
const video = { ref: { type: 'mv', id: 'v' }, title: 'Rain', artists: track.artists }
const written = q => ok({ done: q.items.map(item => item.ref.id) })
const expired = () => ok({ step: 'failed', message: 'Expired', expired: true })

definePlugin({
  test(q, ctx) {
    return ok({ message: fyms.t('ready', 'API {version}, content language {lang}',
      { version: ctx.host, lang: ctx.language || 'zh-CN' }) })
  },
  migrate(q) { store.set('schema', q.to); return ok(null) },
  danmaku: {
    match: q => q.title === 'Rain' && q.episode === 1 ? items(episode) : items(),
    search: q => items({ id: 'w', title: 'Rain' }),
    episodes: q => items(episode),
    fetch: q => ok({ comments: [{ timeMs: 800, color: 16777215, text: 'Rain!' }] })
  },
  metadata: {
    search: q => items({ providerId: 'f', title: 'Rain' }),
    get: q => ok({ title: 'Rain', year: 2025 }),
    probe: () => ok({ hit: true }),
    lookup: q => ok({ id: 'f' }),
    status: () => ok({ methods: [] })
  },
  'backup.target': {
    put: q => ok({ uploadId: q.name, request: { url: base + q.name + '.part' } }),
    putDone: q => q.status === 201 ? ok({ remoteId: q.name })
      : { ok: false, error: { code: 'unavailable', message: 'Upload failed' } },
    list: () => items({ remoteId: 'fyms-1.age', name: 'fyms-1.age', size: 16, modifiedAt: 0 }),
    open: q => ok({ request: { url: base + q.remoteId } }),
    remove: q => ok(null)
  },
  ai: {
    models: () => items({ id: 'echo' }),
    chat: q => ok({ text: q.messages[0].content, model: 'echo',
      usage: { input: 0, output: 0 }, finish: 'stop' })
  },
  source: {
    check: q => ok({ ok: true }),
    categories: q => items({ id: '1', name: 'Film' }),
    list: q => ok({ items: [film], end: true }),
    detail: q => ok({ state: 'ok', item: film, playables: [
      { key: 'movie', name: 'Rain', lines: [{ key: 'a', name: 'A', ref: 'f' }] }
    ] }),
    resolve: q => ok({ variants: [{ key: 'a', name: 'A', url: base + 'film.mp4' }] })
  },
  music: {
    search: q => items(q.type === 'mv' ? video : track),
    searchAll: q => ok({ tracks: [track] }),
    suggest: q => items('Rain'),
    hot: () => items({ text: 'Rain' }),
    get: q => ok(q.ref.type === 'mv' ? video : track),
    getTracks: q => items(track),
    children: q => items(q.relation === 'mvs' ? video : track),
    browse: q => items(track),
    image: q => ok({ url: q.url }),
    resolve: q => ok({ variants: [{ key: 's', tier: 'standard', label: 'Standard', url: base + 't.mp3' }] }),
    resolveMv(q) {
      if (q.height < 720 || (q.exclude || []).includes('v720'))
        return ok({ variants: [], denied: { reason: 'other', message: 'No match' } })
      return ok({ variants: [{ key: 'v720', height: 720, url: base + 'v.mp4' }] })
    },
    lyrics: q => ok({ documents: [] }),
    match: q => ok({ results: q.items.map(() => ({ items: [track] })) }),
    parseLink: q => ok({ ref: track.ref }),
    favorite: written, isFavorite: q => ok({ ids: [] }),
    playlistCreate: q => ok({ ref: { type: 'playlist', id: 'p' } }),
    playlistDelete: q => ok(null),
    playlistAdd: written, playlistRemove: written
  },
  account: {
    methods: () => items({ id: 'demo', kind: 'qrcode', label: 'Demo' }),
    start(q, ctx) {
      return ok({ step: 'form', form: [], state: 'first',
        submit: 'Continue', action: { key: 'resend', label: 'Retry', waitMs: 60000 } })
    },
    poll(q) {
      if (q.input && q.input.resend === '1') return ok({ step: 'waiting', state: q.state })
      return expired()
    },
    status: () => ok({ state: 'expired' }),
    refresh: () => ({ ok: false, error: { code: 'auth_required', message: 'Sign in' } }),
    logout: () => ok(null)
  }
})
```

### 逐項呼叫

回到 `demo` 的上層目錄。`check` 會提示缺少說明和更新記錄，這兩個檔案可省略。

```bash
fp check demo
fp dev demo
```

將下列呼叫貼到除錯提示字元。`test` 會顯示版本和伺服器內容語言。`music.resolveMv` 回傳 720p 的網址。最後的 `account.refresh` 刻意回傳 `auth_required`，示範登入失效。輸入 `quit` 結束。

```text
test
migrate {"from":1,"to":2}
danmaku.match {"title":"Rain","episode":1}
danmaku.search {"keyword":"Rain"}
danmaku.episodes {"workId":"w"}
danmaku.fetch {"episodeId":"e1"}
metadata.search {"media":"movie","title":"Rain","secondary":false}
metadata.get {"media":"movie","id":"f","secondary":false}
metadata.probe
metadata.lookup {"kind":"tmdb","id":"1"}
metadata.status
backup.target.put {"name":"fyms-1.age","size":16}
backup.target.putDone {"name":"fyms-1.age","uploadId":"fyms-1.age","status":201,"headers":{}}
backup.target.list
backup.target.open {"remoteId":"fyms-1.age"}
backup.target.remove {"remoteId":"fyms-1.age"}
ai.models
ai.chat {"messages":[{"role":"user","content":"Rain"}],"temperature":0,"maxTokens":32}
source.check {"site":{"endpoint":"https://files.example.com"}}
source.categories {"site":{"endpoint":"https://files.example.com"}}
source.list {"site":{"endpoint":"https://files.example.com"},"page":1}
source.detail {"site":{"endpoint":"https://files.example.com"},"id":"f"}
source.resolve {"site":{"endpoint":"https://files.example.com"},"id":"f","episode":"movie","lines":[{"key":"a","name":"A","ref":"f"}]}
music.search {"query":"Rain","type":"mv","limit":5}
music.searchAll {"query":"Rain","limit":5}
music.suggest {"query":"R"}
music.hot
music.get {"ref":{"type":"mv","id":"v"}}
music.getTracks {"items":[{"id":"t"}]}
music.children {"ref":{"type":"artist","id":"a"},"relation":"mvs","limit":5}
music.browse {"node":"tracks","limit":5}
music.image {"url":"https://files.example.com/t.jpg"}
music.resolve {"ref":{"type":"track","id":"t"},"tier":"standard"}
music.resolveMv {"ref":{"type":"mv","id":"v"},"height":1080}
music.lyrics {"ref":{"type":"track","id":"t"}}
music.match {"items":[{"title":"Rain","artists":["Sky"]}]}
music.parseLink {"url":"https://files.example.com/t"}
music.favorite {"items":[{"ref":{"type":"track","id":"t"}}],"on":true}
music.isFavorite {"items":[{"ref":{"type":"track","id":"t"}}]}
music.playlistCreate {"title":"Rain"}
music.playlistAdd {"ref":{"type":"playlist","id":"p"},"items":[{"ref":{"type":"track","id":"t"}}]}
music.playlistRemove {"ref":{"type":"playlist","id":"p"},"items":[{"ref":{"type":"track","id":"t"}}]}
music.playlistDelete {"ref":{"type":"playlist","id":"p"}}
account.methods
account.start {"method":"demo"}
account.poll {"state":"first","input":{"resend":"1"}}
account.poll {"state":"first","input":{}}
account.status
account.logout
account.refresh
```
