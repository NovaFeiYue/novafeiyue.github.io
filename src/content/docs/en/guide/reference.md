---
title: Configuration reference
description: Where to find admin settings, where data is stored, environment variables, media mounts and write access, external databases, health checks and running multiple nodes.
---

Most settings are in the admin pages. Environment variables, mounts and the database are set in `docker-compose.yml`. Run `docker compose up -d --wait` afterwards to apply changes to that file.

## Admin settings

Server settings are all under **Settings**, in the **System** group of the admin sidebar, sorted into six groups. When this documentation says **Settings → Scanning & watch**, open **Settings** and then select **Scanning & watch**. Scans, backups, user management and other work stay on their own pages. Select **Back to admin** to return to them.

- **Search**: On the **Settings** home page, enter the name of a setting, its old menu name or a keyword such as “poster” or “limit”. Selecting a result opens the page and takes you to the setting. On any admin page, press `Ctrl` + `K` (`Command` + `K` on macOS) to search pages and settings.
- **Save**: After you change something, the bottom of the page shows the number of unsaved changes. Select **View changes** to compare the old and new values, **Save changes** to apply them, or **Discard** to undo them.
- **Several administrators**: If someone else has just changed the same group of settings, the page tells you. Select **Reload** and check before you save.

After you upgrade from an earlier version, old settings URLs redirect to the new pages, so your bookmarks keep working.

## Where data is stored

| Location | Contents |
| --- | --- |
| `./data` | Logs, image cache, downloaded posters, local backups, and `plugin-secret.key`, which encrypts plugin secrets |
| `pgdata` volume | PostgreSQL database with accounts, settings, libraries and watch history |
| `redisdata` volume | Redis data |
| Media folders | Your videos and music, mounted read-only by default |

`docker compose down` keeps all of this. `docker compose down -v` deletes the two volumes.

The database passwords in `.env` are written to the database only on the first start. If you change `.env` later, the password in the database stays the same and FYMS can’t connect.

## Environment variables

Add these to `environment` in the `fyms` service.

| Variable | Default | Description |
| --- | --- | --- |
| `FYMS_MEDIA_ROOTS` | `/mnt` | Container directories that can be added as libraries, separated by commas |
| `SERVER_NAME` | `FYMS` | Server name shown in players. You can also change it under **Settings → Service & branding** |
| `FYMS_TRUSTED_PROXIES` | Empty | Trusted reverse proxies. **Settings → Network & real IP** has the same setting and takes priority |
| `IMAGE_MEMORY_CACHE_MB` | `128` | Memory for the thumbnail cache, in MB. 0 turns it off |
| `IMAGE_CACHE_MAX_GB` | `5` | Maximum size of the image cache on disk, in GB |
| `DB_POOL_MAX` | `40` | Maximum number of database connections |
| `FYMS_CONSOLE_LOG_LEVEL` | `warn` | Log level for `docker compose logs` |
| `FYMS_FILE_LOG_LEVEL` | `info` | Log level for log files. Use `debug` to investigate problems |
| `FYMS_PLUGIN_SECRET_KEY` | Generated | Encrypts plugin secrets, at least 32 characters. If not set, it’s stored in `data/plugin-secret.key` |
| `FYMS_PLUGINS` | Empty | Set to `off` to stop all plugins, for troubleshooting only |

## Mounting several media folders

Add a line for each folder to `volumes` in the `fyms` service. If you mount them under `/mnt` in the container, nothing else needs to change:

```yaml
    volumes:
      - ./data:/app/data
      - /srv/media:/mnt/media:ro
      - /srv/disk2:/mnt/disk2:ro
```

If you mount a folder somewhere else, also add its location to `FYMS_MEDIA_ROOTS`.

Mount rclone and other cloud storage on the host before you start the FYMS container. If it’s mounted later, the container may see an empty folder. Run `docker compose restart fyms` to fix that.

## Writing to media folders

Media folders are read-only by default, and scraped posters and metadata are stored in `./data`. If you want NFO files and images saved next to your videos, so other media servers can use them:

1. Remove `:ro` from the end of the mount in `docker-compose.yml`.
2. Make sure the user with UID 1000 can write to the media folder.
3. Recreate the container. Then go to **Settings → Scraping rules** and change **Save to** to **Media folder** or **Both**.

## Using an external PostgreSQL or Redis

Set `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `REDIS_HOST`, `REDIS_PORT` and `REDIS_PASSWORD`. Then remove the `db` and `redis` services and their entries under `depends_on` in the `fyms` service. The comments at the end of `docker-compose.yml` include an example with an external database.

## Health check

The image has a built-in health check. Run `docker compose ps` to see the result. Monitoring tools can request `/System/Ping`, which doesn’t need sign-in and returns 200 when FYMS is running.

This only checks that the FYMS process responds. It doesn’t check the database or media folders.

## Third-party licenses

Go to **Settings → About & licenses** to see the third-party components in FYMS. Search by name, version or license, and select an entry to read the full license text. It works offline. The image also contains the complete list in `/usr/share/doc/fyms/`, along with instructions for getting the FFmpeg source code.

## Running multiple nodes

FYMS supports one primary node and several edge nodes. The primary node handles scanning, scraping and other background tasks, and edge nodes handle playback. Skip this section if you have a single host.

| Variable | Description |
| --- | --- |
| `FYMS_NODE_ROLE` | `primary` for the primary node, `edge` for edge nodes |
| `FYMS_NODE_ID` | A different name for each node |
| `FYMS_PRIMARY_URL` | On edge nodes, the address of the primary node |
| `FYMS_CLUSTER_SECRET` | Shared secret for traffic between nodes, at least 32 bytes, the same on all nodes |
| `FYMS_PLUGIN_SECRET_KEY` | At least 32 characters, the same on all nodes |

All nodes must use the same database and Redis, and media folders must have the same paths in every container. When you upgrade, bring all nodes to the same version.
