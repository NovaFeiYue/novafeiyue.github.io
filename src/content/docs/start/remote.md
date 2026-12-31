---
title: 远程访问与反向代理
description: 开放局域网访问，用 Caddy 或 Nginx 配置 HTTPS，设置可信代理和播放器线路。
---

FYMS 默认只监听 `127.0.0.1:8961`，其他设备无法访问。只在局域网中使用时，修改端口映射；从公网访问时，配置反向代理和 HTTPS。

## 局域网访问

编辑 `docker-compose.yml`，删除端口映射中的 `127.0.0.1:`：

```yaml
    ports:
      - "8961:8961"
```

运行 `docker compose up -d --wait` 使修改生效。之后，局域网中的设备通过 `http://主机的局域网 IP:8961` 访问。

:::caution
这种方式使用 HTTP，密码以明文传输。不要在路由器上把 8961 端口转发到公网。
:::

## 公网访问

从公网访问时，准备一个域名，并通过反向代理提供 HTTPS。端口映射保持默认的 `127.0.0.1:8961:8961`，由同一台主机上的反向代理转发请求。

### Caddy

Caddy 会自动申请和续期证书：

```text
fyms.example.com {
    reverse_proxy 127.0.0.1:8961
}
```

### Nginx

使用 Nginx 时自行准备证书：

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

| 配置项 | 作用 |
| --- | --- |
| `client_max_body_size` | 上传 256 MiB 的备份时，另留 1 MiB 给表单 |
| `X-Forwarded-For`、`X-Real-IP` | 传递访问者的真实 IP，用于访问限额和封禁 |
| `Upgrade`、`Connection` | 转发 WebSocket，[远程控制](../../guide/activity/#远程控制)依赖它 |
| `proxy_buffering off` | 不在代理上缓存视频，减少起播和拖动进度时的等待 |

:::caution
部分播放器会把登录令牌放在网址的参数中，反向代理的访问日志会记录这些令牌。应限制日志的访问权限，或在日志格式中去掉 `?` 之后的内容。
:::

## 设置可信代理

使用反向代理后，FYMS 从请求头中读取访问者的真实 IP。如果识别错误，所有访问者会被当作同一个 IP，按 IP 设置的限额和封禁会影响所有人。

打开「设置 → 网络与真实 IP」，查看「现在认到的你的 IP」是否与你的实际 IP 一致。

| 设置 | 默认值 | 说明 |
| --- | --- | --- |
| 从可信代理读取真实 IP | 开启 | 关闭后，使用直接连接 FYMS 的地址 |
| 真实 IP 请求头 | `X-Forwarded-For` | 与反向代理发送的请求头一致 |
| 可信代理 | 空 | 留空时信任本机和内网地址，包括 Docker 网桥。填写后只信任列出的 IP 或 CIDR |

反向代理与 FYMS 在同一台主机或同一内网时，通常不用修改。如果显示的是代理的 IP，把它添加到「可信代理」中，点击「保存更改」。填写了可信代理，而当前的代理不在其中时，页面会提供「信任 … 并保存」按钮。只信任由你管理的代理。

## 播放器线路

局域网和公网使用不同的地址时，在「设置 → 服务与品牌」的「播放器线路」中点击「添加线路」，填写全部地址并保存。SenPlayer、Rex、Hills 等播放器登录后会读取这份列表，在播放器中就能切换。所有已登录的用户都能看到这些地址。
