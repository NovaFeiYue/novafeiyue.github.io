---
title: API 參考
description: 外掛資訊清單、設定項目、各擴充點的方法和回傳值、可用的函式，以及執行階段限制。
editUrl: https://github.com/NovaFeiYue/fyms-plugins/blob/main/docs/api.md
---

本頁說明外掛 API 各欄位的含義和限制。完整的欄位定義在型別檔 [index.d.ts](https://github.com/NovaFeiYue/fyms-plugins/tree/main/sdk/index.d.ts) 中，編輯器會讀取它並提供程式碼補齊。

目前的宿主 API 為 1.8。在資訊清單的 `engines.host` 指定外掛能執行的最低版本，例如 `"host": ">=1.8"`。擴充點的 `api` 仍填 `1`。若外掛在舊版會略過新功能，可宣告較低的宿主版本。擴充點仍在試驗中，欄位可能調整。

## API 版本

| 版本 | 新增內容 |
| --- | --- |
| 1.0 | 彈幕、中繼資料來源、備份儲存空間、頂層方法與基本宿主函式 |
| 1.1 | 線上來源、`crypto.hmac`、`notAsked` 和速率限制的 `minGapMs` |
| 1.2 | 音樂來源、帳號和全域變數 `credential`，二進位請求與回應、手動重新導向、位元組處理、壓縮與加解密函式 |
| 1.3 | AI、音樂來源的 `image`、`perInstance`、`fillOnly` 和歌手別名 |
| 1.4 | 音樂影片（MV）的搜尋、詳細資料、歌手清單與播放網址，新增 `mv` 和 `resolveMv` |
| 1.5 | 登入時使用 WebSocket，新增 `ws` 權限和函式。QR Code 過期時回傳 `expired` |
| 1.6 | 帶帳號的一般呼叫成功後，可在結果最外層回傳新的 `credential` |
| 1.7 | `ctx.host`、登入表單的 `submit` 和 `action`，支援沒有輸入欄位的表單 |
| 1.8 | 多語資訊清單與說明檔、`i18n.<語言>.messages`、`fyms.t` 和 `ctx.language` |

[離線範例](../quickstart/#離線範例)包含七個擴充點的完整資訊清單、實作與每個方法的呼叫參數。下表的權限適用於各擴充點的所有方法。

| 方法 | 權限與限制 |
| --- | --- |
| `test`, `migrate`, `fyms.t`, `store`, `html` | 本機操作無須額外權限。`store` 使用目前設定的配額 |
| `danmaku`, `metadata`, `ai`, `backup.target` | 在 `provides` 宣告擴充點。請求和檔案傳輸網址須獲准存取。`metadata.status` 只能讀取儲存空間，不能連網 |
| `source` | 本次呼叫允許存取 `site.endpoint`，儲存空間依站台隔離 |
| `music` | `auth` 依方法設定，MV 用 `mv.auth`，寫入須宣告 `write` 並登入。音訊、影片和封面網域也要授權 |
| `account` | 由管理員登入。只有 `start` 和 `poll` 能使用獲准的 WebSocket |

所有方法中的 `http.fetch` 都遵守[網站與區域網路權限](../permissions/)。本機運算、編解碼和記錄函式無須額外權限。

## 安裝檔

`.fyp` 檔案是 zip 格式的壓縮檔，使用 `fp pack` 產生。`fp` 是[撰寫第一個外掛](../quickstart/#準備開發環境)中定義的指令別名。

| 檔案 | 說明 |
| --- | --- |
| `plugin.json` | 必需。外掛資訊清單 |
| `main.js` | 必需。外掛程式碼，UTF-8 編碼的一般指令碼，不能使用 `import` 和 `export` |
| `README.md` | 使用說明，顯示在外掛詳細資料頁的「使用說明」中。支援 Markdown 的標題、清單、表格、連結、程式碼和粗體。HTML 標籤依文字顯示，圖片不顯示，連結需要使用完整的 `http` 或 `https` 網址 |
| `CHANGELOG.md` | 更新紀錄。每個版本一節，標題為版本號，新版本在前 |
| `icon.png` | 外掛圖示，參見「圖示」一節 |

安裝檔最大 5 MiB，解壓縮後最多 20 MiB，最多 64 個檔案。

## 圖示

`icon.png` 是可選的，沒有時顯示預設圖示。圖示顯示在外掛清單、詳細資料頁和「探索」中，最小尺寸為 24 像素。

- 使用正方形 PNG，建議尺寸為 192×192，檔案大小幾 KB。上限為 256 KB，邊長不超過 1024。
- 圖示內建圓角底色，四角透明，圓角半徑約為邊長的 22%。底色鋪滿畫面，圖形約佔六成。
- 圖形應當簡潔，線條稍粗，縮小到 24 像素時仍可辨認，並且在深色和淺色背景上都清晰。不要包含文字。
- 除非已獲得授權，不要使用他人的商標。

範本中包含預設圖示，發布前請替換。官方外掛圖示的 SVG 原始檔和產生指令碼在[外掛存放庫的 icons 目錄](https://github.com/NovaFeiYue/fyms-plugins/tree/main/icons)中，可以在此基礎上修改。

## 資訊清單

```json
{
  "schema": 1,
  "id": "zhangsan.danmaku",
  "name": "我的彈幕",
  "version": "1.0.0",
  "description": "一句話說明",
  "author": "張三",
  "homepage": "https://example.com",
  "runtime": "js",
  "engines": { "host": ">=1.0" },
  "instances": "multiple",
  "provides": [{ "type": "danmaku", "api": 1, "options": {} }],
  "permissions": { "http": [{ "hosts": ["api.example.com"], "reason": "取彈幕" }], "store": { "maxMb": 20 } },
  "limits": { "memoryMb": 128, "buckets": { "default": { "everyMs": 500, "burst": 4 } } },
  "settings": [],
  "dataVersion": 1
}
```

`schema`、`id`、`name`、`version`、`runtime`、`engines` 和 `provides` 是必需欄位，其他欄位可選。無法識別的欄位會被忽略，`fp check` 會給出提醒。

| 欄位 | 說明 |
| --- | --- |
| `schema` | 固定為 1 |
| `runtime` | 固定為 `js` |
| `name`、`description`、`author`、`homepage` | 顯示給使用者的資訊。名稱最多 40 個字，說明最多 200 個字 |
| `id` | 使用小寫字母、數字和連字號，用點分為 2 到 4 段，最多 64 個字元。發布後不能修改 |
| `version` | 格式為「數字.數字.數字」，例如 `1.10.0` |
| `engines.host` | 所需的 API 版本，格式為 `>=1.0`。FYMS 版本過低時無法安裝，並提示使用者更新 |
| `instances` | 設為 `multiple` 時，使用者可以建立多份設定，例如兩個帳號。預設為 `single` |
| `provides` | 使用的擴充點，每個擴充點只能宣告一次，參見「擴充點」一節 |
| `permissions` | 參見[權限說明](../permissions/) |
| `limits.memoryMb` | 記憶體上限，64 到 128，預設 128 |
| `limits.buckets` | 限速桶。`everyMs` 為平均請求間隔，`burst` 為允許連續請求的次數，`minGapMs` 為兩次請求的最小間隔（可選，需要 API 1.1）。沒有指定限速桶的請求使用名為 `default` 的桶 |
| `dataVersion` | `store` 中資料的版本。資料格式變化時加 1，並實作 `migrate` 方法 |
| `replacedBy` | 可選。外掛已合併到另一個外掛時，填寫新外掛的 `id`。「探索」中不再顯示舊外掛，已安裝的可以繼續使用，並提示使用者更換。舊版 FYMS 會忽略這個欄位 |
| `i18n` | 1.8 起依語言提供介面文字與訊息，見[多種語言](#多種語言) |

## 設定項目

`settings` 中的每一項顯示為一個輸入框，在程式碼中透過 `config.<key>` 讀取。

| 欄位 | 說明 |
| --- | --- |
| `key` | 以小寫字母開頭，只能使用小寫字母、數字和底線，最多 40 個字元。發布後含義不能改變，需要改變時使用新的名稱 |
| `label`、`help`、`placeholder` | 名稱、說明和輸入框中的範例 |
| `type` | 設定項目的類型，見下表 |
| `required` | 是否必填。必填項沒有填寫時，外掛顯示為「待設定」，不會被呼叫 |
| `default` | 預設值。`secret` 類型不能設定預設值 |
| `advanced` | 是否歸入「進階設定」 |
| `options` | `select` 類型的選項：`[{ "value": "a", "label": "選項甲" }]` |
| `min`、`max`、`maxLength` | 數字的範圍和文字的最大長度。沒有設定 `maxLength` 時，文字最多 4000 字 |
| `showWhen` | 僅在另一項等於指定值時顯示：`{ "key": "source", "equals": "server" }` |

| 類型 | 回傳的值 |
| --- | --- |
| `text` | 文字 |
| `secret` | 文字。加密儲存，頁面上不顯示原文 |
| `url` | `http` 或 `https` 網址，自動允許存取該網址 |
| `lines` | 文字陣列，每行一個 |
| `select` | 選取項的 `value` |
| `bool` | 布林值，沒有填寫時為假 |
| `number` | 數字 |
| `duration` | 秒數 |
| `size` | 位元組數 |
| `json` | 任意 JSON |

沒有填寫並且沒有預設值的設定項目，不會出現在 `config` 中。

## 多種語言

API 1.8 的 `fyms.t(code, text, values?)` 回傳字串。`code` 是固定的訊息代碼，`text` 是缺少翻譯時顯示的原文。`values` 將預留位置對應至字串、數字或字串陣列。函式無須權限。

```js
const message = fyms.t('ready', 'API {version}, content language {lang}',
  { version: ctx.host, lang: ctx.language || 'zh-CN' })
```

在 `plugin.json` 的 `i18n` 下填入譯文，語言為 `zh-CN`、`zh-TW` 或 `en`。以下片段搭配離線範例的 `test` 使用。

```json
{
  "i18n": {
    "zh-CN": { "messages": { "ready": "接口 {version}，内容语言 {lang}" } },
    "zh-TW": { "messages": { "ready": "API {version}，內容語言 {lang}" } }
  }
}
```

| 各語言的欄位 | 對應的文字 |
| --- | --- |
| `name`, `description` | 名稱和說明，譯文最多分別為 60 和 300 個字元 |
| `settings.<key>`, `fields.<key>` | 設定項目與線上站台欄位的 `label`、`help`、`placeholder` 和 `options.<value>` |
| `permissions.http`, `permissions.anyHost` | 依原順序列出各組的理由，任意網站的理由另寫 |
| `provides.<type>`, `browse.<node>` | 擴充點和音樂瀏覽入口的 `label` |
| `messages.<code>` | 最多 500 個字元的純文字。缺少代碼或參數時顯示原文 |

- 代碼以小寫字母開頭，只用小寫字母、數字、底線和點。使用常值，方便 `fp check` 檢查。原文用 `{count}`，譯文還支援 `{count:number}` 和 `{count|song|songs}`。
- 介面依使用者語言顯示提示、按鈕和錯誤。`ctx.language` 是伺服器選擇的內容語言，用來向上游請求片名等資料。保留使用者和上游提供的名稱。
- `fp dev` 顯示的 `message_i18n` 由 FYMS 產生。可將回傳字串交給 `new Error` 或 `store`，不要比較、截斷或當作鍵。使用完整的句子，將其他訊息當成參數傳入。登入 `state`、記錄與網路請求只保留原文。
- 舊版會忽略 `i18n`。要相容舊版，先判斷 `typeof fyms === 'undefined'`，沒有時自行替換原文的預留位置。`i18n` 同一層的鍵不要只靠大小寫區分。
- `README.en.md`、`README.zh-TW.md`、`CHANGELOG.en.md` 和 `CHANGELOG.zh-TW.md` 與原文一起封裝。更新記錄用版本號作標題，`fp check` 會提示缺少的譯文。

## 方法的參數和回傳值

```js
definePlugin({
  danmaku: { search(q, ctx) { return { ok: true, data: { items: [] } } } },
  test(q, ctx) { return { ok: true, data: { message: ctx.host || 'OK' } } },
})
```

第一個參數是本次呼叫的內容，第二個參數 `ctx` 包含以下欄位：

| 欄位 | 說明 |
| --- | --- |
| `purpose` | 呼叫的目的。`interactive` 表示使用者正在等待，`background` 表示背景任務，`probe` 表示測試連線，`inspect` 表示只讀取外掛自己記錄的狀態，此時不能存取網路 |
| `deadlineMs` | 回傳的截止時間，Unix 毫秒。逾時後呼叫會被中止 |
| `attempt` | 第幾次嘗試 |
| `instanceId`、`callId` | 設定和本次呼叫的識別碼 |
| `host` | 1.7 起提供的宿主 API 版本字串，例如 `1.8` |
| `language` | 1.8 起提供的伺服器內容語言 |
| `account` | 帶帳號呼叫時為 `{ id, scope }`，自 1.2 起提供 |

方法回傳以下兩種結果之一，也可以使用 `async` 函式：

```js
return { ok: true, data: { items: [] } }
return { ok: false, error: { code: 'not_found', message: '給使用者看的說明' } }
```

拋出帶有 `code` 的錯誤，與回傳失敗結果的效果相同：

```js
throw Object.assign(new Error('存取權杖不對'), { code: 'auth_required' })
```

成功時可以附加以下欄位：

| 欄位 | 說明 |
| --- | --- |
| `cache` | `{ store, maxAgeSec }`，內容可以快取的位置和時間。`store` 為 `none`、`memory` 或 `disk`。彈幕的 `fetch` 和音樂來源會使用這個欄位。彈幕只有設為 `disk` 時才會儲存，最長 30 天；沒有設定時儲存 7 天，新片儲存 6 小時 |
| `degraded` | 為真時，表示結果來自備用方式，稍後可以重試 |
| `warnings` | 提醒資訊的陣列 |
| `credential` | 1.6 起回傳完整的新憑證，見帳號一節 |

## 錯誤代碼

| 代碼 | 使用場景 |
| --- | --- |
| `not_found` | 對方明確表示內容不存在。**這個結果會快取一段時間，請求失敗時不能使用** |
| `rate_limited` | 請求過於頻繁。透過 `retryAfterMs` 指定等待時間，這份設定會暫停到該時間，沒有指定時暫停 1 分鐘。如果是外掛自己的限速額度用完、請求沒有發出，新增 `notAsked: true`，設定不會暫停（需要 API 1.1） |
| `auth_required` | 沒有金鑰，或金鑰不正確 |
| `auth_expired` | 登入已過期 |
| `forbidden` | 對方拒絕存取，或沒有權限 |
| `region_blocked` | 目前地區無法使用 |
| `unavailable` | 暫時不可用，包括網站無法存取、回傳 5xx、內容無法解析 |
| `invalid_config` | 設定不正確 |
| `unsupported` | 不支援這種請求 |
| `internal` | 外掛自身的錯誤。沒有 `code` 的錯誤依此處理 |

`message` 會直接顯示給使用者，請說明問題的原因和處理方法，不要使用英文術語，也不要包含金鑰。

一份設定連續 5 次回傳 `unavailable` 或 `internal` 後會暫停，從 1 分鐘開始，最長 30 分鐘。使用者修改設定或測試連線成功後恢復。

## 頂層方法

- `test(q, ctx)`：使用者點選「測試連線」時呼叫，需要在 20 秒內回傳。成功時 `data` 為 `{ message: '連線正常' }`。這個方法應當傳送一次真實的請求，能夠偵測出金鑰錯誤。如果這份設定登入過帳號，會同時提供 `credential`，應當能夠偵測出登入失效。
- `migrate(q, ctx)`：`dataVersion` 增加後，升級時使用新版本的程式碼為每份設定呼叫一次，`q` 為 `{ from, to }`。在方法中使用 `store` 讀取舊資料並寫入新資料。失敗時不會升級，舊資料保持不變。 成功時回傳 `{ ok: true, data: null }`。

## 擴充點

### 彈幕 `danmaku` 第 1 版

`options` 設為 `{}`。播放時，比對和取得彈幕的總時間不超過 40 秒。如果 5 秒內沒有完成，播放器會先開始播放，取得完成後再顯示彈幕，因此應當盡快回傳。使用者手動搜尋時，每次呼叫不超過 10 秒。

| 方法 | 參數 | 回傳的 `data` |
| --- | --- | --- |
| `match` | `{ title, originalTitle?, year?, season?, episode?, durationMs?, fileName?, externalIds? }` | `{ items: 分集[] }` |
| `search` | `{ keyword, cursor? }` | `{ items: 作品[], next? }` |
| `episodes` | `{ workId, cursor? }` | `{ items: 分集[], next? }` |
| `fetch` | `{ episodeId }` | `{ comments: 彈幕[] }` |

- 作品：`{ id, title, type?, year?, episodeCount? }`。
- 分集：`{ id, workId, workTitle, title, season?, number? }`。`number` 為正片的集號，番外和特別篇省略這個欄位。
- 彈幕：`{ timeMs, mode?, color, text }`。`mode` 為 `scroll`、`top` 或 `bottom`，預設滾動。`color` 為整數，白色是 16777215。
- `match` 只回傳能夠確定的分集，無法確定時回傳空清單，由使用者手動選擇。電影沒有 `season` 和 `episode`。`externalIds` 的格式為 `{ tmdb: '843' }`。
- `id` 會被儲存並在以後使用，必須是不會變化的識別碼。
- 有下一頁時回傳 `next`，它會原樣作為下一次呼叫的 `cursor`。

### 抓取來源 `metadata` 第 1 版

```json
{
  "type": "metadata", "api": 1,
  "options": { "stableKey": "my_source", "label": "我的源", "kinds": ["movie", "series", "anime"], "media": ["movie", "series"] }
}
```

| 選項 | 說明 |
| --- | --- |
| `stableKey` | 資料來源的識別碼，以小寫字母開頭，2 到 32 個字元。它會寫入影片的中繼資料，發布後不能修改 |
| `label` | 必需。資料來源的名稱，最多 20 個字 |
| `media` | 必需。支援的條目類型：`movie` 為電影，`series` 為影集。呼叫時的 `media` 只會是這裡宣告的值 |
| `kinds` | 預設用於哪些影片：`movie` 為所有電影，包括動畫電影；`anime` 為動畫影集，根據媒體庫、資料夾和檔名中是否包含「动画」「动漫」「番剧」等字樣判斷；`series` 為其他影集。只提供圖片的資料來源可以省略，其他情況必需 |
| `searchIgnoresYear` | 搜尋結果與年份無關的條目類型，例如 `["series"]`。宣告後，FYMS 不會僅因年份不同而再次搜尋。`year` 仍然會傳入 |
| `tmdbBridge` | 識別成功後，使用哪個片名到 TMDB 再次比對，比對成功時以 TMDB 的結果為主：`none`、`title`、`originalTitle`，預設為 `none`。如果 `externalIds` 已經包含 `tmdb`，不需要設定，FYMS 會直接使用該編號到 TMDB 補充中繼資料 |
| `aliasCheck` | 搜尋後無法確定結果時，取得候選的別名再次核對。格式為 `{ "maxYearDiff": 1, "withoutYear": true, "limit": 1 }`，依次為年份的最大差值（0 到 3）、資料夾名中沒有年份時是否核對、最多核對的數量（1 到 5）。每個候選會多呼叫一次 `get`，使用回傳的 `aliases`。省略時不核對 |
| `lookupKinds` | 可以根據哪些網站的編號查詢到自己的編號，例如 `["tmdb", "imdb"]`，最多 10 種。宣告後必須實作 `lookup` 方法 |
| `imagesOnly` | 只提供圖片，不參與識別。設為 `true` 時不要宣告 `kinds`，`get` 可以不回傳 `title` |
| `status` | 設為 `true` 表示實作了 `status` 方法 |

使用者正在等待時，每次呼叫不超過 20 秒；背景抓取時不超過 40 秒。時間包括限速排隊。

| 方法 | 參數 | 回傳的 `data` |
| --- | --- | --- |
| `search` | `{ media, title?, originalTitle?, year?, secondary }` | `{ items: 候選[] }` |
| `get` | `{ media, id, secondary }` | 影片中繼資料 |
| `probe`（可選） | `{}` | `{ hit }` |
| `lookup`（可選） | `{ kind, id }` | `{ id }` |
| `status`（可選） | `{}` | `{ methods: [{ name, coolUntil?, lastError? }] }` |

- 候選必須包含 `providerId` 和 `title`，缺少 `providerId` 的候選會被丟棄。提供 `originalTitle`、`aliases`、`year` 和 `externalIds` 可以提高識別的準確率。是否為同一部影片由 FYMS 判斷，外掛應當回傳所有可能的結果。
- 影片中繼資料必須包含 `title`。`premiered` 的格式為 `2024-05-01`，`rating` 的範圍為 0 到 10。全部欄位見型別檔。
- `countries` 為出品國家和地區，支援中文名、英文名和兩位代碼，例如 `["中國香港", "US"]`，由 FYMS 統一格式。舊版 FYMS 會忽略這個欄位，不影響安裝。
- 編號和年份的類型必須正確：`providerId` 為文字，`year` 為整數。類型錯誤時整個回傳值無法讀取，依呼叫失敗處理。
- `externalIds` 支援的鍵有 `tmdb`、`imdb`、`tvdb`，以及其他抓取來源的 `stableKey`，值都是文字。`tmdb` 只填寫數字，電影或影集由本次呼叫的 `media` 決定。
- `secondary` 為真時，表示只為其他資料來源補充中繼資料。完成搜尋所必需的請求照常傳送，僅用於補齊欄位的請求可以省略。
- 外掛不需要快取搜尋結果。FYMS 會快取 7 天，沒有結果時快取 1 天。
- `probe` 查詢一部確定存在的影片，回傳是否查詢到。連續多次沒有結果時，FYMS 用它判斷是確實沒有結果，還是被網站限制存取。
- `lookup` 把 `kind` 類型的編號轉換為自己的編號，無法轉換時 `id` 回傳空值。回傳的編號會原樣傳給 `get`。
- `status` 用於包含多種請求方式、並且會分別暫停的資料來源。方法中只能讀取 `store`，寫入和刪除會拋出 `forbidden`，也不能存取網路。`coolUntil` 為暫停結束的時間，Unix 毫秒，不要填寫剩餘時間，因為結果會快取 30 秒。

### 備份儲存 `backup.target` 第 1 版

`options` 設為 `{}`。方法定義在帶引號的 `'backup.target'` 下。檔案內容在傳輸前已經加密，由 FYMS 直接收發，不經過外掛。

| 方法 | 參數 | 回傳的 `data` |
| --- | --- | --- |
| `put` | `{ name, size }` | `{ request, uploadId }` |
| `putDone` | `{ uploadId, name, status, headers }` | `{ remoteId }` |
| `list` | `{ cursor? }` | `{ items: [{ remoteId, name, size, modifiedAt }], next? }` |
| `open` | `{ remoteId }` | `{ request }` |
| `remove` | `{ remoteId }` | `null` |

- `request` 的格式為 `{ method?, url, headers? }`。省略 `method` 時，上傳使用 PUT，下載使用 GET。網址必須在允許存取的網站範圍內，上傳時不跟隨重新導向。
- `putDone` 中的 `status` 為對方回傳的狀態碼，0 表示上傳沒有完成。此時應當清理未完成的檔案，然後回傳錯誤。
- 不能留下看似完整的部分檔案。上傳時使用臨時檔名，在 `putDone` 中核對大小，再改為正式的檔名。
- `list` 只回傳名稱以 `fyms-` 開頭、以 `.age` 結尾的檔案。`modifiedAt` 為 Unix 毫秒，未知時填寫 0。

使用 `fp dev` 除錯 `put` 和 `open` 時，只顯示外掛回傳的網址，不會傳輸檔案。

### 大型語言模型 `ai` 第 1 版

`options` 設為 `{}`，資訊清單的 `engines.host` 設為 `>=1.3`。外掛負責把請求傳送給模型，並回傳結果和用量。提示詞、每日上限和結果檢查由 FYMS 處理。

| 方法 | 參數 | 回傳的 `data` |
| --- | --- | --- |
| `chat` | `{ messages: [{ role, content }], schema?, maxTokens, temperature }` | `{ text, model, usage: { input, output, cost? }, finish }` |
| `models` | `{}` | `{ items: [{ id }] }`，供使用者填寫設定時參考 |

- `finish` 為 `stop`（正常結束）、`length`（超出長度被截斷）或 `refused`（模型或服務商拒絕回答）。**拒絕回答時必須回傳 `refused`，不能拋出錯誤**，否則會被視為故障，導致這份設定暫停。
- 提供了 `schema` 時，`text` 必須是符合它的 JSON。模型不支援時，在提示詞中說明格式要求。
- `usage` 使用服務商回傳的數值，沒有時填寫 0，由 FYMS 估算。`cost` 為本次呼叫的費用，只有使用者填寫了單價時才能計算，幣別由使用者決定。
- 使用者正在等待時，時限為 20 秒，背景任務為 120 秒。`http.fetch` 預設 30 秒逾時，需要根據 `ctx.deadlineMs` 設定 `timeoutMs`。
- 金鑰錯誤時回傳 `auth_required`，餘額不足時回傳 `forbidden`，模型名稱錯誤時回傳 `invalid_config`。這些錯誤會顯示在儀表板上，背景任務會暫停，等待使用者處理。

### 線上來源 `source` 第 1 版

```json
{
  "type": "source", "api": 1,
  "options": {
    "engine": "my-engine", "label": "我的 API", "capabilities": ["live_resolve"],
    "fields": [{ "key": "endpoints", "label": "網站網址（每行一個）", "type": "lines" }]
  }
}
```

外掛提供的是一種引擎，而具體的網站由使用者在「線上媒體」中新增，類型選擇這個引擎。

| 選項 | 說明 |
| --- | --- |
| `engine` | 引擎的識別碼，儲存在網站中，發布後不能修改。使用小寫字母、數字和連字號，最多 32 個字元。安裝了兩個識別碼相同的外掛時，只有先安裝的外掛有效 |
| `label` | 名稱，最多 20 個字 |
| `fields` | 網站表單中的欄位，格式與「設定項目」相近，類型只支援 `text`、`lines`、`bool`、`select`、`json`。`endpoints` 是必需的。`endpoints`、`referer`、`user_agent`、`publish_pages`、`auto_discover_mirrors` 是網站的內建欄位，其他欄位屬於外掛，儲存在 `site.config` 中 |
| `capabilities` | 網站支援的能力，見下表。省略時表示都不支援 |

| 能力 | 含義 |
| --- | --- |
| `live_resolve` | 播放時呼叫 `resolve` 取得網址，結果只快取很短的時間。沒有宣告時，`ref` 就是播放網址，不會呼叫 `resolve` |
| `category_search` | 支援在分類中搜尋。沒有宣告時，不會同時傳入 `keyword` 和 `category` |
| `time_filter` | `list` 支援 `updatedWithinHours`，只回傳最近更新的影片 |
| `list_lacks_detail` | 清單中沒有簡介，需要在背景逐部讀取詳細資料 |
| `detail_decides_kind` | 清單無法區分電影和影集，以詳細資料為準 |
| `stable_line_keys` | 線路的 `key` 固定不變，可以用它統計各條線路的可用性 |
| `client_direct` | 播放網址不需要特殊的請求標頭，播放器可以直接存取 |
| `publish_pages` | 支援填寫發布頁，自動發現新網址。網址是否可用由 `check` 判斷 |
| `incremental_page_cap` | 增量同步時只讀取前幾頁 |
| `web_line_detection` | 部分線路回傳網頁，而非影片，需要先識別 |
| `patient_catalog` | 網站普遍較慢，開啟影片時延長等待時間 |
| `skip_people_default` | 預設不匯入演員，使用者可以在網站設定中開啟 |
| `retry_playback` | 無法取得播放網址時，重新讀取一次再重試 |

| 方法 | 參數 | 回傳的 `data` |
| --- | --- | --- |
| `check` | `{ site }` | `{ ok }`，表示該網址是否為可用的網站，在檢查新發現的鏡像站時使用 |
| `categories`（可選） | `{ site }` | `{ items: [{ id, name, aggregate?, kind? }] }`。網站設定中已經填寫分類時不會呼叫 |
| `list` | `{ site, category?, keyword?, page, updatedWithinHours? }` | `{ items, page?, pageCount?, total?, end? }`，`end` 為真表示最後一頁 |
| `detail` | `{ site, id }` | `{ state, item, playables }`，`state` 的含義見下文 |
| `resolve` | `{ site, id, episode, lines }` | `{ variants: [{ key, name, url, codec?, headers? }] }`，空陣列表示沒有可用線路 |

- `site` 的格式為 `{ id, endpoint, referer, userAgent, categories, config }`。`endpoint` 末尾沒有斜線；`config` 為表單中屬於外掛的欄位。
- 影片條目的必填欄位為 `externalId`、`name`、`kind`（`movie` 或 `series`）。可選欄位有 `year`、`categoryId`、`categoryName`、`poster: { url }`、`summary`、`region`、`remarks`、`upstreamUpdatedAt`、`episodeCount`、`seasonCount`、`actors`、`directors`、`tags`、`code`、`studio`、`releaseDate`、`rating`、`runtimeSeconds`。
- `playables` 的格式為 `[{ key, name, lines: [{ key, name, codec?, ref? }] }]`。電影的 `key` 為 `movie`，影集為 `e1` 或 `s2e3`。`ref` 的內容由外掛定義，取得播放網址時原樣傳回；沒有宣告 `live_resolve` 時，它就是播放網址。
- 每次呼叫只處理 `site.endpoint` 這一個網址，由 FYMS 負責切換鏡像站。該網址自動允許存取，不需要在資訊清單中宣告，並且可以重新導向到其他網際網路網域名稱。
- `store` 依網站隔離。一個網站出現問題時，只暫停該網站。
- `list` 回傳的 `items` 為空，表示該分類沒有更多內容。請求失敗時必須拋出錯誤，不能回傳空陣列。頁碼要與請求一致。請求最後一頁的下一頁時，如果仍回傳最後一頁的頁碼，要同時回傳空陣列，並用 `end: true` 或 `pageCount` 標明已到最後一頁。
- 網站回傳錯誤的頁碼、其他影片的詳細資料或空片名時，FYMS 會嘗試其他鏡像。分類、單集或播放線路清單不為空但內容全部無效時，會視為請求失敗。無效的評分、長度和日期留空，同頁其他影片仍會同步。

**必須區分「網站中沒有該影片」和「網站發生故障」**，否則影片會被錯誤地標記為已下架：

| 情況 | 回傳 | FYMS 的處理 |
| --- | --- | --- |
| 網站明確表示影片不存在 | `state: 'missing'` | 間隔一天以上、累計至少 3 次後標記為已下架 |
| 頁面回傳 404 或 410 | 錯誤 `not_found` | 詳細資料的處理同上；清單從第 2 頁開始視為沒有更多內容 |
| 網站沒有回傳內容，或有中繼資料但沒有分集 | `state: 'empty'`，有中繼資料時一併回傳 `item` | 保留已有的中繼資料 |
| 無法連線、回傳 5xx、內容無法解析、要求驗證 | 錯誤 `unavailable` | 切換到下一個鏡像站，不暫停網站 |

使用 `fp dev` 除錯時，參數中必須包含網站網址，例如 `source.list {"site":{"endpoint":"https://example.com"},"page":1}`，其他欄位會自動填寫。

### 音樂來源 `music` 第 1 版

需要 API 1.2。

```json
{
  "type": "music", "api": 1,
  "options": {
    "stableKey": "my_music", "label": "我的音樂",
    "types": ["track", "album", "artist", "playlist", "chart", "radio"],
    "search": ["track", "album", "artist", "playlist", "lyric"],
    "browse": [
      { "node": "charts", "label": "排行榜" },
      { "node": "my.liked", "label": "我喜歡", "auth": "required" }
    ],
    "auth": { "resolve": "optional" },
    "write": ["favorite.track"],
    "lyrics": { "timing": ["line", "word"], "roles": ["original", "translation", "romanization"] },
    "links": ["music.example.com"],
    "maxCache": { "audioDays": 30, "imageDays": 90, "lyricsDays": 90, "catalogHours": 24 }
  }
}
```

FYMS 依需求請求曲庫的內容，不會取得整個曲庫，也不會自動翻到最後一頁。

| 選項 | 說明 |
| --- | --- |
| `stableKey` | 音樂來源的識別碼，格式與抓取來源相同，發布後不能修改。歌曲在 FYMS 中的編號由「`stableKey` + 類型 + `ref.id`」計算，因此重新安裝外掛、更換帳號或增加設定後，收藏和播放清單仍然有效 |
| `label` | 名稱，最多 20 個字 |
| `perInstance` | 設為 `true` 時，每份設定是一個單獨的音樂來源，名稱使用設定的名稱，適用於每份設定對應一台伺服器的外掛。省略時，多份設定是同一個音樂來源的多個帳號，內容相同，一份不可用時使用下一份。發布後不能修改。需要 API 1.3 |
| `fillOnly` | 設為 `true` 時，只用於為其他來源的歌曲補充歌詞和封面，適用於歌詞網站等不提供播放的來源。它不會出現在搜尋、瀏覽和來源清單中，也不參與播放，參見下文「僅補充歌詞和封面」。需要 API 1.3 |
| `types` | 回傳的內容類型。只提供播放清單連結匯入時設為空陣列，並實作 `parseLink` |
| `search` | 支援搜尋的類型。`lyric` 表示依歌詞搜尋，回傳的也是歌曲 |
| `browse` | 瀏覽入口，見下表 |
| `auth` | 各方法是否需要帳號：`none`（預設）、`optional`、`required`。寫操作始終需要帳號，不需要宣告 |
| `write` | 支援的寫操作：`favorite.track`、`favorite.album`、`favorite.artist`、`favorite.playlist`、`playlist.create`、`playlist.delete`、`playlist.add`、`playlist.remove` |
| `lyrics` | 支援的歌詞類型，不提供歌詞時省略 |
| `mv` | 1.4 起支援 MV，必須實作 `resolveMv` |
| `links` | 支援解析的網站連結，格式與網站權限相同 |
| `maxCache` | `audioDays` 省略或為 0 時音訊不寫入磁碟，指定後管理員可選擇永久保留。其他上限只能縮短 |

`auth` 為 `none` 的方法，FYMS 呼叫時不提供帳號，結果可以由所有使用者共用。不登入也可以使用的方法，應當盡量設為 `none`。

**帳號的私人播放清單不能提供給其他使用者。** `get`、`children`、`parseLink` 設為 `optional` 時，如果開啟播放清單的使用者無權查看帳號的個人內容，FYMS 呼叫時不提供帳號，`credential` 為 `null`。此時上游回傳私人、不存在或要求登入，都可以拋出 `forbidden`、`not_found` 或 `auth_required`，FYMS 不會把播放清單標記為已下架。設為 `required` 時始終提供帳號，外掛必須自行保證不回傳私人播放清單，因此能夠使用 `optional` 時不要使用 `required`。

封面和音訊由 FYMS 根據資訊清單中的網站權限下載，它們的網域名稱也需要在 `permissions.http` 中宣告。

封面網址會儲存到資料庫，不能包含登入資訊。如果下載圖片需要登入，在 `cover.url` 中填寫不包含登入資訊並且固定不變的網址，再實作 `image` 方法。FYMS 在下載之前呼叫它，換取實際的下載網址，該網址只使用一次，不會儲存。需要 API 1.3。

| `node` | 內容 |
| --- | --- |
| `home`、`charts` | 推薦和全部榜單，回傳 `sections` |
| `playlists`、`artists`、`albums`、`tracks` | 播放清單推薦、歌手、新專輯、新歌，分類透過 `filters` 提供 |
| `radios` | 電台 |
| `my.liked`、`my.playlists`、`my.albums`、`my.artists`、`my.daily`、`my.recent`、`my.radio` | 個人內容必須設為 `auth: "required"`。預設對所有人隱藏，管理員可選僅自己或所有人可見 |

| 方法 | 何時需要實作 | 時限 |
| --- | --- | --- |
| `search`、`get`、`children`、`resolve` | `types` 不為空，並且沒有設定 `fillOnly` | 8、10、10、8 秒 |
| `browse`、`lyrics`、`parseLink` | 宣告了對應的選項 | 10、10、8 秒 |
| `resolveMv` | 宣告 `mv` | 8 秒 |
| `searchAll`、`suggest`、`hot`、`getTracks`、`match`、`image` | 可選 | 5、5、5、15、8、5 秒 |
| `favorite`、`isFavorite`、`playlistCreate`、`playlistDelete`、`playlistAdd`、`playlistRemove` | 宣告了對應的 `write` | 10 秒 |

**僅補充歌詞和封面**：在資訊清單中設定 `"fillOnly": true` 和 `"types": ["track"]`，並宣告 `lyrics`。此時必須實作 `match` 和 `lyrics` 兩個方法，不需要實作 `get`、`children`、`resolve`。

- FYMS 先呼叫 `match`，根據歌名、歌手和長度尋找歌曲，從結果中選擇同一首，再用它的 `ref` 呼叫 `lyrics`。因此 `match` 的結果必須包含 `artists` 和 `durationMs`，長度相差 3 秒以內才視為同一首。
- 本機歌曲缺少歌詞時，依照管理員設定的順序查詢各個來源。線上歌曲只有在自己的來源沒有歌詞時，才會查詢僅補充歌詞和封面的來源。
- 能夠補充專輯封面和歌手圖片時，在 `search` 中宣告 `album`、`artist`，並實作 `search` 方法。
- 不能宣告 `mv`, `browse`、`links`、`write`、`perInstance`。

`ref` = `{ type, id }`，`target` = `{ ref, hint? }`，`entity` 至少包含 `ref` 和 `title`。下表列出 `q` 和成功時的 `data`，問號表示選填。除了 `image`（1.3）和 `resolveMv`（1.4），以下方法自 1.2 起提供。

| 方法 | 參數 | 回傳值 |
| --- | --- | --- |
| `search` | `{ query, type, limit, cursor? }` | `{ items: entity[], next?, total?, filters?, sorts? }` |
| `searchAll` | `{ query, limit }` | `{ best?, tracks?, albums?, artists?, playlists? }` |
| `suggest` | `{ query }` | `{ items: string[] }` |
| `hot` | `{}` | `{ items: [{ text, note? }] }` |
| `get` | `target` | `entity` |
| `getTracks` | `{ items: [{ id, hint? }] }` | `{ items: entity[], missing?: string[] }` |
| `children` | `{ ref, relation, limit, cursor?, sort?, filters? }` | `{ items: entity[], next?, total?, filters?, sorts? }` |
| `browse` | `{ node, limit, cursor?, filters? }` | `{ items?, sections?, next?, total?, filters? }` |
| `resolve` | `{ ref, hint?, tier, exclude? }` | `{ variants: [{ key, tier, label, url }], available?, denied?, hint? }` |
| `resolveMv` | `{ ref, hint?, height, exclude? }` | `{ variants: [{ key, height, url, label?, codec?, size?, headers?, expiresAt? }], available?, denied? }` |
| `image` | `{ url }` | `{ url, headers? }` |
| `lyrics` | `target` | `{ documents: [{ role, lang?, timing, lrc?, lines?, offsetMs? }], instrumental? }`，查不到歌詞時回傳 `documents: []`，純音樂標記 `instrumental: true` |
| `match` | `{ items: [{ title, artists, album?, durationMs?, isrc?, aliases? }] }` | `{ results: [{ items: entity[] }] }` |
| `parseLink` | `{ url, cursor? }` | `{ ref }`, `{ list }`, `null` |
| `isFavorite` | `{ items: target[] }` | `{ ids: string[] }` |
| `favorite` | `{ items: target[], on }` | `{ done: string[], failed?, retryAfterMs? }` |
| `playlistCreate` | `{ title, description? }` | `{ ref }` |
| `playlistDelete` | `{ ref }` | `null` |
| `playlistAdd`, `playlistRemove` | `{ ref, items: target[] }` | `{ done: string[], failed?, retryAfterMs? }` |

**MV**（1.4）

1. 在 `options` 設定 `"mv": { "search": true, "auth": "optional" }`。`types` 必須包含 `track`，不能啟用 `fillOnly`。不要在 `types`、`search` 或 `auth` 加入 `mv`，舊版會拒絕安裝。`mv.auth` 只控制 `resolveMv`，預設為 `none`。
2. 歌曲的 `mv` 填影片編號。`get` 用 `{ type: 'mv', id }` 取得詳細資料，回傳 `title`、`artists`、`cover`、`durationMs`、`releaseDate`、`playCount`，無法播放時標記 `access: 'unavailable'`。歌手的 `children` 使用 `relation: 'mvs'`。只有啟用 `mv.search` 才會收到 `type: 'mv'` 的搜尋。
3. 播放預設關閉，管理員依來源指定最高解析度。`resolveMv` 在 8 秒內依解析度由高到低回傳不超過 `height` 的選項，略過 `exclude` 中的 `key`。只支援可用 `Range` 讀取的 H.264 MP4。`available` 列出所有解析度，無法播放時回傳空的 `variants` 和 `denied`。

參數和回傳值的全部欄位見型別檔中以 `Music` 開頭的部分。實作時的要求：

- **`ref.id` 只能使用上游固定不變的編號**，最長 128 個位元組。間隔很長時間後，僅憑這個編號也必須能夠查詢詳細資料、歌詞和播放網址。用於減少請求的其他編號放在 `hint` 中，FYMS 會儲存並在以後原樣傳回，但它可能不存在，也可能已經過期。
- **沒有搜尋結果或歌詞時回傳空清單**，不要拋出 `not_found`。`not_found` 只表示上游明確說明該內容已不存在，歌曲會被標記為已下架。
- **歌手有譯名或別名時填寫 `aliases`**，例如歌手為「範例歌手」，別名為 `["Example Artist"]`。FYMS 判斷是否為同一首歌時不區分簡體和繁體，但不會推測譯名。提供別名後，才能與其他來源中使用譯名的歌曲比對。歌曲和專輯的 `artists` 中，每位歌手分別填寫；`parseLink` 回傳的 `list` 在每首歌曲上填寫。需要 API 1.3，舊版會忽略。
- **沒有播放權限不屬於錯誤。** 回傳能夠取得的音質，全部無法取得時回傳空的 `variants` 和 `denied`，`reason` 為 `vip`、`purchase`、`account`、`region`、`removed` 或 `other`。`message` 顯示給管理員（管理後台的「試聽」和「最近的問題」），請說明處理方法。一般使用者只會看到「這首歌暫時無法播放」。
- `resolve` 的 `tier` 為使用者需要的最高音質，回傳不超過該音質的多個選項，從高到低排列。獲得網址不代表可以下載，FYMS 會逐一嘗試，全部失敗時帶上 `exclude` 再次呼叫，外掛不需要預先檢查。
- **寫操作一次最多 50 項，並且必須在時限內回傳。** 來不及傳送的項目，在 `failed` 中回傳 `{ id, message, later: true }`，FYMS 會再次呼叫，只傳入這些項目；如果沒有任何項目寫入成功，則不再呼叫。上游提示請求過於頻繁時，另外回傳 `retryAfterMs`（與 `done` 同級），FYMS 會停止傳送本次剩餘的項目。`later` 只能用於確定沒有傳送的項目，因為 FYMS 不會重試可能已經寫入的操作。舊版 FYMS 會忽略這兩個欄位，把這些項目視為寫入失敗。
- 只提供試聽片段時設定 `preview`。所有來源都沒有完整版時才會使用，頁面會標註為試聽。
- `variants[].key` 必須固定。同一首歌曲的同一個 `key` 必須對應相同的內容，快取根據它識別。`variants[].cache` 設為 `{ "store": "disk", "maxAgeSec": … }` 時，音訊才會儲存到磁碟。
- 逐字歌詞使用 `lines`，每個字的 `startMs` 從歌曲開頭計算。一般歌詞直接使用 `lrc`。
- 某一種請求被限制時，把恢復時間儲存到 `store`，拋出 `rate_limited` 並設定 `notAsked: true`，這樣只影響本次呼叫。沒有設定 `notAsked` 時會暫停整份設定，所有使用者都無法播放。
- 寫入由管理員發起。只允許繼續傳送已標記 `later` 的未傳送項目。

### 帳號 `account` 第 1 版

需要 API 1.2。用於需要登入的外掛，可以與其他擴充點一起宣告：

```json
{ "type": "account", "api": 1, "options": { "label": "我的帳號", "scopes": ["site"], "required": false } }
```

每份設定登入一個帳號，由管理員在外掛頁面操作。需要多個帳號時，建立多份設定。`label` 為頁面上顯示的名稱，`scopes` 目前固定為 `["site"]`，`required` 為真時表示必須登入才能使用。

| 方法 | 參數 | 回傳的 `data` |
| --- | --- | --- |
| `methods` | `{}` | `{ items: [{ id, label, kind, help? }] }`，`kind` 為 `qrcode`、`password`、`sms`、`cookie` 或 `token` |
| `start` | `{ method }` | 登入步驟，見下文 |
| `poll` | `{ state, input? }` | 登入步驟。重複呼叫，直到回傳 `done` 或 `failed` |
| `refresh` | `{}` | `done` 和新的憑證 |
| `status` | `{}` | `{ state, profile? }`，`state` 為 `ok`、`limited` 或 `expired` |
| `logout`（可選） | `{}` | `null` |

登入步驟的格式為 `{ step, state?, message?, qr?, form?, submit?, action?, pollAfterMs?, expiresAt?, expired?, credential?, profile? }`：

| `step` | 含義 |
| --- | --- |
| `form` | 需要使用者填寫內容，透過 `form: [{ key, label, type, placeholder? }]` 定義表單，`type` 為 `text` 或 `secret`。使用者填寫的內容在下一次 `poll` 的 `input` 中 |
| `qrcode` | 顯示 QR Code，提供 `qr.image`（以 `data:` 開頭的 PNG、JPEG 或 GIF）或 `qr.text`。`qr.link` 為可以在手機上直接開啟的網址 |
| `waiting` | 等待使用者在手機上確認 |
| `done` | 登入成功，必須包含 `credential` |
| `failed` | 登入失敗，在 `message` 中說明原因 |

- `state` 會在下一次 `poll` 時原樣傳回，只儲存在伺服器上，不會傳送給瀏覽器。不要把它儲存在 `store` 中，因為可能有兩個使用者同時登入。
- `state` 是最多 8 KiB 的字串。一次登入最多 15 分鐘，預設每 2 秒輪詢，`pollAfterMs` 限制在 1000 到 30000 之間。QR Code 過期時回傳 `{ step: 'failed', expired: true, message: 'Expired' }`，1.5 起頁面自動換碼。
- 1.7 起，`submit` 指定主要按鈕文字，填入後允許 `form: []`。點擊時 `poll` 收到 `input: {}`，自動輪詢不含 `input`。舊版沒有 `ctx.host`，須提供至少一個輸入欄位。
- `action: { key: 'resend', label: 'Retry', waitMs: 60000 }` 新增次要按鈕，點擊時只送出 `{ resend: '1' }`。等待時間最多 10 分鐘。兩種按鈕原文最多 12 個字元，譯文最多 30 個。只有收到 `input` 時才傳送驗證碼，避免自動輪詢重複傳送。
- 1.6 起，一般呼叫從上游收到更新的登入資訊時，回傳 `{ ok: true, data, credential: { ...credential, ...changes } }`。`changes` 只含變更的欄位，合併後必須是完整憑證。只有本次帶帳號且成功時才儲存。10 秒內只儲存第一次，期間帳號已更換或續期則捨棄。不變更帳號資料與續期時間。
- **`credential` 可以是任意 JSON 物件，最大 16 KB。** FYMS 加密儲存，呼叫時透過全域變數 `credential` 讀取。它是唯讀的。設定 `expiresAt`（Unix 毫秒）後，FYMS 會在有效期剩餘三分之一時呼叫 `refresh`；需要自行指定時間時，設定 `refreshAfter`。
- 其他方法拋出 `auth_expired` 時，FYMS 先重新整理憑證，再重試一次原來的呼叫，此時 `ctx.attempt` 為 2。外掛不要在其他方法中自行重新整理憑證。 音樂來源的 `resolve` 設為 `optional` 時，續期失敗後會嘗試不帶帳號播放。
- **只有對方明確表示憑證失效時，`refresh` 才能拋出 `auth_required`**，帳號會被標記為需要重新登入。網路故障時拋出 `unavailable`，FYMS 會在一小時後重試。
- `ctx.account` 的格式為 `{ id, scope }`。重新登入後 `id` 會改變，`store` 中與帳號有關的內容需要相應更新。
- 日誌和錯誤資訊中的憑證會自動隱藏，但外掛仍然不應主動輸出憑證。

## 可用的函式

### `http.fetch(url, options?)`

使用入門範本的 `catalog` 設定，偵錯本機範例時加上 `-lan`。

```js
const response = http.fetch(config.catalog, {
  method: 'GET',
  headers: { Accept: 'application/json' },
  bucket: 'default',
  redirect: 'manual',
  timeoutMs: 10000,
})
```

直接回傳 `{ status, url, headers, headers_all, cookies, body }`，不需要 `await`。

- 狀態碼為 4xx 和 5xx 時不會拋出錯誤，需要檢查 `status`。無法連線、逾時和沒有權限時會拋出錯誤。
- 請求正文最大 1 MB，回應正文最大 8 MB。一次呼叫最多傳送 200 個請求，單個請求預設 30 秒逾時。
- 不能設定 `Host`、`Content-Length`、`Transfer-Encoding`、`Connection`，否則會拋出錯誤。`Accept-Encoding` 會被忽略，回傳的內容已經解壓縮。
- 預設的 `User-Agent` 與一般瀏覽器相同。網站要求標明用戶端時，在 `headers` 中設定 `User-Agent`。
- 回傳的 `headers` 使用標準的大小寫，例如 `response.headers['Content-Type']`。
- 取得圖片等二進位內容時，設定 `encoding: 'base64'` 得到 base64 文字，設定 `encoding: 'bytes'` 得到 `Uint8Array`。`body` 也可以直接使用 `Uint8Array`。後兩種用法需要 API 1.2。
- 預設跟隨重新導向。重新導向到其他網站時（網域名稱或連接埠不同，或從 https 變為 http），只傳送 `Accept`、`User-Agent`、`Range`、`Content-Type` 和手動設定的 `Referer` 等描述內容的請求標頭，不傳送 `Authorization`、`Cookie`、`X-API-Key` 等。設定 `redirect: 'manual'` 時直接回傳 3xx 回應，由外掛讀取 `Location` 和 `Set-Cookie`，需要 API 1.2。 跨站 307 或 308 需要重新傳送本文時，直接回傳重新導向回應。
- `bucket` 指定使用的限速桶，預設排隊等待。設定 `wait: false` 時，如果需要等待，會立即拋出 `rate_limited`。

拋出的錯誤包含 `code` 和 `message`，多數情況下還包含 `reason`：

| `reason` | 含義 |
| --- | --- |
| `host_not_allowed` | 資訊清單中沒有宣告該網站 |
| `lan_blocked` | 目標是區域網路位址，使用者沒有允許存取區域網路 |
| `rate_limited` | 限速桶已滿，請求沒有傳送。`retryAfterMs` 為需要等待的時間，`notAsked` 為真，因此直接拋出這個錯誤不會暫停設定 |
| `dns_failed`、`connect_failed`、`timeout` | 網域名稱解析失敗、連線失敗、逾時 |
| `too_large` | 內容超過大小限制 |
| `too_many` | 本次呼叫的請求數超過限制 |
| `invalid_request` | 網址不正確、限速桶沒有宣告，或設定了不允許的請求標頭 |

多數情況下不需要捕捉這些錯誤，直接拋出即可，錯誤資訊已經包含面向使用者的說明。

### WebSocket

1.5 起僅限 `account.start` 和 `account.poll`，須在 `permissions.http` 為完整網域宣告 `"ws": true`。用 `state` 傳遞連線編號。舊版沒有 `ws` 時隱藏這種登入方式。

| 呼叫 | 回傳值 |
| --- | --- |
| `ws.open(url, { headers?, protocols?, timeoutMs? }?)` | 連線編號字串。僅支援 `wss`，預設連線逾時 10 秒 |
| `ws.send(id, data)` | 傳送字串或 `Uint8Array`，回傳布林值，已斷線時為 `false` |
| `ws.receive(id, waitMs?)` | `{ data, closed, reason }`。取得最早的字串或位元組陣列，沒有訊息時為 `null`。預設不等，最多等 5000 毫秒 |
| `ws.close(id)` | 關閉連線，無回傳值 |

每個外掛最多同時建立兩條連線，每條最長 5 分鐘，單則訊息最大 64 KiB，收發各最多 1 MiB。宿主每 25 秒傳送 ping。應用協定需要的心跳由 `poll` 傳送，頁面切到背景時可能暫停。登入結束、取消、停用或升級時自動斷線。`reason` 為 `closed`、`expired`、`too_large` 或 `gone`。以下片段沿用離線範例的 `ok` 和 `expired`。換成實際登入網址後，將兩個函式註冊到 `account`，依服務協定處理成功訊息。

```js
function start() {
  const id = ws.open('wss://push.example.com/login')
  if (!ws.send(id, 'subscribe')) return expired()
  return ok({ step: 'waiting', state: id })
}
function poll(q) {
  const reply = ws.receive(q.state, 2000)
  if (reply.closed || reply.data === 'expired') {
    ws.close(q.state)
    return expired()
  }
  return ok({ step: 'waiting', state: q.state })
}
```

### `store`

```js
store.set('works', [{ id: 1 }], 3600) // 存 1 小時，不寫第三個參數就不過期
const list = store.get('works') // 沒有或過期時是 null
store.delete('works')
```

每份設定有獨立的儲存空間。值必須能夠轉換為 JSON，單個值最大 1 MB，鍵最長 256 個位元組。空間不足時會拋出錯誤。

### `html`

```js
const page = html.parse('<ul class="list"><li><a href="https://example.com/">Rain</a></li></ul>')
for (const item of page.find('.list > li')) {
  const link = item.first('a')           // 沒有時是 null
  if (link) log(link.text(), link.attr('href'))    // 沒有這個屬性時是 null
}
```

使用 CSS 選擇器尋找節點。節點的 `html()` 方法回傳該節點的 HTML。只需要取得一個值時，可以使用 `html.text(文字, 選擇器)`、`html.attr(文字, 選擇器, 屬性)`、`html.select(文字, 選擇器)`，但每次呼叫都會重新解析，處理清單時應當使用 `parse`。

沒有提供 XML 解析器。簡單的 XML 可以使用 `html.parse`，但需要先把自我結束標籤（`<a/>`）替換為 `<a></a>`。

### 其他函式

| 函式 | 說明 |
| --- | --- |
| `fyms.t(code, text, values?)` | 回傳含譯文的字串，見[多種語言](#多種語言)。需要 API 1.8 |
| `log(...)` | 寫入外掛日誌。一次呼叫最多 200 行，每行最多 4 KB |
| `url.queryEscape(text)` | 對查詢參數的值進行編碼 |
| `url.resolve(base, href)` | 把相對網址轉換為完整網址 |
| `url.path(url)`、`url.expand(範本, 值)` | 取得路徑；替換 `{name}` 預留位置 |
| `crypto.md5`、`sha1`、`sha256`、`hmacSha256(key, text)` | 回傳小寫十六進位文字 |
| `crypto.hmac(演算法, key, text, 格式)` | 演算法為 `sha1`、`sha256` 或 `sha512`，格式為 `hex` 或 `base64`。需要 API 1.1 |
| `crypto.aesDecrypt(data, key, iv, mode)`、`aesEncrypt` | `mode` 為 `cbc` 或 `ecb`，密文使用 base64 |
| `crypto.digest(演算法, data)` | 回傳 `Uint8Array`，`data` 為 `Uint8Array` 或文字。演算法為 `md5`、`sha1`、`sha256`、`sha512`。需要 API 1.2 |
| `crypto.encrypt(演算法, key, iv, data, 補齊?)`、`decrypt` | 參數和回傳值使用 `Uint8Array`。演算法為 `aes-cbc` 或 `aes-ecb`（`iv` 設為 `null`），填充方式為 `pkcs7`（預設）或 `none`。需要 API 1.2 |
| `base64.encode`、`base64.decode`、`btoa`、`atob` | 依 UTF-8 處理。處理二進位內容會造成損壞，請使用下面的 `bytes` |
| `bytes.fromText`、`toText`、`fromHex`、`toHex`、`fromBase64`、`toBase64` | 在文字、十六進位、base64 與 `Uint8Array` 之間轉換。`fromText`、`toText` 的第二個參數為編碼：`utf-8`、`gbk`、`latin1`。需要 API 1.2 |
| `bytes.random(長度)` | 產生安全的亂數，最多 1024 個位元組。需要 API 1.2 |
| `compress.inflate(data, 格式)` | 解壓縮資料，格式為 `zlib`、`gzip` 或 `raw`，解壓縮後最大 8 MB，忽略末尾多餘的內容。需要 API 1.2 |
| `rule.eval(內容, 運算式)` | 使用 FYMS 線上規則的運算式擷取內容 |
| `decoders.vplayer(指令碼, 網頁網址)` | 從網頁指令碼中擷取 vplayer 播放器的影片網址 |

可以使用 `JSON`、`Date`、`RegExp`、`Map`、`Promise` 等 JavaScript 內建物件。沒有 `fetch`、`URL`、`setTimeout`、`require`、`process`。

## 執行階段限制

- 每次呼叫都會從頭執行 `main.js`，變數不會保留到下一次呼叫，需要保留的內容存入 `store`。
- `JSON.parse` 最多支援 1 萬層巢狀，超過時拋出 `SyntaxError`。
- Linux 子行程預設記憶體上限為 128 MiB。Windows 和 macOS 在主行程內執行，沒有同等的記憶體隔離。單次回傳上限為 8 MiB。
- 1 小時內當機 3 次（包括超出記憶體上限）會被自動停用。
