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

下載整個存放庫，把範本複製到 `plugins/` 目錄下。保持這個目錄結構，型別檔的相對路徑就不用修改：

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
python3 -m http.server 8000 -d templates/danmaku/sample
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
请求  GET http://127.0.0.1:8000/catalog.json  200  280 字节  4ms
返回  61ms
{
  "message": "连接正常，目录里有 1 部作品"
}
> danmaku.match {"title":"範例劇","season":1,"episode":1}
> danmaku.fetch {"episodeId":"demo-1.xml"}
```

修改程式碼後不用重新啟動，再次呼叫時會使用新的程式碼。`log(...)` 的輸出也會顯示在這裡。`store` 中的資料只在本次除錯期間有效，結束後清空。

- 請求的網址不顯示 `?` 之後的內容，因為其中可能包含金鑰。顯示的耗時包括限速排隊的時間。
- 回傳值的欄位不正確時會顯示說明。「错误」表示 FYMS 無法讀取回傳值，會依呼叫失敗處理；「提醒」表示部分內容會被忽略。

只呼叫一次時，使用 `-call` 和 `-args`，完成後自動結束，呼叫失敗時結束碼為 1。`-timeout` 設定單次呼叫的逾時時間，預設 20 秒。以抓取來源為例：

```bash
fp dev plugins/my-source -call metadata.search -args '{"media":"movie","title":"竹雨寄劍","year":2025,"secondary":false}'
fp dev plugins/my-source -call metadata.get -args '{"media":"movie","id":"1","secondary":false}'
```

## 4. 撰寫程式碼

`main.js` 的基本結構：

```js
definePlugin({
  danmaku: {
    match(q, ctx) {
      const response = http.fetch('https://api.example.com/match?title=' + url.queryEscape(q.title))
      if (response.status !== 200) {
        return { ok: false, error: { code: 'unavailable', message: '伺服器回傳 ' + response.status } }
      }
      return { ok: true, data: { items: JSON.parse(response.body) } }
    },
    // search、episodes、fetch
  },
  test() { return { ok: true, data: { message: '連線正常' } } },
})
```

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
| `danmaku` | 沒有其他設定。播放時依照外掛設定新增的順序查詢 |
| `metadata` | 自動啟用，排在同類資料來源的最後。在「設定 → 資料來源與優先順序」中調整順序 |
| `backup.target` | 在「系統 → 維護 → 備份與還原」新增備份計畫時選擇它 |
| `source` | 在「線上媒體 → 網站」新增網站，類型選擇外掛提供的名稱 |

## 6. 發布新版本

修改 `plugin.json` 中的 `version`，在 `CHANGELOG.md` 頂部新增 `## 新版本號` 和更新內容，然後重新封裝。外掛內容有變化時必須修改版本號，FYMS 只根據版本號判斷是否需要更新。

要讓使用者在外掛頁面直接安裝並接收更新，把外掛發布到[外掛存放庫](../repository/)。
