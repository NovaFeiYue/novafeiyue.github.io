---
title: Changelog
description: New features, fixes and upgrade notes for each stable release of FYMS.
tableOfContents: { minHeadingLevel: 2, maxHeadingLevel: 2 }
---

For instructions, see [Upgrading and rolling back](../start/upgrade/). Back up the database before every upgrade.

## 1.13.0

Released January 2, 2027

### Upgrade notes

- **[Back up the database and data directory](../start/upgrade/) before upgrading.** FYMS will separate seasons and episodes in the database. It won’t move any media files. Neither change has an undo command. To restore the old grouping and watch history, you need the database backup from before the upgrade. A JSON export from the dashboard won’t restore the grouping.
- **Upgrade the primary node before the edge nodes.** Notifications held only in memory by the old version can’t be recovered.
- **If you first installed FYMS before 1.10.0, you need to turn on the new search yourself.** Unless you’ve already switched, you’ll still have legacy search after upgrading, without Pinyin, initials or matching between Simplified and Traditional Chinese. Installations that started with 1.10.0 or later already use the new search. As an administrator, go to **Settings → Search & images**. If **In use** says **Legacy search**, select **Use new search**. Legacy search keeps working until the index is ready. No rescan is needed. See [Turn on the new search](../start/upgrade/#turn-on-the-new-search).
- **If you already use the new search, FYMS updates the index for existing titles in the background.** Searches by Pinyin and the other new options may miss some older titles until the update finishes. Try the original title in the meantime. The update resumes after a restart. No rescan is needed.
- **Users with access to selected libraries keep access to the online video libraries already open to them.** The upgrade selects those libraries automatically. An explicit block by online library ID now takes precedence. Select newly opened libraries under **Access & security → Users**. If an external program syncs permissions, it must also include the `emby_id` of each allowed online library in `EnabledFolders`. Sending only local libraries revokes online access. See [Library access](../guide/users/#library-access).
- **Accounts limited to one stream may need to retry the next episode.** If you were watching during the upgrade, the old server may still hold your slot. If switching episodes returns HTTP 429, try again about two minutes after playback on the old server stopped.
- **Merge folders of the same show is off by default.** After the upgrade, a show spread across several folders still has one poster per folder. To combine them, an administrator can turn on the setting under **Libraries → Virtual libraries → Settings**. See [One poster for a show in several folders](../guide/libraries/#one-poster-for-a-show-in-several-folders).
- **Seasons in one folder.** About 45 seconds after startup, the primary node starts sorting existing files into seasons by filename. For example, `S01E01` and `S02E01` go into different seasons. Files without a clear season number stay in their current season. No scan is needed. See [Multiple seasons in one folder](../guide/libraries/#multiple-seasons-in-one-folder).
- **Episodes on the next regular scan.** Once the scanner can read all the files, it separates unrelated files grouped under episode 0 and splits multipart episodes into their parts. If files are missing, FYMS waits for a later scan. It leaves episode numbers set by an administrator alone. See [How FYMS reads episode numbers](../guide/libraries/#how-fyms-reads-episode-numbers).
- **Watch history after a split.** Progress and completed plays follow each file. Favorites and manual watched marks stay with the old default file, even if that file is a special. After restoring watch history from before the upgrade, check shows that were split.
- **Revoking administrator access, disabling an account or deleting it also deletes the API keys that account created.** The confirmation lists the keys and when they were last used. Switch gateways and other programs to keys created by another administrator first. Upgrading alone leaves all keys in place. [Check for keys created by former administrators](../guide/users/#api-keys) under **Keys & AI**.
- **Music clients must send complete playlists and queues.** FYMS rejects invalid track IDs and incomplete writes, keeping the original list. To clear the queue through the web API, send an empty array.
- **Cloud backup filenames now have a random suffix.** Existing backups still work. Older releases can retrieve new backups but can’t apply scheduled retention rules to them. With **Recent copies to keep** set to 1, FYMS downloads each encrypted backup after upload to verify its contents.

### New features

- Administrators can select **Delete** on the details page of a movie, show, season or episode to review which files will be deleted and which will stay. You can select individual versions. FYMS stops if the files change before confirmation or if it can’t verify that a version you want to keep is still available. Third-party players that don’t specify a version still delete by item. See [Deleting one version](../guide/libraries/#deleting-one-version).
- FYMS checks season and episode markers in the filename, then the matching NFO file, then other filenames in the folder. It recognizes names like `S2EP26`, `Ch045`, `01.mkv` and `NightWatch09.mkv`. Files without an episode number appear separately under their filenames. See the count under **Metadata → Probe & backfill → Backfill → No episode number**.
- `S01E02-Part1` and `S01E02-Part2` appear separately. The next episode after Part 1 is Part 2. Different resolutions of the same part are still available as versions.
- When an entire season has no episode numbers, the episode list and next episode follow air date, then filename. FYMS reads `premiered` or `aired` from the NFO file or a full date in the filename.
- Unified search now matches titles, actors and collections by full Pinyin, initials and Simplified or Traditional Chinese. For a title pronounced Chao Deng, try `chaodeng` or `cd`. You can also search for `ABC-123` as `ABC123`. This requires the new search. If you first installed FYMS before 1.10.0, [turn it on](../start/upgrade/#turn-on-the-new-search) first.
- Administrators can [select individual online video libraries](../guide/users/#library-access) for each user. Removing access hides the titles but keeps favorites and watch history.
- To show one poster for a show spread across folders in one library, turn on **Merge folders of the same show** under **Libraries → Virtual libraries → Settings**. It’s off by default. Seasons and episodes appear together, with a version picker for duplicate episodes. Files stay in place and keep their own playback positions. When you turn it off, each poster keeps favorites and watched status.
- You can’t delete a merged show, season or episode. Open **Manage** on the show, select **Split off** for the folder you want to delete, then open the separate show to delete it. You can also check why folders stayed separate or select **Merge another folder**. See [One poster for a show in several folders](../guide/libraries/#one-poster-for-a-show-in-several-folders).

### Fixes

**Scanning and watch history**

- If you rename a movie folder, show folder or parent folder, or move it within a library, the next scan can match it even if FYMS missed the rename event. A match keeps the item ID, favorites and progress.
- When you move files between libraries or in batches, FYMS may have already removed the old entries. If the files return within 90 days, FYMS restores each user’s favorites, watched status and progress for unique matches they can access. Conflicting IDs, ambiguous matches and items deleted by an administrator are excluded. See [Recovering watch history when files return](../guide/libraries/#recovering-watch-history-when-files-return).
- Scanning, probing, subtitle updates and scraping could write to the same show at once and cause a database deadlock. The show was then left out of that scan. FYMS now writes in a fixed order and retries if there’s still a conflict.
- If a season folder had its own `tvshow.nfo`, or a show had a folder without a season number, such as one for extras, file monitoring could register that folder as a separate show. Every later scan of the original show then failed. The next scan after you upgrade compares titles and IDs. If the folder clearly belongs to the original show, FYMS moves it back and keeps episode progress, favorites and watched status. Spin-offs and shows in a collection folder with a different title or ID remain separate, as do folders an administrator matched or split off by hand. If the season has files in several folders or still belongs to another show, FYMS leaves the data as it is and the scan reports an error. An administrator then needs to check the folders.
- Numbers in disc menus, opening and closing credits and trailers no longer take episode numbers from the main show. A scan separates extras grouped as versions once all files are available. Explicit season and episode numbers in filenames and episode numbers in matching NFO files still take precedence.
- FYMS also recognizes `S02EP15END`, `S02EE01` and `S02EPP01`. When only new files without season numbers remain in a show folder, FYMS no longer assigns them to a previously emptied season.
- A number in an episode title could override `S01E1485`. A show title containing `3x3` could be read as season 3, episode 3. FYMS now checks explicit markers and other files in the folder.
- Changing only the resolution or container, or renaming `1.mkv` to `01.mkv`, could lose progress and favorites. Emptying one of two folders for the same season could remove episodes from both.
- When you delete the main file, the remaining versions keep the item ID, favorites and watched status. Each retains its own playback position. Scans also remove missing versions when it’s safe to do so. If a missing file prevents a split, check the mount first. If the file is gone for good, remove that version from the details page.

**Browsing, search and metadata**

- Some searches reported matches but showed fewer results. Search now filters by library access before paging. Actors’ credits count distinct movies and shows, without counting every episode or version.
- The next episodes for one library could include shows from others. Recently added items could repeat across pages, and season lists ignored page limits. Recently added items, similar titles and season lists now show your favorites and progress.
- A scrape in progress could overwrite a new match. FYMS now uses the new title’s IDs. Clients that sync the library also receive changes to titles, episode names and overviews.
- Multi-field sorting could apply the wrong direction to a column. Sorting by play count now adds up your plays across versions. Actor searches match underscores and percent signs literally.
- Replacing a poster could leave the old thumbnail in place. Episodes without artwork use the season’s artwork first, then the show’s.

**Web app**

- If setup created the administrator account but sign-in failed, retrying could create a second account. FYMS now retries only sign-in. Retrying a partial library save submits only unfinished changes. A folder that fails to load can no longer leave its parent selected by mistake.
- Late responses could overwrite edits after you switched libraries, titles or smart lists. Library order and visibility could also revert on screen after a successful save.
- Going offline during navigation could leave a blank page. The home page loads missing sections when you reconnect. If a tab left open during an upgrade fails to load, it refreshes once and then offers a manual retry.
- You can retry a failed page of a long list in place. Returning from details restores your position on the home page or in a music list. The library list remembers filters and page numbers.

**Playback**

- Switching versions, retrying and opening an external player now resume from the selected file’s own position. If that version is gone, FYMS won’t play another file in its place.
- If FYMS splits an episode during playback, players that send the version ID can keep using the original URL for the next part of the stream.
- Closing a video immediately, leaving after a seek or receiving a late stop report from the previous version could rewind progress. When a player reports zero at the end, FYMS uses the last valid position to decide whether you finished.
- Changing titles or versions and switching from a gateway to the server could count one stream twice. Separate devices could also share a slot. FYMS now counts devices separately and frees a local video’s slot once playback stops and outstanding transfers finish.
- Fixed failures when players request the end of a file or open certain STRM files and HLS playlists. Language preferences now apply to embedded subtitles and audio tracks loaded in batches.

**Music**

- Missing or repeated pages during playlist imports and syncs could duplicate or remove tracks. FYMS now keeps tracks it couldn’t read and uses track IDs to tell recordings with the same name apart. Incomplete charts no longer replace the last full chart.
- Search results could repeat tracks across pages. Failed refreshes could erase lyrics. Seeking or resuming a download could play from the wrong position or cache only part of a song.
- Fixed partial playlist deletions, progress saved to the wrong track and repeated scans of linked folders that point back to one another.

**Plugins and online media**

- If a mirror returns the wrong plugin or a damaged package, FYMS tries another mirror. If every index entry is invalid, the previous list stays available. Replacing a music plugin package with the same version now refreshes its cached results.
- Wrong or repeated pages could keep syncs running indefinitely. Invalid ratings or dates could prevent a whole page from syncing. If show details are temporarily unavailable, third-party players can still browse saved seasons, episodes and progress. Playback still needs a working stream.

**Backups, tasks and notifications**

- Restoring watch history keeps separate episodes marked as watched even if they finished in the same second. Episodes removed from **Continue watching** keep their progress and stay off the list.
- When restoring new backups, FYMS skips playlists with missing tracks and keeps the existing copies. Settings backups now include the server language.
- Uploading a backup close to 256 MiB could fail because the form counted against the file limit. FYMS now accepts the full 256 MiB. If you use a reverse proxy, allow a 257 MiB request body.
- A failed cloud backup could overwrite a successful one made in the same second. Each upload now has its own name. FYMS keeps older backups if it can’t verify the upload. Alerts track each schedule separately and stop after recovery.
- Re-enabling a task chain could replay old completions. Chains now respond only to tasks that finish after activation. FYMS checks for cycles when you save. FYMS retries saving task results after a brief database outage.
- After a restart or power outage, the primary node resumes pending notifications and webhooks. They expire after 24 hours, measured from import for new titles. Receivers can [deduplicate requests](../api/webhooks/#retries) by `X-FYMS-Event-Id`.
- Pending retries stop if you delete or disable a notification subscription, change its URL or unsubscribe from an event. Edge nodes keep their copies when an image folder is missing on the primary node.

**Access and logs**

- Knowing an item ID no longer lets a user play or download a title hidden by import rules. Live dashboard updates stop when the login expires.
- Viewer responses no longer include original actor image URLs. Read-only API keys no longer expose request URLs in scraping errors. Logs omit full URLs for playback redirects and failed image downloads.

### Performance

- The home page loads recent additions in batches and displays posters as you scroll. Switching between video and music lists repeatedly uses less memory.
- Large libraries can keep importing files while FYMS rebuilds the search index. Rescans skip unchanged episodes. Subtitle updates and cleanup of missing versions also take less time.
- Large libraries return exact counts by library and media type faster. Pages near the end of lists sorted by name, rating or date load faster, and notifications go out sooner after large imports.
- Users with long watch histories spend less time loading **Continue watching**, listing watched titles and finding the next episode. Recent additions, similar titles and search results load progress only for the current page. In a test library with 900,000 episodes and watch history for 400 shows, finding the next episodes took under 0.1 seconds, down from about 90 seconds.
- Online video libraries are faster at filtering by genre or studio, counting favorites and playable episodes, and finding similar titles. Background tasks also spend less time finding titles with missing metadata.
- Previews and restores of large backups are faster because FYMS can reuse data it has already read.
- Actor searches and exports by name from a single library take less time. FYMS also counts files awaiting probing and watched episodes of online shows faster.

## 1.12.0

Released January 1, 2027

### New features

- You can enter your own TMDB API and image addresses, for a self-hosted service or a mirror. They’re under **Credentials** in **Settings → Sources & priority**. Select **Test connection** before you save. See [Using a custom TMDB address](../guide/metadata/#using-a-custom-tmdb-address).
- A diagnostic bundle for reporting issues. Go to **Settings → About & licenses**, select **Generate preview**, look through the files and download the ZIP. It contains no keys, accounts, titles or file paths, and it isn’t uploaded anywhere.
- Music sources have separate settings for default quality, top quality, and download and offline quality. On the web, select the quality at the bottom of the player to switch without losing your place. The choice is saved in the current browser, so your phone and computer can use different ones.

### Improvements

**Movies with several versions**

- A movie with several files is now merged into one poster, and you choose a version after opening it. This used to require the same studio, which most NFO files don’t include, so the same movie appeared many times.
- Movies are merged only if they’re in the same library, have the same ID and have filenames that match the title. Uncertain matches stay separate. See [Multiple versions](../guide/libraries/#multiple-versions).
- If a folder holds several files of one movie and a single `movie.nfo`, every file can use it.

**Resuming and subtitles**

- If you stop partway through a movie or episode with several versions, the details page now selects the version you were watching, and so does the button to continue. It used to select the first version, so the position was wrong when the versions were cut differently. This also works in third-party players that always play the first version.
- If a folder holds several versions, each one uses its own subtitles by default. FYMS could pick subtitles made for another version, which were out of sync. They’re still in the list if you want them.

**Importing into large libraries**

- New episodes are added much faster when the library is very large. In a test library with 1.1 million episodes, the rate went from about 400 to about 7,000 episodes a minute.

**New title notifications**

- Notifications include the library name. For episodes, they also include the show’s title and year and the season name. The fields are listed under **API** below.
- If other episodes of a show use NFO files and the new one’s NFO hasn’t been read yet, the notification waits for it, for up to 15 minutes.
- Adding several versions of a movie at once sends one notification. Adding a version to a movie you’ve already been notified about sends none.

**Admin**

- The main menu stays the same when you open **Settings**. Settings that belong to one page are now on that page’s **Settings** tab. The 10 pages of global settings stay under **Settings**.
- The switch for virtual libraries, item counts on cards, the names of the recently added libraries and the cloud backup schedule could each be changed in two places. Now there’s one.

**Music**

- When you leave the music pages, the player shrinks to a small bar in the bottom right corner, where you can pause, open or close it. It’s hidden when nothing is playing, and goes away if you pause and then open another page.
- Music stops when you start a video or a trailer. It doesn’t resume on its own afterwards.

**Online media**

- Before a subscription updates its rules, FYMS compares the old and new ones on recently played titles. If the new rules can’t get a stream for more than half of them, FYMS keeps the old rules and tells you in the admin pages. You can also go back to the previous rules yourself.
- When one address of a rule-based site is slow, FYMS tries the others sooner.

**Interface text**

- Pages and messages for regular users no longer say whether something is local or online. Playback errors now say what to do.

### Bug fixes

**Identification and NFO files**

- Without real-time monitoring, a scan didn’t read an NFO file that arrived after its video, and the episode stayed as `Episode 1`. The next scan now picks it up. Titles that already have a name and overview from online sources keep them.
- An invalid date made FYMS ignore the whole NFO file. An empty title left the name blank. A title tag with an attribute, such as `<title lang="zh">`, wasn’t read.
- Refreshing local metadata missed the NFO file of an episode whose video had an uppercase extension, such as `.TS`.
- Files with four-digit episode numbers, such as `S01E1000.mkv`, were identified as episode 0.

**Deleting titles**

- If a folder held several videos, deleting one could also delete the subtitles, NFO files or posters of the others. FYMS now deletes only files it’s sure belong to that title and leaves the rest.
- If a file was in the library twice, through a symbolic link or another mount path, deleting one entry deleted the file and the other could no longer play. Now only the entry is removed and the file stays.
- Deleting one version of a movie lost the favorite and watched status set on that version. They now pass to the versions left in the same library.

**Merged movies and watch history**

- Titles with different catalog numbers were merged when scraping gave them the same ID and studio.
- A movie in two libraries was merged into one, so users without access to one of them might not see it. Only movies in the same library are merged now.
- The number of movies shown in players counted every version of a movie.
- Opening a version and closing it right away made Continue watching start from that version’s old position.
- If the version you were watching had been deleted, the remaining ones resumed from its position. They now use only their own progress, or start from the beginning.
- Restoring a backup of watch data put the records of all merged versions on one version. Favorites with no date got the date of the restore.

**Music**

- When online songs are saved to a folder you chose, a song occasionally wasn’t moved there and was retried only after half an hour. During cleanup, some files were deleted a few minutes late.
- Songs played while that folder was disconnected were cleaned up as unused once it was back.
- Album and song covers didn’t load for music sources that weren’t open to regular users.
- An open queue, menu or dialog stayed on screen after leaving the music pages.

**Other**

- When episodes kept being added to a show, its notifications were put off again and again, and were never sent after a day.
- On phones, the details page of a title could be scrolled sideways.
- Removing an online title from Continue watching, marking it as watched or adding it to favorites failed when its source site was unreachable.

### Upgrade notes

**The upgrade itself**

- The first start runs 6 database updates, up to number 249. The first four only create a few tables and add two settings for music sources. Their time doesn’t depend on the size of your library, and on two databases of about 9 GB, each with about 520,000 items, they took less than 0.1 seconds in total. The fifth separates movies that were merged across libraries. It doesn’t change metadata, favorites or watch history. The sixth replaces a function used by search and takes less than 0.1 seconds. After startup, FYMS also builds an index in the background. That takes about 10 seconds on a database with 1.25 million items, and you can keep using FYMS while it runs.
- If you upgrade from 1.10.0 or earlier, the updates for 1.11.0 run too and take longer. Read [the upgrade notes for 1.11.0](#1110) as well.
- To go back to 1.11.0, restore the [database backup](../start/upgrade/#roll-back) you made before upgrading. 1.11.0 also starts if you change only the image, but note the following:
  - Merged movies may not show their favorite and watched status at first. Nothing is lost, and it comes back after you scan a library. The duplicate posters come back too.
  - If a library has files for episode 1000 or later, first stop scans and folder monitoring for it. Otherwise the old version identifies them as episode 0 again and creates duplicate versions.
  - If you used a custom TMDB address, replace the key with an official TMDB key, because the old version uses only the official API.

**Fewer movies in your lists after merging**

- **No movies are lost, and no files are deleted.** A movie with several files used to have a poster for each file and now has one, so the totals in libraries, on the Movies page and in players go down, in some libraries by a lot. Open the movie, and every file is still in the list of versions.
- Merging starts by itself about 30 seconds after FYMS starts. You don’t need to scan or select anything. It usually finishes within a minute or two, and takes a few minutes in a very large library. Until then you’ll still see the duplicates. In a library of 58,000 movies, 28,000 of them duplicates, the calculation took under 20 seconds. You can keep playing and scanning meanwhile.
- Folders where several files share one `movie.nfo` get their metadata at the first scan after the upgrade, and are merged a few minutes later.
- Only movies in the same library are merged. TV shows aren’t. Movies that were merged across libraries are separated at the first start, and each appears in its own library.
- Uncertain matches aren’t merged, so you may still see a few duplicates. Usually the IDs differ or the filename doesn’t match the title. Correct that and scan again. See [Multiple versions](../guide/libraries/#multiple-versions). There is no switch to turn merging off, and you can’t split a movie by hand yet.
- Favorites, watched status and progress apply to the whole movie. If any version is a favorite, the movie is a favorite. Watched status and progress come from the version played last. The original records don’t change. If the version shown has no overview or backdrop, it’s no longer filled in from another version.

**Deleting versions of a movie**

When you delete a movie in a player, how many files are deleted depends on how its versions were added:

- **Versions that each had a poster in 1.11.0 and are now merged**: only the version being shown is deleted, and the others appear again. To delete the whole movie, delete each version. Favorites and watched status pass to the versions left in the same library. The playback position isn’t kept.
- **Versions that already shared one poster in 1.11.0**, such as `A Sword Sent by Rain (2025) - 1080p.mkv` and `A Sword Sent by Rain (2025) - 4K.mkv` in one folder: the video files of all versions are deleted, as before. To delete only one, delete that file on disk and scan the library. You may need to mark the movie as a favorite or as watched again.
- Shared files such as `movie.nfo` and `poster.jpg` stay while the folder has other videos, and are deleted with the last one.

**Episodes stuck at `Episode 1`**

- If the NFO file is added after the upgrade, the next scan picks it up.
- If the NFO file was already there and the name is still `Episode 1` after the upgrade, a normal scan skips the show because nothing has changed. The names are corrected when the show gets a new episode. To correct them now, open the library and select **Force rescan**. It rewrites the metadata of the whole library from the NFO files, including metadata from online sources. Only titles you matched by hand stay the same.

**Where settings are now**

Old URLs redirect. If you can’t find a setting, enter its name in the search box in the admin pages.

| In 1.11.0 | Now |
| --- | --- |
| Settings → Libraries | Libraries → Libraries |
| Settings → Scanning & watch | Libraries → Scanning → Settings. Media probing is under **Metadata → Probe & backfill → Settings** |
| Settings → Virtual libraries & order | Libraries → Virtual libraries → Settings |
| Settings → Online media settings | Libraries → Online media → Settings |
| Settings → Music settings | Libraries → Music → Settings |
| Settings → Backfill and actor photos | Metadata → Probe & backfill → Settings, and Metadata → Actors → Settings |
| Settings → Plugins & repositories | System → Plugins → Repositories |
| Settings → Retention & backup plans | System → Maintenance → Settings. Cloud backup schedules are under **System → Maintenance → Backup & restore** |

**Audio quality**

- The top quality you set for each music source is kept, but normal playback now uses **High** by default, usually about 320 kbps. If songs used to play in lossless, they’ll play in this quality after the upgrade. To keep lossless as the default, open the source under **Libraries → Music → Music sources** and change **Default quality** to **Lossless**. Download and offline quality follows the top quality.
- The top quality now applies to every song. A song that only has a higher quality no longer plays. Raise **Top quality** if you need it.
- Music libraries on your server aren’t affected.

**Libraries and names**

- If a library has files for episode 1000 or later, scan it again after upgrading. The scan corrects the episode numbers and keeps the existing items where it can.
- If you haven’t renamed them, **Online music** is now **Discover music**, and **New online titles** is now **New arrivals**, including in players and music apps. Names you set yourself stay the same. Change the music name under **Names and radio** in **Libraries → Music → Settings**, and names of virtual libraries under **Libraries → Virtual libraries**.

**API**

- `library.new` notifications have two new top-level fields: `Library` (the library’s `Id` and `Name`) and `Series` (the show’s `Id`, `Name` and `ProductionYear`). `Item` also has a new `SeasonName`. Only episodes have `Series` and `SeasonName`, and online titles have none of these fields. Existing fields haven’t changed, so receivers keep working as they are.
- `library.new` for a movie is sent after the next merge calculation, usually within 5 minutes of being added and 15 minutes at most.
- For online songs, requests that don’t specify a quality now get the default quality. They used to get lossless where possible. Requests for a specific quality, bitrate or the original file are still limited by the top quality. `/Audio/{id}/stream` has a new `Download=true` parameter, which returns the download quality when used with `static=true`.
- If an online title has just failed and is requested again shortly afterwards, the stream endpoint returns 422 instead of 502, and `PlaybackInfo` returns `NoCompatibleStream`.
- The text of some `message` fields has changed. Programs should check the status code and `reason`, not the text.

## 1.11.0

Released December 27, 2026

### New features

**Interface and settings**

- The website is available in Simplified Chinese, Traditional Chinese and English. It follows the browser’s language, and each user can switch in the avatar menu. Built-in library names in players and notifications use the **Server language** set by an administrator.
- Admin settings are now all under **System → Settings**, in six groups. You can search them by name, old menu name or keyword, and review your changes before saving.
- The library list has search, filters and bulk show, hide and scan. Each library has its own settings page.
- The main site has a light theme. You can install the website as an app.

**Music**

- Music libraries for your own files, with tags, single-file CUE albums, word-by-word lyrics and support for cloud storage.
- Play music on the website, with playlists, smart playlists, internet radio, listening stats and scrobbling to ListenBrainz and Last.fm.
- Music apps that support Subsonic or Navidrome can connect to FYMS. Off by default.
- Plugins connect to your own Navidrome, Jellyfin and similar music servers.

**Plugins**

- A plugin system. Install official plugins, third-party plugins and plugin repositories under **System → Plugins**, without restarting.
- Douban, Bangumi, TVDB and Fanart are now plugins and can be updated separately.
- New plugins for danmaku, WebDAV backup storage and AI models.

**Playback**

- The web player supports chapters and skipping intros and credits.
- Danmaku (scrolling comments), also in third-party players.
- Video downloads. Off by default.
- Administrators can pause or stop playback remotely and send messages to the screen. Off by default.
- Add several server addresses in the admin pages, and players such as SenPlayer, Rex and Hills can switch between them.
- The official Emby web app can connect to FYMS directly.

**Lists and home page**

- Smart lists that update themselves by genre, region, year, rating and other conditions.
- Filter movies and TV shows by genre, region, year, rating and actor, and save the result as a list.
- **Recommended for you** and **Because you watched** on the home page. Off by default.
- With the AI plugin, translate foreign-language overviews into Simplified Chinese, or describe a smart list in one sentence.

**Administration**

- Cloud backup: scheduled, encrypted backups to cloud storage or a NAS, with an alert when a backup fails or hasn’t succeeded for 24 hours after it was due.
- Backups can include accounts, scraping keys, watch history and plugin settings. Before restoring, FYMS lists what will change.
- Users can change their own password on the website. On for new installations, off after an upgrade.
- Notification subscriptions can have a signing secret, so the receiver can check where a request came from. Backup problems can trigger notifications too.
- **Sync & health** for online media shows how many of the last 50 streams each site served, and why the others failed.
- **Settings → Network & real IP** shows the IP address FYMS sees and the proxies in between, and points out likely mistakes.
- **Settings → About & licenses** lists all third-party components with their license texts. It works offline.
- An [API reference](../api/reference/) for people who write players and scripts.

### Improvements

- Without a TMDB key, FYMS identifies titles with Douban and Bangumi. When you add a key, it fills in what’s missing.
- When scraped metadata is saved to the media folder, NFO files and images from other tools are no longer overwritten. You can set a library to use only FYMS’s own results.
- Similar titles are ranked by what they have in common, such as cast, series, studio and genre, instead of being picked at random.
- A movie split into parts is marked as watched only after you finish every part. When you finish one, **Continue watching** points to the next.
- Genres that mean the same thing in Chinese and English are combined.
- Lists on the website use their own order by default instead of sorting by name.
- Scanning is much faster when one folder contains a large number of movies.
- When a source for an online title fails, FYMS tries other sources for the same episode and sends fewer repeated requests.

### Bug fixes

- If a drive or cloud storage went offline and left an empty folder behind, a scan deleted the whole library along with favorites and watch progress. FYMS now holds off until the files are back or an administrator confirms.
- Restoring a backup erased library items, watch history and favorites.
- Season folders with Chinese numerals got the wrong season number, so season 3 could come before season 2. Episode numbers in Chinese numerals weren’t recognized.
- Different videos with the same ID but different dates were combined into one title.
- If one of a pair of IDX and SUB subtitle files was missing, the scan of the whole library failed.
- `._` files created by macOS kept the whole folder from being imported.
- When a movie existed in two libraries, users could see the version in a library they didn’t have access to.
- Genres and tags were lost when an NFO file or scraped metadata was saved again.
- Filtering by favorites returned all titles in some clients.

### Upgrade notes

**The upgrade itself**

- The first start runs 57 database updates, up to number 243. The website isn’t available until they finish. Don’t force the container to stop. FYMS then builds indexes in the background, so with large libraries some pages are slow the first time.
- To go back to 1.10.0, restore the database backup you made before upgrading.
- If you run several nodes, upgrade all of them to this version. If you use plugins, `FYMS_PLUGIN_SECRET_KEY` must be the same on every node.
- The image is now `%fyms-image%`. Versions already published at the old address, `%fyms-old-image%`, still work, but we suggest switching. Change only the `image` line.

**Settings and interface**

- Most settings have moved. Old URLs redirect, so your bookmarks keep working. If you can’t find a setting, search for its old menu name on the **Settings** home page.
- The website follows the browser’s language, so people with an English browser see English after the upgrade. They can change it under **Language** in the avatar menu.
- The Bangumi and Douban plugins are installed automatically, and so are TVDB and Fanart if you had entered their keys. Keys, proxies and on/off states are kept. From now on, change them under **System → Plugins**. The old settings are deleted after 30 days.
- FYMS no longer downloads posters and avatars from local network addresses by default. If your image host is on your own network, turn on **Allow images from the local network** under **Settings → Search & images**.

**Libraries**

- Scan your libraries after upgrading to correct wrong Chinese season numbers. Favorites and watch progress are kept. If season or episode numbers conflict, FYMS keeps the existing items and writes the reason to the log.
- If you save scraped metadata to the media folder, images written by 1.10.0 have no record of where they came from, so FYMS may keep them as if they were yours. To replace them, turn on **Also replace existing NFO files and images in the folder** when you scrape a title again.
- Existing titles have no region. Go to **Metadata → Probe & backfill → Backfill** and select **Start backfill** under **Backfill regions**.

**Downloads**

- Video downloads are off by default. Turn on **Allow video downloads** under **Settings → Playback and danmaku**, and **Download content** in the user’s permissions.
- Offline downloads in music apps are a separate setting. By default everyone can download, whatever **Download content** says for that user. Under **Settings → Music settings**, you can change **Offline downloads in music apps** to **Use user download permissions** or **Off**.
- If you use a gateway, upgrade it before you turn on video downloads or music app connections.

**API**

- Requests from regular users no longer return server paths, data directories or node details. This includes `Locations` in `/Library/VirtualFolders`, the directories in `/System/Info` and `Path` for external subtitles. Administrators and API keys aren’t affected.
- Getting similar titles requires signing in. `/Tags` returns only tags the user can see.
- Requesting `/Users/Me` with an API key now returns 403 instead of 401. To read a user, put the user ID in the path.
- The `group_items` field of notification subscriptions is gone. It never did anything. Programs that still send it won’t get an error.

## 1.10.0

Released December 23, 2026

### New features

- FYMS saves every user’s watch progress and play time before it stops for an update or restart.
- Read-only API keys for dashboards, statistics and similar tools. They can’t change data or read passwords, logs or backups. Existing keys aren’t affected.
- Admin shows the status of the search index and lets you switch back to the old search. New installations use the new search. Upgrades keep the previous setting.
- The image has a built-in health check, so `docker compose up -d --wait` returns only when FYMS is ready.

### Fixes

- One invalid progress record could prevent other users’ progress in the same batch from being saved.
- Unsaved progress was lost when the database connection dropped briefly.

### Upgrade notes

- During this upgrade it’s still the old version that stops, so anyone watching loses the last stretch of progress. From the next restart on, nothing is lost.
- With multiple nodes, upgrade all of them before you create read-only keys.
- Before you roll back to 1.9.0 or earlier, delete all read-only keys. Older versions treat them as administrator keys.

## 1.9.0

Released December 22, 2026

### New features

**Scraping**

- Set the source order separately for movies, TV shows and anime. If a source fails or is rate limited, FYMS uses the next one and retries later.
- Titles can be matched by alias, translated title or a TMDB ID in the folder name.
- Each source can have its own proxy.
- The scraping board shows the result for each title, the sources that were checked and why a title wasn’t matched.

**Libraries**

- Import filters keep titles out of the library by keyword.
- **Display & order** has been redesigned. Local, virtual and online libraries are sorted together, and dragging works on phones.
- Name versions of a movie as `folder name - version name`.

**Home, search and online media**

- Continue watching and favorites on the home page combine local and online titles.
- Two-character searches also find online titles.
- Add online sites with rules and create libraries by category.

### Performance

Paging, the home page and search are faster with large libraries.

### Fixes

- Other movies in the same folder could be treated as versions of a movie and deleted along with it.
- Importing TV shows could stall when many scan threads were in use.
- Renamed versions weren’t updated in players.

### Upgrade notes

- The first start runs 31 database updates and takes longer than usual. The website is unavailable until they finish. Don’t force the container to stop.
- `/System/Info` now requires sign-in. Monitoring tools should use `/System/Ping` instead.
- If you never set the source order, the default order, which includes Douban, is used.

Changes in earlier versions aren’t listed.
