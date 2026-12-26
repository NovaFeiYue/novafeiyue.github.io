---
title: Online music
description: Set access permissions for connected music libraries, change their search order and manage recommendations and cached files.
---

Online music comes from plugins and is searched and played together with your local library. The official plugins connect to your own music servers:

| Plugin | Supported servers |
| --- | --- |
| Navidrome (Subsonic) | Navidrome, Gonic, Airsonic and other servers with a Subsonic API |
| Jellyfin and Emby | Tested with Jellyfin 12.4.0. Not yet tested with a real Emby server |

## Add a music source

1. Go to **System → Plugins → Discover**, install the plugin and enter the server address and account.
2. If the server is on your local network, turn on **Allow local network access** under **Permissions** in the plugin, then save.
3. Select **Test connection**.
4. Go to **Libraries → Music → Music sources**, select the source, then **Test playback**. Search for a song and play it.
5. Turn on **Show to viewers** for the source.

:::caution
Until you finish step 5, only administrators can use the source. After that, other users can see everything on that server that your account can see, including its favorites and playlists. If you don’t want that, create a separate account for FYMS on the music server.
:::

## Search results and source order

Local songs come first in search results. A song that exists in several sources is listed once. If it can’t be played from one source, FYMS tries the next. Regular users don’t see the names of the sources.

To change the order, select **Reorder** on the **Music sources** page.

## Recommendations and charts

If a source provides recommendations, playlists or charts, they appear on the **Music** home page. Under **Recommendations**, choose which sources to use for each section and how many items to show.

**Made for you** suggests songs based on what each user plays and likes. It’s off by default, and you turn it on on the same page. Users who have played fewer than 5 songs don’t see it.

## Cache online songs

If a source allows caching, songs you’ve played are stored on the server and aren’t downloaded again. Set the limits under **Cache** in **Settings → Music settings**:

| Content | Default limit | Kept for |
| --- | --- | --- |
| Online songs | 5 GB | 30 days |
| Transcoded songs | 2 GB | 7 days |
| Covers | 2 GB | 90 days |

When a limit is reached, the files that haven’t been used for the longest time are deleted first.

Select **Change** under **Online song storage** to choose another folder, name files as `Artist / Album / Track number Title`, or keep them **Forever**. If you use your own filenames and keep songs forever, FYMS writes the title, artist and cover into the files so that other players can read them.

## If a song doesn’t play

**Recent issues** under **Libraries → Music → Playback** lists the reason for each failure. Common causes are an expired sign-in, blocked local network access and a missing transcoder on the server.

:::note
Content from music sources belongs to its owners. Follow the terms of each service.
:::
