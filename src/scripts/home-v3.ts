/**
 * FYMS 首页第三版（v3c）离散七屏一镜到底导演引擎
 * - 任何时刻松手都停在 7 个完整画面之一（首屏 / 海报墙 / 智能片单 / 播放器 / 音乐 / 换设备 / 影厅），永不停在中间态
 * - 滚轮 / 触控板 / 触摸 / 键盘一次触发走完一屏（0.7～1.1 秒缓动），防惯性跳屏、近尾可连切、中途反向就地倒回
 * - 海报墙 11 部严格去重并与首屏原子互换；进场自动播文件名→逐张亮起→完整墙（文件名阶段左下文字退让）
 * - 支持滚动条拖拽回正、锚点、浏览器后退/刷新恢复、右侧液态玻璃圆点、Ctrl+F/读屏可达、不阻拦 Ctrl+滚轮缩放
 */

import { warmScenes } from './home-images'

interface WallFilmData {
  id: string
  title: string
  year: number
  genre0: string
  accent: string
  bgDeep: string
  poster: string
  posterFocus: [number, number]
  rawFile: string
  rawNote: string
  hasNfo: boolean
  multiVersion: boolean
  splitParts: boolean
}

interface HeroFilmData {
  id: string
  title: string
  year: number
  durationMin: number
  genres: string[]
  accent: string
  bgDeep: string
  toneSecondary: string
  poster: string
  posterFocus?: [number, number]
  motionLimit: {
    subX: number
    subY: number
    fgX: number
    fgY: number
  }
}

interface ChapterData {
  label: string
  start: number
  end: number
}

interface SubtitleData {
  start: number
  end: number
  en: string
  zh: string
}

interface LyricWordData {
  text: string
  start: number
  end: number
}

interface LyricLineData {
  start: number
  end: number
  words: LyricWordData[]
  translation: string
}

interface AlbumTrackData {
  id: string
  title: string
  artist: string
  year: number
  accent: string
  bgDeep: string
  cover: string
  durationLabel: string
  totalSeconds: number
  clipOffsetSec: number
  spec: string
  lyrics: LyricLineData[]
}

interface HomeV3Payload {
  locale: string
  minUnit: string
  wordJoiner: string
  coverAltSuffix: string
  posterSuffix: string
  badgeLabels: { nfo: string; multi: string; split: string }
  allFilms: WallFilmData[]
  heroFilms: HeroFilmData[]
  chapters: ChapterData[]
  subtitles: SubtitleData[]
  subtitleModes: [string, string, string]
  danmakuLines: string[]
  skipIntro: string
  introSkipped: string
  albums: AlbumTrackData[]
  handoff: {
    toPhone: string
    toScreen: string
    playing: string
    ready: string
  }
  copyLabels: {
    copy: string
    copied: string
  }
}

declare global {
  interface Window {
    __fymsScene?: {
      getState: () => {
        currentScene: number
        targetScene: number
        scenePos: number
        animating: boolean
        isSettled: boolean
        wallPhase: number
      }
      goTo: (scene: number, instant?: boolean) => void
    }
  }
}

const SCENE_COUNT = 7
const ANCHOR_TO_SCENE: Record<string, number> = {
  opening: 0,
  library: 1,
  smart: 2,
  player: 3,
  music: 4,
  handoff: 5,
  install: 6,
}

const clamp = (v: number, min = 0, max = 1) => Math.max(min, Math.min(max, v))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0))
  return t * t * (3 - 2 * t)
}
const easeCinema = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2)
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3

const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches

function readPayload(): HomeV3Payload | null {
  const el = document.getElementById('fyms-v3-data')
  if (!el?.textContent) return null
  try {
    return JSON.parse(el.textContent) as HomeV3Payload
  } catch {
    return null
  }
}

/**
 * 1. Chromium 边缘折射法线图（64×64，外缘 19% 凸镜折弯，中央 62% 中性清晰）
 */
function setupLiquidGlassRefraction() {
  if (REDUCED) return
  const ua = navigator.userAgent
  const isChromium = /Chrome|Chromium|Edg/.test(ua) && !/Firefox|FxiOS/.test(ua) && !/Version\/[\d.]+.*Safari/.test(ua)
  const feImg = document.getElementById('fyms-glass-map-img') as SVGFEImageElement | null
  if (!isChromium || !feImg) return

  try {
    const size = 64
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const img = ctx.createImageData(size, size)
    const data = img.data
    const rim = 0.19

    for (let y = 0; y < size; y++) {
      const ny = y / (size - 1)
      const dyEdge = Math.min(ny, 1 - ny)
      for (let x = 0; x < size; x++) {
        const nx = x / (size - 1)
        const dxEdge = Math.min(nx, 1 - nx)

        let gx = 0
        let gy = 0
        if (dxEdge < rim) {
          const s = (1 - dxEdge / rim) ** 1.85
          gx = nx < 0.5 ? s : -s
        }
        if (dyEdge < rim) {
          const s = (1 - dyEdge / rim) ** 1.85
          gy = ny < 0.5 ? s : -s
        }

        const idx = (y * size + x) * 4
        data[idx] = Math.round(128 + gx * 116)
        data[idx + 1] = Math.round(128 + gy * 116)
        data[idx + 2] = 128
        data[idx + 3] = 255
      }
    }

    ctx.putImageData(img, 0, 0)
    feImg.setAttribute('href', canvas.toDataURL('image/png'))
    document.documentElement.classList.add('lg-svg-refract')
  } catch {
    // Safari / Firefox 优雅回退
  }
}

function initGlassSpecularHover() {
  if (REDUCED || !window.matchMedia('(hover: hover)').matches) return
  document.querySelectorAll<HTMLElement>('.lg-glass').forEach(pane => {
    pane.addEventListener('pointermove', e => {
      const rect = pane.getBoundingClientRect()
      const rx = (e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5
      const ry = (e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5
      pane.style.setProperty('--lg-angle', `${Math.round(128 + rx * 42 - ry * 26)}deg`)
    }, { passive: true })
  })
}

/**
 * 2. 开场品牌光束动画
 */
function initBrandBeam() {
  const wordmark = document.querySelector<HTMLElement>('[data-brand-wordmark]')
  if (!wordmark || REDUCED) return

  const inits = Array.from(wordmark.querySelectorAll<HTMLElement>('.bm-init'))
  const rests = Array.from(wordmark.querySelectorAll<HTMLElement>('.bm-rest'))
  if (inits.length !== 4 || rests.length !== 4) return

  let playing = false

  const playSequence = () => {
    if (playing) return
    playing = true

    const rects = inits.map(el => el.getBoundingClientRect())
    const letterGap = Math.max(4, rects[0].width * 0.12)
    let cursor = rects[0].left

    const offsets = rects.map(r => {
      const dx = cursor - r.left
      cursor += r.width + letterGap
      return dx
    })

    wordmark.classList.remove('is-beam-sweeping')
    wordmark.classList.add('is-beam-pre')
    inits.forEach((el, i) => {
      el.style.transition = 'none'
      el.style.transform = `translate3d(${offsets[i].toFixed(1)}px, 0, 0)`
      el.style.opacity = '0.28'
    })
    rests.forEach(el => {
      el.style.transition = 'none'
      el.style.opacity = '0'
      el.style.clipPath = 'inset(0 100% 0 0)'
      el.style.transform = 'translate3d(-8px, 0, 0)'
    })

    void wordmark.offsetWidth
    wordmark.classList.add('is-beam-sweeping')

    inits.forEach((el, i) => {
      window.setTimeout(() => {
        el.style.transition = 'opacity 180ms cubic-bezier(0.16, 1, 0.3, 1)'
        el.style.opacity = '1'
      }, 36 + i * 44)
    })

    window.setTimeout(() => {
      wordmark.classList.remove('is-beam-pre')
      inits.forEach((el, i) => {
        el.style.transition = `transform 420ms cubic-bezier(0.16, 1, 0.3, 1) ${i * 18}ms`
        el.style.transform = 'translate3d(0, 0, 0)'
      })
      rests.forEach((el, i) => {
        el.style.transition = `opacity 320ms cubic-bezier(0.16, 1, 0.3, 1) ${80 + i * 32}ms, clip-path 400ms cubic-bezier(0.16, 1, 0.3, 1) ${70 + i * 32}ms, transform 400ms cubic-bezier(0.16, 1, 0.3, 1) ${70 + i * 32}ms`
        el.style.opacity = '1'
        el.style.clipPath = 'inset(0 0% 0 0)'
        el.style.transform = 'translate3d(0, 0, 0)'
      })
      window.setTimeout(() => { playing = false }, 540)
    }, 250)
  }

  requestAnimationFrame(() => playSequence())

  wordmark.addEventListener('click', () => playSequence())
}

/**
 * 墙面瓷砖写入工具：原子同步海报图、焦点、片名、年份/类型、徽章、文件名与注释，保证绝不重复、绝不错配
 */
function populateWallTile(tile: HTMLElement, film: WallFilmData, payload: HomeV3Payload) {
  tile.dataset.filmId = film.id
  const soft = document.querySelector<HTMLElement>(`[data-soft-tile="${tile.dataset.wallTile}"]`)
  if (soft) soft.dataset.softFilm = film.id
  tile.style.setProperty('--tile-accent', film.accent)
  tile.style.setProperty('--tile-deep', film.bgDeep)

  const img = tile.querySelector<HTMLImageElement>('[data-tile-img]')
  if (img && film.poster) {
    img.src = film.poster
    img.alt = `${film.title} ${payload.posterSuffix}`
    img.style.objectPosition = `${film.posterFocus[0] * 100}% ${film.posterFocus[1] * 100}%`
  }

  const titleEl = tile.querySelector<HTMLElement>('[data-tile-title]')
  if (titleEl) titleEl.textContent = film.title

  const subEl = tile.querySelector<HTMLElement>('[data-tile-sub]')
  if (subEl) subEl.textContent = `${film.year} · ${film.genre0}`

  const fileEl = tile.querySelector<HTMLElement>('[data-tile-file]')
  if (fileEl) fileEl.textContent = film.rawFile

  const noteEl = tile.querySelector<HTMLElement>('[data-tile-note]')
  if (noteEl) {
    noteEl.textContent = film.rawNote
    noteEl.hidden = !film.rawNote
  }

  const badgesEl = tile.querySelector<HTMLElement>('[data-tile-badges]')
  if (badgesEl) {
    const html: string[] = []
    if (film.hasNfo) html.push(`<i class="wall-micro-tag">${payload.badgeLabels.nfo}</i>`)
    if (film.multiVersion) html.push(`<i class="wall-micro-tag is-accent">${payload.badgeLabels.multi}</i>`)
    if (film.splitParts) html.push(`<i class="wall-micro-tag is-accent">${payload.badgeLabels.split}</i>`)
    badgesEl.innerHTML = html.join('')
  }
}

/**
 * 3. 首屏分层主舞台 + 墙面中央瓷砖原子互换 + 关键图主动预解码
 */
function initHeroStage(payload: HomeV3Payload) {
  const root = document.documentElement
  const slots = Array.from(document.querySelectorAll<HTMLElement>('[data-hero-slot]'))
  const dock = document.querySelector<HTMLElement>('[data-hero-dock]')
  const lens = document.querySelector<HTMLElement>('[data-dock-lens]')
  const picks = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-hero-pick]'))
  const nowTitle = document.querySelector<HTMLElement>('[data-now-title]')
  const nowMeta = document.querySelector<HTMLElement>('[data-now-meta]')
  const heroMorphImg = document.querySelector<HTMLImageElement>('[data-hero-morph-img]')
  const wallFilmMap = new Map(payload.allFilms.map(f => [f.id, f]))

  if (!slots.length || !picks.length) return

  let activeIdx = 0
  let lastSwitchAt = performance.now()
  let paused = false
  let heroActive = true
  let autoRaf = 0
  const DURATION = 7000

  const hydrateSlot = (idx: number) => {
    const slot = slots[idx]
    if (!slot || slot.dataset.hydrated === '1') return
    slot.dataset.hydrated = '1'
    slot.querySelectorAll<HTMLImageElement>('img[data-src]').forEach(img => {
      if (img.dataset.src) {
        img.loading = 'eager'
        img.src = img.dataset.src
        img.removeAttribute('data-src')
      }
    })
  }

  const syncWallCenterWithFilm = (newFilmId: string) => {
    const centerTile = document.querySelector<HTMLElement>('[data-wall-center-tile]')
    const newFilm = wallFilmMap.get(newFilmId)
    if (!centerTile || !newFilm) return
    const oldFilmId = centerTile.dataset.filmId ?? ''
    if (oldFilmId === newFilmId) return

    const otherTile = Array.from(document.querySelectorAll<HTMLElement>('[data-wall-tile]'))
      .find(t => t !== centerTile && t.dataset.filmId === newFilmId)
    const oldFilm = wallFilmMap.get(oldFilmId)

    populateWallTile(centerTile, newFilm, payload)
    if (otherTile && oldFilm) {
      populateWallTile(otherTile, oldFilm, payload)
    }
  }

  const positionLens = (idx: number, animateStretch = true) => {
    const btn = picks[idx]
    if (!btn || !dock || !lens) return
    const dockRect = dock.getBoundingClientRect()
    const btnRect = btn.getBoundingClientRect()
    const x = btnRect.left - dockRect.left - 3
    lens.style.width = `${btnRect.width + 6}px`
    lens.style.height = `${btnRect.height + 6}px`
    lens.style.setProperty('--lens-x', `${x}px`)

    if (animateStretch && !REDUCED) {
      lens.style.setProperty('--lens-sx', '1.12')
      lens.style.setProperty('--lens-sy', '0.92')
      window.setTimeout(() => {
        lens.style.setProperty('--lens-sx', '1')
        lens.style.setProperty('--lens-sy', '1')
      }, 180)
    }
  }

  let pending = 0
  const applyFilm = async (idx: number, animateLens = true) => {
    const film = payload.heroFilms[idx]
    if (!film) return
    const request = ++pending
    lastSwitchAt = performance.now()
    hydrateSlot(idx)
    // 弱网下先保留当前画面。连续点选时只响应最后一次。
    const layers = Array.from(slots[idx].querySelectorAll('img'))
    await Promise.allSettled(layers.map(img => img.decode()))
    if (request !== pending || !heroActive) return
    activeIdx = idx
    lastSwitchAt = performance.now()

    slots.forEach((slot, i) => slot.classList.toggle('is-active', i === idx))
    picks.forEach((btn, i) => {
      const on = i === idx
      btn.classList.toggle('is-active', on)
      btn.setAttribute('aria-selected', on ? 'true' : 'false')
    })

    root.style.setProperty('--v3-accent', film.accent)
    root.style.setProperty('--v3-deep', film.bgDeep)
    root.style.setProperty('--v3-sec', film.toneSecondary)

    if (nowTitle) nowTitle.textContent = film.title
    if (nowMeta) {
      nowMeta.innerHTML = `${film.year}<span class="meta-sep">·</span>${film.durationMin} ${payload.minUnit}<span class="meta-sep">·</span>${film.genres.join(' / ')}`
    }
    if (heroMorphImg && film.poster) {
      heroMorphImg.parentElement!.dataset.filmId = film.id
      heroMorphImg.src = film.poster
      if (film.posterFocus) {
        heroMorphImg.style.objectPosition = `${film.posterFocus[0] * 100}% ${film.posterFocus[1] * 100}%`
      }
    }

    syncWallCenterWithFilm(film.id)
    positionLens(idx, animateLens)
  }

  picks.forEach((btn, idx) => {
    btn.addEventListener('click', () => applyFilm(idx, true))
    btn.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        const next = (idx + 1) % picks.length
        applyFilm(next, true)
        picks[next].focus()
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        const prev = (idx - 1 + picks.length) % picks.length
        applyFilm(prev, true)
        picks[prev].focus()
      }
    })
  })

  if (dock) {
    dock.addEventListener('pointerenter', () => { paused = true })
    dock.addEventListener('pointerleave', () => { paused = false; lastSwitchAt = performance.now() })
  }

  window.addEventListener('resize', () => positionLens(activeIdx, false), { passive: true })
  requestAnimationFrame(() => positionLens(0, false))

  if (!REDUCED && window.matchMedia('(hover: hover)').matches) {
    let tx = 0
    let ty = 0
    let cx = 0
    let cy = 0
    let pRaf = 0

    const stepParallax = () => {
      pRaf = 0
      cx += (tx - cx) * 0.1
      cy += (ty - cy) * 0.1
      const slot = slots[activeIdx]
      const lim = payload.heroFilms[activeIdx]?.motionLimit
      if (slot && lim) {
        slot.style.setProperty('--bg-x', `${(-cx * 10).toFixed(2)}px`)
        slot.style.setProperty('--bg-y', `${(-cy * 6).toFixed(2)}px`)
        slot.style.setProperty('--sub-x', `${(-cx * lim.subX).toFixed(2)}px`)
        slot.style.setProperty('--sub-y', `${(-cy * lim.subY).toFixed(2)}px`)
        slot.style.setProperty('--fg-x', `${(-cx * lim.fgX).toFixed(2)}px`)
        slot.style.setProperty('--fg-y', `${(-cy * lim.fgY).toFixed(2)}px`)
      }
      if (Math.abs(tx - cx) > 0.002 || Math.abs(ty - cy) > 0.002) {
        pRaf = requestAnimationFrame(stepParallax)
      }
    }

    window.addEventListener('pointermove', e => {
      if (!heroActive) return
      tx = (e.clientX / window.innerWidth - 0.5) * 2
      ty = (e.clientY / window.innerHeight - 0.5) * 2
      if (!pRaf) pRaf = requestAnimationFrame(stepParallax)
    }, { passive: true })
  }

  if (!REDUCED) {
    const tickAuto = (now: number) => {
      autoRaf = 0
      if (!heroActive) return
      if (!paused && document.visibilityState === 'visible') {
        const elapsed = now - lastSwitchAt
        if (lens) lens.style.setProperty('--hero-timer', clamp(elapsed / DURATION).toFixed(3))
        if (elapsed >= DURATION) {
          applyFilm((activeIdx + 1) % picks.length, true)
        }
      } else {
        lastSwitchAt = now
      }
      autoRaf = requestAnimationFrame(tickAuto)
    }

    const startAuto = () => {
      if (!autoRaf && heroActive) {
        lastSwitchAt = performance.now()
        autoRaf = requestAnimationFrame(tickAuto)
      }
    }

    window.addEventListener('fyms:scene-change', (ev: Event) => {
      const scene = (ev as CustomEvent<{ scene: number }>).detail?.scene ?? 0
      const on = scene === 0
      if (on && !heroActive) {
        heroActive = true
        startAuto()
      } else if (!on && heroActive) {
        heroActive = false
      }
    })

    startAuto()
  }
}

/**
 * 4. 离散七屏一镜到底导演引擎（核心状态机）
 */
function initSceneDirector(payload: HomeV3Payload) {
  const nav = document.querySelector<HTMLElement>('[data-v3-nav]')
  const actCinema = document.querySelector<HTMLElement>('[data-act-cinema]')
  const cinemaSticky = document.querySelector<HTMLElement>('[data-cinema-sticky]')
  const heroScreen = document.querySelector<HTMLElement>('[data-hero-screen]')
  const heroMorph = document.querySelector<HTMLElement>('[data-hero-poster-morph]')
  const heroUi = document.querySelector<HTMLElement>('[data-hero-ui]')
  const wallStage = document.querySelector<HTMLElement>('[data-wall-stage]')
  const wallCols = Array.from(document.querySelectorAll<HTMLElement>('[data-wall-col]'))
  const centerPoster = document.querySelector<HTMLElement>('[data-wall-center-poster]')
  const wallTiles = Array.from(document.querySelectorAll<HTMLElement>('[data-wall-tile]')).map((tile, i) => ({
    tile,
    idx: i,
    dim: tile.querySelector<HTMLElement>('.wall-tile-dim'),
    ribbon: tile.querySelector<HTMLElement>('.wall-file-ribbon'),
    badges: tile.querySelector<HTMLElement>('.wall-tile-badges'),
  }))
  const libOverlay = document.querySelector<HTMLElement>('[data-library-overlay]')
  const phaseBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-lib-phase]'))
  const smartScrim = document.querySelector<HTMLElement>('[data-smart-scrim]')
  const smartLayer = document.querySelector<HTMLElement>('[data-smart-wall-layer]')

  const actPlayer = document.querySelector<HTMLElement>('[data-act-player]')
  const playerStage = document.querySelector<HTMLElement>('[data-player-stage]')
  const playerSoft = document.querySelector<HTMLElement>('[data-player-soft]')
  const playerUi = document.querySelector<HTMLElement>('[data-player-ui]')

  const actMusic = document.querySelector<HTMLElement>('[data-act-music]')
  const musicUi = document.querySelector<HTMLElement>('[data-music-ui]')

  const actHandoff = document.querySelector<HTMLElement>('[data-act-handoff]')
  const handoffSticky = document.querySelector<HTMLElement>('[data-handoff-sticky]')
  const handoffFs = document.querySelector<HTMLElement>('[data-handoff-fs]')
  const handoffFsHud = document.querySelector<HTMLElement>('[data-handoff-fs-hud]')
  const handoffCopy = document.querySelector<HTMLElement>('[data-handoff-copy]')
  const handoffPhone = document.querySelector<HTMLElement>('[data-handoff-phone]')
  const phoneState = handoffSticky?.querySelector<HTMLElement>('[data-phone-state]') ?? null

  const actEnding = document.querySelector<HTMLElement>('[data-act-ending]')
  const dotBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-scene-dot]'))

  if (!actCinema || !cinemaSticky || !heroScreen || !heroUi || !wallStage || !libOverlay || !smartLayer) return

  // 减少动态效果模式：静态垂直页面，圆点仍可一键直达
  if (REDUCED) {
    const reducedTargets = [heroUi, wallStage, smartLayer, actPlayer, actMusic, actHandoff, actEnding]
    dotBtns.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        reducedTargets[idx]?.scrollIntoView({ behavior: 'auto', block: 'start' })
        dotBtns.forEach((b, i) => {
          b.classList.toggle('is-active', i === idx)
          if (i === idx) b.setAttribute('aria-current', 'step')
          else b.removeAttribute('aria-current')
        })
      })
    })
    window.__fymsScene = {
      getState: () => ({ currentScene: 0, targetScene: 0, scenePos: 0, animating: false, isSettled: true, wallPhase: 2 }),
      goTo: idx => { reducedTargets[clamp(idx, 0, SCENE_COUNT - 1)]?.scrollIntoView({ behavior: 'auto' }) },
    }
    return
  }

  const metrics = {
    vw: window.innerWidth,
    vh: window.innerHeight,
    isMobile: window.innerWidth <= 900,
    landDx: 0,
    landDy: 0,
    landScale: 0.5,
    landInsetX: 31.25,
    landRadius: 26,
    hoDx: 0,
    hoDy: 0,
    hoSx: 0.2,
    hoSy: 0.2,
  }

  const measure = () => {
    metrics.vw = window.innerWidth
    metrics.vh = cinemaSticky.offsetHeight || window.innerHeight
    metrics.isMobile = metrics.vw <= 900

    if (centerPoster) {
      const savedWallTf = wallStage.style.transform
      const savedWallOp = wallStage.style.opacity
      const savedColYs = wallCols.map(c => c.style.getPropertyValue('--col-y'))

      wallStage.style.transform = 'scale(1)'
      wallStage.style.opacity = '1'
      wallCols.forEach(c => c.style.setProperty('--col-y', '0px'))

      const stageR = cinemaSticky.getBoundingClientRect()
      const tileR = centerPoster.getBoundingClientRect()

      if (tileR.width > 20 && tileR.height > 20 && stageR.width > 0 && stageR.height > 0) {
        const tileCx = (tileR.left - stageR.left) + tileR.width / 2
        const tileCy = (tileR.top - stageR.top) + tileR.height / 2
        metrics.landDx = tileCx - stageR.width / 2
        metrics.landDy = tileCy - stageR.height / 2
        metrics.landScale = tileR.height / stageR.height
        const unclippedW = stageR.width * metrics.landScale
        const visibleRatio = clamp(tileR.width / Math.max(unclippedW, 1), 0.15, 1)
        metrics.landInsetX = ((1 - visibleRatio) / 2) * 100
        metrics.landRadius = 14 / Math.max(metrics.landScale, 0.2)

        if (heroMorph) {
          heroMorph.style.setProperty('--morph-left', `${metrics.landInsetX.toFixed(3)}%`)
          heroMorph.style.setProperty('--morph-w', `${(visibleRatio * 100).toFixed(3)}%`)
        }
      }

      wallStage.style.transform = savedWallTf
      wallStage.style.opacity = savedWallOp
      wallCols.forEach((c, i) => {
        if (savedColYs[i]) c.style.setProperty('--col-y', savedColYs[i])
        else c.style.removeProperty('--col-y')
      })
    }

    if (!metrics.isMobile && actHandoff && handoffPhone && handoffSticky) {
      const savedPhone = handoffPhone.style.transform
      handoffPhone.style.transform = 'none'
      const stickyR = handoffSticky.getBoundingClientRect()
      const slot = handoffPhone.querySelector<HTMLElement>('[data-phone-slot]') ?? handoffPhone
      const slotR = slot.getBoundingClientRect()
      if (slotR.width > 20 && stickyR.width > 0) {
        metrics.hoDx = (slotR.left + slotR.width / 2) - (stickyR.left + stickyR.width / 2)
        metrics.hoDy = (slotR.top + slotR.height / 2) - (stickyR.top + stickyR.height / 2)
        metrics.hoSx = slotR.width / Math.max(stickyR.width, 1)
        metrics.hoSy = slotR.height / Math.max(stickyR.height, 1)
      }
      handoffPhone.style.transform = savedPhone
    }
  }

  // ----- 海报墙幕内自动导演序列（独立于滚动，进幕自动播完，点击三阶段可重看） -----
  let wallSeqProg = 1 // 0 = 原始文件名, 0.5 = 逐张亮起, 1 = 完整海报墙
  let wallSeqPhase = 2
  let wallSeqRaf = 0
  let wallSeqHoldTimer = 0
  const WALL_START = 0.05
  const WALL_VISIBLE_FROM = 0.08 // 和 paintScenePos 里海报墙开始淡入的位置一致

  const applyWallSequence = (prog: number) => {
    wallSeqProg = clamp(prog, 0, 1)
    const phase = wallSeqProg < 0.22 ? 0 : wallSeqProg < 0.86 ? 1 : 2
    wallSeqPhase = phase

    for (let i = 0; i < wallTiles.length; i++) {
      const { dim, ribbon, badges } = wallTiles[i]
      const tStart = 0.22 + (i / wallTiles.length) * 0.44
      const tEnd = tStart + 0.20
      const lit = smoothstep(tStart, tEnd, wallSeqProg)
      const fileVis = smoothstep(0.0, 0.08, wallSeqProg) * (1 - lit)

      if (dim) dim.style.opacity = lit >= 0.99 ? '0' : (1 - lit).toFixed(3)
      if (ribbon) {
        ribbon.style.opacity = fileVis.toFixed(3)
        if (fileVis > 0.01) {
          ribbon.style.transform = `translate3d(0, calc(-50% + ${lerp(0, -24, lit).toFixed(1)}px), 0) scale(${lerp(1, 0.9, lit).toFixed(3)})`
        }
      }
      if (badges) {
        badges.style.opacity = lit.toFixed(3)
      }
    }

    // 文件名阶段左下标题与说明平滑让位，绝不压在文件名条上
    libOverlay.classList.toggle('is-filename-phase', phase < 2)
    phaseBtns.forEach((b, i) => {
      const on = i === phase
      b.classList.toggle('is-active', on)
      b.setAttribute('aria-selected', on ? 'true' : 'false')
    })
  }

  const stopWallSequence = () => {
    if (wallSeqRaf) { cancelAnimationFrame(wallSeqRaf); wallSeqRaf = 0 }
    if (wallSeqHoldTimer) { window.clearTimeout(wallSeqHoldTimer); wallSeqHoldTimer = 0 }
  }

  const playWallSequence = (fromProg = 0.04, holdMs = 680) => {
    stopWallSequence()
    applyWallSequence(fromProg)
    if (fromProg >= 0.99) return

    const runSweep = () => {
      const start = performance.now()
      const dur = Math.max(900, (1 - fromProg) * 2100)
      const step = (now: number) => {
        wallSeqRaf = 0
        const t = clamp((now - start) / dur)
        applyWallSequence(lerp(fromProg, 1, easeOutCubic(t)))
        if (t < 1 && currentScene === 1) {
          wallSeqRaf = requestAnimationFrame(step)
        }
      }
      wallSeqRaf = requestAnimationFrame(step)
    }

    if (holdMs > 0) {
      wallSeqHoldTimer = window.setTimeout(runSweep, holdMs)
    } else {
      runSweep()
    }
  }

  // 墙看得见时改变明暗都要渐变过去。整面墙一帧变亮或变暗，在手机上就是满屏闪一下。
  const easeWall = (to: number, duration: number, done?: () => void) => {
    stopWallSequence()
    const from = wallSeqProg
    const start = performance.now()
    const step = (now: number) => {
      wallSeqRaf = 0
      const t = clamp((now - start) / duration)
      applyWallSequence(lerp(from, to, t))
      if (t < 1) wallSeqRaf = requestAnimationFrame(step)
      else done?.()
    }
    if (from === to) done?.()
    else wallSeqRaf = requestAnimationFrame(step)
  }

  const lightWall = () => {
    if (scenePos < WALL_VISIBLE_FROM) { stopWallSequence(); applyWallSequence(1) }
    else easeWall(1, 420)
  }

  // 从首屏往下走，趁墙还没露出来先换成文件名阶段。露出来以后就不再动它。
  const darkenHiddenWall = () => {
    if (scenePos >= WALL_VISIBLE_FROM) return
    stopWallSequence()
    applyWallSequence(WALL_START)
  }

  phaseBtns.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      if (currentScene !== 1) transitionTo(1, 820)
      if (idx === 0) easeWall(0.08, 320, () => playWallSequence(0.08, 1100))
      else if (idx === 1) easeWall(0.45, 320, () => playWallSequence(0.45, 320))
      else lightWall()
    })
  })

  // ----- 场景状态机变量 -----
  let currentScene = 0
  let targetScene = 0
  let scenePos = 0
  let animActive = false
  let animFrom = 0
  let animOrigin = 0
  let animTo = 0
  let animStart = 0
  let animDuration = 880
  let animRaf = 0
  let pendingNextDir = 0
  let manualHandoffOverride: 'phone' | 'screen' | null = null
  let programmaticScrollUntil = 0

  const setSceneInteractable = (el: HTMLElement | null, alpha: number, threshold = 0.55) => {
    if (!el) return
    const active = alpha >= threshold
    el.style.opacity = alpha.toFixed(3)
    el.classList.toggle('is-stage-active', active)
    el.classList.toggle('is-scene-inert', !active)
    el.style.pointerEvents = active ? 'auto' : 'none'
  }

  const syncNavAndDots = (activeIdx: number, dir = 0) => {
    document.documentElement.dataset.scene = String(activeIdx)
    dotBtns.forEach((b, i) => {
      const on = i === activeIdx
      b.classList.toggle('is-active', on)
      if (on) b.setAttribute('aria-current', 'step')
      else b.removeAttribute('aria-current')
    })
    if (nav) {
      nav.classList.toggle('is-deep', activeIdx > 0)
      if (activeIdx === 0) nav.classList.remove('is-compact')
      else if (dir > 0) nav.classList.add('is-compact')
      else if (dir < 0) nav.classList.remove('is-compact')
    }
  }

  /**
   * 纯函数级渲染：给定任意连续 scenePos ∈ [0, 6]，精确绘制当前帧（天然支持正放、倒放与跟手拖动）
   */
  const paintScenePos = (pos: number) => {
    scenePos = clamp(pos, 0, SCENE_COUNT - 1)
    const p = scenePos

    // --- 0. 首屏文案（0 → 0.35 淡出） ---
    const uiOut = smoothstep(0.02, 0.36, p)
    const uiAlpha = 1 - uiOut
    heroUi.style.opacity = uiAlpha.toFixed(3)
    heroUi.style.transform = `translate3d(0, ${(-uiOut * 24).toFixed(1)}px, 0)`
    heroUi.classList.toggle('is-scene-inert', uiAlpha <= 0.55)
    heroUi.style.pointerEvents = uiAlpha > 0.55 ? 'auto' : 'none'

    // --- 1. 首屏 16:9 精确变形为 2:3 落入中央海报槽（0 → 1），零双影 ---
    if (p < 0.97) {
      const pull = smoothstep(0.05, 0.90, p)
      const swapOut = 1 - smoothstep(0.88, 0.96, p)
      const hScale = lerp(1, metrics.landScale, pull)
      const hDx = lerp(0, metrics.landDx, pull)
      const hDy = lerp(0, metrics.landDy, pull)
      const hInsetX = lerp(0, metrics.landInsetX, pull)
      const hRad = lerp(0, metrics.landRadius, pull)

      heroScreen.style.opacity = swapOut.toFixed(3)
      heroScreen.style.transform = `translate3d(${hDx.toFixed(2)}px, ${hDy.toFixed(2)}px, 0) scale(${hScale.toFixed(4)})`
      heroScreen.style.clipPath = pull > 0.004
        ? `inset(0% ${hInsetX.toFixed(2)}% 0% ${hInsetX.toFixed(2)}% round ${hRad.toFixed(1)}px)`
        : 'none'
      if (heroMorph) {
        heroMorph.style.opacity = smoothstep(0.38, 0.84, pull).toFixed(3)
      }
      if (centerPoster) {
        centerPoster.style.opacity = smoothstep(0.88, 0.96, p).toFixed(3)
      }
    } else {
      heroScreen.style.opacity = '0'
      if (centerPoster) centerPoster.style.opacity = '1'
    }

    // --- 2. 弧形 2:3 海报墙（可见区间 0.08 → 2.86） ---
    const wallZoomIn = smoothstep(0.10, 0.92, p)
    const wallPushOut = smoothstep(2.14, 2.84, p)
    const wallScale = wallPushOut > 0.005 ? lerp(1, 1.58, wallPushOut) : lerp(1.78, 1, wallZoomIn)
    const wallAlpha = clamp(smoothstep(0.08, 0.42, p) * (1 - smoothstep(2.65, 2.90, p)))
    wallStage.style.opacity = wallAlpha.toFixed(3)
    wallStage.style.transform = `scale(${wallScale.toFixed(4)})`

    if (wallAlpha > 0.005) {
      const drift = clamp(p - 1, -0.2, 1.5)
      const speeds = [-36, 24, -12, 28, -34]
      for (let c = 0; c < wallCols.length; c++) {
        wallCols[c].style.setProperty('--col-y', `${(drift * speeds[c]).toFixed(1)}px`)
      }
    }

    // 第二幕无框标题与迷你玻璃三阶段进度条（0.68 → 1.36）
    const libIn = smoothstep(0.68, 0.98, p)
    const libOut = smoothstep(1.04, 1.38, p)
    const libAlpha = clamp(libIn * (1 - libOut))
    libOverlay.style.opacity = libAlpha.toFixed(3)
    libOverlay.style.transform = `translate3d(0, ${((1 - libIn) * 18 + libOut * -16).toFixed(1)}px, 0)`
    libOverlay.classList.toggle('is-scene-inert', libAlpha <= 0.5)
    libOverlay.style.pointerEvents = libAlpha > 0.5 ? 'auto' : 'none'

    // --- 3. 同墙智能片单（1.18 → 2.38；墙面柔虚并隐去墙上文字，避免叠字） ---
    const smartIn = smoothstep(1.22, 1.92, p)
    const smartOut = smoothstep(2.04, 2.38, p)
    const smartAlpha = clamp(smartIn * (1 - smartOut))
    wallStage.classList.toggle('is-smart-receded', smartAlpha > 0.14)
    if (smartScrim) {
      smartScrim.style.opacity = smartAlpha.toFixed(3)
      smartScrim.style.transform = `scale(${wallScale.toFixed(4)})`
    }
    smartLayer.style.opacity = smartAlpha.toFixed(3)
    smartLayer.style.transform = `translate3d(0, ${((1 - smartIn) * 24 + smartOut * -18).toFixed(1)}px, 0)`
    smartLayer.classList.toggle('is-active', smartAlpha > 0.55)
    smartLayer.classList.toggle('is-scene-inert', smartAlpha <= 0.55)
    smartLayer.style.pointerEvents = smartAlpha > 0.55 ? 'auto' : 'none'

    // --- 4. 满屏播放器（2.16 → 3.84：由墙面就地推近至 100% 并钉住，再放大溶色成音乐） ---
    if (actPlayer && playerStage && playerUi) {
      const pEnter = smoothstep(2.18, 2.82, p)
      const pDissolve = smoothstep(3.18, 3.84, p)
      const playerAlpha = clamp(smoothstep(2.16, 2.46, p) * (1 - pDissolve))

      setSceneInteractable(actPlayer, playerAlpha, 0.65)
      if (playerAlpha > 0.005) {
        const stageScale = pDissolve > 0.005
          ? lerp(1.0, 1.20, pDissolve)
          : lerp(0.28, 1.0, pEnter)
        playerStage.style.transform = `scale(${stageScale.toFixed(4)})`
        playerStage.style.borderRadius = `${lerp(22, 0, pEnter).toFixed(1)}px`
        if (playerSoft) playerSoft.style.opacity = smoothstep(0, 0.36, pDissolve).toFixed(3)

        const hudIn = smoothstep(2.68, 2.98, p)
        const hudOut = smoothstep(3.04, 3.36, p)
        const hudAlpha = clamp(hudIn * (1 - hudOut))
        playerUi.style.opacity = hudAlpha.toFixed(3)
        playerUi.style.transform = `translate3d(0, ${((1 - hudIn) * 18 + hudOut * -14).toFixed(1)}px, 0)`
      }
    }

    // --- 5. 无损音乐与逐字歌词（3.20 → 4.78：从溶色光里浮现 -> 歌词散去显出影片） ---
    if (actMusic && musicUi) {
      const mIn = smoothstep(3.22, 3.80, p)
      const mOut = smoothstep(4.24, 4.78, p)
      const musicAlpha = clamp(mIn * (1 - mOut))
      setSceneInteractable(actMusic, musicAlpha, 0.65)

      if (musicAlpha > 0.005) {
        const uiIn = smoothstep(3.52, 3.96, p)
        const uiOut = smoothstep(4.04, 4.44, p)
        const uiAlpha = clamp(uiIn * (1 - uiOut))
        musicUi.style.opacity = uiAlpha.toFixed(3)
        musicUi.style.transform = `translate3d(0, ${((1 - uiIn) * 24 + uiOut * -28).toFixed(1)}px, 0) scale(${lerp(1, 0.96, uiOut).toFixed(4)})`
      }
    }

    // --- 6. 换设备（4.26 → 5.76：光里显出满屏影片 -> 缩进实体手机 -> 手机画面变暗） ---
    if (actHandoff && handoffSticky && handoffFs && handoffCopy && handoffPhone) {
      const hIn = smoothstep(4.28, 4.68, p)
      const hOut = smoothstep(5.26, 5.74, p)
      const handoffAlpha = clamp(hIn * (1 - hOut))
      setSceneInteractable(actHandoff, handoffAlpha, 0.65)

      if (handoffAlpha > 0.005) {
        if (!metrics.isMobile) {
          const autoShrink = smoothstep(4.56, 4.98, p)
          const t = manualHandoffOverride === 'phone'
            ? 1
            : manualHandoffOverride === 'screen'
              ? 0
              : autoShrink
          const docked = t >= 0.96
          const flying = t > 0.03 && !docked
          handoffSticky.classList.toggle('is-flying', flying)
          handoffSticky.classList.toggle('is-phone', t > 0.62)

          const fsEntryScale = lerp(1.08, 1.0, hIn)
          handoffFs.style.opacity = docked ? '0' : '1'
          handoffFs.style.transform = t <= 0.002
            ? `scale(${fsEntryScale.toFixed(4)})`
            : `translate3d(${(metrics.hoDx * t).toFixed(1)}px, ${(metrics.hoDy * t).toFixed(1)}px, 0) scale(${lerp(1, metrics.hoSx, t).toFixed(4)}, ${lerp(1, metrics.hoSy, t).toFixed(4)})`
          handoffFs.style.borderRadius = `${lerp(0, 48, t).toFixed(1)}px`
          if (handoffFsHud) handoffFsHud.style.opacity = clamp(1 - t * 3.2).toFixed(3)

          const reveal = smoothstep(0.18, 0.64, t)
          handoffCopy.style.opacity = reveal.toFixed(3)
          handoffCopy.style.transform = `translate3d(0, ${lerp(22, 0, reveal).toFixed(1)}px, 0)`
          handoffPhone.style.opacity = smoothstep(0.14, 0.48, t).toFixed(3)
          handoffPhone.style.transform = `translate3d(0, ${lerp(32, 0, reveal).toFixed(1)}px, 0) scale(${lerp(0.94, 1, reveal).toFixed(4)})`
          if (phoneState) phoneState.textContent = t > 0.62 ? payload.handoff.playing : payload.handoff.ready
        }

        const dim = lerp(1, 0.25, smoothstep(5.05, 5.45, p))
        actHandoff.style.setProperty('--phone-dim', dim.toFixed(3))
        actHandoff.style.transform = hOut > 0.005 ? `scale(${lerp(1, 0.96, hOut).toFixed(4)})` : 'none'
      }
    }

    // --- 7. 四层影厅收尾（5.28 → 6.00：手机退暗，影厅灯光逐像素亮起） ---
    if (actEnding) {
      const eIn = smoothstep(5.28, 5.76, p)
      setSceneInteractable(actEnding, eIn, 0.55)
      if (eIn > 0.005) {
        const lit = smoothstep(5.38, 5.98, p)
        actEnding.style.setProperty('--theater-lit', lit.toFixed(3))
        actEnding.style.setProperty('--theater-beam', lerp(0.96, 0.84, lit).toFixed(3))
        actEnding.style.setProperty('--th-y', `${lerp(16, 0, lit).toFixed(1)}px`)
      }
    }
  }

  // 地址栏收起后视口比一屏高，末屏滚不到整数位置。按实际能滚到的最远处算，否则会当成被人滚走，反复重播末屏转场。
  const scrollYOf = (pos: number) =>
    Math.min(Math.round(pos * metrics.vh), document.documentElement.scrollHeight - window.innerHeight)

  const syncScrollBarToScene = (scene: number) => {
    programmaticScrollUntil = performance.now() + 140
    const targetY = scrollYOf(scene)
    if (Math.abs(window.scrollY - targetY) > 2) {
      window.scrollTo({ top: targetY, behavior: 'instant' as ScrollBehavior })
    }
  }

  const onSceneSettled = (scene: number, prevScene: number) => {
    currentScene = scene
    targetScene = scene
    document.documentElement.dataset.transitioning = '0'
    syncNavAndDots(scene, scene - prevScene)
    syncScrollBarToScene(scene)

    // 动画刚落定若仍有高频衰减尾波正在到达，延续手势锁吸收尾波
    if (performance.now() - lastWheelTs < 120) {
      burstActive = true
      if (burstClearTimer) window.clearTimeout(burstClearTimer)
      burstClearTimer = window.setTimeout(() => { burstActive = false }, GESTURE_PAUSE_MS)
    }

    // 重置刚进入的内部滚动容器至顶部（防止切到新屏时停在底部）
    const activeScrollEl = document.querySelector<HTMLElement>(`[data-scene-idx="${scene}"][data-scene-scroll]`)
    if (activeScrollEl && scene > prevScene) activeScrollEl.scrollTop = 0

    // 各屏幕内自动播放调度
    if (scene === 1) {
      // 从首屏进海报墙：自动播「文件名飘起 → 逐张亮起 → 完整墙」；从智能片单退回则直接保持完整海报墙
      if (prevScene === 0 && wallSeqProg <= WALL_START) playWallSequence(WALL_START, 620)
      else if (wallSeqProg < 1) lightWall()
    } else if (scene > 1 && wallSeqProg < 1 && !wallSeqRaf) {
      lightWall()
    }

    window.dispatchEvent(new CustomEvent('fyms:scene-change', { detail: { scene, prevScene } }))
    window.dispatchEvent(new CustomEvent('fyms:act-visibility', { detail: { act: 'player', visible: scene === 3 } }))
    window.dispatchEvent(new CustomEvent('fyms:act-visibility', { detail: { act: 'music', visible: scene === 4 } }))
    window.dispatchEvent(new CustomEvent('fyms:act-visibility', { detail: { act: 'handoff', visible: scene === 5 } }))
  }

  const transitionTo = (dest: number, duration = 880, isReverse = false) => {
    const clamped = clamp(Math.round(dest), 0, SCENE_COUNT - 1)
    // 各幕在同一个固定视口里，原生懒加载无法区分。按场景提前一幕加载，跳转时也适用。
    // 海报墙先展示文件名，开始转场再取海报，避免首次打开就下载整面墙。
    for (const scene of clamped === 0 ? [0] : [clamped, clamped - 1, clamped + 1]) {
      document.querySelectorAll<HTMLElement>(`[data-scene-idx="${scene}"]`).forEach(el => { el.dataset.ready = '' })
    }
    if (animRaf) { cancelAnimationFrame(animRaf); animRaf = 0 }

    const prevScene = currentScene
    if (duration <= 0) {
      animActive = false
      paintScenePos(clamped)
      onSceneSettled(clamped, prevScene)
      return
    }

    // 切往海报墙之前确保墙面先处于文件名暗态，落地瞬间顺滑启动亮起
    if (clamped === 1 && prevScene === 0) darkenHiddenWall()
    else if (clamped >= 2) lightWall()

    animActive = true
    animOrigin = isReverse ? animTo : currentScene
    animFrom = scenePos
    animTo = clamped
    targetScene = clamped
    animStart = performance.now()
    animDuration = duration
    pendingNextDir = 0
    document.documentElement.dataset.transitioning = '1'
    syncNavAndDots(clamped, clamped - prevScene)

    // 离开首屏第一时间通知 LangHint 收进地球按钮
    if (clamped > 0 && prevScene === 0) {
      window.dispatchEvent(new CustomEvent('fyms:scene-change', { detail: { scene: clamped, prevScene } }))
    }

    const tick = (now: number) => {
      animRaf = 0
      const raw = clamp((now - animStart) / Math.max(animDuration, 1))
      const eased = easeCinema(raw)
      const nextPos = lerp(animFrom, animTo, eased)
      paintScenePos(nextPos)

      // 动画尾段同步原生滚动条位置（不干扰拖拽）
      programmaticScrollUntil = now + 120
      const syncY = scrollYOf(nextPos)
      if (Math.abs(window.scrollY - syncY) > 1) {
        window.scrollTo({ top: syncY, behavior: 'instant' as ScrollBehavior })
      }

      if (raw < 1) {
        // 尾段已有明确新一轮同向滚动时，93% 即无缝续接下一屏，绝不卡手
        if (pendingNextDir !== 0 && raw >= 0.93) {
          const chainDir = pendingNextDir
          pendingNextDir = 0
          const landed = animTo
          currentScene = landed
          const nextScene = clamp(landed + chainDir, 0, SCENE_COUNT - 1)
          if (nextScene !== landed) {
            transitionTo(nextScene, 840)
            return
          }
        }
        animRaf = requestAnimationFrame(tick)
      } else {
        animActive = false
        paintScenePos(animTo)
        const chainDir = pendingNextDir
        pendingNextDir = 0
        onSceneSettled(animTo, prevScene)
        if (chainDir !== 0) {
          const nextScene = clamp(animTo + chainDir, 0, SCENE_COUNT - 1)
          if (nextScene !== animTo) transitionTo(nextScene, 840)
        }
      }
    }

    animRaf = requestAnimationFrame(tick)
  }

  const springBack = (dest: number) => {
    if (animRaf) { cancelAnimationFrame(animRaf); animRaf = 0 }
    // 手指接住没播完的转场再松开，落定的可能不是出发那一屏
    const settle = () => {
      animActive = false
      paintScenePos(dest)
      if (dest !== currentScene) onSceneSettled(dest, currentScene)
      else {
        document.documentElement.dataset.transitioning = '0'
        syncNavAndDots(dest)
        syncScrollBarToScene(dest)
      }
    }
    if (Math.abs(scenePos - dest) < 0.001) {
      settle()
      return
    }
    animActive = true
    const from = scenePos
    const start = performance.now()
    const dur = 260
    document.documentElement.dataset.transitioning = '1'
    const step = (now: number) => {
      animRaf = 0
      const t = clamp((now - start) / dur)
      paintScenePos(lerp(from, dest, easeOutCubic(t)))
      if (t < 1) animRaf = requestAnimationFrame(step)
      else settle()
    }
    animRaf = requestAnimationFrame(step)
  }

  // 检查当前活动屏是否存在真正可滚动且高于视口的内部溢出容器（如小屏/横屏手机；忽略 overflow:hidden 与亚像素误差）
  const canInnerScroll = (target: EventTarget | null, dir: number): boolean => {
    const activeEl = document.querySelector<HTMLElement>(`[data-scene-idx="${currentScene}"][data-scene-scroll]`)
    if (!activeEl) return false
    if (target instanceof Node && !activeEl.contains(target)) return false
    const ov = getComputedStyle(activeEl).overflowY
    if (ov !== 'auto' && ov !== 'scroll') return false
    const maxInner = activeEl.scrollHeight - activeEl.clientHeight
    if (maxInner <= 28) return false
    if (dir > 0) return activeEl.scrollTop < maxInner - 2
    return activeEl.scrollTop > 2
  }

  // ----- 滚轮与触控板控制器（360ms 同手势停顿判据：防惯性/连滚跳屏 + 尾段新动作立即可连切 + 中途反向就地倒回） -----
  let wheelAccum = 0
  let revAccum = 0
  let wheelIdleTimer = 0
  let burstClearTimer = 0
  let lastWheelTs = 0
  let lastConsumedDir = 0
  let burstActive = false
  const GESTURE_PAUSE_MS = 360

  const markBurstOngoing = (dir: number) => {
    burstActive = true
    lastConsumedDir = dir
    if (burstClearTimer) window.clearTimeout(burstClearTimer)
    burstClearTimer = window.setTimeout(() => { burstActive = false }, GESTURE_PAUSE_MS)
  }

  window.addEventListener('wheel', e => {
    // 绝不阻拦 Ctrl+滚轮 或 ⌘+滚轮 页面缩放
    if (e.ctrlKey || e.metaKey) return

    let dy = e.deltaY
    if (e.deltaMode === 1) dy *= 40
    else if (e.deltaMode === 2) dy *= metrics.vh
    if (Math.abs(dy) < 0.5) return

    const dir = dy > 0 ? 1 : -1
    if (!animActive && canInnerScroll(e.target, dir)) return

    e.preventDefault()
    const now = performance.now()
    const dt = now - lastWheelTs
    if (dt >= GESTURE_PAUSE_MS || dir !== lastConsumedDir) {
      burstActive = false
      if (burstClearTimer) { window.clearTimeout(burstClearTimer); burstClearTimer = 0 }
    }

    if (animActive) {
      const animDir = animTo > animFrom ? 1 : -1
      const prog = clamp((now - animStart) / Math.max(animDuration, 1))

      if (dir === -animDir) {
        // 中途反向滚动：立即就地倒回来源屏
        burstActive = false
        revAccum += dy
        if (Math.abs(revAccum) >= 24) {
          revAccum = 0
          const backTarget = animOrigin
          const backDur = Math.max(380, Math.round(prog * 820))
          markBurstOngoing(dir)
          transitionTo(backTarget, backDur, true)
        }
      } else {
        revAccum = 0
        // 同向连滚/触控板惯性（间隔 < 360ms）属于同一次手势，刷新手势延续标记、绝不跳屏；
        // 若停顿 >= 360ms 后在转场尾段（>= 70%）再次发起新动作，立刻无缝接上下一屏不卡手
        if (!burstActive && prog >= 0.70) {
          pendingNextDir = dir
          markBurstOngoing(dir)
        } else {
          markBurstOngoing(dir)
        }
      }

      lastWheelTs = now
      return
    }

    // 静止态下若仍处于同一次手势的惯性尾波内，吸收尾波不重复切屏
    if (burstActive && dir === lastConsumedDir) {
      markBurstOngoing(dir)
      lastWheelTs = now
      return
    }

    // 静止态：小幅累加（280ms 窗口兼顾轻柔触控板微增量），越过阈值 28px 立即整屏连贯切出
    revAccum = 0
    if (dt > 280 || (wheelAccum !== 0 && Math.sign(wheelAccum) !== dir)) {
      wheelAccum = 0
    }
    wheelAccum += dy
    lastWheelTs = now

    const THRESHOLD = 28
    if (Math.abs(wheelAccum) >= THRESHOLD) {
      if (wheelIdleTimer) { window.clearTimeout(wheelIdleTimer); wheelIdleTimer = 0 }
      wheelAccum = 0
      const next = clamp(currentScene + dir, 0, SCENE_COUNT - 1)
      markBurstOngoing(dir)
      if (next !== currentScene) {
        transitionTo(next, 860)
      } else {
        springBack(currentScene)
      }
    } else {
      // 未达阈值：轻微弹性预览，松手后回弹原屏
      const nudge = clamp(wheelAccum / 340, -0.075, 0.075)
      paintScenePos(clamp(currentScene + nudge, 0, SCENE_COUNT - 1))
      if (wheelIdleTimer) window.clearTimeout(wheelIdleTimer)
      wheelIdleTimer = window.setTimeout(() => {
        wheelAccum = 0
        if (!animActive) springBack(currentScene)
      }, 240)
    }
  }, { passive: false })

  // ----- 键盘导航（方向键、PageUp/Down、Space、Home/End） -----
  window.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const active = document.activeElement as HTMLElement | null
    if (active && (/^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName) || active.isContentEditable)) return
    if (document.querySelector('details[open]')) return

    let next: number | null = null
    if (e.key === 'ArrowDown' || e.key === 'PageDown') {
      next = clamp(targetScene + 1, 0, SCENE_COUNT - 1)
    } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
      next = clamp(targetScene - 1, 0, SCENE_COUNT - 1)
    } else if (e.key === ' ' && (!active || active === document.body || active.tagName === 'MAIN')) {
      next = clamp(targetScene + (e.shiftKey ? -1 : 1), 0, SCENE_COUNT - 1)
    } else if (e.key === 'Home') {
      next = 0
    } else if (e.key === 'End') {
      next = SCENE_COUNT - 1
    }

    if (next !== null) {
      e.preventDefault()
      if (next !== targetScene) {
        const dist = Math.abs(next - scenePos)
        transitionTo(next, Math.min(1020, Math.round(740 + dist * 90)))
      }
    }
  })

  // ----- 手机触摸一划一屏（手指跟手 + 松手走完或回弹 + 内部超长内容先滚到头再切） -----
  let touchActive = false
  let touchEngaged = false
  let touchStartX = 0
  let touchStartY = 0
  let touchLastY = 0
  let touchPrevY = 0
  let touchLastT = 0
  let touchPrevT = 0
  let touchOrigin = 0
  let touchFrom = 0

  const isTouchExcluded = (target: EventTarget | null) => {
    if (!(target instanceof Element)) return false
    return Boolean(target.closest('[data-player-scrubber], [data-music-scrub], [data-lang-menu], .v3-menu'))
  }

  window.addEventListener('touchstart', e => {
    if (e.touches.length !== 1 || isTouchExcluded(e.target)) return
    touchActive = true
    touchEngaged = false
    touchStartX = e.touches[0].clientX
    touchStartY = e.touches[0].clientY
    touchLastY = touchStartY
    touchPrevY = touchStartY
    touchLastT = performance.now()
    touchPrevT = touchLastT
    touchOrigin = animActive ? Math.round(scenePos) : currentScene
  }, { passive: true })

  window.addEventListener('touchmove', e => {
    if (!touchActive || e.touches.length !== 1) return
    const curX = e.touches[0].clientX
    const curY = e.touches[0].clientY
    const totalDx = curX - touchStartX
    const totalDy = touchStartY - curY // 向上划 > 0（去下一屏）

    if (!touchEngaged) {
      if (Math.abs(totalDx) > Math.abs(totalDy) + 6) {
        touchActive = false
        return
      }
      const dir = totalDy > 0 ? 1 : -1
      const inner = !animActive && canInnerScroll(e.target, dir)
      if (Math.abs(totalDy) < 8) {
        // 一开始就拦下。浏览器先滚起来就再也拦不住，会和转场抢滚动
        if (e.cancelable && Math.abs(totalDy) > Math.abs(totalDx) && (animActive || !(inner || canInnerScroll(e.target, -dir)))) e.preventDefault()
        return
      }
      if (inner) {
        touchActive = false
        return
      }
      if (touchOrigin === 0) {
        wallStage.dataset.ready = ''
        if (dir > 0) darkenHiddenWall()
      }
      touchEngaged = true
      // 从画面现在的位置接着拖。转场播到一半被接住时，按整屏算会跳一大截
      if (animRaf) { cancelAnimationFrame(animRaf); animRaf = 0; animActive = false }
      touchOrigin = Math.round(scenePos)
      touchFrom = scenePos
    }

    e.preventDefault()
    touchPrevY = touchLastY
    touchPrevT = touchLastT
    touchLastY = curY
    touchLastT = performance.now()

    const offset = clamp(totalDy / (metrics.vh * 0.78), -0.42, 0.42)
    paintScenePos(clamp(touchFrom + offset, 0, SCENE_COUNT - 1))
  }, { passive: false })

  const endTouch = () => {
    if (!touchActive) return
    const wasEngaged = touchEngaged
    touchActive = false
    touchEngaged = false
    if (!wasEngaged) return

    const totalDy = touchStartY - touchLastY
    const dt = Math.max(1, touchLastT - touchPrevT)
    const velocity = (touchPrevY - touchLastY) / dt // px/ms, >0 向上划

    const triggered = Math.abs(totalDy) >= 48 || (Math.abs(velocity) >= 0.34 && Math.abs(totalDy) >= 18)
    if (triggered) {
      const dir = totalDy > 0 ? 1 : -1
      const dest = clamp(touchOrigin + dir, 0, SCENE_COUNT - 1)
      if (dest !== touchOrigin) transitionTo(dest, 760)
      else springBack(touchOrigin)
    } else {
      springBack(touchOrigin)
    }
  }

  window.addEventListener('touchend', endTouch, { passive: true })
  window.addEventListener('touchcancel', endTouch, { passive: true })

  // ----- 滚动条拖拽回正（松开滚动条后落到最近完整画面；屏蔽点击页面控件时 Chromium sticky 聚焦误滚） -----
  let lastContentPointerAt = -10000
  window.addEventListener('pointerdown', e => {
    if (e.clientX < document.documentElement.clientWidth - 2) {
      lastContentPointerAt = performance.now()
    }
  }, { capture: true, passive: true })

  let scrollSnapTimer = 0
  window.addEventListener('scroll', () => {
    const now = performance.now()
    if (now < programmaticScrollUntil || animActive || touchEngaged) return
    if (Math.abs(window.scrollY - scrollYOf(currentScene)) <= 8) return
    // 点击页内按钮触发浏览器 sticky scrollIntoView 时立即复位滚动条，绝不误切回首屏
    if (now - lastContentPointerAt < 450) {
      syncScrollBarToScene(currentScene)
      return
    }
    const rawPos = clamp(window.scrollY / Math.max(metrics.vh, 1), 0, SCENE_COUNT - 1)
    paintScenePos(rawPos)
    if (scrollSnapTimer) window.clearTimeout(scrollSnapTimer)
    scrollSnapTimer = window.setTimeout(() => {
      if (animActive || touchEngaged) return
      const nearest = clamp(Math.round(window.scrollY / Math.max(metrics.vh, 1)), 0, SCENE_COUNT - 1)
      transitionTo(nearest, 420)
    }, 150)
  }, { passive: true })

  // ----- 右侧液态玻璃圆点点击 -----
  dotBtns.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      if (idx === targetScene && !animActive) return
      const dist = Math.abs(idx - scenePos)
      transitionTo(idx, Math.min(1040, Math.round(740 + dist * 85)))
    })
  })

  // ----- 页内锚点点击（如「看片库与播放」#library） -----
  document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach(link => {
    const id = link.getAttribute('href')?.slice(1) ?? ''
    if (id in ANCHOR_TO_SCENE) {
      link.addEventListener('click', e => {
        e.preventDefault()
        const dest = ANCHOR_TO_SCENE[id]
        const dist = Math.abs(dest - scenePos)
        transitionTo(dest, Math.min(1020, Math.round(740 + dist * 85)))
        history.replaceState(null, '', `#${id}`)
      })
    }
  })

  window.addEventListener('hashchange', () => {
    const id = location.hash.slice(1)
    if (id in ANCHOR_TO_SCENE) {
      transitionTo(ANCHOR_TO_SCENE[id], 780)
    }
  })

  // ----- 读屏 / Tab 聚焦 / Ctrl+F 查找自动切到命中屏 -----
  const jumpToContainingScene = (node: Node | null) => {
    if (!node) return
    const el = node instanceof Element ? node : node.parentElement
    const sceneHost = el?.closest<HTMLElement>('[data-scene-idx]')
    if (!sceneHost) return
    const idx = Number(sceneHost.dataset.sceneIdx)
    if (!Number.isInteger(idx)) return
    if (idx === targetScene) {
      lastContentPointerAt = performance.now()
      if (!animActive && Math.abs(window.scrollY - scrollYOf(currentScene)) > 8) {
        syncScrollBarToScene(currentScene)
      }
      return
    }
    transitionTo(idx, 520)
  }

  document.addEventListener('focusin', e => jumpToContainingScene(e.target as Node | null))
  document.addEventListener('selectionchange', () => {
    const sel = document.getSelection()
    if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
      jumpToContainingScene(sel.anchorNode)
    }
  })

  // ----- 换设备手动切换按钮监听 -----
  window.addEventListener('fyms:handoff-override', (ev: Event) => {
    manualHandoffOverride = (ev as CustomEvent<'phone' | 'screen' | null>).detail
    paintScenePos(scenePos)
  })

  // ----- 地址栏收起展开防抖（仅宽度变化或高度变化 > 120px 才重算） -----
  let lastResizeW = window.innerWidth
  let lastResizeH = window.innerHeight
  window.addEventListener('resize', () => {
    const w = window.innerWidth
    const h = window.innerHeight
    if (w === lastResizeW && Math.abs(h - lastResizeH) < 120) return
    lastResizeW = w
    lastResizeH = h
    measure()
    // 转场和拖动中途只按新尺寸重画，不跳回整屏
    paintScenePos(scenePos)
    if (!animActive && !touchEngaged) syncScrollBarToScene(currentScene)
  }, { passive: true })

  window.addEventListener('pageshow', () => {
    measure()
    const restored = clamp(Math.round(window.scrollY / Math.max(metrics.vh, 1)), 0, SCENE_COUNT - 1)
    transitionTo(restored, 0)
  })

  // ----- 初始落位（支持带 hash 直达与浏览器刷新/后退恢复） -----
  measure()
  const hashId = location.hash.slice(1)
  const initialScene = hashId in ANCHOR_TO_SCENE
    ? ANCHOR_TO_SCENE[hashId]
    : clamp(Math.round(window.scrollY / Math.max(metrics.vh, 1)), 0, SCENE_COUNT - 1)
  transitionTo(initialScene, 0)

  // 暴露只读状态与测试钩子
  window.__fymsScene = {
    getState: () => ({
      currentScene,
      targetScene,
      scenePos: Number(scenePos.toFixed(4)),
      animating: animActive,
      isSettled: !animActive && Math.abs(scenePos - Math.round(scenePos)) < 0.002,
      wallPhase: wallSeqPhase,
    }),
    goTo: (scene: number, instant = false) => transitionTo(scene, instant ? 0 : 860),
  }
}

/**
 * 5. 第三幕智能片单（筛选飞排 + 少片居中放大 + 滚动计数）
 */
function initSmartPlaylist() {
  const root = document.querySelector<HTMLElement>('[data-smart-wall-layer]')
  if (!root) return

  const field = root.querySelector<HTMLElement>('[data-smart-field]')
  const cards = Array.from(root.querySelectorAll<HTMLElement>('[data-smart-card]'))
  const countReel = root.querySelector<HTMLElement>('[data-counter-reel]')
  const genreBtns = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-smart-genre]'))
  const yearBtns = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-smart-year]'))
  const excludeBtn = root.querySelector<HTMLButtonElement>('[data-smart-exclude]')
  const sortBtn = root.querySelector<HTMLButtonElement>('[data-smart-sort]')

  if (!field || !cards.length) return

  let genre = 'all'
  let yearRule = 'all'
  let excludeAnim = false
  let sortDir: 'desc' | 'asc' = 'desc'

  const moveCapsuleIndicator = (capsule: HTMLElement | null) => {
    if (!capsule) return
    const ind = capsule.querySelector<HTMLElement>('.cap-indicator')
    const active = capsule.querySelector<HTMLElement>('.cap-btn.is-active')
    if (!ind || !active) return
    const cRect = capsule.getBoundingClientRect()
    const aRect = active.getBoundingClientRect()
    ind.style.width = `${aRect.width}px`
    ind.style.transform = `translate3d(${(aRect.left - cRect.left - 5).toFixed(1)}px, 0, 0)`
  }

  const updateIndicators = () => {
    moveCapsuleIndicator(root.querySelector('[data-cap-group="genre"]'))
    moveCapsuleIndicator(root.querySelector('[data-cap-group="year"]'))
  }

  const applyFilter = (animateFlip = true) => {
    const firstRects = new Map<HTMLElement, DOMRect>()
    if (animateFlip && !REDUCED) {
      cards.forEach(c => {
        if (!c.classList.contains('is-out')) firstRects.set(c, c.getBoundingClientRect())
      })
    }

    const matched: HTMLElement[] = []
    const unmatched: HTMLElement[] = []

    cards.forEach(card => {
      const tags = (card.dataset.genres ?? '').split(',')
      const yr = Number(card.dataset.year ?? '2020')
      const passGenre = genre === 'all' || tags.includes(genre)
      const passYear = yearRule === 'all' || (yearRule === 'recent' ? yr >= 2022 : yr <= 2021)
      const passExclude = !excludeAnim || !tags.includes('animation')
      if (passGenre && passYear && passExclude) matched.push(card)
      else unmatched.push(card)
    })

    matched.sort((a, b) => {
      const ya = Number(a.dataset.year ?? '0')
      const yb = Number(b.dataset.year ?? '0')
      if (ya !== yb) return sortDir === 'desc' ? yb - ya : ya - yb
      return Number(a.dataset.order ?? '0') - Number(b.dataset.order ?? '0')
    })

    field.dataset.density = matched.length <= 4 ? 'few' : matched.length <= 6 ? 'compact' : matched.length <= 12 ? 'mid' : 'full'

    matched.forEach(card => {
      card.style.opacity = ''
      card.classList.remove('is-out')
      card.removeAttribute('aria-hidden')
      field.appendChild(card)
    })
    unmatched.forEach(card => {
      card.style.transition = ''
      card.style.transform = ''
      card.style.opacity = ''
      card.classList.add('is-out')
      card.setAttribute('aria-hidden', 'true')
    })

    if (countReel) countReel.style.setProperty('--count-idx', String(matched.length))

    if (animateFlip && !REDUCED) {
      matched.forEach((card, idx) => {
        const last = card.getBoundingClientRect()
        const first = firstRects.get(card)
        card.style.transition = 'none'
        if (first && first.width > 0) {
          const dx = first.left - last.left
          const dy = first.top - last.top
          const sx = first.width / Math.max(last.width, 1)
          const sy = first.height / Math.max(last.height, 1)
          if (Math.abs(dx) > 1 || Math.abs(dy) > 1 || Math.abs(sx - 1) > 0.02) {
            card.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`
            void card.offsetWidth
            card.style.transition = `transform 460ms cubic-bezier(0.2, 1.06, 0.32, 1) ${Math.min(idx * 28, 160)}ms`
            card.style.transform = 'translate3d(0, 0, 0) scale(1)'
          }
        } else {
          card.style.opacity = '0'
          card.style.transform = 'translate3d(0, 30px, -140px) scale(0.76)'
          void card.offsetWidth
          card.style.transition = `transform 480ms cubic-bezier(0.2, 1.06, 0.32, 1) ${Math.min(idx * 34, 180)}ms, opacity 320ms cubic-bezier(0.16, 1, 0.3, 1) ${Math.min(idx * 34, 180)}ms`
          card.style.opacity = '1'
          card.style.transform = 'translate3d(0, 0, 0) scale(1)'
        }
      })
    }
  }

  genreBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      genre = btn.dataset.smartGenre ?? 'all'
      if (genre === 'animation' && excludeAnim && excludeBtn) {
        excludeAnim = false
        excludeBtn.classList.remove('is-active')
        excludeBtn.setAttribute('aria-pressed', 'false')
      }
      genreBtns.forEach(b => {
        const on = b === btn
        b.classList.toggle('is-active', on)
        b.setAttribute('aria-pressed', on ? 'true' : 'false')
      })
      updateIndicators()
      applyFilter(true)
    })
  })

  yearBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      yearRule = btn.dataset.smartYear ?? 'all'
      yearBtns.forEach(b => {
        const on = b === btn
        b.classList.toggle('is-active', on)
        b.setAttribute('aria-pressed', on ? 'true' : 'false')
      })
      updateIndicators()
      applyFilter(true)
    })
  })

  if (excludeBtn) {
    excludeBtn.addEventListener('click', () => {
      excludeAnim = !excludeAnim
      excludeBtn.classList.toggle('is-active', excludeAnim)
      excludeBtn.setAttribute('aria-pressed', excludeAnim ? 'true' : 'false')
      if (excludeAnim && genre === 'animation') {
        genre = 'all'
        genreBtns.forEach(b => {
          const on = b.dataset.smartGenre === 'all'
          b.classList.toggle('is-active', on)
          b.setAttribute('aria-pressed', on ? 'true' : 'false')
        })
        updateIndicators()
      }
      applyFilter(true)
    })
  }

  if (sortBtn) {
    sortBtn.addEventListener('click', () => {
      sortDir = sortDir === 'desc' ? 'asc' : 'desc'
      sortBtn.textContent = sortDir === 'desc' ? (sortBtn.dataset.labelDesc ?? '') : (sortBtn.dataset.labelAsc ?? '')
      applyFilter(true)
    })
  }

  window.addEventListener('resize', updateIndicators, { passive: true })
  requestAnimationFrame(() => {
    updateIndicators()
    applyFilter(false)
  })
}

/**
 * 6. 第四幕：满屏视频播放器（进幕即自动播放）
 */
function initVideoPlayer(payload: HomeV3Payload) {
  const root = document.querySelector<HTMLElement>('[data-act-player]')
  if (!root) return

  const stills = Array.from(root.querySelectorAll<HTMLImageElement>('[data-player-still]'))
  const soft = root.querySelector<HTMLElement>('[data-player-soft]')
  const scrubHit = root.querySelector<HTMLElement>('[data-player-scrubber]')
  const scrubSegs = Array.from(root.querySelectorAll<HTMLElement>('[data-seg-idx]'))
  const tipTime = root.querySelector<HTMLElement>('[data-scrub-time]')
  const tipChap = root.querySelector<HTMLElement>('[data-scrub-chap]')
  const timeEl = root.querySelector<HTMLElement>('[data-player-time]')
  const chapNameEl = root.querySelector<HTMLElement>('[data-player-chap]')
  const toggleBtn = root.querySelector<HTMLButtonElement>('[data-player-toggle]')
  const skipBtn = root.querySelector<HTMLButtonElement>('[data-skip-intro]')
  const danmakuBtn = root.querySelector<HTMLButtonElement>('[data-danmaku-toggle]')
  const danmakuLayer = root.querySelector<HTMLElement>('[data-danmaku-layer]')
  const subBtn = root.querySelector<HTMLButtonElement>('[data-sub-toggle]')
  const subBox = root.querySelector<HTMLElement>('[data-player-subs]')
  const subZh = root.querySelector<HTMLElement>('[data-sub-zh]')
  const subEn = root.querySelector<HTMLElement>('[data-sub-en]')
  const speedBtn = root.querySelector<HTMLButtonElement>('[data-speed-toggle]')
  const chapBtns = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-jump-chap]'))

  const TOTAL_SEC = 7560 // 126 分钟（2:06:00），严格按 1× 真实时间走时
  const SPEEDS = [1, 1.25, 1.5, 2]
  let curSec = 52
  let playing = !REDUCED
  let scrubbing = false
  let subModeIdx = 0
  let speedIdx = 0
  let danmakuOn = !REDUCED
  let dmIndex = 0
  let inView = false
  let rafId = 0
  let lastTick = performance.now()
  let lastDmAt = 0

  const fmt = (sec: number) => {
    const s = Math.max(0, Math.floor(sec))
    const h = Math.floor(s / 3600)
    const m = Math.floor((s % 3600) / 60)
    const r = s % 60
    return h > 0
      ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`
      : `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`
  }

  const getChapterIndex = (sec: number) => {
    const idx = payload.chapters.findIndex(c => sec >= c.start && sec < c.end)
    return idx === -1 ? payload.chapters.length - 1 : idx
  }

  const syncPlayerUI = () => {
    const pct = clamp(curSec / TOTAL_SEC) * 100
    const cIdx = getChapterIndex(curSec)
    const chap = payload.chapters[cIdx]

    if (scrubHit) {
      scrubHit.style.setProperty('--scrub-pct', `${pct.toFixed(3)}%`)
      scrubHit.setAttribute('aria-valuenow', String(Math.round(pct)))
    }
    if (tipTime) tipTime.textContent = fmt(curSec)
    if (tipChap) tipChap.textContent = chap.label
    if (timeEl) timeEl.textContent = `${fmt(curSec)} / ${fmt(TOTAL_SEC)}`
    if (chapNameEl) chapNameEl.textContent = chap.label

    scrubSegs.forEach((seg, i) => {
      const ch = payload.chapters[i]
      seg.style.setProperty('--seg-fill', clamp((curSec - ch.start) / Math.max(1, ch.end - ch.start)).toFixed(4))
    })

    stills.forEach((img, i) => img.classList.toggle('is-active', i === cIdx))
    if (soft && soft.dataset.chapter !== String(cIdx)) soft.dataset.chapter = String(cIdx)
    chapBtns.forEach((btn, i) => btn.classList.toggle('is-active', i === cIdx))

    // 对白字幕按真实节奏约每 4.6 秒自然换句，随倍速同步
    const subIdx = Math.floor(Math.max(0, curSec - 52) / 4.6 + cIdx) % payload.subtitles.length
    const sub = payload.subtitles[subIdx] ?? payload.subtitles[0]
    if (subZh) subZh.textContent = sub.zh
    if (subEn) {
      subEn.textContent = sub.en
      subEn.hidden = !sub.en
    }

    if (skipBtn) {
      const inIntro = curSec < payload.chapters[0].end
      skipBtn.classList.toggle('is-hidden', !inIntro && skipBtn.dataset.justSkipped !== '1')
    }
  }

  const spawnDanmaku = () => {
    if (!danmakuLayer || !danmakuOn || REDUCED) return
    const text = payload.danmakuLines[dmIndex % payload.danmakuLines.length]
    dmIndex++
    const node = document.createElement('span')
    node.className = 'dm-line'
    node.textContent = text
    node.style.top = `${14 + (dmIndex % 3) * 26}%`
    node.style.setProperty('--dm-dur', `${11.2 + (dmIndex % 3) * 1.3}s`)
    danmakuLayer.appendChild(node)
    node.addEventListener('animationend', () => node.remove())
  }

  const loop = (now: number) => {
    rafId = 0
    if (!inView || !playing || REDUCED) return
    if (!scrubbing && document.visibilityState === 'visible') {
      const dt = Math.min(0.1, (now - lastTick) / 1000)
      curSec = (curSec + dt * SPEEDS[speedIdx]) % TOTAL_SEC
      syncPlayerUI()
      if (danmakuOn && now - lastDmAt > 3200) {
        lastDmAt = now
        spawnDanmaku()
      }
    }
    lastTick = now
    rafId = requestAnimationFrame(loop)
  }

  const ensureLoop = () => {
    if (!rafId && inView && playing && !REDUCED) {
      lastTick = performance.now()
      rafId = requestAnimationFrame(loop)
    }
  }

  const secFromPointer = (clientX: number) => {
    if (!scrubHit) return curSec
    const r = scrubHit.getBoundingClientRect()
    return clamp((clientX - r.left) / Math.max(r.width, 1)) * TOTAL_SEC
  }

  if (scrubHit) {
    scrubHit.addEventListener('pointerdown', e => {
      scrubbing = true
      scrubHit.classList.add('is-scrubbing')
      scrubHit.setPointerCapture(e.pointerId)
      curSec = secFromPointer(e.clientX)
      syncPlayerUI()
    })
    scrubHit.addEventListener('pointermove', e => {
      if (!scrubbing) return
      curSec = secFromPointer(e.clientX)
      syncPlayerUI()
    })
    const endScrub = () => {
      if (!scrubbing) return
      scrubbing = false
      scrubHit.classList.remove('is-scrubbing')
    }
    scrubHit.addEventListener('pointerup', endScrub)
    scrubHit.addEventListener('pointercancel', endScrub)
    scrubHit.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); curSec = clamp(curSec + 30, 0, TOTAL_SEC); syncPlayerUI() }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); curSec = clamp(curSec - 30, 0, TOTAL_SEC); syncPlayerUI() }
    })
  }

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      playing = !playing
      root.classList.toggle('is-paused', !playing)
      ensureLoop()
    })
  }

  if (skipBtn) {
    skipBtn.addEventListener('click', () => {
      curSec = payload.chapters[1].start
      skipBtn.textContent = payload.introSkipped
      skipBtn.dataset.justSkipped = '1'
      syncPlayerUI()
      window.setTimeout(() => {
        skipBtn.dataset.justSkipped = '0'
        skipBtn.textContent = payload.skipIntro
        syncPlayerUI()
      }, 1100)
    })
  }

  chapBtns.forEach((btn, idx) => {
    btn.addEventListener('click', () => { curSec = idx === 0 ? 52 : payload.chapters[idx].start; syncPlayerUI() })
  })

  if (danmakuBtn && danmakuLayer) {
    danmakuBtn.addEventListener('click', () => {
      danmakuOn = !danmakuOn
      danmakuBtn.classList.toggle('is-on', danmakuOn)
      danmakuBtn.setAttribute('aria-pressed', danmakuOn ? 'true' : 'false')
      danmakuLayer.classList.toggle('is-off', !danmakuOn)
    })
  }

  if (subBtn && subBox) {
    subBtn.addEventListener('click', () => {
      subModeIdx = (subModeIdx + 1) % payload.subtitleModes.length
      subBtn.textContent = payload.subtitleModes[subModeIdx]
      subBox.classList.toggle('is-zh-only', subModeIdx === 1)
      subBox.classList.toggle('is-off', subModeIdx === 2)
      subBtn.classList.toggle('is-on', subModeIdx !== 2)
    })
  }

  if (speedBtn) {
    speedBtn.addEventListener('click', () => {
      speedIdx = (speedIdx + 1) % SPEEDS.length
      speedBtn.textContent = `${SPEEDS[speedIdx]}×`
    })
  }

  window.addEventListener('fyms:act-visibility', (ev: Event) => {
    const d = (ev as CustomEvent<{ act: string; visible: boolean }>).detail
    if (d.act === 'player') {
      inView = d.visible
      if (inView) ensureLoop()
    }
  })

  syncPlayerUI()
}

/**
 * 7. 第五幕：音乐（进幕即播逐字歌词 + 换封面同步换色光/歌词/总时长）
 */
function initMusicStage(payload: HomeV3Payload) {
  const root = document.querySelector<HTMLElement>('[data-act-music]')
  if (!root || !payload.albums.length) return

  const lyricsBox = root.querySelector<HTMLElement>('[data-lyrics-stage]')
  const toggleBtn = root.querySelector<HTMLButtonElement>('[data-music-toggle]')
  const prevBtn = root.querySelector<HTMLButtonElement>('[data-music-prev]')
  const nextBtn = root.querySelector<HTMLButtonElement>('[data-music-next]')
  const transBtn = root.querySelector<HTMLButtonElement>('[data-music-trans]')
  const scrub = root.querySelector<HTMLElement>('[data-music-scrub]')
  const curEl = root.querySelector<HTMLElement>('[data-music-cur]')
  const durEl = root.querySelector<HTMLElement>('[data-music-dur]')
  const coverImg = root.querySelector<HTMLImageElement>('[data-music-cover]')
  const titleEl = root.querySelector<HTMLElement>('[data-music-title]')
  const artistEl = root.querySelector<HTMLElement>('[data-music-artist]')
  const specEl = root.querySelector<HTMLElement>('[data-music-spec]')
  const albumBtns = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-album-pick]'))

  let albumIdx = 0
  let currentAlb = payload.albums[0]
  let currentLyrics = currentAlb.lyrics
  let loopEnd = (currentLyrics[currentLyrics.length - 1]?.end ?? 15.2) + 0.35
  let time = currentLyrics[1]?.start ? currentLyrics[1].start + 0.72 : 3.2
  let playing = !REDUCED
  let scrubbing = false
  let inView = false
  let rafId = 0
  let lastNow = performance.now()
  let rows: HTMLButtonElement[] = []
  let wordSpans: HTMLElement[][] = []

  const fmt = (sec: number) => {
    const s = Math.max(0, Math.floor(sec))
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
  }

  const bindLyricsDom = () => {
    if (!lyricsBox) return
    rows = Array.from(lyricsBox.querySelectorAll<HTMLButtonElement>('[data-lyric-row]'))
    wordSpans = rows.map(r => Array.from(r.querySelectorAll<HTMLElement>('[data-word-idx]')))
    rows.forEach((row, i) => {
      row.onclick = () => {
        time = currentLyrics[i].start + 0.04
        syncLyrics()
      }
    })
  }

  const renderLyricsForAlbum = (alb: AlbumTrackData) => {
    if (!lyricsBox) return
    currentAlb = alb
    currentLyrics = alb.lyrics
    loopEnd = (currentLyrics[currentLyrics.length - 1]?.end ?? 16.5) + 0.35
    lyricsBox.innerHTML = currentLyrics.map((line, li) => {
      const wordsHtml = line.words.map((w, wi) => `<span class="lyric-w" data-word-idx="${wi}">${w.text}</span>`).join(payload.wordJoiner)
      const transHtml = line.translation ? `<span class="lyric-trans">${line.translation}</span>` : ''
      return `<button type="button" class="lyric-row" data-lyric-row="${li}"><span class="lyric-words">${wordsHtml}</span>${transHtml}</button>`
    }).join('')
    bindLyricsDom()
  }

  const syncLyrics = () => {
    // 进度条、显示时间与歌词严格共用同一个歌曲真实时间戳（从歌曲中段循环演示）
    const songTime = currentAlb.clipOffsetSec + time
    const pct = clamp(songTime / Math.max(currentAlb.totalSeconds, 1)) * 100
    root.style.setProperty('--m-pct', `${pct.toFixed(2)}%`)
    if (curEl) curEl.textContent = fmt(songTime)
    if (scrub) scrub.setAttribute('aria-valuenow', String(Math.round(pct)))

    let activeLine = 0
    currentLyrics.forEach((line, i) => { if (time >= line.start) activeLine = i })

    rows.forEach((row, i) => {
      const isAct = i === activeLine
      row.classList.toggle('is-active', isAct)
      const spans = wordSpans[i]
      const line = currentLyrics[i]
      if (!spans || !line) return
      spans.forEach((sp, wi) => {
        const w = line.words[wi]
        sp.classList.toggle('is-lit', isAct && time >= w.start)
        sp.classList.toggle('is-now', isAct && time >= w.start && time < w.end)
      })
    })
  }

  const tick = (now: number) => {
    rafId = 0
    if (!inView || !playing || REDUCED) return
    if (!scrubbing && document.visibilityState === 'visible') {
      const dt = Math.min(0.1, (now - lastNow) / 1000)
      time = (time + dt) % loopEnd
      syncLyrics()
    }
    lastNow = now
    rafId = requestAnimationFrame(tick)
  }

  const ensureTick = () => {
    if (!rafId && inView && playing && !REDUCED) {
      lastNow = performance.now()
      rafId = requestAnimationFrame(tick)
    }
  }

  albumBtns.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      const alb = payload.albums[idx]
      if (!alb || idx === albumIdx) return
      albumIdx = idx
      root.dataset.album = String(idx)
      albumBtns.forEach((b, i) => {
        b.classList.toggle('is-active', i === idx)
        b.setAttribute('aria-pressed', i === idx ? 'true' : 'false')
      })
      root.style.setProperty('--m-accent', alb.accent)
      root.style.setProperty('--m-deep', alb.bgDeep)
      if (coverImg && alb.cover) {
        coverImg.src = alb.cover
        coverImg.alt = `${alb.title} ${payload.coverAltSuffix}`
      }
      if (titleEl) titleEl.textContent = alb.title
      if (artistEl) artistEl.textContent = `${alb.artist} · ${alb.year}`
      if (durEl) durEl.textContent = alb.durationLabel
      if (specEl) specEl.textContent = alb.spec
      renderLyricsForAlbum(alb)
      time = currentLyrics[1]?.start ? currentLyrics[1].start + 0.65 : 3.0
      syncLyrics()
    })
  })

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      playing = !playing
      root.classList.toggle('is-paused', !playing)
      ensureTick()
    })
  }

  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      let cur = 0
      currentLyrics.forEach((l, i) => { if (time >= l.start) cur = i })
      time = currentLyrics[Math.max(0, cur - 1)].start + 0.08
      syncLyrics()
    })
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      let cur = 0
      currentLyrics.forEach((l, i) => { if (time >= l.start) cur = i })
      time = currentLyrics[(cur + 1) % currentLyrics.length].start + 0.08
      syncLyrics()
    })
  }

  if (transBtn) {
    transBtn.addEventListener('click', () => {
      const off = root.classList.toggle('is-trans-off')
      transBtn.classList.toggle('is-on', !off)
      transBtn.setAttribute('aria-pressed', off ? 'false' : 'true')
    })
  }

  if (scrub) {
    const updateFromX = (x: number) => {
      const track = scrub.querySelector<HTMLElement>('.m-track')
      if (!track) return
      const r = track.getBoundingClientRect()
      const desiredSongSec = clamp((x - r.left) / Math.max(r.width, 1)) * currentAlb.totalSeconds
      time = clamp(desiredSongSec - currentAlb.clipOffsetSec, 0, loopEnd - 0.05)
      syncLyrics()
    }
    scrub.addEventListener('pointerdown', e => {
      scrubbing = true
      scrub.setPointerCapture(e.pointerId)
      updateFromX(e.clientX)
    })
    scrub.addEventListener('pointermove', e => { if (scrubbing) updateFromX(e.clientX) })
    const stop = () => { scrubbing = false }
    scrub.addEventListener('pointerup', stop)
    scrub.addEventListener('pointercancel', stop)
    scrub.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); time = clamp(time + 1.5, 0, loopEnd); syncLyrics() }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); time = clamp(time - 1.5, 0, loopEnd); syncLyrics() }
    })
  }

  window.addEventListener('fyms:act-visibility', (ev: Event) => {
    const d = (ev as CustomEvent<{ act: string; visible: boolean }>).detail
    if (d.act === 'music') {
      inView = d.visible
      if (inView) ensureTick()
    }
  })

  bindLyricsDom()
  syncLyrics()
}

/**
 * 8. 第六幕：换设备持续走时 + 手动切换按钮
 */
function initHandoffClock(payload: HomeV3Payload) {
  const root = document.querySelector<HTMLElement>('[data-act-handoff]')
  if (!root) return

  const toggleBtn = root.querySelector<HTMLButtonElement>('[data-handoff-toggle]')
  const timeNodes = Array.from(root.querySelectorAll<HTMLElement>('[data-ho-time]'))

  let sec = 38 * 60 + 14
  let forcedPhone = false
  let inView = false

  const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

  const paintTime = () => {
    const label = fmt(sec)
    timeNodes.forEach(n => { n.textContent = label })
    root.style.setProperty('--ho-prog', `${((sec / (126 * 60)) * 100).toFixed(2)}%`)
  }

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      forcedPhone = !forcedPhone
      toggleBtn.textContent = forcedPhone ? payload.handoff.toScreen : payload.handoff.toPhone
      window.dispatchEvent(new CustomEvent('fyms:handoff-override', { detail: forcedPhone ? 'phone' : 'screen' }))
    })
  }

  window.addEventListener('fyms:act-visibility', (ev: Event) => {
    const d = (ev as CustomEvent<{ act: string; visible: boolean }>).detail
    if (d.act === 'handoff') inView = d.visible
  })

  paintTime()
  if (!REDUCED) {
    window.setInterval(() => {
      if (inView && document.visibilityState === 'visible') {
        sec = (sec + 1) % (126 * 60)
        paintTime()
      }
    }, 1000)
  }
}

/**
 * 9. 第七幕：部署命令一键复制 + 移动菜单关闭
 */
function initEndingAndNav(payload: HomeV3Payload) {
  const copyBtn = document.querySelector<HTMLButtonElement>('[data-copy-install]')
  const codeEl = document.querySelector<HTMLElement>('[data-install-code]')
  const labelEl = copyBtn?.querySelector<HTMLElement>('[data-copy-label]')

  if (copyBtn && codeEl && labelEl) {
    copyBtn.addEventListener('click', async () => {
      const text = codeEl.textContent ?? ''
      try {
        await navigator.clipboard.writeText(text)
      } catch {
        const area = document.createElement('textarea')
        area.value = text
        area.style.position = 'fixed'
        area.style.opacity = '0'
        document.body.appendChild(area)
        area.select()
        document.execCommand('copy')
        area.remove()
      }
      copyBtn.classList.add('is-copied')
      labelEl.textContent = payload.copyLabels.copied
      window.setTimeout(() => {
        copyBtn.classList.remove('is-copied')
        labelEl.textContent = payload.copyLabels.copy
      }, 2000)
    })
  }

  const menu = document.querySelector<HTMLDetailsElement>('.v3-menu')
  if (menu) {
    window.addEventListener('click', e => {
      if (!menu.contains(e.target as Node)) menu.open = false
    })
    window.addEventListener('keydown', e => {
      if (e.key === 'Escape' && menu.open) {
        menu.open = false
        menu.querySelector('summary')?.focus()
      }
    })
  }
}

function boot() {
  const payload = readPayload()
  if (!payload) return
  setupLiquidGlassRefraction()
  initGlassSpecularHover()
  initBrandBeam()
  initHeroStage(payload)
  initSceneDirector(payload)
  initSmartPlaylist()
  initVideoPlayer(payload)
  initMusicStage(payload)
  initHandoffClock(payload)
  initEndingAndNav(payload)

  void warmScenes()
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true })
} else {
  boot()
}
