---
title: 升级与回退
description: 检查新版本、备份数据库、升级镜像，以及回退到旧版本的步骤。
---

升级在部署 FYMS 的主机上手动完成：备份数据库，拉取新镜像，然后重新创建容器。新版本启动时会自动更新数据库结构，旧版本不一定能使用更新后的数据库，因此不要跳过备份。

## 检查新版本

打开「系统 → 维护 → 检查更新」，点击「检查更新」。1.10.0 及更早的版本中，这个页签叫「应用更新」。页面会显示当前版本和最新版本。检查稳定版还是开发版，在「系统 → 维护 → 设置」的「更新通道」中选择。

1.10.0 及更早的版本默认在旧的镜像地址查找新版本，可能查不到。是否有新版本，以[更新日志](../../changelog/)为准。

升级之前，阅读[更新日志](../../changelog/)中各版本的「升级注意事项」。

## 备份数据库

在 `fyms` 目录中运行：

```bash
docker compose exec -T db pg_dump -U postgres -Fc -C media_server > fyms-db.dump
ls -lh fyms-db.dump
```

确认文件大小不为 0，并记录当前的版本号，回退时会用到。

这份备份包含完整的数据库，用于回退版本。后台「备份与恢复」中创建的备份只包含设置、账号和观看记录，用于迁移到新主机，不能代替它。两者的区别见[备份与恢复](../../guide/backup/#选择备份方式)。

## 升级

`image` 仍是 `%fyms-old-image%` 时，先[更换镜像地址](#更换镜像地址)。然后运行：

```bash
docker compose pull fyms
docker compose up -d --wait fyms
```

如果 `docker-compose.yml` 中的 `image` 指定了具体的版本号，先把它改成新版本，再运行以上命令。

新版本首次启动时会更新数据库。媒体库较大时可能要几分钟，期间网页无法访问，不要强行停止容器。运行 `docker compose logs -f fyms` 查看进度。

命令返回后，登录网页，确认版本号已更新，媒体库显示正常，并播放一部影片。

### 升级后电影数量变少

从 1.11.0 或更早的版本升级后，媒体库和播放器显示的电影总数可能变少，**影片没有丢，文件也没有删除**。以前同一部电影有几个文件就显示几张海报，从 1.12.0 开始合并成一张。打开影片，能在版本列表中看到原来的每个文件。

合并在启动约 30 秒后自动开始，媒体库很大时要等几分钟，在这之前仍会看到重复的海报。规则见[多个版本](../../guide/libraries/#多个版本)。

### 更换镜像地址

FYMS 的镜像地址现在是 `%fyms-image%`。旧地址 `%fyms-old-image%` 中已发布的版本仍可使用，建议换成新地址，只修改 `docker-compose.yml` 中 `fyms` 服务的 `image` 一行：

```yaml
    image: %fyms-image%:latest
```

如果 `environment` 中有 `FYMS_UPDATE_IMAGE_REPO`，并且指向旧地址，把它也改成 `%fyms-image%`，否则检查更新时仍会查询旧地址。

然后运行上面的两条升级命令。数据和设置不受影响。

## 回退到旧版本

回退时要同时恢复旧版本的镜像和升级前的数据库。升级之后新增的观看记录、用户和设置会丢失，媒体文件不受影响。

1. 停止 FYMS：

   ```bash
   docker compose stop fyms
   ```

2. 把 `docker-compose.yml` 中的 `image` 改为升级前的版本，例如：

   ```yaml
       image: %fyms-image%:v1.11.0
   ```

3. 恢复数据库，然后启动：

   ```bash
   docker compose exec -T db pg_restore -U postgres -d postgres --clean --if-exists --create < fyms-db.dump
   docker compose up -d --wait fyms
   ```

以后重新升级时，记得把 `image` 改回 `latest` 或新的版本号。

## 升级问题排查

| 现象 | 处理 |
| --- | --- |
| `docker compose up` 提示 `fyms` 不健康 | 数据库更新的时间超过了健康检查的等待时间（约 5 分钟）。运行 `docker compose logs -f fyms`，确认更新仍在进行，完成后状态会恢复 |
| 启动后立即退出 | 运行 `docker compose logs fyms` 查看原因，无法解决时按上面的步骤回退 |

## 清理旧镜像

确认新版本运行正常后，运行 `docker image prune` 删除不再使用的旧镜像。
