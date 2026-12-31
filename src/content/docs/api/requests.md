---
title: 分页、错误和限流
description: 列表的分页和排序参数、时间单位、错误的格式，以及收到 429 时的处理。
---

这一页是各个接口共用的规则。

## 分页和过滤

多数 Emby 兼容列表使用以下参数，返回 `Items` 和 `TotalRecordCount`。最近添加直接返回数组，没有总数。

| 参数 | 说明 |
| --- | --- |
| `StartIndex` | 从第几条开始，第一条是 0 |
| `Limit` | 最多返回多少条 |
| `SortBy`、`SortOrder` | 字段和方向分别用逗号分隔。方向为 `Ascending` 或 `Descending`，没写方向的字段沿用第一个方向 |
| `IncludeItemTypes` | 只要哪些类型，用逗号分隔，例如 `Movie,Series` |
| `Fields` | 影视列表用 `Genres,People` 取得类型和演职员。季和分集缺少的字段沿用剧集资料。支持版本的列表可用 `MediaSources` 取得版本和轨道 |

下一页的 `StartIndex` 按实际收到的条数累加，收到空列表时结束。搜索结果的 `TotalRecordCount` 可能是估计值，不要用它计算页数。

## 编号和时间

编号是一段文字，不要假设它是数字，也不要自己拼。播放位置和时长的单位是 tick，1 秒等于 10,000,000。日期使用 UTC，格式为 ISO 8601。

## 错误

```json
{ "message": "Invalid token", "reason": "invalid_token" }
```

先看状态码，再看 `reason`。`message` 是给人看的说明，可能是中文或英文，文字会修改，不要用来判断。不是每个错误都有 `reason`，返回内容也可能来自前面的反向代理，不一定是 JSON。

| 状态 | 含义 | 能否重试 |
| --- | --- | --- |
| 400 | 请求有误，或者编号对不上 | 不能 |
| 401、403 | [没有登录或没有权限](../auth/#401-和-403) | 不能 |
| 404、410 | 内容不存在，或者已经失效 | 不能，刷新列表 |
| 409 | 和现有的内容冲突 | 重新读取后再改 |
| 429 | 请求太频繁，或者播放太多 | 等 `Retry-After` 的秒数 |
| 5xx | 服务器或上游出错 | 读取可以稍后重试一次，写入先确认结果 |

## 限流

播放相关的请求默认有以下限额，管理员可以修改：

| 限额 | 默认值 | `reason` |
| --- | --- | --- |
| 每个用户每分钟的请求数 | 120 | `user_request_rate` |
| 每个 IP 每分钟的请求数 | 240 | `ip_request_rate` |
| 每个用户同时传输的文件数 | 8 | `concurrent_transfers` |
| 每个用户同时播放的路数 | 按用户设置 | `simultaneous_streams` |
| 登录失败次数 | 15 分钟 10 次 | `login_rate_limited` |

429 带有 `Retry-After` 响应头，单位是秒。播放器遇到 `simultaneous_streams` 时，提示用户先停止另一台设备，不要自动重试。

## 在浏览器中调用

FYMS 允许任何网站的跨域请求，但设备信息只能写在 `Authorization` 请求头里。https 网页不能请求 http 地址。
