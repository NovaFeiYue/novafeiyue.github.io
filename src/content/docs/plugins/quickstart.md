---
title: 编写第一个插件
description: 从模板创建一个弹幕插件，修改清单，在本地调试，然后检查、打包和安装。
editUrl: https://github.com/NovaFeiYue/fyms-plugins/blob/main/docs/quickstart.md
---

插件由清单文件 `plugin.json` 和代码文件 `main.js` 组成，都是文本文件，不需要安装依赖，也没有构建步骤。本页以弹幕插件为例，介绍从创建到发布新版本的完整流程。刮削源、备份存储和在线源插件的开发步骤相同。

## 准备开发环境

- Docker：用 FYMS 镜像中的命令行工具检查、调试和打包插件，不用启动 FYMS 服务和数据库。
- 代码编辑器：推荐使用 VS Code，它会读取模板中的类型文件，提供代码补全。
- Python 3：仅在使用模板自带的示例数据调试时使用。

定义一个命令别名，后续步骤都会用到：

```bash
fp() { docker run --rm -it --user "$(id -u):$(id -g)" --network host -v "$PWD:/work" -w /work novafeiyue/fyms:sha-c8dc967@sha256:cef7f3e3c90b2451de2777af5032c3e2e0d605afc76ebd2845b5632a8a04226b plugin "$@"; }
```

在 Windows 的 PowerShell 中使用：

```powershell
function fp { docker run --rm -it -v "${PWD}:/work" -w /work novafeiyue/fyms:sha-c8dc967@sha256:cef7f3e3c90b2451de2777af5032c3e2e0d605afc76ebd2845b5632a8a04226b plugin @args }
```

运行 `fp help`，输出「用法：fyms plugin」表示设置成功。

示例和仓库的自动检查用的是同一个镜像，配置在 `.github/config.sh` 里。`@sha256:` 后面是多平台镜像的摘要，即使标签指向了新版本，拉取的仍是这里指定的版本。

## 1. 复制模板

模板位于 [templates](https://github.com/NovaFeiYue/fyms-plugins/tree/main/templates/) 目录：

| 目录 | 用途 |
| --- | --- |
| `danmaku` | 弹幕来源 |
| `metadata` | 刮削源 |
| `backup` | 备份存储 |
| `source` | 在线源 |

下载整个仓库，把模板复制到 `plugins/` 目录下。保持这个目录结构，类型文件的相对路径就不用修改：

```bash
cp -r templates/danmaku plugins/my-danmaku
```

## 2. 修改清单

打开 `plugins/my-danmaku/plugin.json`，至少修改以下字段：

| 字段 | 说明 |
| --- | --- |
| `id` | 插件的唯一标识，建议以自己的名字开头，例如 `zhangsan.danmaku`。只能使用小写字母、数字和连字符，各段用点分隔。发布后不能修改，修改后会被视为另一个插件 |
| `name`、`description`、`author` | 显示给用户的名称、说明和作者 |
| `permissions.http` | 插件需要访问的网站和原因。未声明的网站无法访问。用户在 `url` 类型的设置中填写的地址不需要声明 |

然后把 `icon.png` 替换为自己的图标，格式要求见[接口参考](../api/#图标)。

## 3. 调试

模板的 `sample/` 目录中有示例数据。打开一个终端窗口，在本机的 8000 端口提供这些数据：

```bash
python3 -m http.server 8000 -d templates/danmaku/sample
```

Windows 上没有 `python3` 命令时，使用 `py`。

在插件目录中新建 `settings.local.json`，内容相当于用户在设置页面填写的值。这个文件不会打包到插件中。如果其中包含密钥，不要提交到代码仓库：

```json
{ "catalog": "http://127.0.0.1:8000/catalog.json" }
```

在 Windows 和 macOS 上，容器中的 `127.0.0.1` 不指向主机，要改为 `http://host.docker.internal:8000/catalog.json`。

启动调试。示例数据在本机上，因此用 `-lan` 允许访问内网：

```bash
fp dev plugins/my-danmaku -lan
```

输入方法名和参数即可调用。扩展点的方法写成「扩展点.方法」，顶层方法直接写方法名：

```text
> test
请求  GET http://127.0.0.1:8000/catalog.json  200  280 字节  4ms
返回  61ms
{
  "message": "连接正常，目录里有 1 部作品"
}
> danmaku.match {"title":"示例剧","season":1,"episode":1}
> danmaku.fetch {"episodeId":"demo-1.xml"}
```

修改代码后不用重新启动，再次调用时会使用新的代码。`log(...)` 的输出也会显示在这里。`store` 中的数据只在本次调试期间有效，退出后清空。

- 请求的网址不显示 `?` 之后的内容，因为其中可能包含密钥。显示的耗时包括限速排队的时间。
- 返回值的字段不正确时会显示说明。「错误」表示 FYMS 无法读取返回值，会按调用失败处理；「提醒」表示部分内容会被忽略。

只调用一次时，使用 `-call` 和 `-args`，完成后自动退出，调用失败时退出码为 1。`-timeout` 设置单次调用的超时时间，默认 20 秒。以刮削源为例：

```bash
fp dev plugins/my-source -call metadata.search -args '{"media":"movie","title":"竹雨寄剑","year":2025,"secondary":false}'
fp dev plugins/my-source -call metadata.get -args '{"media":"movie","id":"1","secondary":false}'
```

## 4. 编写代码

`main.js` 的基本结构：

```js
definePlugin({
  danmaku: {
    match(q, ctx) {
      const response = http.fetch('https://api.example.com/match?title=' + url.queryEscape(q.title))
      if (response.status !== 200) {
        return { ok: false, error: { code: 'unavailable', message: '服务器返回 ' + response.status } }
      }
      return { ok: true, data: { items: JSON.parse(response.body) } }
    },
    // search、episodes、fetch
  },
  test() { return { ok: true, data: { message: '连接正常' } } },
})
```

编写时有三个常见的错误：

1. **混淆「没有结果」和「请求失败」。** 没有结果时返回空列表或错误代码 `not_found`，FYMS 会缓存这个结果，一段时间内不再查询。网站无法访问、返回 500 或内容无法解析属于请求失败，应当使用 `unavailable`，FYMS 会稍后重试。
2. **在顶层代码中发送请求。** 每次调用都会重新执行一遍 `main.js`，请求和计算应当放在方法中。用户尚未填写设置时，顶层代码也必须能够正常执行。
3. **使用不存在的函数。** 运行环境中没有 `fetch`、`setTimeout` 和 `require`，可用的函数见[接口参考](../api/#可用的函数)。`http.fetch` 直接返回结果，不需要 `await`。

## 5. 检查和打包

```bash
fp check plugins/my-danmaku
fp pack plugins/my-danmaku
```

打包后，当前目录中会生成安装包，文件名由 `id` 和版本号组成，例如 `zhangsan.danmaku-1.0.0.fyp`。

在 FYMS 后台打开「系统 → 插件」，点击「安装 .fyp 文件」，选择这个文件。确认需要访问的网站后完成安装，填写设置，然后点击「测试连接」。

不同扩展点在安装后还有以下操作：

| 扩展点 | 安装后的操作 |
| --- | --- |
| `danmaku` | 没有其他设置。播放时按照插件配置添加的顺序查询 |
| `metadata` | 自动启用，排在同类数据源的最后。在「设置 → 数据源与优先级」中调整顺序 |
| `backup.target` | 在「系统 → 维护 → 备份与恢复」新建备份计划时选择它 |
| `source` | 在「在线媒体 → 站点」添加站点，类型选择插件提供的名称 |

## 6. 发布新版本

修改 `plugin.json` 中的 `version`，在 `CHANGELOG.md` 顶部添加 `## 新版本号` 和更新内容，然后重新打包。插件内容有变化时必须修改版本号，FYMS 只根据版本号判断是否需要更新。

要让用户在插件页面直接安装并接收更新，把插件发布到[插件仓库](../repository/)。
