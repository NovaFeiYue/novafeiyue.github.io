---
title: Paging, errors and rate limits
description: Paging and sorting parameters, time units, the error format, and how to handle 429.
---

These rules apply across the API.

## Paging and filtering

Most Emby-compatible lists take the following parameters and return `Items` and `TotalRecordCount`. Recently added items come back as an array without a total.

| Parameter | Description |
| --- | --- |
| `StartIndex` | Where to start. The first item is 0 |
| `Limit` | The most items to return |
| `SortBy`, `SortOrder` | Comma-separated fields and directions (`Ascending` or `Descending`). If you give fewer directions than fields, remaining fields use the first direction |
| `IncludeItemTypes` | Only these types, separated by commas, such as `Movie,Series` |
| `Fields` | Request `Genres,People` for genres and cast and crew. Seasons and episodes inherit missing values from the show. Use `MediaSources` for versions and tracks on lists that support them |

For the next page, add the number of items you actually received to `StartIndex`, and stop at an empty list. In search results `TotalRecordCount` can be an estimate, so don’t calculate page counts from it.

## IDs and time

IDs are text. Don’t assume they are numbers, and don’t build them yourself. Positions and durations are in ticks: one second is 10,000,000 ticks. Dates are ISO 8601 in UTC.

## Errors

```json
{ "message": "Invalid token", "reason": "invalid_token" }
```

Look at the status code first, then `reason`. `message` is for people: it can be in Chinese or English and the wording changes, so don’t test it. Not every error has a `reason`, and a reverse proxy in front of FYMS may answer with something other than JSON.

| Status | Meaning | Retry? |
| --- | --- | --- |
| 400 | The request is wrong, or the ID matches nothing | No |
| 401, 403 | [Not signed in, or not allowed](../auth/#401-and-403) | No |
| 404, 410 | It doesn’t exist, or no longer works | No, refresh your list |
| 409 | It conflicts with what’s already there | Read it again, then change it |
| 429 | Too many requests or streams | After `Retry-After` seconds |
| 5xx | FYMS or something behind it failed | Retry a read once, later. Check the result before repeating a write |

## Rate limits

Playback requests are limited by default. Administrators can change these:

| Limit | Default | `reason` |
| --- | --- | --- |
| Requests per user per minute | 120 | `user_request_rate` |
| Requests per IP address per minute | 240 | `ip_request_rate` |
| Files transferred at once per user | 8 | `concurrent_transfers` |
| Streams at once per user | Set for each user | `simultaneous_streams` |
| Failed sign-ins | 10 in 15 minutes | `login_rate_limited` |

A 429 comes with a `Retry-After` header in seconds. When a player gets `simultaneous_streams`, ask the user to stop another device instead of retrying.

## Calling the API from a browser

FYMS accepts cross-origin requests from any site, but device details can only go in the `Authorization` header. A page served over https can’t call an http address.
