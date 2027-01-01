---
title: Webhook 通知说明
description: 订阅事件，请求的内容和格式，重试规则，以及怎样确认请求来自自己的服务器。
---

影片入库、有人播放或备份失败时，FYMS 向指定的地址发送 POST 请求。订阅在管理后台「设置 → 通知与回调」的「出站通知」中创建，也可以用 API 创建，需要管理员权限。

## 事件

| 事件 | 发送时间 |
| --- | --- |
| `library.new` | 新影片或新的单集入库，资料读取完以后发送，最多等 15 分钟。同一部电影的几个版本只发送一次 |
| `library.deleted` | 影片从媒体库移除 |
| `playback.start`、`playback.pause`、`playback.unpause`、`playback.stop` | 开始播放、暂停、继续、停止影片 |
| `item.markplayed`、`item.markunplayed` | 用户标记已看或未看 |
| `item.rate` | 用户收藏或取消收藏 |
| `system.backupproblem` | 备份失败，或者太久没有成功 |
| `system.notificationtest` | 点击了「测试」 |

没有选择事件时，默认订阅 `library.new` 和 `library.deleted`。播放歌曲不发送通知。

## 请求内容

请求内容是 JSON，格式与 Emby 的通知相同：

```json
{
  "Title": "New media added",
  "Date": "2026-12-26T12:03:41.0000000Z",
  "Event": "library.new",
  "Server": { "Name": "FYMS", "Id": "9d2f6c1a4b7e4f0a8c3d5e6f7a8b9c0d", "Version": "1.12.0" },
  "Item": {
    "Id": "e47b9a20-51c6-4d3f-8a7e-06b2d9f4c813", "Name": "退潮之前", "Type": "Episode",
    "ParentIndexNumber": 1, "IndexNumber": 3, "SeriesName": "潮灯值夜簿", "SeasonName": "第 1 季"
  },
  "Library": { "Id": "2b8f5d31-7c40-4e9a-b6d2-91a3c5e7f048", "Name": "剧集" },
  "Series": { "Id": "c91e4a67-0d3b-4f58-9e12-7ab6d8f3c205", "Name": "潮灯值夜簿", "ProductionYear": 2025 }
}
```

从 1.12.0 开始，`library.new` 在最外层带有以下内容。在线影片没有这些字段：

| 字段 | 内容 |
| --- | --- |
| `Library` | 所在媒体库的编号和名称 |
| `Series` | 分集所属的剧的编号、剧名和年份，不知道年份时没有 `ProductionYear`。电影没有这一项 |
| `Item.SeasonName` | 分集的季名 |

播放事件另外带有 `User`、`Session` 和 `PlaybackInfo`。`library.deleted` 的 `Item` 里有服务器上的文件路径，转发到别处之前先去掉。

## 重试

接收方处理成功后返回 2xx。请求失败、超时或连接中断时，FYMS 会依次等待 2、4、8 秒后重试，最多共发 4 次。手动测试只发一次。

主节点重启或断电后会继续发送已登记的通知。通知在登记 24 小时后过期，入库通知从入库时算起。同一事件发往同一地址的多个订阅合发一次，优先使用带签名的订阅。

如果接收方已处理请求，但主节点没能记下成功结果，接收方可能再次收到同一事件。每次请求都有 `X-FYMS-Event-Id`，重试时编号不变。签名请求的 `webhook-id` 也用这个编号。接收方保存已处理的编号，收到重复请求时直接返回 2xx。

重试前会重新检查订阅。删除或停用订阅、更换地址或取消这个事件后，不再重发。已经发出的请求仍可能送到。

## 确认来源

编辑订阅时点「生成」，把签名密钥复制到接收程序，再保存。之后每次发送都带三个请求头：

| 请求头 | 内容 |
| --- | --- |
| `webhook-id` | 这条通知的编号，重试时不变，可以用来去重 |
| `webhook-timestamp` | 发送时间，Unix 秒 |
| `webhook-signature` | `v1,` 加签名，可能有几个，用空格分隔，符合一个就算 |

签名是对 `编号.时间.请求内容` 计算的 HMAC-SHA256，密钥是 `whsec_` 后面的部分按 Base64 解码。格式遵循 [Standard Webhooks](https://www.standardwebhooks.com)，可以直接使用它提供的各语言的库，也可以自己核对：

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

`body` 要用收到的原始字节，不能先解析再转回 JSON。

更换密钥后的 24 小时内，每次发送同时带新旧两个签名，在这段时间里把接收程序换成新密钥即可。没有设置密钥的订阅不带这些请求头。
