import type { Copy } from '../zh-CN'

/** Demo labels match the FYMS interface */
export const features: Copy['features'] = {
  index: {
    title: 'Features | FYMS',
    description: 'Use one account for movies, TV and music. See how FYMS organizes your library, resumes playback across devices and backs up your data.',
    h1: ['Movies, TV and music', 'on one server'],
    lead: 'FYMS (FeiYue Media Server) is a self-hosted media server. Browse and play movies, TV shows and music on one website with one account. Plugins add danmaku, metadata sources, backup storage and more.',
    install: 'Install',
    docs: 'Libraries and folder structure',
    enter: 'Learn more',
    versions: '{n} versions',
    lossless: 'Word-by-word lyrics',
    sessions: 'Playback sessions',
    lastBackup: 'Last backup',
    backupTime: 'Today 04:30',
    held: 'Deletions to confirm',
    heldNone: 'None',
  },
  shared: {
    tabs: 'Feature categories',
    all: 'All features',
    facts: 'Specs and limits',
    related: 'Related docs: ',
    comma: ', ',
    closing: 'Free to use. Runs on x86 and ARM Linux hosts with Docker Compose.',
    install: 'Install',
    setup: 'First-time setup',
    next: 'Next: {name}',
    go: 'Continue',
  },
  pages: [
    {
      slug: 'video',
      name: 'Movies & TV',
      title: 'Movies and TV shows',
      h1: ['Organize and play', 'movies and TV shows'],
      description: 'Group movie versions under one title, reuse local artwork and NFO files, adjust subtitles and jump to chapters without transcoding video.',
      lead: 'Point FYMS at your media folders and it uses the NFO files and images already there. Multiple versions of a movie appear as one title, and playback sends the original file without transcoding video.',
      tags: ['Original quality', 'Multiple versions', 'Subtitle offset', 'Chapters'],
      highlights: [
        ['Original quality', 'Video reaches the player in its original format, with no loss in quality'],
        ['Local NFO first', 'NFO files and images in your folders take priority over scraped results'],
        ['Versions and parts', 'Versions and split files of a movie are merged into one title'],
        ['Subtitle encoding', 'Subtitles in GBK and UTF-16 are converted to UTF-8 automatically'],
      ],
      facts: [
        ['Video transcoding', 'Not supported. Playback depends on what the device can decode. Enhanced mode in the web player supports HEVC, AC3 and DTS'],
        ['Multiple versions', 'Keep them in one folder, starting each filename with the folder name followed by “ - version name”'],
        ['Split files', 'End filenames with cd1, cd2 and so on. The movie counts as watched after the last part'],
        ['Season folders', 'Season 1, S01 and similar names, including Chinese numbering'],
        ['Text subtitles', 'SRT, ASS, SSA, VTT, SMI and TTML. Big5 is not converted automatically'],
        ['Image subtitles', 'SUP and VobSub don’t display on the web. Use a player that supports them'],
        ['Watched', 'Titles are marked as watched at 90%. You can change the threshold'],
        ['Danmaku', 'Provided by a plugin, for local files only'],
      ],
      more: [
        ['Libraries and folder structure', 'guide/libraries/'],
        ['Metadata', 'guide/metadata/'],
        ['Playback', 'guide/playback/'],
        ['Subtitles', 'guide/subtitles/'],
        ['Virtual libraries and smart lists', 'guide/lists/'],
      ],
    },
    {
      slug: 'music',
      name: 'Music',
      title: 'Local music library and lossless playback',
      h1: ['Your music library', 'in lossless quality'],
      description: 'Browse local albums by artist, split tracks with CUE sheets, follow synced lyrics and build smart playlists from your listening habits.',
      lead: 'Scan local FLAC, APE, DSD and other files, then browse by artist and album. FYMS supports CUE sheets, word-by-word lyrics, smart playlists, internet radio and listening stats.',
      tags: ['Lossless and CUE', 'Smart playlists', 'Internet radio', 'Listening stats'],
      highlights: [
        ['Lossless and CUE', 'FLAC, APE, WAV and DSD, with single-file albums split into songs by CUE sheet'],
        ['Word-by-word lyrics', 'TTML and enhanced LRC, with optional translation and romanization'],
        ['Playlists and radio', 'Build playlists from rules. Add radio stations by URL or find them under Discover'],
        ['Music apps', 'Works with Feishin, Symfonium, StreamMusic and other Subsonic clients'],
      ],
      facts: [
        ['Audio formats', 'MP3, AAC, M4A, OGG, Opus, WMA, FLAC, WAV, AIFF, APE, WavPack, TTA, DSF and DFF'],
        ['Music transcoding', 'Formats the browser can’t play are transcoded on the fly, two songs at a time by default'],
        ['Untagged songs', 'Details are inferred from folder and file names and listed under Needs review for an administrator to check'],
        ['Crossfade', '0 to 12 seconds, off by default. Not available in browsers on iPhone'],
        ['Sleep timer and speed', 'At the bottom of the player'],
        ['Moved files', 'Renaming or moving a song keeps its favorites, playlists and play counts'],
        ['Play history', 'Kept for 400 days by default. Clearing it doesn’t affect listening stats'],
        ['Scrobbling', 'ListenBrainz and Last.fm, off by default'],
      ],
      more: [
        ['Local music library', 'guide/music-library/'],
        ['Playing music', 'guide/music-listen/'],
        ['Online music', 'guide/music-online/'],
        ['Connecting music apps', 'guide/music-apps/'],
      ],
    },
    {
      slug: 'plugins',
      name: 'Plugins',
      title: 'Plugins and permissions',
      h1: ['Add danmaku and', 'metadata sources'],
      description: 'Review the sites a plugin can reach before you install it. See how permissions work for metadata, danmaku and backups, including when plugins update.',
      lead: 'Danmaku, metadata sources, backup storage, AI models and music sources come from plugins. Before you install one, FYMS lists the sites it needs. Requests to any other site are blocked.',
      tags: ['Seven extension points', 'Site permissions', 'Plugin repositories', 'JavaScript'],
      highlights: [
        ['danmaku', 'Danmaku'],
        ['metadata', 'Metadata and images'],
        ['backup.target', 'Backup storage'],
        ['ai', 'AI models'],
        ['source', 'Online video'],
        ['music', 'Music'],
        ['account', 'Third-party accounts'],
      ],
      facts: [
        ['Official plugins', 'Douban, Bangumi and the short drama source are installed with FYMS. Install the others from Discover'],
        ['Third-party plugins', 'Add a repository or install a .fyp file. FYMS doesn’t review them, so make sure you trust the source'],
        ['Local network', 'Blocked by default. An administrator can allow it for each plugin'],
        ['Updates', 'Repositories are checked every 6 hours. Automatic updates are off by default and wait for approval when a plugin asks for more permissions'],
        ['Crash protection', 'A plugin that crashes 3 times in an hour is disabled. If it keeps crashing within 10 minutes of an update, FYMS reverts to the previous version'],
        ['Uninstalling', 'Settings and data are kept for 30 days. Keys and signed-in accounts are deleted right away'],
        ['Development', 'Written in JavaScript with no build step. Templates cover danmaku, metadata, backup storage and online sources'],
        ['Sample code', 'Official plugins are published in the fyms-plugins repository on GitHub'],
      ],
      more: [
        ['Installing and managing plugins', 'guide/plugins/'],
        ['Plugin development', 'plugins/overview/'],
        ['Your first plugin', 'plugins/quickstart/'],
        ['Permissions', 'plugins/permissions/'],
        ['Hosting a plugin repository', 'plugins/repository/'],
      ],
    },
    {
      slug: 'clients',
      name: 'Clients',
      title: 'Third-party players and music apps',
      h1: ['Connect the players', 'you already use'],
      description: 'Connect Emby players and Subsonic music apps directly to FYMS. Favorites and playback progress stay in sync with the web player.',
      lead: 'Video players that support Emby and music apps that support Subsonic connect directly, with no plugin to install. Favorites and playback progress stay in step with the web app.',
      tags: ['Emby', 'Subsonic', 'Browser', 'External players'],
      highlights: [
        ['Video players', 'Connect through the Emby API. Tested with Infuse, Yamby and the official Emby web app'],
        ['Music apps', 'Connect through the Subsonic API. Tested with Feishin, StreamMusic, Symfonium, Tempus and Musly'],
        ['Browsers', 'Play in any browser on a computer, tablet or phone, or install FYMS as an app'],
      ],
      facts: [
        ['Infuse', 'Plays video, not music'],
        ['Yamby', 'Plays video and music, with lyrics'],
        ['Music apps', 'Off by default. An administrator turns them on under Libraries → Music → Settings'],
        ['Music app passwords', 'Generated on the web, separate from your sign-in password. Create and revoke one for each device'],
        ['External players', 'PotPlayer, VLC, Infuse, IINA, nPlayer and MX Player'],
        ['Not supported', 'Video transcoding, live TV and Emby plugins'],
      ],
      more: [
        ['Third-party players', 'guide/clients/'],
        ['Connecting music apps', 'guide/music-apps/'],
        ['Remote access and reverse proxies', 'start/remote/'],
      ],
    },
    {
      slug: 'admin',
      name: 'Admin',
      title: 'Users and backups',
      h1: ['Manage users', 'and backups'],
      description: 'Limit library access and simultaneous streams per user, monitor playback and schedule encrypted backups to cloud storage or a NAS.',
      lead: 'Set user permissions and access limits, see who is playing what, and send encrypted backups to cloud storage or a NAS on a schedule.',
      tags: ['Playback sessions', 'User permissions', 'Encrypted backups', 'Deletion safeguards'],
      highlights: [
        ['User permissions', 'Choose which libraries each user can see, how many streams they can play and whether they can download'],
        ['Encrypted backups', 'Settings, accounts and watch history are encrypted before upload. Only the recovery key can decrypt them'],
        ['Deletion safeguards', 'If cloud storage or a drive goes offline, FYMS keeps the titles and asks an administrator before removing them'],
      ],
      facts: [
        ['Access limits', '120 requests a minute per user, 240 per IP and 8 at once by default'],
        ['Sign-in limits', 'Sign-in is blocked for a while after 10 failed attempts in 15 minutes'],
        ['Remote control', 'Pause, stop and send messages. Off by default. Works with the web player, but not with most third-party players'],
        ['Moving from Emby', 'Import Emby usernames and passwords so everyone keeps their existing password'],
        ['Not in backups', 'Videos, songs, posters and overviews'],
        ['AI assistants', 'Connect through MCP, with permissions set for each key. They can suggest cleanups but can’t delete files'],
        ['Tasks and logs', 'Follow scans, scraping and backups in admin. Log files are kept for 7 days'],
        ['Multiple nodes', 'One primary node manages the server, and edge nodes share the playback load'],
      ],
      more: [
        ['Monitoring and logs', 'guide/activity/'],
        ['Users and permissions', 'guide/users/'],
        ['Backup & restore', 'guide/backup/'],
        ['AI and MCP', 'guide/assistant/'],
        ['Configuration reference', 'guide/reference/'],
      ],
    },
  ],

  video: {
    versions: {
      title: 'Multiple versions of a movie',
      text: '4K and 1080p files in the same folder become one title with a shared poster, overview and playback progress. Pick a version on the details page, or switch during playback in the player settings.',
      link: ['How to name versions', 'guide/libraries/#multiple-versions'],
      movie: 'Movie',
      info: 'Media info',
      pick: 'Choose a version',
      play: 'Play',
      container: 'Container',
      video: 'Video',
      audio: 'Audio',
      bitrate: 'Total bitrate',
      size: 'Size',
      channels: '{n} channels',
    },
    subtitles: {
      title: 'Subtitle preview and offset',
      text: 'The preview shows the time of every line, so you can tell whether a subtitle file matches the video. If subtitles run early or late, shift them in steps of 0.5 seconds in the player, or press [ and ].',
      points: [
        'Embedded and external subtitles load automatically',
        'GBK and UTF-16 files are converted to UTF-8',
        'If the gap keeps growing, the subtitles belong to another version and need replacing',
      ],
      link: ['Subtitles', 'guide/subtitles/'],
      preview: 'Subtitle preview',
      track: 'English',
      code: 'eng',
      count: '{n} lines',
      converted: 'UTF-16 → converted',
      first: 'First line',
      last: 'Last line',
      runtime: 'Video length',
      coverage: 'Coverage',
      average: 'Average length',
      offset: 'Subtitle offset',
      hint: 'Increase it if subtitles come too early, decrease it if they’re late.',
      reset: 'Reset',
      cues: ['The salt has grown another finger’s width.', 'Listen. It’s the same distress call.', 'That’s no echo. Echoes don’t speak first.'],
    },
    chapters: {
      title: 'Chapters with thumbnails',
      text: 'FYMS reads chapters from the file and lists their names, thumbnails and start times beside the player. Select one to jump to it. If intros and credits are marked as chapters, you can skip them manually or automatically.',
      link: ['Web player', 'guide/playback/#web-player'],
      list: 'Chapters · {n}',
      pick: 'Choose a chapter',
      number: 'Chapter {n}',
      still: 'Still from {title}',
      close: 'Close',
    },
  },

  music: {
    library: {
      title: 'Lossless formats and CUE sheets',
      text: 'FYMS plays FLAC, APE, WAV and DSD. If an album is a single file, it’s split into songs using the CUE sheet in the same folder or the one embedded in the file.',
      link: ['Local music library', 'guide/music-library/'],
      pick: 'Choose an album',
      cue: 'Split by CUE',
      files: 'One file per song',
    },
    rules: {
      title: 'Smart playlists built from rules',
      text: 'Set the conditions, order and number of songs. The playlist updates as your library changes.',
      points: [
        'Filter by genre, artist, year, language, quality, date added, rating, play count and more',
        'Group conditions and match all or any of them',
        'Start from templates such as recently added, not heard in a while and often played but not in favorites',
      ],
      link: ['Playlists', 'guide/music-listen/#playlists'],
      name: 'New smart playlist',
      rulesLabel: 'Conditions',
      summary: '{n} songs · {time}',
      filters: ['All songs', 'Quality: Hi-Res', 'Year 2024 to 2026', '4 minutes or longer'],
    },
    radio: {
      title: 'Internet radio',
      text: 'Find stations by name, country, language or genre under Discover, or add one by its stream URL. Administrators can share stations with everyone.',
      link: ['Internet radio', 'guide/music-listen/#internet-radio'],
      pick: 'Choose a station',
      now: 'Now playing: {name}',
      stations: [
        { name: 'Late Night Jazz', note: 'Jazz · AAC 192k', url: 'https://radio.example.com/jazz.m3u8' },
        { name: 'Chamber Music', note: 'Classical · FLAC', url: 'https://radio.example.com/chamber.ogg' },
        { name: 'Ambient Waves', note: 'Ambient · Opus 160k', url: 'https://radio.example.com/ambient.opus' },
      ],
    },
  },

  plugins: {
    permissions: {
      title: 'Check site access before you install',
      text: 'The install window lists every site a plugin needs and why. Nothing is installed until you confirm. Requests to other sites are blocked, and you can allow more sites later under Permissions.',
      points: [
        'Plugins can’t read your media files, the database or other plugins’ settings',
        'Local network access is off until an administrator allows it',
        'Plugins run in a separate process, so a failure doesn’t interrupt playback',
      ],
      link: ['Permissions', 'plugins/permissions/'],
      pick: 'Choose a plugin',
      confirm: 'Confirm installation',
      sites: 'Website access',
      purpose: 'Purpose — {text}',
      filled: 'Sites listed in “{field}”',
      more: 'More information',
      id: 'Plugin ID',
      storage: 'Up to {n} MB of storage after installation',
      cancel: 'Cancel',
      install: 'Install',
      list: [
        {
          name: 'TVDB', id: 'fyms.tvdb', version: '1.0.1', storage: 1,
          text: 'Gets TV show details, posters and season posters from TheTVDB',
          hosts: [['api4.thetvdb.com', 'sign in, search for shows and get details']], field: '',
        },
        {
          name: 'Danmaku (DanDanPlay-compatible)', id: 'fyms.dandanplay', version: '1.0.4', storage: 20,
          text: 'Finds danmaku automatically, from DanDanPlay itself or any server with a compatible API',
          hosts: [['api.dandanplay.net', 'search titles and get danmaku when DanDanPlay is the source']], field: 'Server address',
        },
        {
          name: 'WebDAV', id: 'fyms.webdav', version: '1.0.3', storage: 20,
          text: 'Stores encrypted FYMS backups on cloud storage or a NAS that supports WebDAV',
          hosts: [], field: 'WebDAV address',
        },
      ],
    },
    code: {
      title: 'Write plugins in JavaScript',
      text: 'A plugin is a manifest and one code file, with no build step. The command-line tool ships in the FYMS image, so you can call plugin methods locally and see what they return.',
      link: ['Your first plugin', 'plugins/quickstart/'],
      pick: 'Choose an example',
      run: 'Call',
      ready: 'Select “Call” to see the result',
      done: 'Result',
      samples: [
        {
          name: 'Danmaku',
          code: `definePlugin({
  danmaku: {
    match(q) {
      const page = http.fetch(url.resolve(config.server, 'match?title=' + url.queryEscape(q.title)))
      if (page.status !== 200) {
        return { ok: false, error: { code: 'unavailable', message: 'Server returned ' + page.status } }
      }
      return { ok: true, data: { items: JSON.parse(page.body) } }
    },
    // search, episodes, fetch
  },
  test() {
    return { ok: true, data: { message: 'Connected' } }
  },
})`,
          call: 'danmaku.match {"title":"Tidehouse Night Logs","season":1,"episode":2}',
          result: `{
  "items": [
    {
      "id": "tidehouse-2",
      "workId": "tidehouse",
      "workTitle": "Tidehouse Night Logs",
      "title": "Two Short Flashes",
      "season": 1,
      "number": 2
    }
  ]
}`,
        },
        {
          name: 'Metadata',
          code: `definePlugin({
  metadata: {
    search(q) {
      const page = http.fetch('https://api.example.com/search?title=' + url.queryEscape(q.title))
      return { ok: true, data: { items: JSON.parse(page.body) } }
    },
    get(q) {
      const page = http.fetch('https://api.example.com/movie/' + q.id)
      if (page.status === 404) {
        return { ok: false, error: { code: 'not_found', message: 'No such title' } }
      }
      return { ok: true, data: JSON.parse(page.body) }
    },
  },
})`,
          call: 'metadata.search {"media":"movie","title":"Salt Lake Tuning Day","year":2025}',
          result: `{
  "items": [
    {
      "providerId": "1024",
      "title": "Salt Lake Tuning Day",
      "year": 2025
    }
  ]
}`,
        },
        {
          name: 'Backup storage',
          code: `definePlugin({
  'backup.target': {
    // FYMS encrypts and uploads the file. The plugin only returns the URL
    put(q) {
      const target = config.server + '/' + q.name
      return {
        ok: true,
        data: { uploadId: String(q.size), request: { method: 'PUT', url: target } },
      }
    },
    // putDone, list, open, remove
  },
  test() {
    return { ok: true, data: { message: 'Connected' } }
  },
})`,
          call: 'test',
          result: `{
  "message": "Connected"
}`,
        },
      ],
    },
  },

  clients: {
    connect: {
      title: 'Connection settings',
      text: 'Video players use your FYMS username and password. Music apps use passwords generated just for them. If you lose a device, revoke its password and your other devices keep working.',
      link: ['Third-party players', 'guide/clients/'],
      pick: 'Choose a client',
      type: 'Server type',
      address: 'Server URL',
      user: 'Username',
      password: 'Password',
      own: 'Your FYMS password',
      copy: 'Copy',
      copied: 'Copied',
      generate: 'Create password',
      once: 'This is shown only once.',
      emby: 'Emby API',
      subsonic: 'Subsonic API',
      apps: [
        { key: 'infuse', name: 'Infuse', platforms: 'iOS, macOS, tvOS', type: 'Emby', music: false, text: 'Add a server, choose Emby and enter these details. Plays video, not music.' },
        { key: 'yamby', name: 'Yamby', platforms: 'Android', type: 'Emby', music: false, text: 'Add a server, choose Emby and enter these details. Plays video and music, with lyrics.' },
        { key: 'feishin', name: 'Feishin', platforms: 'Desktop, web', type: 'Navidrome', music: true, text: 'First create a password on the web under Music → Connect music apps. Supports word-by-word lyrics.' },
        { key: 'streammusic', name: 'StreamMusic', platforms: 'iOS, Android, desktop', type: 'Navidrome', music: true, text: 'First create a password on the web under Music → Connect music apps. Version 2.0 and later can search online songs directly.' },
        { key: 'symfonium', name: 'Symfonium', platforms: 'Android', type: '(Open)Subsonic', music: true, text: 'First create a password on the web under Music → Connect music apps. Sync again in the app after adding songs.' },
      ],
    },
    external: {
      title: 'Open a video in an external player',
      text: 'Select Open in app on the details page to open the video in a player installed on your device. Whether it resumes where you left off depends on the player. The link contains your sign-in token, so don’t share it.',
      link: ['External players', 'guide/playback/#external-players'],
      menu: 'Open in app',
      note: 'Open this version in an external player',
      hidden: 'token',
    },
  },

  admin: {
    live: {
      title: 'See what’s playing',
      text: 'Monitoring → Live shows who is watching, what they’re playing and on which client. With remote control turned on, you can pause or stop playback and send messages.',
      link: ['Monitoring and logs', 'guide/activity/'],
      rate: 'Outbound',
      sessions: 'Playback sessions',
      transfers: 'Active transfers',
      heading: 'Playback sessions',
      note: 'Reported by clients',
      offline: 'This client isn’t connected, so it can’t be controlled',
      pause: 'Pause',
      play: 'Resume',
      stop: 'Stop',
      message: 'Send message',
      episode: '{series} S01E0{n} {title}',
      viewers: ['Lin Zhou', 'Chen Yuan', 'Su He'],
      paused: 'Paused',
    },
    users: {
      title: 'User permissions and access limits',
      text: 'Each user has their own favorites, playback progress and playlists. Choose which libraries they can open, how many streams they can play at once and how many requests they can make. You can also import usernames and passwords from Emby.',
      link: ['Users and permissions', 'guide/users/'],
      pick: 'Choose a user',
      names: ['Lin Zhou (administrator)', 'Chen Yuan', 'Living room TV'],
      libraries: 'Allowed libraries',
      kinds: ['Movies', 'TV shows', 'Music'],
      streams: 'Simultaneous streams',
      download: 'Download content',
      requests: 'Requests per minute',
      unlimited: 'Unlimited',
      on: 'On',
      off: 'Off',
      inherit: 'global default',
    },
    backup: {
      title: 'Encrypted backups and deletion safeguards',
      text: 'Backups are encrypted with age before upload, so neither the storage provider nor the plugin can read them. If a media folder goes offline, FYMS keeps its titles and waits for an administrator to confirm.',
      link: ['Backup & restore', 'guide/backup/'],
      heading: 'Cloud backup',
      run: 'Back up now',
      plan: 'Daily at 04:30 · WebDAV · keeps the last 7',
      last: 'Last success today 04:30, 4.2 MB',
      just: 'Last success just now, 4.2 MB',
      steps: [
        ['Create the backup', 'Settings, accounts, watch history and favorites'],
        ['Encrypt', 'On the FYMS host. The recovery key decrypts it'],
        ['Upload and verify', 'Old backups are removed only after the new one is verified'],
      ],
      running: ['Creating the backup', 'Encrypting', 'Uploading'],
    },
    holds: {
      title: 'Deletions to confirm',
      text: 'Everything in these folders suddenly disappeared, most likely because a drive isn’t mounted. Nothing was deleted, and favorites and watch progress are kept. Mount the drive and scan again to bring them back. Confirm only if you deleted the files yourself.',
      library: 'Movies',
      detail: '16 of 16 are missing',
      confirm: 'I deleted them',
      warning: 'Scans again, then removes the 16 items still missing, along with favorites and watch progress. This can’t be undone.',
      cancel: 'Cancel',
      remove: 'Delete',
      removed: 'Scanning',
    },
  },
}
