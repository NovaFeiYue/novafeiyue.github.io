---
title: Your first plugin
description: Create a danmaku plugin from a template, edit the manifest, debug it locally, then check, package and install it.
editUrl: https://github.com/NovaFeiYue/fyms-plugins/blob/main/docs/quickstart.md
---

A plugin consists of a manifest, `plugin.json`, and a code file, `main.js`. Both are plain text. There are no dependencies to install and no build step. This page follows a danmaku plugin from creation to its next release. Plugins for metadata, backup storage and online sources work the same way.

## Set up your environment

- Docker, to check, debug and package plugins with the command-line tool in the FYMS image. You don’t need to run the FYMS service or a database.
- A code editor. We suggest VS Code, which reads the type file in the templates and offers completion.
- Python 3, only if you want to debug with the sample data in the templates.

Define an alias that the rest of this page uses:

```bash
fp() { docker run --rm -it --user "$(id -u):$(id -g)" --network host -v "$PWD:/work" -w /work novafeiyue/fyms:sha-c8dc967@sha256:cef7f3e3c90b2451de2777af5032c3e2e0d605afc76ebd2845b5632a8a04226b plugin "$@"; }
```

In PowerShell on Windows:

```powershell
function fp { docker run --rm -it -v "${PWD}:/work" -w /work novafeiyue/fyms:sha-c8dc967@sha256:cef7f3e3c90b2451de2777af5032c3e2e0d605afc76ebd2845b5632a8a04226b plugin @args }
```

Run `fp help`. If it prints usage information for `fyms plugin`, you’re ready. The tool’s output is currently in Chinese only.

These examples use the same image as the automated checks in the plugin repository, configured in `.github/config.sh`. The multi-platform image digest after `@sha256:` pins this version even if the tag later points to a newer one.

## 1. Copy a template

Templates are in the [templates](https://github.com/NovaFeiYue/fyms-plugins/tree/main/templates/) directory:

| Directory | Purpose |
| --- | --- |
| `danmaku` | Danmaku source |
| `metadata` | Metadata source |
| `backup` | Backup storage |
| `source` | Online source |

Download the whole repository and copy a template into `plugins/`. If you keep this layout, the relative path to the type file still works:

```bash
cp -r templates/danmaku plugins/my-danmaku
```

## 2. Edit the manifest

Open `plugins/my-danmaku/plugin.json` and change at least these fields:

| Field | Description |
| --- | --- |
| `id` | Unique ID of the plugin. Start it with your own name, such as `alex.danmaku`. Use lowercase letters, digits and hyphens, with dots between the parts. You can’t change it after publishing, because a new ID means a different plugin |
| `name`, `description`, `author` | Name, description and author shown to users |
| `permissions.http` | Sites the plugin needs and why. It can’t reach any site you don’t declare. Addresses that users enter in `url` settings don’t need to be declared |

Then replace `icon.png` with your own icon. See [Icon](../api/#icon) in the API reference for the requirements.

## 3. Debug

The `sample/` directory of the template contains sample data. Open a terminal and serve it on port 8000:

```bash
python3 -m http.server 8000 -d templates/danmaku/sample
```

If Windows can’t find `python3`, use `py`.

Create `settings.local.json` in the plugin directory with the values a user would enter on the settings page. This file isn’t packaged with the plugin. If it contains secrets, don’t commit it:

```json
{ "catalog": "http://127.0.0.1:8000/catalog.json" }
```

On Windows and macOS, `127.0.0.1` inside the container isn’t your computer. Use `http://host.docker.internal:8000/catalog.json` instead.

Start debugging. The sample data is on your computer, so allow local network access with `-lan`:

```bash
fp dev plugins/my-danmaku -lan
```

Type a method name and its parameters to call it. For methods of an extension point, write `extension.method`. For top-level methods, write just the name:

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

You don’t need to restart after changing the code. The next call uses the new version. Output from `log(...)` also appears here. Data in `store` lasts only until you exit.

- Everything after `?` in request URLs is hidden, because it may contain secrets. Times include waiting for rate limits.
- If a result has wrong fields, the tool explains what’s wrong. An error (`错误`) means FYMS can’t read the result and treats the call as failed. A warning (`提醒`) means part of the result is ignored.

To make a single call, use `-call` and `-args`. The tool exits when the call is done, with code 1 if it failed. `-timeout` sets the time limit for a call, 20 seconds by default. For a metadata source:

```bash
fp dev plugins/my-source -call metadata.search -args '{"media":"movie","title":"A Sword Sent by Rain","year":2025,"secondary":false}'
fp dev plugins/my-source -call metadata.get -args '{"media":"movie","id":"1","secondary":false}'
```

## 4. Write the code

The basic structure of `main.js`:

```js
definePlugin({
  danmaku: {
    match(q, ctx) {
      const response = http.fetch('https://api.example.com/match?title=' + url.queryEscape(q.title))
      if (response.status !== 200) {
        return { ok: false, error: { code: 'unavailable', message: 'The server returned ' + response.status } }
      }
      return { ok: true, data: { items: JSON.parse(response.body) } }
    },
    // search, episodes, fetch
  },
  test() { return { ok: true, data: { message: 'Connected' } } },
})
```

Three mistakes are common:

1. **Mixing up “no result” and “request failed”.** If there’s no result, return an empty list or the error code `not_found`. FYMS caches that and doesn’t ask again for a while. If the site can’t be reached, returns 500 or sends something you can’t parse, the request failed. Use `unavailable`, and FYMS retries later.
2. **Sending requests in top-level code.** `main.js` runs from the start for every call, so put requests and calculations inside methods. Top-level code must also run without errors before the user has filled in any settings.
3. **Using functions that don’t exist.** There’s no `fetch`, `setTimeout` or `require`. See [Available functions](../api/#available-functions) in the API reference. `http.fetch` returns its result directly, without `await`.

## 5. Check and package

```bash
fp check plugins/my-danmaku
fp pack plugins/my-danmaku
```

This creates a package in the current directory named after the `id` and version, such as `alex.danmaku-1.0.0.fyp`.

In FYMS, go to **System → Plugins**, select **Install .fyp file** and choose the package. Confirm the sites it needs, fill in the settings and select **Test connection**.

What to do next depends on the extension point:

| Extension point | After installation |
| --- | --- |
| `danmaku` | Nothing else to set. Sources are checked in the order their configurations were added |
| `metadata` | Enabled automatically and placed last among similar sources. Change the order under **Settings → Sources & priority** |
| `backup.target` | Choose it when you create a cloud backup under **System → Maintenance → Backup & restore** |
| `source` | Add a site under **Online media → Sites** and choose the plugin’s name as the type |

## 6. Release a new version

Change `version` in `plugin.json`, add `## <new version>` with the changes to the top of `CHANGELOG.md`, and package the plugin again. Whenever the plugin changes, the version must change too, because that’s all FYMS uses to detect updates.

To let users install your plugin and get updates from the plugins page, publish it to a [plugin repository](../repository/).
