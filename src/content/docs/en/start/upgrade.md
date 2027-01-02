---
title: Upgrading and rolling back
description: Check for a new version, back up the database, upgrade the image, and roll back to an earlier version.
---

You upgrade FYMS by hand on the host: back up the database, pull the new image and recreate the container. The new version updates the database schema when it starts, and an older version may not be able to use the updated database. Don’t skip the backup.

## Check for a new version

Go to **System → Maintenance → Updates** and select **Check for updates**. Versions up to 1.10.0 have only a Chinese interface, where this tab is called <span lang="zh-CN">应用更新</span>. The page shows your version and the latest one. To check for stable or nightly builds, change **Update channel** under **System → Maintenance → Settings**.

Versions up to 1.10.0 look for updates at the old image address by default and may not find any. Check the [changelog](../../changelog/) to see what the latest version is.

Before you upgrade, read the upgrade notes for each version in the [changelog](../../changelog/).

## Back up the database

Pause scheduled backups, scans, folder monitoring and external imports. Stop accepting new playback requests and let active streams and progress updates finish.

In the `fyms` directory, stop FYMS and back up the database. Leave the database service running.

```bash
docker compose stop fyms
docker compose exec -T db pg_dump -U postgres -Fc -C media_server > fyms-db.dump
ls -lh fyms-db.dump
```

Check that the backup file isn’t empty. While FYMS is stopped, back up the data directory, record the current image tag and make sure you can restore both backups.

A JSON export from the dashboard can move settings, accounts, watch history and playlists to a new host. It can’t replace a full database backup. See [Choosing a backup method](../../guide/backup/#choosing-a-backup-method).

There’s no undo command for separating seasons or episodes. Restoring the original grouping and watch history requires the database backup from before the upgrade.

## Upgrade

If `image` is still `%fyms-old-image%`, [change the image address](#change-the-image-address) first. Then run:

```bash
docker compose pull fyms
docker compose up -d --wait fyms
```

If `image` in `docker-compose.yml` names a specific version, change it to the new version first.

The new version updates the database the first time it starts. With a large library this can take several minutes, and the website is unavailable until it’s done. Don’t force the container to stop. Run `docker compose logs -f fyms` to follow the progress.

When the command returns, sign in, check the version, play a video and switch episodes. Scan a small library first. Check episode 0, multipart episodes, favorites and progress before resuming the paused tasks. On multi-node installations, start the primary node first, then the edge nodes on the same version.

- If you first installed a version earlier than 1.10.0, legacy search is still in use after the upgrade. To search by Pinyin, by initials, or across Simplified and Traditional Chinese, an administrator needs to [turn on the new search](#turn-on-the-new-search).
- FYMS selects currently open online video libraries for users with limited access. Review [library access](../../guide/users/#library-access), especially for accounts managed by external tools. Select libraries opened later individually.

For accounts limited to one stream, allow 125 seconds between the last video transfer on the old server and reopening playback. You can run the backup during this time. Switching episodes before the old slot expires may return HTTP 429. Wait about two minutes and retry. Leave Redis intact.

### Turn on the new search

Searching by full Pinyin, by initials, or across Simplified and Traditional Chinese requires the new search. So does showing actors in web search results. It’s on by default if you first installed FYMS with 1.10.0 or later. If you installed an earlier version and never switched, legacy search is still in use after the upgrade. An administrator can turn on the new search:

1. Go to **Settings → Search & images** and check **In use** under **Search**. If it says **New search**, there’s nothing to do.
2. If it says **Legacy search**, select **Use new search** and confirm. This switches search on the web and in clients.
3. The primary node builds the index in the background. No rescan is needed. Until it’s done, **In use** says **Using legacy search until new search is ready**, and you can still search by original title. Pinyin and the other options work once it says **New search**.

To switch back, select **Use legacy search** in the same place.

If you already used the new search before upgrading, FYMS adds the new spellings for existing titles in batches and resumes after a restart. If you can’t find an older title in the meantime, search by its original title.

### Episodes or favorites have moved

About 45 seconds after startup, the primary node starts separating [seasons in a shared folder](../../guide/libraries/#multiple-seasons-in-one-folder) by filename. The next regular scan separates files grouped under episode 0 and parts grouped as a single episode once all files are available. Neither step moves media files. If a split happens during playback, players that send the version ID can keep streaming from the original URL. Pausing scans doesn’t stop automatic season separation.

Progress and completed plays follow each file. Favorites and manual watched marks stay with the old default file, which may be a special. If you import an older backup, [check the affected shows](../../guide/backup/#restoring-watch-history-from-before-a-split).

### Fewer movies after upgrading

After you upgrade from 1.11.0 or earlier, your libraries and players may show fewer movies. **No movies are lost, and no files are deleted.** A movie with several files used to have a poster for each file. Since 1.12.0 they’re merged into one. Open the movie, and every file is still in the list of versions.

Merging starts by itself about 40 seconds after FYMS starts and takes a few minutes in a very large library. Until then you’ll still see the duplicates. For the rules, see [Multiple versions](../../guide/libraries/#multiple-versions).

### Change the image address

The FYMS image is now `%fyms-image%`. Versions already published at the old address, `%fyms-old-image%`, still work, but we suggest switching. Change only the `image` line of the `fyms` service in `docker-compose.yml`:

```yaml
    image: %fyms-image%:latest
```

If `environment` contains `FYMS_UPDATE_IMAGE_REPO` with the old address, change it to `%fyms-image%` too. Otherwise FYMS keeps checking the old address for updates.

Then run the two upgrade commands above. Your data and settings aren’t affected.

## Roll back

Before switching back to 1.12.0 temporarily for playback, stop scans and file monitoring. Switching images leaves the new seasons in place. Scanning with the old version can group separate episodes together again.

- If you enabled **Merge folders of the same show**, turn it off and wait for the posters to separate. Each keeps the favorites and watched status copied during the merge.
- Let the primary node finish sending [outgoing notifications](../../api/webhooks/#retries). Roll back edge nodes first, then the primary node. The old version ignores pending deliveries.
- The old version gives ordinary users access to all open online video libraries again. The upgrade selects libraries automatically only once. After upgrading again, check accounts created and libraries opened while running the old version.

For a full rollback, stop FYMS and save the current database and data directory separately. Restore the old image, database and matching data directory as described below. You’ll need to recover any watch history, users and settings added since the backup separately. Media files aren’t affected.

1. Stop FYMS:

   ```bash
   docker compose stop fyms
   ```

2. In `docker-compose.yml`, set `image` to the version you had before, for example:

   ```yaml
       image: %fyms-image%:v1.12.0
   ```

3. Put the pre-upgrade data directory back in place, restore the matching database and start FYMS:

   ```bash
   docker compose exec -T db pg_restore -U postgres -d postgres --clean --if-exists --create < fyms-db.dump
   docker compose up -d --wait fyms
   ```

When you upgrade again later, remember to change `image` back to `latest` or the new version.

## Troubleshooting upgrades

| Problem | Fix |
| --- | --- |
| `docker compose up` says `fyms` is unhealthy | The database update took longer than the health check waits, about 5 minutes. Run `docker compose logs -f fyms` and check that the update is still running. The status recovers when it finishes |
| FYMS exits right after starting | Run `docker compose logs fyms` to find out why. If you can’t fix it, roll back as described above |

## Remove old images

Once the new version works, run `docker image prune` to delete images you no longer use.
