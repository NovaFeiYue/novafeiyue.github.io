---
title: Webhook notifications
description: Subscribe to events, the request format, retries, and how to check that a request came from your server.
---

FYMS sends a POST request to an address you choose when a title is added, someone plays something or a backup fails. Create subscriptions under **Outgoing notifications** in **Settings → Notifications & webhooks**, or through the API. Both need administrator access.

## Events

| Event | Sent when |
| --- | --- |
| `library.new` | A new title or episode is added. It’s sent once the metadata has been read, after 15 minutes at most, and only once for several versions of a movie |
| `library.deleted` | A title is removed from a library |
| `playback.start`, `playback.pause`, `playback.unpause`, `playback.stop` | A video starts, pauses, resumes or stops |
| `item.markplayed`, `item.markunplayed` | A user marks something watched or unwatched |
| `item.rate` | A user adds or removes a favorite |
| `system.backupproblem` | A backup fails, or hasn’t succeeded for too long |
| `system.notificationtest` | Someone selects **Test** |

If you choose no events, you get `library.new` and `library.deleted`. Songs don’t send notifications.

## The request

The body is JSON in the same format as Emby notifications:

```json
{
  "Title": "New media added",
  "Date": "2026-12-26T12:03:41.0000000Z",
  "Event": "library.new",
  "Server": { "Name": "FYMS", "Id": "9d2f6c1a4b7e4f0a8c3d5e6f7a8b9c0d", "Version": "1.12.0" },
  "Item": {
    "Id": "e47b9a20-51c6-4d3f-8a7e-06b2d9f4c813", "Name": "Before the Ebb", "Type": "Episode",
    "ParentIndexNumber": 1, "IndexNumber": 3, "SeriesName": "The Tide Lantern Night Log", "SeasonName": "Season 1"
  },
  "Library": { "Id": "2b8f5d31-7c40-4e9a-b6d2-91a3c5e7f048", "Name": "TV shows" },
  "Series": { "Id": "c91e4a67-0d3b-4f58-9e12-7ab6d8f3c205", "Name": "The Tide Lantern Night Log", "ProductionYear": 2025 }
}
```

Since 1.12.0, `library.new` also carries these fields, except for online titles:

| Field | Content |
| --- | --- |
| `Library` | The ID and name of the library |
| `Series` | For episodes, the ID, title and year of the show. `ProductionYear` is missing if the year is unknown. Movies don’t have this field |
| `Item.SeasonName` | For episodes, the season name |

Playback events also carry `User`, `Session` and `PlaybackInfo`. In `library.deleted`, `Item` includes the file path on your server, so remove it before passing the event on.

## Retries

Return a 2xx response after handling the request. If delivery fails, times out or loses the connection, FYMS retries after delays of 2, 4 and 8 seconds, for up to four attempts in total. Manual tests run once.

After a restart or power outage, the primary node resumes pending deliveries. Events expire 24 hours after FYMS records them. For new titles, the clock starts at import. If several subscriptions send the same event to one URL, FYMS sends one request, preferring a signed subscription.

If the primary node can’t record a successful response, you may receive the event again. Every request includes `X-FYMS-Event-Id`. Retries reuse that ID, and signed requests use the same value for `webhook-id`. Store the IDs you’ve processed and return 2xx for duplicates without processing them again.

FYMS checks the subscription before each retry. Retries stop if you delete or disable it, change its URL or unsubscribe from the event. Requests already in flight may still arrive.

## Check where it came from

While editing a subscription, click Generate, copy the signing secret to your receiver, then save. Every delivery then carries three headers:

| Header | Content |
| --- | --- |
| `webhook-id` | The notification’s ID. It stays the same across retries, so use it to skip duplicates |
| `webhook-timestamp` | When it was sent, in Unix seconds |
| `webhook-signature` | `v1,` followed by a signature. There may be several, separated by spaces; matching one is enough |

The signature is an HMAC-SHA256 of `id.timestamp.body`, keyed with the part after `whsec_` decoded from Base64. This is the [Standard Webhooks](https://www.standardwebhooks.com) format, so you can use its libraries for many languages, or check it yourself:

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

Use the raw bytes of the request as `body`; don’t parse the JSON and serialize it again.

For 24 hours after you change the secret, deliveries carry signatures from both the old and the new one, which gives you time to update the receiver. Subscriptions without a secret don’t send these headers.
