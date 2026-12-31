---
title: Authentication
description: User tokens and API keys, how to send them, how long they last, and what to do about 401 and 403.
---

FYMS accepts two kinds of credentials. Players sign the user in and use a user token. Scripts and monitoring use an API key created by an administrator.

| | User token | API key (administrator) | API key (read-only) |
| --- | --- | --- | --- |
| Where it comes from | `AccessToken` from signing in | Created in the admin area | Created in the admin area |
| What it can see | Libraries that user can access | Everything | Everything except keys, settings, logs and backups |
| Changing and deleting | The user’s own data only | Yes | No |
| Playback | Yes | Not by default | Not by default |
| How long it lasts | Expires after 90 days without use | Until deleted | Until deleted |

## Send your credentials

Put the token or key in a request header, using either of these:

```http
X-Emby-Token: <token>
```

```http
Authorization: Emby Client="My Player", Device="Living Room", DeviceId="my-player-1", Version="1.0", Token="<token>"
```

The second is better for players, because sessions and concurrent streams are tracked by `DeviceId`. FYMS doesn’t use `Bearer`.

Video elements and WebSockets can’t send headers. For those, put the token in the `api_key` query parameter. URLs end up in logs and browser history, so don’t do this anywhere else.

## API keys

Go to **Access & security → Keys & AI → API keys**, select **New API key** and choose a type. The key is shown only once, and you can’t change its type later.

Keys stop working when their creator loses administrator access or the account is disabled or deleted. [Replace keys in use](../../guide/users/#api-keys) before making the change.

Use a read-only key for programs that only read data. It can still see usernames, playback history and file paths, so delete it right away if it leaks.

Changing your own password and opening the live connection only accept a user token. API keys can’t fetch video or audio unless **Let API keys stream media** is on under **Settings → Accounts & access limits**.

## 401 and 403

| Status | `reason` | What to do |
| --- | --- | --- |
| 401 | `missing_token` | No token was sent. Check your headers |
| 401 | `invalid_token` | The token expired or the account is disabled. Ask the user to sign in again |
| 401 | `invalid_credentials` | The username or password is wrong |
| 403 | See each endpoint | You’re signed in but not allowed. Retrying won’t help, so hide the feature |

Don’t keep retrying with the same token after a 401.

## App passwords for music apps

The OpenSubsonic and Navidrome endpoints use neither of these. In the web app, people create a separate password for each device under **Music → Connect music apps**.
