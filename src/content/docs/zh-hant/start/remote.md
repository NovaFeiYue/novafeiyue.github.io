---
title: 遠端存取與反向代理
description: 開放區域網路存取，用 Caddy 或 Nginx 設定 HTTPS，設定信任的代理伺服器和播放器線路。
---

FYMS 預設只監聽 `127.0.0.1:8961`，其他裝置無法存取。只在區域網路中使用時，修改連接埠對應；從網際網路存取時，設定反向代理和 HTTPS。

## 區域網路存取

編輯 `docker-compose.yml`，刪除連接埠對應中的 `127.0.0.1:`：

```yaml
    ports:
      - "8961:8961"
```

執行 `docker compose up -d --wait` 使修改生效。之後，區域網路中的裝置透過 `http://主機的區域網路 IP:8961` 存取。

:::caution
這種方式使用 HTTP，密碼以明文傳輸。不要在路由器上把 8961 連接埠轉發到網際網路。
:::

## 網際網路存取

從網際網路存取時，準備一個網域名稱，並透過反向代理提供 HTTPS。連接埠對應保持預設的 `127.0.0.1:8961:8961`，由同一台主機上的反向代理轉發請求。

### Caddy

Caddy 會自動申請和續期憑證：

```text
fyms.example.com {
    reverse_proxy 127.0.0.1:8961
}
```

### Nginx

使用 Nginx 時自行準備憑證：

```nginx
server {
    listen 443 ssl;
    server_name fyms.example.com;
    ssl_certificate     /etc/ssl/fyms/fullchain.pem;
    ssl_certificate_key /etc/ssl/fyms/privkey.pem;

    client_max_body_size 257m;

    location / {
        proxy_pass http://127.0.0.1:8961;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_buffering off;
        proxy_read_timeout 300s;
    }
}
```

| 設定項 | 作用 |
| --- | --- |
| `client_max_body_size` | 上傳 256 MiB 的備份時，另留 1 MiB 給表單 |
| `X-Forwarded-For`、`X-Real-IP` | 傳遞訪客的真實 IP，用於存取限額和封鎖 |
| `Upgrade`、`Connection` | 轉發 WebSocket，[遠端控制](../../guide/activity/#遠端控制)依賴它 |
| `proxy_buffering off` | 不在代理伺服器上快取影片，減少開始播放和拖曳進度時的等待 |

:::caution
部分播放器會把登入權杖放在網址的參數中，反向代理的存取日誌會記錄這些權杖。應限制日誌的存取權限，或在日誌格式中去掉 `?` 之後的內容。
:::

## 設定信任的代理伺服器

使用反向代理後，FYMS 從請求標頭中讀取訪客的真實 IP。如果識別錯誤，所有訪客會被當作同一個 IP，依 IP 設定的限額和封鎖會影響所有人。

開啟「設定 → 網路與真實 IP」，查看「目前識別到的你的 IP」是否與你的實際 IP 一致。

| 設定 | 預設值 | 說明 |
| --- | --- | --- |
| 從可信任代理伺服器讀取真實 IP | 開啟 | 關閉後，使用直接連線到 FYMS 的位址 |
| 真實 IP 請求標頭 | `X-Forwarded-For` | 與反向代理傳送的請求標頭一致 |
| 可信任代理伺服器 | 空 | 留空時信任本機和區域網路位址，包括 Docker 橋接網路。填寫後只信任列出的 IP 或 CIDR |

反向代理與 FYMS 在同一台主機或同一區域網路時，通常不用修改。如果顯示的是代理伺服器的 IP，把它新增到「可信任代理伺服器」中，點選「儲存變更」。填寫了可信任代理伺服器，而目前的代理伺服器不在其中時，頁面會提供「信任 … 並儲存」按鈕。只信任由你管理的代理伺服器。

## 播放器線路

區域網路和網際網路使用不同的網址時，在「設定 → 服務與品牌」的「播放器線路」中點選「新增線路」，填寫全部網址並儲存。SenPlayer、Rex、Hills 等播放器登入後會讀取這份清單，在播放器中就能切換。所有已登入的使用者都能看到這些網址。
