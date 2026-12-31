---
title: Remote access and reverse proxies
description: Allow access from your local network, set up HTTPS with Caddy or Nginx, configure trusted proxies and add server addresses for players.
---

By default, FYMS listens only on `127.0.0.1:8961`, and other devices can’t reach it. To use it on your local network, change the port mapping. To use it over the internet, set up a reverse proxy with HTTPS.

## Local network

In `docker-compose.yml`, remove `127.0.0.1:` from the port mapping:

```yaml
    ports:
      - "8961:8961"
```

Run `docker compose up -d --wait` to apply the change. Devices on your network can now open `http://<host LAN IP>:8961`.

:::caution
This uses plain HTTP, so passwords are sent unencrypted. Don’t forward port 8961 to the internet on your router.
:::

## Internet

To reach FYMS over the internet, get a domain name and serve HTTPS through a reverse proxy. Keep the default port mapping, `127.0.0.1:8961:8961`, and let a reverse proxy on the same host forward requests.

### Caddy

Caddy gets and renews certificates automatically:

```text
fyms.example.com {
    reverse_proxy 127.0.0.1:8961
}
```

### Nginx

With Nginx, you provide the certificate yourself:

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

| Setting | Purpose |
| --- | --- |
| `client_max_body_size` | Allows a 256 MiB backup plus 1 MiB for the upload form |
| `X-Forwarded-For`, `X-Real-IP` | Pass on the visitor’s real IP address, used for access limits and bans |
| `Upgrade`, `Connection` | Forward WebSocket connections, which [remote control](../../guide/activity/#remote-control) needs |
| `proxy_buffering off` | Keeps the proxy from buffering video, so playback and seeking start faster |

:::caution
Some players put the access token in the URL, and it ends up in the proxy’s access log. Restrict who can read the log, or drop everything after `?` from the log format.
:::

## Trusted proxies

Behind a reverse proxy, FYMS reads the visitor’s real IP address from a request header. If this is wrong, all visitors look like the same IP, and limits and bans by IP affect everyone.

Go to **Settings → Network & real IP** and check that **Your IP as FYMS sees it** matches your actual address.

| Setting | Default | Description |
| --- | --- | --- |
| Read the real IP from trusted proxies | On | When off, FYMS uses the address that connects to it directly |
| Real IP header | `X-Forwarded-For` | Must match the header your proxy sends |
| Trusted proxies | Empty | If empty, FYMS trusts the host and private networks, including the Docker bridge. If set, it trusts only the IPs or CIDR ranges you list |

You usually don’t need to change anything if the proxy runs on the same host or private network as FYMS. If the page shows the proxy’s IP address, add it under **Trusted proxies** and select **Save changes**. If you’ve listed trusted proxies and the current one isn’t among them, the page offers a button to trust it and save. Only trust proxies you run yourself.

## Server addresses for players

If you use different addresses at home and away, go to **Settings → Service & branding**, select **Add address** under **Server addresses**, enter all of them and save. Players such as SenPlayer, Rex and Hills read this list after sign-in and let you switch between them. Every signed-in user can see these addresses.
