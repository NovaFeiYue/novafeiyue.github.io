---
title: Permissions
description: Which sites, local addresses, storage and secrets a plugin can use, and how permission changes work in updates.
editUrl: https://github.com/NovaFeiYue/fyms-plugins/blob/main/docs/permissions.md
---

A plugin can use only the permissions that are declared in its manifest and confirmed by the user.

## What plugins can do

| Allowed | Not allowed |
| --- | --- |
| Reach the sites declared in the manifest | Reach sites that aren’t declared |
| Reach addresses the user enters in the plugin’s settings | Reach the local network, unless the user allows it |
| Read its own settings, including secrets the user enters | Read settings of other plugins or FYMS |
| Store its own data, 20 MB by default | Read or write files and the database, run programs, or read environment variables |

Linux runs each plugin in its own subprocess. On Windows and macOS, plugins share the FYMS process without that memory and fault isolation.

These limits protect against mistakes in the code, not against malicious plugins. A plugin can read the secrets the user enters and send them to the sites it declares. FYMS doesn’t review plugins, so users should install them only from sources they trust.

## Website access

Declare sites in the manifest:

```json
{ "permissions": {
  "http": [
    { "hosts": ["api.example.com", "*.example.net"], "reason": "search titles and get danmaku" }
  ]
} }
```

- `api.example.com` matches only that domain. `*.example.net` matches all subdomains, but not `example.net` itself.
- You can add a port, such as `api.example.com:8443`. The plugin can then use only that port.
- `reason` is shown to the user before installation. Say what the site is used for.
- Redirect targets also need permission. Cross-site redirects strip `Authorization`, `Cookie` and custom headers. A 307 or 308 that would resend the body across sites is returned directly. For sign-in data, use `redirect: 'manual'` and verify the destination first.
- If you can’t know the sites in advance, use `"anyHost": { "reason": "…" }` to allow any public site. Users see a warning before installing, so avoid this if you can.
- When a user enters an address in a `url` setting, its domain and port are allowed automatically and don’t need to be declared. If the setting has a `default`, that address is used until the user enters another. Like declared sites, it’s shown before installation, and users must approve a new version that changes it.

After installation, users can add sites or turn off **Any site** under **Permissions**, and set a separate proxy for each configuration. Requests to other sites fail with the error code `forbidden` and the reason `host_not_allowed`.

## WebSocket

Since API 1.5, declare each sign-in WebSocket host explicitly in `permissions.http`. Wildcards and `anyHost` do not grant access. Adding this permission requires user confirmation. Older hosts ignore `ws`. See the [API reference](../api/#websocket).

```json
{ "hosts": ["push.example.com"], "reason": "Sign-in", "ws": true }
```

## Local network access

Plugins can’t reach the local network or the host by default, even if the user enters a local address in the settings. If your plugin needs it, tell users in the setting’s help text to turn on **Allow local network access**. Until they do, requests fail with `forbidden` and the reason `lan_blocked`.

Cloud metadata addresses are always blocked, whatever this option says.

If the user sets a proxy for the plugin, the proxy resolves domain names and FYMS can’t see the actual IP address. In that case, these limits apply only to addresses written as IPs.

## Storage

Each configuration has its own `store` with up to 20 MB by default. If you need more, declare it in the manifest. The maximum is 100 MB:

```json
{ "permissions": { "store": { "maxMb": 50 } } }
```

## Permission changes in updates

Users must approve an update that:

- needs more sites;
- changes the default address of a `url` setting;
- asks for access to any site;
- needs more storage.

If automatic updates are on, such a version waits for approval.

## Secrets

- Use the `secret` type for settings that hold secrets. They’re stored encrypted, and the page doesn’t show them.
- FYMS removes these secrets from logs and error messages, but recognizes them only in their original form. Don’t write encoded or combined secrets to logs or errors.
- Don’t put your own secrets in the code. Packages aren’t encrypted, and anyone can read them.
