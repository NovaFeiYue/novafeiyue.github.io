---
title: Webhook 通知說明
description: 訂閱事件，請求的內容和格式，重試規則，以及怎樣確認請求來自自己的伺服器。
---

影片入庫、有人播放或備份失敗時，FYMS 向指定的網址傳送 POST 請求。訂閱在管理後台「設定 → 通知與回呼」的「對外通知」中建立，也可以用 API 建立，需要管理員權限。

## 事件

| 事件 | 傳送時間 |
| --- | --- |
| `library.new` | 新影片或新的單集入庫 |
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
  "Server": { "Name": "FYMS", "Id": "9d2f6c1a4b7e4f0a8c3d5e6f7a8b9c0d", "Version": "1.11.0" },
  "Item": { "Id": "e47b9a20-51c6-4d3f-8a7e-06b2d9f4c813", "Name": "鹽湖校音日", "Type": "Movie", "ProductionYear": 2025 }
}
```

播放事件另外帶有 `User`、`Session` 和 `PlaybackInfo`。`library.deleted` 的 `Item` 裡有伺服器上的檔案路徑，轉送到別處之前先去掉。

## 重試

回傳 2xx 表示已經收到。其他狀態碼、逾時和連線失敗會在 2 秒、4 秒、8 秒後各重試一次，4 次都失敗後放棄。同一個事件可能送達兩次，收到後先記下再處理。FYMS 重新啟動時，還沒有送出的通知會遺失。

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
