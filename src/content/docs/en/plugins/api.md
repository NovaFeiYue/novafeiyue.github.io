---
title: API reference
description: Plugin manifest, settings, methods and results for each extension point, available functions and runtime limits.
editUrl: https://github.com/NovaFeiYue/fyms-plugins/blob/main/docs/api.md
---

This page explains the fields and limits of the plugin API. The complete definitions are in the type file [index.d.ts](https://github.com/NovaFeiYue/fyms-plugins/tree/main/sdk/index.d.ts), which your editor reads to offer completion.

The current host API is 1.8. Set `engines.host` to the earliest version your plugin can run on, for example `"host": ">=1.8"`. Keep `api: 1` for each extension point. You can target an earlier host if you provide fallbacks. Extension points are experimental and their fields may change.

## API versions

| Version | Additions |
| --- | --- |
| 1.0 | Danmaku, metadata, backup storage, top-level methods and basic host functions |
| 1.1 | Online sources, `crypto.hmac`, `notAsked` and rate bucket `minGapMs` |
| 1.2 | Music, accounts, the `credential` global, binary requests and responses, manual redirects, byte, compression and encryption functions |
| 1.3 | AI, music `image`, `perInstance`, `fillOnly` and artist aliases |
| 1.4 | Music video search, details, artist listings and playback URLs via `mv` and `resolveMv` |
| 1.5 | WebSocket permission and `ws` functions for sign-in, plus `expired` for an expired QR code |
| 1.6 | A successful call made with an account can return a replacement `credential` alongside `data` |
| 1.7 | `ctx.host`, sign-in form `submit` and `action`, forms without input fields |
| 1.8 | Localized manifests and documentation, `i18n.<locale>.messages`, `fyms.t` and `ctx.language` |

The [offline example](../quickstart/#offline-example) includes a manifest, implementation and sample calls for all seven extension points. The permissions below apply to every method of the corresponding extension point.

| Methods | Permissions and limits |
| --- | --- |
| `test`, `migrate`, `fyms.t`, `store`, `html` | Local operations need no additional grant. `store` uses the configuration’s quota |
| `danmaku`, `metadata`, `ai`, `backup.target` | Declare the extension in `provides`. Allow the hosts for API calls and file transfers. `metadata.status` can only read stored state and cannot access the network |
| `source` | Each call allows `site.endpoint` and uses storage scoped to the site |
| `music` | Set `auth` per method, `mv.auth` for video. Writes require `write` and sign-in. Allow audio, video and cover hosts too |
| `account` | An administrator signs in. Only `start` and `poll` can use an approved WebSocket |

All calls to `http.fetch` follow the [website and local network permissions](../permissions/). Local computation, encoding, decoding and logging need no additional grant.

## Package

A `.fyp` file is a zip archive created with `fp pack`. `fp` is the alias defined in [Your first plugin](../quickstart/#set-up-your-environment).

| File | Description |
| --- | --- |
| `plugin.json` | Required. The manifest |
| `main.js` | Required. The code, a plain script in UTF-8. `import` and `export` aren’t available |
| `README.md` | Instructions, shown on the plugin’s page. Markdown headings, lists, tables, links, code and bold are supported. HTML tags are shown as text, images aren’t shown, and links must be full `http` or `https` URLs |
| `CHANGELOG.md` | Changes, with a section for each version. The heading is the version number, newest first |
| `icon.png` | Plugin icon. See [Icon](#icon) |

Packages are limited to 5 MiB compressed, 20 MiB unpacked and 64 files.

## Icon

`icon.png` is optional. Without it, the default icon is used. Icons appear in the plugin list, on the plugin’s page and under **Discover**, as small as 24 pixels.

- Use a square PNG, ideally 192×192 and a few KB. The maximum is 256 KB and 1024 pixels per side.
- Include a rounded background with transparent corners. The corner radius should be about 22% of the side. The background fills the image, and the symbol takes up about 60%.
- Keep the symbol simple, with slightly thick lines, so it’s recognizable at 24 pixels on both dark and light backgrounds. Don’t include text.
- Don’t use other people’s trademarks without permission.

The templates come with a default icon. Replace it before you publish. The SVG sources and build script for the official icons are in the [icons directory of the plugin repository](https://github.com/NovaFeiYue/fyms-plugins/tree/main/icons), and you can use them as a starting point.

## Manifest

```json
{
  "schema": 1,
  "id": "alex.danmaku",
  "name": "My danmaku",
  "version": "1.0.0",
  "description": "A one-line description",
  "author": "Alex",
  "homepage": "https://example.com",
  "runtime": "js",
  "engines": { "host": ">=1.0" },
  "instances": "multiple",
  "provides": [{ "type": "danmaku", "api": 1, "options": {} }],
  "permissions": { "http": [{ "hosts": ["api.example.com"], "reason": "get danmaku" }], "store": { "maxMb": 20 } },
  "limits": { "memoryMb": 128, "buckets": { "default": { "everyMs": 500, "burst": 4 } } },
  "settings": [],
  "dataVersion": 1
}
```

`schema`, `id`, `name`, `version`, `runtime`, `engines` and `provides` are required. Everything else is optional. Unknown fields are ignored, and `fp check` warns about them.

| Field | Description |
| --- | --- |
| `schema` | Always 1 |
| `runtime` | Always `js` |
| `name`, `description`, `author`, `homepage` | Shown to users. The name can have up to 40 characters, the description up to 200 |
| `id` | Lowercase letters, digits and hyphens, in 2 to 4 parts separated by dots, up to 64 characters. Can’t be changed after publishing |
| `version` | Three numbers separated by dots, such as `1.10.0` |
| `engines.host` | Required API version, such as `>=1.0`. If FYMS is too old, the plugin can’t be installed and the user is asked to update |
| `instances` | With `multiple`, users can create several configurations, for example for two accounts. The default is `single` |
| `provides` | Extension points used. Each can be declared once. See [Extension points](#extension-points) |
| `permissions` | See [Permissions](../permissions/) |
| `limits.memoryMb` | Memory limit, 64 to 128, 128 by default |
| `limits.buckets` | Rate limit buckets. `everyMs` is the average interval between requests, `burst` is how many can be sent in a row, and `minGapMs` is the minimum time between two requests (optional, requires API 1.1). Requests without a bucket use the one named `default` |
| `dataVersion` | Version of the data in `store`. Increase it by 1 when the format changes, and implement `migrate` |
| `replacedBy` | Optional. If this plugin has been merged into another, the `id` of the new one. The old plugin no longer appears under **Discover**. Installed copies keep working, and users are asked to switch. Older versions of FYMS ignore this field |
| `i18n` | Since 1.8, translated fields and messages by locale. See [Localization](#localization) |

## Settings

Each item in `settings` appears as an input field. Your code reads it with `config.<key>`.

| Field | Description |
| --- | --- |
| `key` | Starts with a lowercase letter and contains only lowercase letters, digits and underscores, up to 40 characters. Don’t change its meaning after publishing. Use a new name instead |
| `label`, `help`, `placeholder` | Name, help text and example in the input field |
| `type` | Type of the setting. See the next table |
| `required` | Whether the setting must be filled in. Until it is, the plugin shows **Setup required** and isn’t called |
| `default` | Default value. Not allowed for `secret` |
| `advanced` | Whether to place it under **Advanced** |
| `options` | Choices for `select`: `[{ "value": "a", "label": "Option A" }]` |
| `min`, `max`, `maxLength` | Range of a number, and maximum length of a text. Without `maxLength`, a text can have up to 4000 characters |
| `showWhen` | Show this setting only if another one has a certain value: `{ "key": "source", "equals": "server" }` |

| Type | Value |
| --- | --- |
| `text` | Text |
| `secret` | Text. Stored encrypted and not shown on the page |
| `url` | An `http` or `https` address. The plugin may reach it automatically |
| `lines` | Array of texts, one per line |
| `select` | `value` of the selected option |
| `bool` | Boolean, false if not set |
| `number` | Number |
| `duration` | Number of seconds |
| `size` | Number of bytes |
| `json` | Any JSON |

Settings with no value and no default don’t appear in `config`.

## Localization

In API 1.8, `fyms.t(code, text, values?)` returns a string. Use a fixed message ID for `code` and the fallback text for `text`. The optional `values` object maps placeholders to strings, numbers or arrays of strings. No permission is required.

```js
const message = fyms.t('ready', 'API {version}, content language {lang}',
  { version: ctx.host, lang: ctx.language || 'zh-CN' })
```

Put translations under `i18n` in `plugin.json`, keyed by `zh-CN`, `zh-TW` or `en`. This fragment works with `test` in the offline example.

```json
{
  "i18n": {
    "zh-CN": { "messages": { "ready": "接口 {version}，内容语言 {lang}" } },
    "zh-TW": { "messages": { "ready": "API {version}，內容語言 {lang}" } }
  }
}
```

| Field within a locale | Text to translate |
| --- | --- |
| `name`, `description` | Name and description, up to 60 and 300 characters respectively |
| `settings.<key>`, `fields.<key>` | `label`, `help`, `placeholder` and `options.<value>` for settings and online site fields |
| `permissions.http`, `permissions.anyHost` | An array of reasons in the original order, and a separate reason for any host |
| `provides.<type>`, `browse.<node>` | Extension and music browse node labels |
| `messages.<code>` | Plain text up to 500 characters. Missing IDs or arguments fall back to the original |

- Use a literal ID starting with a lowercase letter, followed by lowercase letters, digits, underscores or dots so `fp check` can find it. Use `{count}` in the original. Translations also support `{count:number}` and `{count|song|songs}`.
- The viewer’s locale selects prompts, labels and errors. `ctx.language` is the server’s content language for requests such as film titles. Keep names supplied by users and upstream services unchanged.
- FYMS generates the `message_i18n` shown in `fp dev`. Pass the string to `new Error` or `store` intact. Never compare, truncate or use it as a key. Translate full sentences and pass nested messages as arguments. Sign-in `state`, logs and HTTP requests keep only the original.
- Older hosts ignore `i18n`. If `typeof fyms === 'undefined'`, substitute placeholders in the original yourself. Avoid sibling keys that differ only in case.
- Package `README.en.md`, `README.zh-TW.md`, `CHANGELOG.en.md` and `CHANGELOG.zh-TW.md` beside the originals. Use version numbers as changelog headings. `fp check` reports missing translations.

## Parameters and results

```js
definePlugin({
  danmaku: { search(q, ctx) { return { ok: true, data: { items: [] } } } },
  test(q, ctx) { return { ok: true, data: { message: ctx.host || 'OK' } } },
})
```

The first parameter contains the input for the call. The second, `ctx`, has these fields:

| Field | Description |
| --- | --- |
| `purpose` | Why the method is called. `interactive` means a user is waiting, `background` is a background task, `probe` is a connection test, and `inspect` only reads state the plugin has stored. Network access isn’t available during `inspect` |
| `deadlineMs` | When the call must be finished, as Unix time in milliseconds. After that, it’s aborted |
| `attempt` | Number of the attempt |
| `instanceId`, `callId` | IDs of the configuration and the call |
| `host` | Host API version string, e.g. `1.8`. Available since 1.7 |
| `language` | Server content language, available since 1.8 |
| `account` | `{ id, scope }` for calls made with an account, since 1.2 |

A method returns one of the following. It can also be an `async` function:

```js
return { ok: true, data: { items: [] } }
return { ok: false, error: { code: 'not_found', message: 'An explanation for the user' } }
```

Throwing an error with a `code` has the same effect as returning a failure:

```js
throw Object.assign(new Error('The access token is wrong'), { code: 'auth_required' })
```

A successful result can also include:

| Field | Description |
| --- | --- |
| `cache` | `{ store, maxAgeSec }`, where and for how long the content may be cached. `store` is `none`, `memory` or `disk`. Used for danmaku `fetch` and music sources. Danmaku are saved for longer only with `disk`, up to 30 days. Without it, they’re kept for 7 days, or 6 hours for new releases |
| `degraded` | If true, the result came from a fallback and can be retried later |
| `warnings` | Array of warnings |
| `credential` | Replacement credential since 1.6. See Accounts |

## Error codes

| Code | Use it when |
| --- | --- |
| `not_found` | The other side clearly says the content doesn’t exist. **This result is cached for a while, so don’t use it for failed requests** |
| `rate_limited` | Too many requests. Set the waiting time with `retryAfterMs`, and the configuration is paused until then, or for 1 minute if it’s missing. If only the plugin’s own rate limit was used up and nothing was sent, add `notAsked: true` and the configuration isn’t paused (requires API 1.1) |
| `auth_required` | The key is missing or wrong |
| `auth_expired` | The sign-in has expired |
| `forbidden` | Access was denied, or permission is missing |
| `region_blocked` | Not available in this region |
| `unavailable` | Temporarily unavailable, including unreachable sites, 5xx responses and content that can’t be parsed |
| `invalid_config` | The settings are wrong |
| `unsupported` | This kind of request isn’t supported |
| `internal` | An error in the plugin itself. Errors without a `code` are treated like this |

`message` is shown to users. Explain the problem and what to do about it, avoid technical terms and don’t include secrets.

If a configuration returns `unavailable` or `internal` 5 times in a row, it’s paused, first for 1 minute and at most for 30. It resumes when the user changes its settings or a connection test succeeds.

## Top-level methods

- `test(q, ctx)`: Called when the user selects **Test connection**. It must return within 20 seconds. On success, `data` is `{ message: 'Connected' }`. Send a real request here so that a wrong key is detected. If the configuration has a signed-in account, `credential` is available too, and the test should notice an expired sign-in.
- `migrate(q, ctx)`: When `dataVersion` has increased, the new version’s code is called once for each configuration during the update, with `q` set to `{ from, to }`. Read the old data from `store` and write the new data. If this fails, the plugin isn’t updated and the old data is kept. On success, return `{ ok: true, data: null }`.

## Extension points

### Danmaku, `danmaku` version 1

Set `options` to `{}`. During playback, matching and fetching together may take up to 40 seconds. After 5 seconds, playback starts and danmaku appear once they’re ready, so return as soon as you can. When a user searches by hand, each call may take up to 10 seconds.

| Method | Parameters | `data` in the result |
| --- | --- | --- |
| `match` | `{ title, originalTitle?, year?, season?, episode?, durationMs?, fileName?, externalIds? }` | `{ items: Episode[] }` |
| `search` | `{ keyword, cursor? }` | `{ items: Work[], next? }` |
| `episodes` | `{ workId, cursor? }` | `{ items: Episode[], next? }` |
| `fetch` | `{ episodeId }` | `{ comments: Comment[] }` |

- Work: `{ id, title, type?, year?, episodeCount? }`.
- Episode: `{ id, workId, workTitle, title, season?, number? }`. `number` is the number of a regular episode. Leave it out for specials.
- Comment: `{ timeMs, mode?, color, text }`. `mode` is `scroll`, `top` or `bottom`, and scrolls by default. `color` is an integer. White is 16777215.
- `match` returns only episodes you’re sure about. If you aren’t, return an empty list and let the user choose. Movies have no `season` or `episode`. `externalIds` looks like `{ tmdb: '843' }`.
- `id` is stored and used again later, so it must never change.
- If there’s another page, return `next`. It’s passed back unchanged as `cursor` in the next call.

### Metadata, `metadata` version 1

```json
{
  "type": "metadata", "api": 1,
  "options": { "stableKey": "my_source", "label": "My source", "kinds": ["movie", "series", "anime"], "media": ["movie", "series"] }
}
```

| Option | Description |
| --- | --- |
| `stableKey` | ID of the source. Starts with a lowercase letter and has 2 to 32 characters. It’s written to titles’ metadata and can’t be changed after publishing |
| `label` | Required. Name of the source, up to 20 characters |
| `media` | Required. Supported media: `movie` and `series`. `media` in a call is always one of the values declared here |
| `kinds` | Titles the source is used for by default. `movie` covers all movies, including animated ones. `anime` covers animated series, recognized by Chinese words for animation in the library, folder or file name. `series` covers all other shows. Optional for image-only sources, required otherwise |
| `searchIgnoresYear` | Media whose search results don’t depend on the year, such as `["series"]`. FYMS then doesn’t search again just because the year differs. `year` is still passed in |
| `tmdbBridge` | Which title to look up on TMDB after a match. If TMDB has it, TMDB’s result takes priority: `none`, `title` or `originalTitle`, `none` by default. You don’t need this if `externalIds` contains `tmdb`, because FYMS then uses that ID directly |
| `aliasCheck` | If a search is inconclusive, get the aliases of the candidates and check again. The format is `{ "maxYearDiff": 1, "withoutYear": true, "limit": 1 }`: the largest difference in years (0 to 3), whether to check when the folder name has no year, and how many candidates to check (1 to 5). Each one needs an extra call to `get`, whose `aliases` are used. No check if missing |
| `lookupKinds` | Sites whose IDs you can translate into your own, such as `["tmdb", "imdb"]`, up to 10. If declared, you must implement `lookup` |
| `imagesOnly` | The source provides only images and isn’t used to identify titles. If `true`, don’t declare `kinds`. `get` may leave out `title` |
| `status` | `true` if you implement the `status` method |

A call may take up to 20 seconds while a user is waiting and 40 seconds in the background, including time spent waiting for rate limits.

| Method | Parameters | `data` in the result |
| --- | --- | --- |
| `search` | `{ media, title?, originalTitle?, year?, secondary }` | `{ items: Candidate[] }` |
| `get` | `{ media, id, secondary }` | The title’s metadata |
| `probe` (optional) | `{}` | `{ hit }` |
| `lookup` (optional) | `{ kind, id }` | `{ id }` |
| `status` (optional) | `{}` | `{ methods: [{ name, coolUntil?, lastError? }] }` |

- A candidate needs `providerId` and `title`. Candidates without `providerId` are dropped. `originalTitle`, `aliases`, `year` and `externalIds` improve matching. FYMS decides whether a candidate is the right title, so return everything that might be.
- Metadata must include `title`. `premiered` looks like `2024-05-01`, and `rating` is between 0 and 10. See the type file for all fields.
- `countries` lists the countries or regions of production as Chinese names, English names or two-letter codes, such as `["Japan", "US"]`. FYMS normalizes them. Older versions ignore this field, and it doesn’t prevent installation.
- IDs and years must have the right type: `providerId` is text, `year` is an integer. If a type is wrong, the whole result can’t be read and the call counts as failed.
- Keys in `externalIds` can be `tmdb`, `imdb`, `tvdb` or the `stableKey` of another metadata source. All values are text. For `tmdb`, give only the number. Whether it’s a movie or a show follows from `media`.
- If `secondary` is true, the call only adds details for another source. Send the requests needed for the search as usual, but you can skip those that only fill in extra fields.
- You don’t need to cache search results. FYMS caches them for 7 days, or 1 day if nothing was found.
- `probe` looks up a title that certainly exists and returns whether it was found. After several searches in a row with no result, FYMS uses it to tell whether there really are none or the site is blocking requests.
- `lookup` converts an ID of the given `kind` into your own. If you can’t, return an empty `id`. The ID you return is passed to `get` unchanged.
- `status` is for sources with several request methods that can be paused separately. It can only read from `store`. Writing and deleting throw `forbidden`, and there’s no network access. `coolUntil` is when the pause ends, as Unix time in milliseconds. Don’t return the remaining time, because the result is cached for 30 seconds.

### Backup storage, `backup.target` version 1

Set `options` to `{}`. Define the methods under `'backup.target'`, in quotes. Files are encrypted before they’re transferred. FYMS sends and receives them directly, not through the plugin.

| Method | Parameters | `data` in the result |
| --- | --- | --- |
| `put` | `{ name, size }` | `{ request, uploadId }` |
| `putDone` | `{ uploadId, name, status, headers }` | `{ remoteId }` |
| `list` | `{ cursor? }` | `{ items: [{ remoteId, name, size, modifiedAt }], next? }` |
| `open` | `{ remoteId }` | `{ request }` |
| `remove` | `{ remoteId }` | `null` |

- `request` is `{ method?, url, headers? }`. Without `method`, uploads use PUT and downloads use GET. The address must be one the plugin may reach. Uploads don’t follow redirects.
- `status` in `putDone` is the status code from the server. 0 means the upload didn’t finish. In that case, clean up the incomplete file and return an error.
- Never leave a partial file that looks complete. Upload under a temporary name, check the size in `putDone`, then rename it.
- `list` returns only files whose names start with `fyms-` and end with `.age`. `modifiedAt` is Unix time in milliseconds, or 0 if unknown.

When you debug `put` and `open` with `fp dev`, you see the addresses the plugin returns, but no files are transferred.

### Large language models, `ai` version 1

Set `options` to `{}` and `engines.host` in the manifest to `>=1.3`. The plugin sends requests to the model and returns the result and token usage. FYMS takes care of prompts, the daily limit and checking the results.

| Method | Parameters | `data` in the result |
| --- | --- | --- |
| `chat` | `{ messages: [{ role, content }], schema?, maxTokens, temperature }` | `{ text, model, usage: { input, output, cost? }, finish }` |
| `models` | `{}` | `{ items: [{ id }] }`, to help users fill in the settings |

- `finish` is `stop` (finished normally), `length` (cut off at the limit) or `refused` (the model or provider declined to answer). **If the answer was refused, return `refused` and don’t throw an error.** Otherwise it counts as a failure and the configuration is paused.
- If `schema` is given, `text` must be JSON that matches it. If the model doesn’t support that, describe the format in the prompt.
- Use the provider’s numbers for `usage`. If there are none, return 0 and FYMS estimates them. `cost` is the cost of the call. You can calculate it only if the user entered prices. The currency is up to the user.
- The time limit is 20 seconds while a user is waiting and 120 seconds for background tasks. `http.fetch` times out after 30 seconds by default, so set `timeoutMs` according to `ctx.deadlineMs`.
- Return `auth_required` for a wrong key, `forbidden` if the balance is used up, and `invalid_config` for a wrong model name. These errors appear on the dashboard, and background tasks pause until the user deals with them.

### Online sources, `source` version 1

```json
{
  "type": "source", "api": 1,
  "options": {
    "engine": "my-engine", "label": "My API", "capabilities": ["live_resolve"],
    "fields": [{ "key": "endpoints", "label": "Site addresses (one per line)", "type": "lines" }]
  }
}
```

The plugin provides an engine. Users add the actual sites under **Online media** and choose this engine as the type.

| Option | Description |
| --- | --- |
| `engine` | ID of the engine. It’s saved with each site and can’t be changed after publishing. Lowercase letters, digits and hyphens, up to 32 characters. If two installed plugins use the same ID, only the one installed first works |
| `label` | Name, up to 20 characters |
| `fields` | Fields in the site form, similar to [settings](#settings). Only `text`, `lines`, `bool`, `select` and `json` are supported. `endpoints` is required. `endpoints`, `referer`, `user_agent`, `publish_pages` and `auto_discover_mirrors` are built-in site fields. All others belong to the plugin and are saved in `site.config` |
| `capabilities` | What the sites support. See the next table. None if missing |

| Capability | Meaning |
| --- | --- |
| `live_resolve` | Call `resolve` for the address when playback starts. The result is cached only briefly. Without it, `ref` is the playback address and `resolve` isn’t called |
| `category_search` | Search within a category is supported. Without it, `keyword` and `category` are never passed together |
| `time_filter` | `list` supports `updatedWithinHours` and returns only recently updated titles |
| `list_lacks_detail` | Lists have no overviews, so details are read title by title in the background |
| `detail_decides_kind` | Lists don’t tell movies from shows. The details decide |
| `stable_line_keys` | The `key` of each stream never changes, so it can be used for availability statistics |
| `client_direct` | Playback addresses need no special headers, and players can open them directly |
| `publish_pages` | Users can enter a page that announces new addresses, which are then found automatically. `check` decides whether an address works |
| `incremental_page_cap` | Incremental syncs read only the first few pages |
| `web_line_detection` | Some streams are web pages, not videos, and have to be detected first |
| `patient_catalog` | The sites are usually slow, so wait longer when a title is opened |
| `skip_people_default` | Actors aren’t imported by default. Users can turn this on in the site’s settings |
| `retry_playback` | If there’s no playback address, read the title once more and try again |

| Method | Parameters | `data` in the result |
| --- | --- | --- |
| `check` | `{ site }` | `{ ok }`, whether the address is a working site. Used to check newly found mirrors |
| `categories` (optional) | `{ site }` | `{ items: [{ id, name, aggregate?, kind? }] }`. Not called if the site’s settings already list categories |
| `list` | `{ site, category?, keyword?, page, updatedWithinHours? }` | `{ items, page?, pageCount?, total?, end? }`. `end` is true on the last page |
| `detail` | `{ site, id }` | `{ state, item, playables }`. See below for `state` |
| `resolve` | `{ site, id, episode, lines }` | `{ variants: [{ key, name, url, codec?, headers? }] }`. An empty array means no stream is available |

- `site` is `{ id, endpoint, referer, userAgent, categories, config }`. `endpoint` has no trailing slash. `config` holds the form fields that belong to the plugin.
- A title needs `externalId`, `name` and `kind` (`movie` or `series`). Optional fields are `year`, `categoryId`, `categoryName`, `poster: { url }`, `summary`, `region`, `remarks`, `upstreamUpdatedAt`, `episodeCount`, `seasonCount`, `actors`, `directors`, `tags`, `code`, `studio`, `releaseDate`, `rating` and `runtimeSeconds`.
- `playables` is `[{ key, name, lines: [{ key, name, codec?, ref? }] }]`. `key` is `movie` for movies and `e1` or `s2e3` for episodes. The plugin decides what `ref` contains. It’s passed back unchanged when the playback address is needed. Without `live_resolve`, it is the playback address.
- Each call handles only the address in `site.endpoint`. FYMS switches between mirrors. That address is allowed automatically, doesn’t need to be declared in the manifest, and may redirect to other public domains.
- Each site has its own `store`. If one site has a problem, only that site is paused.
- Empty `items` from `list` means the category has no more content. If the request failed, throw an error and don’t return an empty array. Return the requested page number. For a request past the end, you can return the last page number with an empty array and either `end: true` or a matching `pageCount`.
- FYMS tries another mirror for a wrong page number, details for the wrong title or a blank title. It treats nonempty lists of categories, episodes or streams with no valid entries as failures. Invalid ratings, durations and dates are left blank so the rest of the page can sync.

**Always distinguish “this title isn’t on the site” from “the site has a problem”.** Otherwise titles are wrongly marked as removed:

| Situation | Return | What FYMS does |
| --- | --- | --- |
| The site clearly says the title doesn’t exist | `state: 'missing'` | Marks it as removed after at least 3 results more than a day apart in total |
| The page returns 404 or 410 | Error `not_found` | Same as above for details. For lists, no more content from page 2 on |
| The site returns nothing, or metadata without episodes | `state: 'empty'`, with `item` if there’s metadata | Keeps the existing metadata |
| No connection, 5xx, content that can’t be parsed, or a verification page | Error `unavailable` | Switches to the next mirror without pausing the site |

When you debug with `fp dev`, include the site address in the parameters, for example `source.list {"site":{"endpoint":"https://example.com"},"page":1}`. The other fields are filled in for you.

### Music, `music` version 1

Requires API 1.2.

```json
{
  "type": "music", "api": 1,
  "options": {
    "stableKey": "my_music", "label": "My music",
    "types": ["track", "album", "artist", "playlist", "chart", "radio"],
    "search": ["track", "album", "artist", "playlist", "lyric"],
    "browse": [
      { "node": "charts", "label": "Charts" },
      { "node": "my.liked", "label": "Liked", "auth": "required" }
    ],
    "auth": { "resolve": "optional" },
    "write": ["favorite.track"],
    "lyrics": { "timing": ["line", "word"], "roles": ["original", "translation", "romanization"] },
    "links": ["music.example.com"],
    "maxCache": { "audioDays": 30, "imageDays": 90, "lyricsDays": 90, "catalogHours": 24 }
  }
}
```

FYMS requests content as it’s needed. It never fetches the whole catalog or pages through to the end on its own.

| Option | Description |
| --- | --- |
| `stableKey` | ID of the source, in the same format as for metadata. Can’t be changed after publishing. FYMS derives song IDs from `stableKey`, the type and `ref.id`, so favorites and playlists still work after reinstalling the plugin, switching accounts or adding configurations |
| `label` | Name, up to 20 characters |
| `perInstance` | If `true`, each configuration is a separate source with its own name, for plugins where a configuration is a server. If missing, configurations are accounts of the same source with the same content, and the next is used when one fails. Can’t be changed after publishing. Requires API 1.3 |
| `fillOnly` | If `true`, the source only adds lyrics and covers to songs from other sources, for lyrics sites and others that don’t play music. It doesn’t appear in search, browsing or the list of sources. See “Only adding lyrics and covers” below. Requires API 1.3 |
| `types` | Types of content returned. If the plugin only imports playlists from links, use an empty array and implement `parseLink` |
| `search` | Types that can be searched. `lyric` searches by lyrics and also returns songs |
| `browse` | Places to browse. See below |
| `auth` | Whether each method needs an account: `none` (default), `optional` or `required`. Write operations always need one and don’t have to be declared |
| `write` | Supported write operations: `favorite.track`, `favorite.album`, `favorite.artist`, `favorite.playlist`, `playlist.create`, `playlist.delete`, `playlist.add`, `playlist.remove` |
| `lyrics` | Supported kinds of lyrics. Leave it out if there are none |
| `mv` | Music videos since 1.4. Requires `resolveMv` |
| `links` | Sites whose links you can parse, in the same format as site permissions |
| `maxCache` | Omit `audioDays` or set it to 0 to prevent disk storage. A positive value lets administrators opt to keep audio indefinitely. Other limits can only be shortened |

For methods with `auth` set to `none`, FYMS doesn’t pass an account, and the results can be shared by all users. Use `none` for everything that works without signing in.

**Private playlists of an account must not reach other users.** If `get`, `children` or `parseLink` is `optional` and a user who may not see the account’s personal content opens a playlist, FYMS doesn’t pass the account and `credential` is `null`. If the service then says the playlist is private, missing or needs a sign-in, you can throw `forbidden`, `not_found` or `auth_required`. FYMS won’t mark the playlist as removed. With `required`, the account is always passed and the plugin itself must make sure no private playlists are returned. Don’t use `required` where `optional` works.

FYMS downloads covers and audio according to the site permissions in the manifest, so declare their domains in `permissions.http` too.

Cover addresses are saved in the database and must not contain sign-in information. If downloading an image needs a sign-in, put a permanent address without it in `cover.url` and implement `image`. FYMS calls it before downloading to get the actual address, uses that once and doesn’t save it. Requires API 1.3.

| `node` | Content |
| --- | --- |
| `home`, `charts` | Recommendations and all charts, returned as `sections` |
| `playlists`, `artists`, `albums`, `tracks` | Playlists, artists, new albums and new songs, with categories in `filters` |
| `radios` | Radio |
| `my.liked`, `my.playlists`, `my.albums`, `my.artists`, `my.daily`, `my.recent`, `my.radio` | Personal content requires `auth: "required"`. Hidden from everyone by default. An administrator can make it visible to themselves or everyone |

| Method | Implement it if | Time limit |
| --- | --- | --- |
| `search`, `get`, `children`, `resolve` | `types` isn’t empty and `fillOnly` isn’t set | 8, 10, 10 and 8 seconds |
| `browse`, `lyrics`, `parseLink` | The matching option is declared | 10, 10 and 8 seconds |
| `resolveMv` | Declares `mv` | 8 seconds |
| `searchAll`, `suggest`, `hot`, `getTracks`, `match`, `image` | Optional | 5, 5, 5, 15, 8 and 5 seconds |
| `favorite`, `isFavorite`, `playlistCreate`, `playlistDelete`, `playlistAdd`, `playlistRemove` | The matching `write` operation is declared | 10 seconds |

**Only adding lyrics and covers**: Set `"fillOnly": true` and `"types": ["track"]` in the manifest and declare `lyrics`. You must implement `match` and `lyrics`, but not `get`, `children` or `resolve`.

- FYMS first calls `match` with the title, artist and duration, picks the same song from the results, and then calls `lyrics` with its `ref`. Results of `match` must therefore include `artists` and `durationMs`. Songs count as the same only if their durations differ by no more than 3 seconds.
- For local songs without lyrics, sources are checked in the order set by the administrator. For online songs, these sources are used only if the song’s own source has no lyrics.
- If you can also provide album covers and artist images, declare `album` and `artist` in `search` and implement `search`.
- `mv`, `browse`, `links`, `write` and `perInstance` can’t be declared.

`ref` is `{ type, id }`, `target` is `{ ref, hint? }`, and an `entity` has at least `ref` and `title`. The table lists `q` and the successful `data`. A question mark marks optional fields. These methods date from 1.2 except `image` (1.3) and `resolveMv` (1.4).

| Method | Parameters | Result |
| --- | --- | --- |
| `search` | `{ query, type, limit, cursor? }` | `{ items: entity[], next?, total?, filters?, sorts? }` |
| `searchAll` | `{ query, limit }` | `{ best?, tracks?, albums?, artists?, playlists? }` |
| `suggest` | `{ query }` | `{ items: string[] }` |
| `hot` | `{}` | `{ items: [{ text, note? }] }` |
| `get` | `target` | `entity` |
| `getTracks` | `{ items: [{ id, hint? }] }` | `{ items: entity[], missing?: string[] }` |
| `children` | `{ ref, relation, limit, cursor?, sort?, filters? }` | `{ items: entity[], next?, total?, filters?, sorts? }` |
| `browse` | `{ node, limit, cursor?, filters? }` | `{ items?, sections?, next?, total?, filters? }` |
| `resolve` | `{ ref, hint?, tier, exclude? }` | `{ variants: [{ key, tier, label, url }], available?, denied?, hint? }` |
| `resolveMv` | `{ ref, hint?, height, exclude? }` | `{ variants: [{ key, height, url, label?, codec?, size?, headers?, expiresAt? }], available?, denied? }` |
| `image` | `{ url }` | `{ url, headers? }` |
| `lyrics` | `target` | `{ documents: [{ role, lang?, timing, lrc?, lines?, offsetMs? }], instrumental? }`. Return `documents: []` if no lyrics are available. Set `instrumental: true` for instrumentals |
| `match` | `{ items: [{ title, artists, album?, durationMs?, isrc?, aliases? }] }` | `{ results: [{ items: entity[] }] }` |
| `parseLink` | `{ url, cursor? }` | `{ ref }`, `{ list }`, `null` |
| `isFavorite` | `{ items: target[] }` | `{ ids: string[] }` |
| `favorite` | `{ items: target[], on }` | `{ done: string[], failed?, retryAfterMs? }` |
| `playlistCreate` | `{ title, description? }` | `{ ref }` |
| `playlistDelete` | `{ ref }` | `null` |
| `playlistAdd`, `playlistRemove` | `{ ref, items: target[] }` | `{ done: string[], failed?, retryAfterMs? }` |

**Music videos** (1.4)

1. Set `"mv": { "search": true, "auth": "optional" }` in `options`. Include `track` in `types` and leave `fillOnly` off. Adding `mv` to `types`, `search` or `auth` breaks installation on older hosts. `mv.auth` only applies to `resolveMv` and defaults to `none`.
2. Put the video ID in a track’s `mv`. For `get`, use `{ type: 'mv', id }` to return `title`, `artists`, `cover`, `durationMs`, `releaseDate` and `playCount`. Mark unplayable entries with `access: 'unavailable'`. Use `relation: 'mvs'` for an artist’s `children`. Searches with `type: 'mv'` require `mv.search`.
3. Playback is off by default. An administrator sets the maximum resolution per source. Within 8 seconds, return variants at or below `height` in descending order, skipping keys in `exclude`. Only H.264 MP4 with `Range` support works. List all resolutions in `available`. If none can play, return empty `variants` and a `denied` reason.

All parameters and results are in the type file, in the types starting with `Music`. When you implement them:

- **Use only permanent IDs from the service for `ref.id`**, up to 128 bytes. Even much later, this ID alone must be enough to get details, lyrics and the playback address. Put other IDs that save requests in `hint`. FYMS stores them and passes them back unchanged, but they may be missing or out of date.
- **Return an empty list when there are no search results or lyrics.** Don’t throw `not_found`. It only means that the service clearly says the content no longer exists, and the song is then marked as removed.
- **Fill in `aliases` if an artist has other names**, for example `["Example Artist"]` for an artist whose main name is in Chinese. When FYMS checks whether two songs are the same, it ignores differences between Simplified and Traditional Chinese, but it doesn’t guess translations. Aliases let it match songs from sources that use another name. In `artists` of songs and albums, fill them in for each artist. For `list` from `parseLink`, fill them in for each song. Requires API 1.3. Older versions ignore them.
- **Not being allowed to play a song isn’t an error.** Return the qualities you can get. If there are none, return empty `variants` and `denied` with a `reason` of `vip`, `purchase`, `account`, `region`, `removed` or `other`. Administrators see `message` under **Test playback** and **Recent issues**, so explain what to do. Regular users only see “This song can’t be played right now”.
- `tier` in `resolve` is the best quality the user wants. Return several options up to that quality, best first. Having an address doesn’t mean it can be downloaded. FYMS tries them one by one, and if all fail, calls the method again with `exclude`. You don’t need to check them in advance.
- **A write operation handles up to 50 items and must return in time.** For items you didn’t get to, return `{ id, message, later: true }` in `failed`. FYMS calls the method again with only those items, unless nothing was written at all. If the service says there are too many requests, also return `retryAfterMs`, next to `done`, and FYMS stops sending the remaining items. Use `later` only for items you’re sure weren’t sent, because FYMS never repeats a write that may have gone through. Older versions ignore both fields and treat the items as failed.
- If only a preview is available, set `preview`. It’s used only when no source has the full song, and the page marks it as a preview.
- `variants[].key` must be permanent. The same `key` of a song must always mean the same content, because the cache relies on it. Audio is saved to disk only if `variants[].cache` is `{ "store": "disk", "maxAgeSec": … }`.
- Use `lines` for word-by-word lyrics. `startMs` of each word counts from the start of the song. For plain lyrics, use `lrc`.
- If one kind of request is rate limited, save the time it recovers in `store` and throw `rate_limited` with `notAsked: true`, so only this call is affected. Without `notAsked`, the whole configuration is paused and nobody can play anything.
- An administrator initiates writes. Only unsent items marked `later` may be continued.

### Accounts, `account` version 1

Requires API 1.2. For plugins that need a sign-in. You can declare it together with other extension points:

```json
{ "type": "account", "api": 1, "options": { "label": "My account", "scopes": ["site"], "required": false } }
```

Each configuration signs in to one account, and an administrator does this on the plugins page. For several accounts, create several configurations. `label` is the name shown on the page, `scopes` is always `["site"]` for now, and `required` means the plugin can’t be used without signing in.

| Method | Parameters | `data` in the result |
| --- | --- | --- |
| `methods` | `{}` | `{ items: [{ id, label, kind, help? }] }`. `kind` is `qrcode`, `password`, `sms`, `cookie` or `token` |
| `start` | `{ method }` | A sign-in step. See below |
| `poll` | `{ state, input? }` | A sign-in step. Called repeatedly until it returns `done` or `failed` |
| `refresh` | `{}` | `done` with a new credential |
| `status` | `{}` | `{ state, profile? }`. `state` is `ok`, `limited` or `expired` |
| `logout` (optional) | `{}` | `null` |

A sign-in step is `{ step, state?, message?, qr?, form?, submit?, action?, pollAfterMs?, expiresAt?, expired?, credential?, profile? }`:

| `step` | Meaning |
| --- | --- |
| `form` | The user has to fill something in. Define the form with `form: [{ key, label, type, placeholder? }]`, where `type` is `text` or `secret`. The input arrives in `input` of the next `poll` |
| `qrcode` | Show a QR code, given as `qr.image` (a PNG, JPEG or GIF starting with `data:`) or `qr.text`. `qr.link` is an address that can be opened directly on a phone |
| `waiting` | Waiting for the user to confirm on their phone |
| `done` | Signed in. Must include `credential` |
| `failed` | Sign-in failed. Explain why in `message` |

- `state` is passed back unchanged in the next `poll`. It’s kept on the server and never sent to the browser. Don’t save it in `store`, because two users may be signing in at the same time.
- `state` is a string of up to 8 KiB. Sign-in lasts up to 15 minutes. Polling defaults to 2 seconds, with `pollAfterMs` clamped to 1000–30000. Return `{ step: 'failed', expired: true, message: 'Expired' }` for an expired QR code. Since 1.5 the page requests a new code automatically.
- Since 1.7, `submit` sets the primary button label and allows `form: []`. Clicking it sends `input: {}` to `poll`. Automatic polls omit `input`. Hosts without `ctx.host` require at least one field.
- `action: { key: 'resend', label: 'Retry', waitMs: 60000 }` adds a second button that submits only `{ resend: '1' }`. Maximum wait is 10 minutes. Both labels allow 12 original characters and 30 translated characters. Send verification codes only when `input` is present to avoid duplicate sends on automatic retries.
- Since 1.6, if a service rotates sign-in data during an ordinary call, return `{ ok: true, data, credential: { ...credential, ...changes } }`. Merge changed fields into the complete credential. FYMS saves only successful calls made with an account, at most once per 10 seconds. It discards stale updates after account changes or refreshes. Profile and refresh times stay unchanged.
- **`credential` can be any JSON object up to 16 KB.** FYMS stores it encrypted. Read it from the global variable `credential` during a call. It’s read-only. If you set `expiresAt` (Unix time in milliseconds), FYMS calls `refresh` when a third of the lifetime is left. To choose the time yourself, set `refreshAfter`.
- If another method throws `auth_expired`, FYMS refreshes the credential and repeats the call once, with `ctx.attempt` set to 2. Don’t refresh credentials in other methods yourself. When `resolve` uses `optional` authentication, FYMS can retry playback without the account after refresh fails.
- **`refresh` may throw `auth_required` only if the service clearly says the credential is no longer valid.** The account is then marked as needing a new sign-in. For network problems, throw `unavailable`, and FYMS tries again in an hour.
- `ctx.account` is `{ id, scope }`. `id` changes after signing in again, so update anything in `store` that depends on the account.
- Credentials are hidden in logs and error messages, but don’t print them on purpose.

## Available functions

### `http.fetch(url, options?)`

Use the `catalog` setting in the starter template. Pass `-lan` when debugging the local sample.

```js
const response = http.fetch(config.catalog, {
  method: 'GET',
  headers: { Accept: 'application/json' },
  bucket: 'default',
  redirect: 'manual',
  timeoutMs: 10000,
})
```

Returns `{ status, url, headers, headers_all, cookies, body }` directly, without `await`.

- 4xx and 5xx responses don’t throw, so check `status`. Failed connections, timeouts and missing permissions do.
- A request body can be up to 1 MB and a response body up to 8 MB. One call can send up to 200 requests. Each times out after 30 seconds by default.
- Setting `Host`, `Content-Length`, `Transfer-Encoding` or `Connection` throws an error. `Accept-Encoding` is ignored, and responses are already decompressed.
- The default `User-Agent` looks like a regular browser. If a site asks clients to identify themselves, set `User-Agent` in `headers`.
- `headers` in the response use standard capitalization, such as `response.headers['Content-Type']`.
- For images and other binary content, use `encoding: 'base64'` for base64 text or `encoding: 'bytes'` for a `Uint8Array`. `body` can be a `Uint8Array` as well. The last two require API 1.2.
- Redirects are followed by default. When a request is redirected to another site (a different domain or port, or from https to http), only headers that describe the content are sent, such as `Accept`, `User-Agent`, `Range`, `Content-Type` and a `Referer` you set yourself. `Authorization`, `Cookie`, `X-API-Key` and others aren’t. With `redirect: 'manual'`, you get the 3xx response and read `Location` and `Set-Cookie` yourself. Requires API 1.2. Cross-site 307 or 308 redirects that would resend a body are returned without following them.
- `bucket` chooses the rate limit bucket. By default, the request waits its turn. With `wait: false`, it throws `rate_limited` right away if it would have to wait.

Errors have a `code` and a `message`, and usually a `reason`:

| `reason` | Meaning |
| --- | --- |
| `host_not_allowed` | The site isn’t declared in the manifest |
| `lan_blocked` | The address is on the local network, and the user hasn’t allowed that |
| `rate_limited` | The bucket is full and the request wasn’t sent. `retryAfterMs` is the time to wait. `notAsked` is true, so throwing this error doesn’t pause the configuration |
| `dns_failed`, `connect_failed`, `timeout` | Name resolution failed, connection failed, or time ran out |
| `too_large` | The content is over the size limit |
| `too_many` | Too many requests in this call |
| `invalid_request` | The address is invalid, the bucket isn’t declared, or a header isn’t allowed |

You usually don’t need to catch these errors. Let them through, because the message already explains the problem to the user.

### WebSocket

Since 1.5, only `account.start` and `account.poll` can use WebSockets. Set `"ws": true` on an exact host in `permissions.http`. Pass the connection ID in `state`. Hide this sign-in method if `ws` is undefined.

| Call | Result |
| --- | --- |
| `ws.open(url, { headers?, protocols?, timeoutMs? }?)` | A string ID. Only `wss` is supported. Connection timeout defaults to 10 seconds |
| `ws.send(id, data)` | Send a string or `Uint8Array`. Returns a boolean, `false` if disconnected |
| `ws.receive(id, waitMs?)` | `{ data, closed, reason }`. Reads the oldest string or byte array, or `null` if none. Wait defaults to zero, up to 5000 ms |
| `ws.close(id)` | Closes the connection and returns nothing |

Each plugin can hold two connections for up to 5 minutes each. Messages are limited to 64 KiB and totals to 1 MiB per direction. Send any application-level heartbeats in `poll`, which may pause in a background tab. The host sends a ping every 25 seconds and disconnects on completion, cancellation, disable or upgrade. A closed connection reports `closed`, `expired`, `too_large` or `gone` in `reason`. Reuse `ok` and `expired` from the offline example. Replace the URL, register both functions in `account` and handle successful replies according to your service protocol.

```js
function start() {
  const id = ws.open('wss://push.example.com/login')
  if (!ws.send(id, 'subscribe')) return expired()
  return ok({ step: 'waiting', state: id })
}
function poll(q) {
  const reply = ws.receive(q.state, 2000)
  if (reply.closed || reply.data === 'expired') {
    ws.close(q.state)
    return expired()
  }
  return ok({ step: 'waiting', state: q.state })
}
```

### `store`

```js
store.set('works', [{ id: 1 }], 3600) // Kept for 1 hour. Without the third argument, it never expires
const list = store.get('works') // null if missing or expired
store.delete('works')
```

Each configuration has its own storage. Values must be convertible to JSON and can be up to 1 MB. Keys can be up to 256 bytes. When storage is full, an error is thrown.

### `html`

```js
const page = html.parse('<ul class="list"><li><a href="https://example.com/">Rain</a></li></ul>')
for (const item of page.find('.list > li')) {
  const link = item.first('a')           // null if there is none
  if (link) log(link.text(), link.attr('href'))    // null if the attribute is missing
}
```

Finds nodes with CSS selectors. A node’s `html()` method returns its HTML. If you need just one value, use `html.text(text, selector)`, `html.attr(text, selector, attribute)` or `html.select(text, selector)`. Each of these parses the text again, so use `parse` for lists.

There’s no XML parser. You can use `html.parse` for simple XML, but first replace self-closing tags such as `<a/>` with `<a></a>`.

### Other functions

| Function | Description |
| --- | --- |
| `fyms.t(code, text, values?)` | Returns a localized string. See [Localization](#localization). Requires API 1.8 |
| `log(...)` | Writes to the plugin’s log. Up to 200 lines per call, 4 KB each |
| `url.queryEscape(text)` | Encodes the value of a query parameter |
| `url.resolve(base, href)` | Turns a relative address into a full one |
| `url.path(url)`, `url.expand(template, values)` | Gets the path, and replaces `{name}` placeholders |
| `crypto.md5`, `sha1`, `sha256`, `hmacSha256(key, text)` | Return lowercase hex text |
| `crypto.hmac(algorithm, key, text, format)` | The algorithm is `sha1`, `sha256` or `sha512`, the format `hex` or `base64`. Requires API 1.1 |
| `crypto.aesDecrypt(data, key, iv, mode)`, `aesEncrypt` | `mode` is `cbc` or `ecb`. Encrypted data is base64 |
| `crypto.digest(algorithm, data)` | Returns a `Uint8Array`. `data` is a `Uint8Array` or text. The algorithm is `md5`, `sha1`, `sha256` or `sha512`. Requires API 1.2 |
| `crypto.encrypt(algorithm, key, iv, data, padding?)`, `decrypt` | Parameters and results are `Uint8Array`. The algorithm is `aes-cbc` or `aes-ecb` (with `iv` set to `null`), the padding `pkcs7` (default) or `none`. Requires API 1.2 |
| `base64.encode`, `base64.decode`, `btoa`, `atob` | Work on UTF-8 text and damage binary content. Use `bytes` for that |
| `bytes.fromText`, `toText`, `fromHex`, `toHex`, `fromBase64`, `toBase64` | Convert between text, hex, base64 and `Uint8Array`. The second parameter of `fromText` and `toText` is the encoding: `utf-8`, `gbk` or `latin1`. Requires API 1.2 |
| `bytes.random(length)` | Generates secure random bytes, up to 1024. Requires API 1.2 |
| `compress.inflate(data, format)` | Decompresses `zlib`, `gzip` or `raw` data to at most 8 MB and ignores anything after the end. Requires API 1.2 |
| `rule.eval(content, expression)` | Extracts content with an expression from FYMS online rules |
| `decoders.vplayer(script, pageUrl)` | Extracts the video address of the vplayer player from a page’s script |

Built-in JavaScript objects such as `JSON`, `Date`, `RegExp`, `Map` and `Promise` are available. `fetch`, `URL`, `setTimeout`, `require` and `process` aren’t.

## Runtime limits

- `main.js` runs from the start for every call, and variables aren’t kept between calls. Put anything you need later in `store`.
- `JSON.parse` supports up to 10,000 levels of nesting. Beyond that, it throws `SyntaxError`.
- Linux subprocesses default to 128 MiB. Windows and macOS run plugins in the main process without equivalent memory isolation. A result can be at most 8 MiB.
- A plugin that crashes 3 times within an hour, including by running out of memory, is disabled automatically.
