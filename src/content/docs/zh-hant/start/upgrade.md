---
title: 升級與退回
description: 檢查新版本、備份資料庫、升級映像檔，以及退回到舊版本的步驟。
---

升級在部署 FYMS 的主機上手動完成：備份資料庫，下載新映像檔，然後重新建立容器。新版本啟動時會自動更新資料庫結構，舊版本不一定能使用更新後的資料庫，因此不要略過備份。

## 檢查新版本

開啟「系統 → 維護 → 檢查更新」，點選「檢查更新」。1.10.0 及更早的版本只有簡體中文介面，這個分頁叫「<span lang="zh-CN">应用更新</span>」。頁面會顯示目前版本和最新版本。檢查穩定版還是開發版，在「系統 → 維護 → 設定」的「更新通道」中選擇。

1.10.0 及更早的版本預設在舊的映像檔位址尋找新版本，可能查不到。是否有新版本，以[更新日誌](../../changelog/)為準。

升級之前，閱讀[更新日誌](../../changelog/)中各版本的「升級注意事項」。

## 備份資料庫

在 `fyms` 目錄中執行：

```bash
docker compose exec -T db pg_dump -U postgres -Fc -C media_server > fyms-db.dump
ls -lh fyms-db.dump
```

確認檔案大小不為 0，並記錄目前的版本號，退回時會用到。

這份備份包含完整的資料庫，用於退回版本。管理後台「備份與還原」中建立的備份只包含設定、帳號和觀看紀錄，用於移轉到新主機，不能代替它。兩者的區別見[備份與還原](../../guide/backup/#選擇備份方式)。

## 升級

`image` 仍是 `%fyms-old-image%` 時，先[更換映像檔位址](#更換映像檔位址)。然後執行：

```bash
docker compose pull fyms
docker compose up -d --wait fyms
```

如果 `docker-compose.yml` 中的 `image` 指定了具體的版本號，先把它改成新版本，再執行以上指令。

新版本首次啟動時會更新資料庫。媒體庫較大時可能要幾分鐘，期間網頁無法存取，不要強行停止容器。執行 `docker compose logs -f fyms` 查看進度。

指令執行完成後，登入網頁，確認版本號已更新，媒體庫顯示正常，並播放一部影片。

### 升級後電影數量變少

從 1.11.0 或更早的版本升級後，媒體庫和播放器顯示的電影總數可能變少，**影片沒有遺失，檔案也沒有刪除**。以前同一部電影有幾個檔案就顯示幾張海報，從 1.12.0 開始合併成一張。開啟影片，能在版本清單中看到原來的每個檔案。

合併在啟動約 30 秒後自動開始，媒體庫很大時要等幾分鐘，在這之前仍會看到重複的海報。規則見[多個版本](../../guide/libraries/#多個版本)。

### 更換映像檔位址

FYMS 的映像檔位址現在是 `%fyms-image%`。舊位址 `%fyms-old-image%` 中已發布的版本仍可使用，建議換成新位址，只修改 `docker-compose.yml` 中 `fyms` 服務的 `image` 一行：

```yaml
    image: %fyms-image%:latest
```

如果 `environment` 中有 `FYMS_UPDATE_IMAGE_REPO`，並且指向舊位址，把它也改成 `%fyms-image%`，否則檢查更新時仍會查詢舊位址。

然後執行上面的兩條升級指令。資料和設定不受影響。

## 退回到舊版本

退回時要同時還原舊版本的映像檔和升級前的資料庫。升級之後新增的觀看紀錄、使用者和設定會遺失，媒體檔案不受影響。

1. 停止 FYMS：

   ```bash
   docker compose stop fyms
   ```

2. 把 `docker-compose.yml` 中的 `image` 改為升級前的版本，例如：

   ```yaml
       image: %fyms-image%:v1.11.0
   ```

3. 還原資料庫，然後啟動：

   ```bash
   docker compose exec -T db pg_restore -U postgres -d postgres --clean --if-exists --create < fyms-db.dump
   docker compose up -d --wait fyms
   ```

以後重新升級時，記得把 `image` 改回 `latest` 或新的版本號。

## 升級疑難排解

| 現象 | 處理 |
| --- | --- |
| `docker compose up` 提示 `fyms` 不健康 | 資料庫更新的時間超過了健康檢查的等待時間（約 5 分鐘）。執行 `docker compose logs -f fyms`，確認更新仍在進行，完成後狀態會恢復 |
| 啟動後立即結束 | 執行 `docker compose logs fyms` 查看原因，無法解決時依上面的步驟退回 |

## 清理舊映像檔

確認新版本執行正常後，執行 `docker image prune` 刪除不再使用的舊映像檔。
