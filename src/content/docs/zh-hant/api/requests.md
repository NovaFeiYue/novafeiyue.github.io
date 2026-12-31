---
title: 分頁、錯誤和限流
description: 清單的分頁和排序參數、時間單位、錯誤的格式，以及收到 429 時的處理。
---

這一頁是各個 API 共用的規則。

## 分頁和篩選

多數 Emby 相容清單使用以下參數，回傳 `Items` 和 `TotalRecordCount`。最近新增直接回傳陣列，沒有總數。

| 參數 | 說明 |
| --- | --- |
| `StartIndex` | 從第幾筆開始，第一筆是 0 |
| `Limit` | 最多回傳多少筆 |
| `SortBy`、`SortOrder` | 欄位和方向分別用逗號分隔。方向為 `Ascending` 或 `Descending`，未指定方向的欄位沿用第一個方向 |
| `IncludeItemTypes` | 只要哪些類型，用逗號分隔，例如 `Movie,Series` |
| `Fields` | 影視清單用 `Genres,People` 取得類型和演職人員。季和單集缺少的欄位沿用影集資料。支援版本的清單可用 `MediaSources` 取得版本和軌道 |

下一頁的 `StartIndex` 按實際收到的筆數累加，收到空清單時結束。搜尋結果的 `TotalRecordCount` 可能是估計值，不要用它計算頁數。

## 編號和時間

編號是一段文字，不要假設它是數字，也不要自己拼。播放位置和長度的單位是 tick，1 秒等於 10,000,000。日期使用 UTC，格式為 ISO 8601。

## 錯誤

```json
{ "message": "Invalid token", "reason": "invalid_token" }
```

先看狀態碼，再看 `reason`。`message` 是給人看的說明，可能是中文或英文，文字會改變，不要用來判斷。不是每個錯誤都有 `reason`，回傳內容也可能來自前面的反向代理，不一定是 JSON。

| 狀態 | 含義 | 能否重試 |
| --- | --- | --- |
| 400 | 請求有誤，或者編號對不上 | 不能 |
| 401、403 | [沒有登入或沒有權限](../auth/#401-和-403) | 不能 |
| 404、410 | 內容不存在，或者已經失效 | 不能，重新讀取清單 |
| 409 | 和現有的內容衝突 | 重新讀取後再改 |
| 429 | 請求太頻繁，或者播放太多 | 等 `Retry-After` 的秒數 |
| 5xx | 伺服器或上游發生錯誤 | 讀取可以稍後再試一次，寫入先確認結果 |

## 限流

播放相關的請求預設有以下限額，管理員可以變更：

| 限額 | 預設值 | `reason` |
| --- | --- | --- |
| 每個使用者每分鐘的請求數 | 120 | `user_request_rate` |
| 每個 IP 每分鐘的請求數 | 240 | `ip_request_rate` |
| 每個使用者同時傳輸的檔案數 | 8 | `concurrent_transfers` |
| 每個使用者同時播放的路數 | 按使用者設定 | `simultaneous_streams` |
| 登入失敗次數 | 15 分鐘 10 次 | `login_rate_limited` |

429 帶有 `Retry-After` 回應標頭，單位是秒。播放器遇到 `simultaneous_streams` 時，提示使用者先停止另一台裝置，不要自動重試。

## 在瀏覽器中呼叫

FYMS 允許任何網站的跨網域請求，但裝置資訊只能寫在 `Authorization` 請求標頭裡。https 網頁不能請求 http 網址。
