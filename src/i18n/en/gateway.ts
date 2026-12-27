import config from '../../../site.config.mjs'
import type { GatewayCopy } from '../zh-CN/gateway'

const name = config.gateway.name.en
const docs = 'gateway/docs/'

/** 网关的产品页、页头和页脚，结构与简中相同 */
export const gateway: GatewayCopy = {
  name,
  nav: [
    ['Overview', 'gateway/'],
    ['Docs', docs],
    ['FYMS', ''],
  ],
  active: path =>
    path === 'gateway/' ? path : path.startsWith(docs) ? docs : '',
  foot: [
    ['Overview', 'gateway/'],
    ['Install', docs + 'install/'],
    ['Docs', docs],
    ['Troubleshooting', docs + 'troubleshooting/'],
    ['Changelog', docs + 'changelog/'],
  ],
  install: 'Install',
  terms: 'Requires an activation code',
  feedback: 'Report it in the Telegram group',
  group: 'Telegram group',
  page: {
    title: `${name}: a playback gateway for FYMS and Emby`,
    description: 'Players connect to the gateway to sign in and browse FYMS or Emby. A direct link lets them stream video straight from storage.',
    hero: {
      h1: ['Play straight from storage,', 'not through your server'],
      lead: 'Connect your player to the gateway and sign in to FYMS or Emby as usual. With a direct link, the player gets the video from object storage, a cloud drive or another host.',
      start: 'Install',
      how: 'How it works',
      facts: ['Docker, Linux, Windows, macOS', 'SQLite or PostgreSQL', 'Settings apply as soon as you save'],
    },
    path: {
      h2: 'Stream straight from storage',
      plainH2: 'Stream through the server',
      lead: 'The player connects to the gateway. Sign-in, browsing, posters and progress go through it to FYMS or Emby.',
      plain: 'The media server reads the file and sends the whole video to the player over its own upload connection.',
      steps: [
        ['Play', 'The player connects to the gateway and requests the video.'],
        ['Find file', 'The gateway checks the account with FYMS or Emby and asks for the file path.'],
        ['Match route', 'The first matching path prefix selects the Movies pool.'],
        ['Get link', 'The gateway maps the path to storage and gets a direct link from the Movies pool.'],
        ['Return 302', 'The gateway sends a small 302 response telling the player where to get the video.'],
        ['Stream', 'The player follows the link. Video goes straight from storage to the player, bypassing both servers.'],
      ],
      more: ['How it works', docs],
    },
    storage: {
      h2: 'Supported storage',
      lead: 'Different folders can live in different storage. One gateway sends each request to the right place.',
      via: { direct: 'Player connects to storage', gateway: 'Traffic goes through the gateway', either: 'Direct or relayed' },
      list: [
        ['S3 object storage', 'AWS S3, MinIO, Cloudflare R2, Alibaba Cloud OSS and others', 'direct', 's3/'],
        ['Alibaba Cloud CDN', 'Signed CDN links, with an optional speed limit per request', 'direct', 'aliyun-cdn/'],
        ['123 Cloud Drive', 'Direct links from its open platform, with on-demand transcoding for popular videos', 'direct', 'pan123/'],
        ['115 Cloud Drive', 'Through its open platform or a cookie', 'either', 'pan115/'],
        ['115 account pool', 'One primary account and several secondary accounts share the downloads', 'either', 'pan115-pool/'],
        ['Google Drive', 'Through the gateway by default, or through a Worker that you deploy', 'gateway', 'google-drive/'],
        ['Local folders', 'Files on the gateway’s own host', 'gateway', 'local/'],
        ['Local Agent', 'Files on another host, which players connect to directly', 'direct', 'local-agent/'],
        ['External resolver', 'Your own service returns the playback address', 'either', 'resolver/'],
      ],
    },
    pools: {
      h2: 'Switch to backup storage',
      lead: 'Each play starts with the primary. If it can’t supply a link, the gateway tries the same path on the backup. It can’t switch midstream.',
      points: [
        ['If neither supplies a link', 'FYMS or Emby normally streams the video. If it can’t read the file either, playback fails.'],
        ['When the gateway switches', 'Only during link lookup. The gateway signs S3 and CDN links locally, so a storage outage won’t trigger a switch.'],
        ['Video through the gateway', 'Local folders, Google Drive without a Worker, and 115 in relay mode all send video through the gateway.'],
      ],
      more: ['Pools and backup storage', docs + 'pools/'],
    },
    limits: {
      h2: 'Limit speed and streams, and block abuse',
      lead: 'This example limits streams from the media server through the gateway. The gateway can’t throttle direct links.',
      list: [
        ['Bandwidth limits', 'All devices of one user share a limit. Going over it slows playback down but doesn’t stop it. The default is 5 MB/s for normal users and 10 MB/s for those on the allowlist. Collect a few days of data in observe mode, then enforce the limits.', 'bandwidth/'],
        ['Simultaneous streams', 'Set how many streams each user can play at once, with exceptions for individual users. Skipping tracks on one device doesn’t count twice.', 'streams/'],
        ['Sign-in lockout', 'Five failed sign-ins from one IP within 5 minutes lock it out for an hour. You can change both numbers.', 'security/'],
        ['Account sharing', 'An account used from too many IPs in a short time is blocked for a while.', 'security/'],
        ['Access rules', 'Allow, block or rate-limit requests by IP, path, User-Agent and method.', 'security/'],
        ['Alerts', 'Get a message through WeCom, DingTalk, Telegram, Bark or ServerChan about blocks, unusual access and rising failure rates.', 'alerts/'],
      ],
    },
    observe: {
      h2: 'See every playback',
      lead: 'The admin interface shows who is playing, which storage was used and which step was slow.',
      list: [
        ['Live playback', 'Videos playing now, with the user, device and IP. Refreshes every 5 seconds.'],
        ['302 performance', 'Attempts and success rate for each storage, and how long it took to look up the path, match a route and get the direct link.'],
        ['Users and media', 'Plays, watch time, devices and IPs for each user, and the playback history.'],
        ['Bandwidth', 'Each user’s current speed, and who went over the limit most today.'],
      ],
      limit: 'When players connect straight to storage, the video doesn’t pass through the gateway, so the gateway can’t tell how much was downloaded.',
      more: ['Playback and traffic', docs + 'monitoring/'],
    },
    pair: {
      h2: 'Works with FYMS and Emby',
      lead: 'Neither needs a plugin. Enter the server address and an API key in the gateway. FYMS gives the gateway more information, so some features only work with FYMS.',
      head: ['Feature', 'FYMS', 'Emby'],
      rows: [
        ['Direct links, backup storage, STRM', 'Yes', 'Yes'],
        ['Stop playback when an account is disabled', 'Yes', 'Yes'],
        ['Reject old devices right after a password change or sign-out', 'Yes', 'Handled by Emby'],
        ['Access rights for each video', 'Checked with FYMS before a direct link is issued', 'Handled by Emby'],
        ['Bandwidth tier', 'Chosen in the FYMS user settings', 'Assigned per user in the gateway'],
        ['Simultaneous streams', 'Counted by the gateway, then checked by FYMS before a direct link is issued', 'Counted by the gateway'],
        ['Direct links for music apps (OpenSubsonic)', 'Yes', 'No'],
      ],
      more: ['Using it with FYMS', docs + 'fyms/'],
    },
    license: {
      h2: 'Activation',
      lead: 'The gateway requires an activation code. Ask for one in the Telegram group.',
      join: 'Open the Telegram group',
      need: ['Needs an activation code', ['Direct links. Playback requests are refused until you activate', 'Adding and changing Emby sources', 'Adding and using storage. Each type is licensed separately', 'STRM tasks', 'Access rules, automatic protection and stream limits', 'Security alerts']],
      free: ['Works without one', ['Accounts, permissions and the audit log', 'Editing and testing path mappings and pools', 'Notification channels, system settings and database maintenance', 'Existing monitoring data, request logs and system logs']],
      more: ['Activation and renewal', docs + 'license/'],
    },
    setup: {
      h2: 'Installation',
      lead: 'One container, with SQLite by default. Switch to PostgreSQL if you want to keep request logs for a long time.',
      steps: [
        ['Start the container', 'Create the Compose file from the docs and run docker compose up -d.'],
        ['Create an administrator', 'One command creates the first admin account. The gateway generates the password.'],
        ['Activate and connect your server', 'Enter the activation code, then add the address and API key of FYMS or Emby.'],
        ['Add your storage', 'Add storage and a route, then play a video to check the direct link.'],
      ],
      start: 'Installation guide',
    },
  },
}
