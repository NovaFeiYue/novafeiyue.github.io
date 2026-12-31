---
title: 架設外掛存放庫
description: 產生存放庫索引並發布到靜態網站，讓使用者在外掛頁面直接安裝和更新外掛。
editUrl: https://github.com/NovaFeiYue/fyms-plugins/blob/main/docs/repository.md
---

外掛存放庫由索引檔案 `index.json` 和安裝檔組成，放在任何靜態檔案服務上都可以，例如 GitHub Pages、物件儲存或自己的網站。使用者在「系統 → 外掛 → 存放庫」中新增索引的網址後，「探索」中會列出存放庫中的外掛，有新版本時也會收到提示。

## 產生索引

`fp` 是[撰寫第一個外掛](../quickstart/#準備開發環境)中定義的指令別名。把要發布的安裝檔放在同一個目錄中，然後產生索引：

```bash
mkdir -p dist
fp pack plugins/my-danmaku -o dist
fp index dist -name "我的外掛"
```

指令會產生 `dist/index.json` 和 `dist/icons/`。外掛的名稱、說明、圖示和更新紀錄從安裝檔中讀取。把整個 `dist` 目錄發布到網站上，使用者新增的網址就是 `index.json` 的網址。

- 建議保留舊版本的安裝檔。使用者的 FYMS 版本較低時，會安裝它能夠使用的最高版本。
- 安裝檔與索引不在同一個位置時，新增參數 `-base https://files.example.com/plugins`，索引中會寫入完整的網址。
- 再次產生索引時，如果省略 `-name` 和 `-base`，會沿用已有索引中的值。要改回相對網址時，使用 `-base .`。

## 索引格式

```json
{
  "schema": 1,
  "name": "我的外掛",
  "plugins": [
    {
      "id": "zhangsan.danmaku",
      "name": "我的彈幕",
      "description": "一句話說明",
      "author": "張三",
      "icon": "icons/zhangsan.danmaku-1.1.0.png",
      "provides": ["danmaku"],
      "versions": [
        {
          "version": "1.1.0",
          "host": ">=1.0",
          "size": 8123,
          "urls": ["zhangsan.danmaku-1.1.0.fyp"],
          "sha256": "64 位小寫十六進位",
          "changelog": "- 修好了搜尋"
        }
      ]
    }
  ]
}
```

| 欄位 | 說明 |
| --- | --- |
| `icon` | 可選。外掛未安裝時顯示的圖示，必須與索引位於同一個網站，格式要求與[安裝檔中的圖示](../api/#圖示)相同。圖示由 FYMS 伺服器下載並儲存，使用者的瀏覽器不會存取你的存放庫 |
| `provides` | 可選。外掛使用的擴充點，用於分類 |
| `replacedBy` | 可選。替代該外掛的新外掛的 `id`，取自資訊清單。新外掛可以安裝時，「探索」中不再顯示舊外掛。只對同一個存放庫中的外掛有效 |
| `host` | 與資訊清單中的 `engines.host` 相同。FYMS 只提供自己能夠使用的最高版本 |
| `urls` | 下載網址，依順序嘗試，最多 5 個。可以是相對於索引的網址，也可以是其他網站的完整網址。索引位於網際網路時，不能指向區域網路位址 |
| `sha256` | 選用。用來驗證下載是否完整。省略時仍會核對外掛編號、版本和套件內容。指令碼或資訊清單損壞時會繼續嘗試其他網址 |
| `changelog` | 在升級提示中顯示的更新內容 |
| `i18n` | 1.8 起可從資訊清單讀取各語言的 `name` 和 `description` |
| `changelogI18n` | 版本的更新記錄譯文。`fp index` 從 `CHANGELOG.<語言>.md` 讀取，依語言儲存 |

| 限制 | 上限 |
| --- | --- |
| 索引檔案 | 2 MB |
| 單個安裝檔 | 5 MB，並且必須在 30 秒內下載完成 |
| 一個存放庫的圖示總大小 | 8 MB，超出部分顯示預設圖示 |

某個外掛或版本的內容不正確時，只略過該項，不影響其他外掛。

## 使用者端的更新行為

- FYMS 每 6 小時讀取一次索引，管理員也可以手動檢查。
- 空白和重複的網址不占鏡像名額。索引裡有外掛但沒有一項有效時，FYMS 保留上次的清單。要下架所有外掛，明確寫 `"plugins": []`。
- 預設只提示有新版本，由使用者決定是否升級。使用者可以為單個外掛開啟自動更新。新版本需要更多權限，或增加了必填設定時，仍然需要使用者確認。
- 自動更新後 10 分鐘內，如果外掛反覆當機，會退回到上一個版本，並且不再自動更新到該版本。修復問題後應發布更高的版本號，不要替換已發布的安裝檔。
- 存放庫無法存取時，已安裝的外掛正常執行。
- 多個存放庫中存在相同 `id` 的外掛時，只提示使用者當初安裝的存放庫中的新版本。更換來源需要使用者確認，並且不會保留金鑰和登入的帳號，以防止其他人使用相同的 `id` 冒充你的外掛。

## 使用 GitHub Pages 自動發布

[NovaFeiYue/fyms-plugins](https://github.com/NovaFeiYue/fyms-plugins) 使用 GitHub Actions 檢查 PR，合併後自動封裝新版本、更新索引並發布到 GitHub Pages。使用相同設定的步驟：

1. 在 GitHub 上建立一個公開存放庫，複製 fyms-plugins 的 `.github` 目錄。
2. 修改 `.github/config.sh` 中的存放庫名稱，它會顯示在使用者的「存放庫」清單中。
3. 把外掛放到 `plugins/` 目錄中，每個外掛一個子目錄。
4. 開啟存放庫的 Settings → Pages，把 Source 設為 GitHub Actions。這一步要在首次推送之前完成，否則首次發布會失敗，設定後要重新執行工作流程。
5. 推送到 `main` 分支。發布完成後，使用者新增的網址是 `https://你的使用者名稱.github.io/存放庫名/index.json`。

安裝檔和索引由工作流程產生，並提交到存放庫的 `packages/` 目錄，不要手動建立或修改。如果 `main` 分支啟用了保護規則，要允許 GitHub Actions 推送。

推送之前，在本機執行 `bash .github/plugins.sh check` 檢查。這個指令依賴 Docker。
