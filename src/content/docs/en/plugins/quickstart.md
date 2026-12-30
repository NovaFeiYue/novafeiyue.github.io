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

Run these commands at the root of [fyms-plugins](https://github.com/NovaFeiYue/fyms-plugins). Keep this directory layout so the editor can find the type definitions.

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
python3 -m http.server 8000 -d plugins/my-danmaku/sample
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
{
  "message": "连接正常，目录里有 1 部作品",
  "message_i18n": { "code": "plugin.text", "texts": {
    "en": "Connected. The catalog has 1 title.",
    "zh-TW": "連線正常，目錄裡有 1 部作品"
  } }
}
> danmaku.match {"title":"示例剧","season":1,"episode":1}
> danmaku.search {"keyword":"示例"}
> danmaku.episodes {"workId":"demo"}
> danmaku.fetch {"episodeId":"demo-1.xml"}
```

You don’t need to restart after changing the code. The next call uses the new version. Output from `log(...)` also appears here. Data in `store` lasts only until you exit.

- Everything after `?` in request URLs is hidden, because it may contain secrets. Times include waiting for rate limits.
- If a result has wrong fields, the tool explains what’s wrong. An error (`错误`) means FYMS can’t read the result and treats the call as failed. A warning (`提醒`) means part of the result is ignored.

To make a single call, use `-call` and `-args`. The tool exits when the call is done, with code 1 if it failed. `-timeout` sets the time limit for a call, 20 seconds by default.

```bash
fp dev plugins/my-danmaku -lan -call danmaku.fetch -args '{"episodeId":"demo-1.xml"}'
```

## 4. Write the code

Keep all four methods in the template. Adjust the matching criteria in `match` and use the commands above to check that `fetch` accepts the returned `id`. The `test` method uses `fyms.t`, so `fp dev` shows both `message` and `message_i18n`. See [Localization](../api/#localization).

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
| `danmaku` | Add a source in the plugin and test the connection. FYMS checks sources in configuration order during local playback |
| `metadata` | Enabled automatically and placed last among similar sources. Change the order under **Settings → Sources & priority** |
| `backup.target` | Select it when scheduling a cloud backup under **System → Maintenance → Backup & restore** |
| `source` | Add a site under **Online media → Sites** and choose the plugin’s name as the type |

## 6. Release a new version

Change `version` in `plugin.json`, add `## <new version>` with the changes to the top of `CHANGELOG.md`, and package the plugin again. Whenever the plugin changes, the version must change too, because that’s all FYMS uses to detect updates.

To let users install your plugin and get updates from the plugins page, publish it to a [plugin repository](../repository/).

## Offline example

Create a `demo` directory and save the following two files in it. This example demonstrates API 1.8 with fixed data. It never connects to a service, updates an account or uploads backups. The URLs illustrate result formats only. Do not install this example on a live server.

### plugin.json

```json
{
  "schema": 1, "id": "example.reference", "version": "1.0.0",
  "name": "API demo", "runtime": "js", "engines": { "host": ">=1.8" },
  "provides": [
    { "type": "danmaku", "api": 1, "options": {} },
    { "type": "metadata", "api": 1, "options": {
      "stableKey": "demo_meta", "label": "Demo", "media": ["movie"],
      "kinds": ["movie"], "lookupKinds": ["tmdb"], "status": true
    } },
    { "type": "backup.target", "api": 1, "options": {} },
    { "type": "ai", "api": 1, "options": {} },
    { "type": "source", "api": 1, "options": {
      "engine": "demo-video", "label": "Demo", "capabilities": ["live_resolve"],
      "fields": [{ "key": "endpoints", "label": "URL", "type": "lines" }]
    } },
    { "type": "music", "api": 1, "options": {
      "stableKey": "demo_audio", "label": "Demo", "types": ["track", "artist", "playlist"],
      "search": ["track"], "mv": { "search": true, "auth": "optional" },
      "browse": [{ "node": "tracks", "label": "Tracks" }],
      "lyrics": { "timing": ["line"], "roles": ["original"] },
      "links": ["files.example.com"],
      "write": ["favorite.track", "playlist.create", "playlist.delete", "playlist.add", "playlist.remove"]
    } },
    { "type": "account", "api": 1, "options": { "label": "Demo", "scopes": ["site"] } }
  ],
  "permissions": { "http": [
    { "hosts": ["files.example.com"], "reason": "Media and backups" },
    { "hosts": ["push.example.com"], "reason": "Sign-in", "ws": true }
  ] },
  "i18n": {
    "zh-CN": { "name": "接口示例", "permissions": { "http": ["媒体与备份", "登录"] },
      "messages": { "ready": "接口 {version}，内容语言 {lang}" } },
    "zh-TW": { "name": "API 示範", "permissions": { "http": ["媒體與備份", "登入"] },
      "messages": { "ready": "API {version}，內容語言 {lang}" } },
    "en": { "name": "API demo", "messages": { "ready": "API {version}, content language {lang}" } }
  }
}
```

### main.js

```js
const ok = data => ({ ok: true, data })
const items = (...items) => ok({ items })
const base = 'https://files.example.com/'
const episode = { id: 'e1', workId: 'w', workTitle: 'Rain', title: 'Rain 1', number: 1 }
const film = { externalId: 'f', name: 'Rain', kind: 'movie' }
const track = { ref: { type: 'track', id: 't' }, title: 'Rain', artists: [{ name: 'Sky' }], mv: 'v' }
const video = { ref: { type: 'mv', id: 'v' }, title: 'Rain', artists: track.artists }
const written = q => ok({ done: q.items.map(item => item.ref.id) })
const expired = () => ok({ step: 'failed', message: 'Expired', expired: true })

definePlugin({
  test(q, ctx) {
    return ok({ message: fyms.t('ready', 'API {version}, content language {lang}',
      { version: ctx.host, lang: ctx.language || 'zh-CN' }) })
  },
  migrate(q) { store.set('schema', q.to); return ok(null) },
  danmaku: {
    match: q => q.title === 'Rain' && q.episode === 1 ? items(episode) : items(),
    search: q => items({ id: 'w', title: 'Rain' }),
    episodes: q => items(episode),
    fetch: q => ok({ comments: [{ timeMs: 800, color: 16777215, text: 'Rain!' }] })
  },
  metadata: {
    search: q => items({ providerId: 'f', title: 'Rain' }),
    get: q => ok({ title: 'Rain', year: 2025 }),
    probe: () => ok({ hit: true }),
    lookup: q => ok({ id: 'f' }),
    status: () => ok({ methods: [] })
  },
  'backup.target': {
    put: q => ok({ uploadId: q.name, request: { url: base + q.name + '.part' } }),
    putDone: q => q.status === 201 ? ok({ remoteId: q.name })
      : { ok: false, error: { code: 'unavailable', message: 'Upload failed' } },
    list: () => items({ remoteId: 'fyms-1.age', name: 'fyms-1.age', size: 16, modifiedAt: 0 }),
    open: q => ok({ request: { url: base + q.remoteId } }),
    remove: q => ok(null)
  },
  ai: {
    models: () => items({ id: 'echo' }),
    chat: q => ok({ text: q.messages[0].content, model: 'echo',
      usage: { input: 0, output: 0 }, finish: 'stop' })
  },
  source: {
    check: q => ok({ ok: true }),
    categories: q => items({ id: '1', name: 'Film' }),
    list: q => ok({ items: [film], end: true }),
    detail: q => ok({ state: 'ok', item: film, playables: [
      { key: 'movie', name: 'Rain', lines: [{ key: 'a', name: 'A', ref: 'f' }] }
    ] }),
    resolve: q => ok({ variants: [{ key: 'a', name: 'A', url: base + 'film.mp4' }] })
  },
  music: {
    search: q => items(q.type === 'mv' ? video : track),
    searchAll: q => ok({ tracks: [track] }),
    suggest: q => items('Rain'),
    hot: () => items({ text: 'Rain' }),
    get: q => ok(q.ref.type === 'mv' ? video : track),
    getTracks: q => items(track),
    children: q => items(q.relation === 'mvs' ? video : track),
    browse: q => items(track),
    image: q => ok({ url: q.url }),
    resolve: q => ok({ variants: [{ key: 's', tier: 'standard', label: 'Standard', url: base + 't.mp3' }] }),
    resolveMv(q) {
      if (q.height < 720 || (q.exclude || []).includes('v720'))
        return ok({ variants: [], denied: { reason: 'other', message: 'No match' } })
      return ok({ variants: [{ key: 'v720', height: 720, url: base + 'v.mp4' }] })
    },
    lyrics: q => ok({ documents: [] }),
    match: q => ok({ results: q.items.map(() => ({ items: [track] })) }),
    parseLink: q => ok({ ref: track.ref }),
    favorite: written, isFavorite: q => ok({ ids: [] }),
    playlistCreate: q => ok({ ref: { type: 'playlist', id: 'p' } }),
    playlistDelete: q => ok(null),
    playlistAdd: written, playlistRemove: written
  },
  account: {
    methods: () => items({ id: 'demo', kind: 'qrcode', label: 'Demo' }),
    start(q, ctx) {
      return ok({ step: 'form', form: [], state: 'first',
        submit: 'Continue', action: { key: 'resend', label: 'Retry', waitMs: 60000 } })
    },
    poll(q) {
      if (q.input && q.input.resend === '1') return ok({ step: 'waiting', state: q.state })
      return expired()
    },
    status: () => ok({ state: 'expired' }),
    refresh: () => ({ ok: false, error: { code: 'auth_required', message: 'Sign in' } }),
    logout: () => ok(null)
  }
})
```

### Run each method

From the parent directory of `demo`, run these commands. The checks mention the missing README and changelog. Both are optional.

```bash
fp check demo
fp dev demo
```

Paste these calls at the debug prompt. `test` shows the API version and server content language. `music.resolveMv` returns a 720p URL. The last call, `account.refresh`, deliberately returns `auth_required` to demonstrate an expired sign-in. Type `quit` to exit.

```text
test
migrate {"from":1,"to":2}
danmaku.match {"title":"Rain","episode":1}
danmaku.search {"keyword":"Rain"}
danmaku.episodes {"workId":"w"}
danmaku.fetch {"episodeId":"e1"}
metadata.search {"media":"movie","title":"Rain","secondary":false}
metadata.get {"media":"movie","id":"f","secondary":false}
metadata.probe
metadata.lookup {"kind":"tmdb","id":"1"}
metadata.status
backup.target.put {"name":"fyms-1.age","size":16}
backup.target.putDone {"name":"fyms-1.age","uploadId":"fyms-1.age","status":201,"headers":{}}
backup.target.list
backup.target.open {"remoteId":"fyms-1.age"}
backup.target.remove {"remoteId":"fyms-1.age"}
ai.models
ai.chat {"messages":[{"role":"user","content":"Rain"}],"temperature":0,"maxTokens":32}
source.check {"site":{"endpoint":"https://files.example.com"}}
source.categories {"site":{"endpoint":"https://files.example.com"}}
source.list {"site":{"endpoint":"https://files.example.com"},"page":1}
source.detail {"site":{"endpoint":"https://files.example.com"},"id":"f"}
source.resolve {"site":{"endpoint":"https://files.example.com"},"id":"f","episode":"movie","lines":[{"key":"a","name":"A","ref":"f"}]}
music.search {"query":"Rain","type":"mv","limit":5}
music.searchAll {"query":"Rain","limit":5}
music.suggest {"query":"R"}
music.hot
music.get {"ref":{"type":"mv","id":"v"}}
music.getTracks {"items":[{"id":"t"}]}
music.children {"ref":{"type":"artist","id":"a"},"relation":"mvs","limit":5}
music.browse {"node":"tracks","limit":5}
music.image {"url":"https://files.example.com/t.jpg"}
music.resolve {"ref":{"type":"track","id":"t"},"tier":"standard"}
music.resolveMv {"ref":{"type":"mv","id":"v"},"height":1080}
music.lyrics {"ref":{"type":"track","id":"t"}}
music.match {"items":[{"title":"Rain","artists":["Sky"]}]}
music.parseLink {"url":"https://files.example.com/t"}
music.favorite {"items":[{"ref":{"type":"track","id":"t"}}],"on":true}
music.isFavorite {"items":[{"ref":{"type":"track","id":"t"}}]}
music.playlistCreate {"title":"Rain"}
music.playlistAdd {"ref":{"type":"playlist","id":"p"},"items":[{"ref":{"type":"track","id":"t"}}]}
music.playlistRemove {"ref":{"type":"playlist","id":"p"},"items":[{"ref":{"type":"track","id":"t"}}]}
music.playlistDelete {"ref":{"type":"playlist","id":"p"}}
account.methods
account.start {"method":"demo"}
account.poll {"state":"first","input":{"resend":"1"}}
account.poll {"state":"first","input":{}}
account.status
account.logout
account.refresh
```
