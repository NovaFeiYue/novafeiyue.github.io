---
title: Webhook 通知說明
description: 訂閱事件，請求的內容和格式，重試規則，以及怎樣確認請求來自自己的伺服器。
---

影片入庫、有人播放或備份失敗時，FYMS 向指定的網址傳送 POST 請求。訂閱在管理後台「設定 → 通知與回呼」的「對外通知」中建立，也可以用 API 建立，需要管理員權限。

## 事件

| 事件 | 傳送時間 |
| --- | --- |
| `library.new` | 新影片或新的單集入庫，資料讀取完以後傳送，最多等 15 分鐘。同一部電影的幾個版本只傳送一次 |
| `library.deleted` | 影片從媒體庫移除 |
| `playback.start`、`playback.pause`、`playback.unpause`、`playback.stop` | 開始播放、暫停、繼續、停止影片 |
| `item.markplayed`、`item.markunplayed` | 使用者標記已看或未看 |
| `item.rate` | 使用者收藏或取消收藏 |
| `system.backupproblem` | 備份失敗，或者太久沒有成功 |
| `system.notificationtest` | 點選了「測試」 |

沒有選擇事件時，預設訂閱 `library.new` 和 `library.deleted`。播放歌曲不傳送通知。

## 請求內容

請求內容是 JSON，格式與 Emby 的通知相同：

```json
{
  "Title": "New media added",
  "Date": "2026-12-26T12:03:41.0000000Z",
  "Event": "library.new",
  "Server": { "Name": "FYMS", "Id": "9d2f6c1a4b7e4f0a8c3d5e6f7a8b9c0d", "Version": "1.12.0" },
  "Item": {
    "Id": "e47b9a20-51c6-4d3f-8a7e-06b2d9f4c813", "Name": "退潮之前", "Type": "Episode",
    "ParentIndexNumber": 1, "IndexNumber": 3, "SeriesName": "潮燈值夜簿", "SeasonName": "第 1 季"
  },
  "Library": { "Id": "2b8f5d31-7c40-4e9a-b6d2-91a3c5e7f048", "Name": "影集" },
  "Series": { "Id": "c91e4a67-0d3b-4f58-9e12-7ab6d8f3c205", "Name": "潮燈值夜簿", "ProductionYear": 2025 }
}
```

從 1.12.0 開始，`library.new` 在最外層帶有以下內容。線上影片沒有這些欄位：

| 欄位 | 內容 |
| --- | --- |
| `Library` | 所在媒體庫的編號和名稱 |
| `Series` | 單集所屬影集的編號、名稱和年份，不知道年份時沒有 `ProductionYear`。電影沒有這一項 |
| `Item.SeasonName` | 單集的季名 |

播放事件另外帶有 `User`、`Session` 和 `PlaybackInfo`。`library.deleted` 的 `Item` 裡有伺服器上的檔案路徑，轉送到別處之前先去掉。

## 重試

接收端處理成功後回傳 2xx。請求失敗、逾時或連線中斷時，FYMS 會依序等待 2、4、8 秒後重試，最多共送 4 次。手動測試只送一次。

主節點重新啟動或斷電後會繼續傳送已登記的通知。通知在登記 24 小時後過期，入庫通知從入庫時算起。同一事件有多個訂閱傳送到同一網址時，合併傳送一次，優先使用有簽章的訂閱。

如果接收端已處理請求，但主節點沒能記下成功結果，接收端可能再次收到同一事件。每次請求都有 `X-FYMS-Event-Id`，重試時編號不變。有簽章的請求也用這個編號作為 `webhook-id`。接收端儲存已處理的編號，收到重複請求時直接回傳 2xx。

重試前會重新檢查訂閱。刪除或停用訂閱、變更網址或取消這個事件後，不再重送。已送出的請求仍可能送達。

## 確認來源

編輯訂閱時按一下「產生」，把簽章金鑰複製到接收程式，再儲存。之後每次傳送都帶三個請求標頭：

| 請求標頭 | 內容 |
| --- | --- |
| `webhook-id` | 這則通知的編號，重試時不變，可以用來排除重複 |
| `webhook-timestamp` | 傳送時間，Unix 秒 |
| `webhook-signature` | `v1,` 加簽章，可能有幾個，用空格分隔，符合一個就算 |

簽章是對 `編號.時間.請求內容` 計算的 HMAC-SHA256，金鑰是 `whsec_` 後面的部分依 Base64 解碼。格式遵循 [Standard Webhooks](https://www.standardwebhooks.com)，可以直接使用它提供的各語言的函式庫，也可以自己核對：

```python
import base64, hashlib, hmac, time

def verified(secret: str, headers, body: bytes) -> bool:
    sent_at = headers["webhook-timestamp"]
    if abs(time.time() - int(sent_at)) > 300:
        return False
    key = base64.b64decode(secret.removeprefix("whsec_"))
    signed = f"{headers['webhook-id']}.{sent_at}.".encode() + body
    want = "v1," + base64.b64encode(hmac.new(key, signed, hashlib.sha256).digest()).decode()
    return any(hmac.compare_digest(want, one) for one in headers["webhook-signature"].split())
```

`body` 要用收到的原始位元組，不能先解析再轉回 JSON。

更換金鑰後的 24 小時內，每次傳送同時帶新舊兩個簽章，在這段時間裡把接收程式換成新金鑰即可。沒有設定金鑰的訂閱不帶這些請求標頭。
