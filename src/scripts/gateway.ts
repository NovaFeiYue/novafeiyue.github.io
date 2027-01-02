/**
 * 网关产品页七屏一镜到底导演引擎与交互演示脚本
 * - 与首页 v3c 同一套离散七屏切屏机制（单格滚轮/触控板/触摸/键盘/滚动条回正/右侧圆点），绝不停在中间态
 * - 按需加载与空闲顺序预取：首屏优先绘制，随后按 1→6 屏顺序空闲预取当前画幅所需图层，切屏时同步唤醒相邻屏
 */

export {}

declare global {
  interface Window {
    __gwScene?: {
      getState: () => {
        currentScene: number
        targetScene: number
        scenePos: number
        animating: boolean
        isSettled: boolean
      }
      goTo: (scene: number, instant?: boolean) => void
    }
  }
}

type NetConnection = { saveData?: boolean; effectiveType?: string }

const SCENE_COUNT = 7
const ANCHOR_TO_SCENE: Record<string, number> = {
  opening: 0,
  path: 1,
  failover: 2,
  limits: 3,
  observe: 4,
  ecosystem: 5,
  install: 6,
  license: 6,
}

const clamp = (v: number, min = 0, max = 1) => Math.max(min, Math.min(max, v))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const easeCinema = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2)
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3

const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches

function canPrefetch() {
  const conn = (navigator as Navigator & { connection?: NetConnection }).connection
  return !conn?.saveData && !['slow-2g', '2g', '3g'].includes(conn?.effectiveType ?? '')
}

function idle() {
  return new Promise<void>(resolve => {
    if ('requestIdleCallback' in window) window.requestIdleCallback(() => resolve())
    else setTimeout(resolve, 90)
  })
}

function markScenesReady(indices: number[]) {
  for (const idx of indices) {
    if (idx < 0 || idx >= SCENE_COUNT) continue
    const el = document.querySelector<HTMLElement>(`[data-scene-idx="${idx}"]`)
    if (el && !('ready' in el.dataset)) el.dataset.ready = ''
  }
}

/** 0. 首屏绘出后按 1→6 屏顺序空闲预取并预解码当前画幅所需图片，快速连滚不现空白 */
async function warmGatewayScenes() {
  if (!canPrefetch()) return

  const isMobile = window.matchMedia('(max-width: 760px)').matches
  const activeCanvasSel = isMobile ? '.gw-art-canvas.is-mobile img' : '.gw-art-canvas.is-desktop img'
  const heroImgs = Array.from(document.querySelectorAll<HTMLImageElement>(`[data-scene-idx="0"] ${activeCanvasSel}`))

  if (document.readyState !== 'complete') {
    await new Promise<void>(resolve => window.addEventListener('load', () => resolve(), { once: true }))
  }
  await Promise.all(heroImgs.map(img => (img.decode ? img.decode().catch(() => {}) : Promise.resolve())))
  await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))

  if (window.PerformanceObserver?.supportedEntryTypes?.includes('largest-contentful-paint')) {
    await new Promise<void>(resolve => {
      const finish = () => {
        observer.disconnect()
        window.clearTimeout(timer)
        resolve()
      }
      const observer = new PerformanceObserver(list => {
        for (const entry of list.getEntries()) {
          const el = (entry as PerformanceEntry & { element?: Element }).element
          if (heroImgs.some(img => img === el)) return finish()
        }
      })
      const timer = window.setTimeout(finish, 900)
      observer.observe({ type: 'largest-contentful-paint', buffered: true })
    })
  }

  const loaded = new Set<string>(heroImgs.map(img => img.currentSrc || img.src).filter(Boolean))

  for (let scene = 1; scene < SCENE_COUNT; scene++) {
    if (!canPrefetch()) return
    await idle()
    if (!canPrefetch()) return

    const sceneEl = document.querySelector<HTMLElement>(`[data-scene-idx="${scene}"]`)
    if (!sceneEl) continue

    // 只收集当前画幅（横屏或竖屏）实际会用到的图片，不浪费流量拉取另一套
    const urls: string[] = []
    sceneEl.querySelectorAll<HTMLImageElement>('img').forEach(img => {
      if (isMobile && img.closest('.gw-art-canvas.is-desktop')) return
      if (!isMobile && img.closest('.gw-art-canvas.is-mobile')) return
      const src = img.getAttribute('src')
      if (!src || src.startsWith('data:')) return
      const abs = new URL(src, location.href).href
      if (!loaded.has(abs)) {
        loaded.add(abs)
        urls.push(abs)
      }
    })

    await Promise.all(
      urls.map(url => {
        const pre = new Image()
        pre.fetchPriority = 'low'
        pre.decoding = 'async'
        pre.src = url
        return pre.decode ? pre.decode().catch(() => {}) : Promise.resolve()
      }),
    )
    sceneEl.dataset.ready = ''
  }
}

/** 第二屏只在停稳后推进。手选某一步直接展示结果，切回直链时保持视频播放，便于对照。 */
function initPathDemo() {
  const stage = document.querySelector<HTMLElement>('[data-path-stage]')
  const play = stage?.querySelector<HTMLButtonElement>('[data-play]')
  if (!stage || !play) return

  const modes = stage.querySelectorAll<HTMLButtonElement>('[data-path-mode]')
  const steps = stage.querySelectorAll<HTMLButtonElement>('[data-path-step]')
  const notes = stage.querySelectorAll<HTMLElement>('[data-explanation]')
  const mobile = stage.querySelector<HTMLElement>('[data-mobile-step]')
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const durations = [3100, 3900, 3300, 4300, 4400, 3900]
  let visible = false
  let direct = true
  let playing = true
  let index = 0
  let timer = 0

  const render = () => {
    clearTimeout(timer)
    const active = visible && !document.hidden
    const running = active && direct && playing && !motion.matches
    stage.classList.toggle('in-view', active)
    stage.classList.toggle('is-playing', running)
    stage.classList.toggle('is-static', motion.matches)
    stage.classList.toggle('is-plain', !direct)
    stage.dataset.step = String(index + 1)
    modes.forEach((btn, i) => btn.setAttribute('aria-pressed', String(direct === (i === 0))))
    steps.forEach((btn, i) => {
      if (!motion.matches && i === index) btn.setAttribute('aria-current', 'step')
      else btn.removeAttribute('aria-current')
      btn.classList.toggle('past', i < index)
      notes[i].hidden = !motion.matches && i !== index
    })
    if (mobile) mobile.textContent = steps[index].getAttribute('aria-label')
    const label = running ? 'pause' : index === steps.length - 1 ? 'replay' : 'resume'
    play.textContent = play.dataset[label] ?? ''
    if (running) {
      timer = window.setTimeout(() => {
        if (index === steps.length - 1) playing = false
        else index++
        render()
      }, durations[index])
    }
  }

  modes.forEach((btn, i) => btn.addEventListener('click', () => {
    if (direct === (i === 0)) return
    direct = i === 0
    index = steps.length - 1
    playing = false
    render()
  }))
  steps.forEach((btn, i) => btn.addEventListener('click', () => {
    playing = false
    index = i
    render()
  }))
  play.addEventListener('click', () => {
    playing = !playing
    if (playing && index === steps.length - 1) index = 0
    render()
  })

  const reset = () => {
    direct = true
    index = 0
    playing = true
    render()
  }
  window.addEventListener('gw:scene-change', event => {
    const active = (event as CustomEvent<{ scene: number }>).detail.scene === 1
    if (visible === active) return
    visible = active
    if (!visible) {
      stage.closest('.gw-scene')?.scrollTo(0, 0)
      reset()
    } else render()
  })
  motion.addEventListener('change', reset)
  document.addEventListener('visibilitychange', render)
  render()
}

/** 4. 第三屏（03 直达/改道）：亲手关掉主用，两张真实光层交叉渐变 */
function initFailoverDemo() {
  const stage = document.querySelector<HTMLElement>('[data-failover-stage]')
  const btn = stage?.querySelector<HTMLButtonElement>('[data-failover-toggle]')
  const btnLabel = stage?.querySelector<HTMLElement>('[data-fo-btn-label]')
  const statusEl = stage?.querySelector<HTMLElement>('[data-fo-status]')
  if (!stage || !btn) return

  let primaryUp = true
  let switchTimer = 0

  const sync = (switching = false) => {
    stage.dataset.primaryUp = primaryUp ? '1' : '0'
    stage.classList.toggle('is-switching', switching)
    btn.setAttribute('aria-pressed', primaryUp ? 'false' : 'true')
    if (btnLabel) {
      btnLabel.textContent = primaryUp ? (btn.dataset.labelCut ?? '') : (btn.dataset.labelRestore ?? '')
    }
    if (statusEl) {
      statusEl.textContent = switching
        ? (btn.dataset.statusSwitching ?? '')
        : primaryUp
          ? (btn.dataset.statusNormal ?? '')
          : (btn.dataset.statusFailover ?? '')
    }
  }

  btn.addEventListener('click', () => {
    if (switchTimer) { window.clearTimeout(switchTimer); switchTimer = 0 }
    primaryUp = !primaryUp
    if (!primaryUp && !REDUCED) {
      sync(true)
      switchTimer = window.setTimeout(() => {
        switchTimer = 0
        sync(false)
      }, 320)
    } else {
      sync(false)
    }
  })

  sync(false)
}

/** 通用液态玻璃分段滑块定位 */
function syncSegThumb(seg: HTMLElement | null) {
  if (!seg) return
  const thumb = seg.querySelector<HTMLElement>('.gw-seg-thumb')
  const active = seg.querySelector<HTMLElement>('.gw-seg-btn.is-active')
  if (!thumb || !active) return
  const sr = seg.getBoundingClientRect()
  const ar = active.getBoundingClientRect()
  if (ar.width <= 0) return
  thumb.style.width = `${ar.width.toFixed(1)}px`
  thumb.style.transform = `translate3d(${(ar.left - sr.left - 4).toFixed(1)}px, 0, 0)`
}

/** 5. 第四屏：观察模式 / 执行限速 — 超速光流由粗急压为细稳且不断，观察态恢复粗细并标出超出值 */
function initLimitsDemo() {
  const stage = document.querySelector<HTMLElement>('[data-limits-stage]')
  if (!stage) return

  const seg = stage.querySelector<HTMLElement>('[data-limits-seg]')
  const modeBtns = Array.from(stage.querySelectorAll<HTMLButtonElement>('[data-limits-mode]'))
  const hintEl = stage.querySelector<HTMLElement>('[data-limits-hint]')
  const rows = Array.from(stage.querySelectorAll<HTMLElement>('[data-stream-row]'))

  let mode: 'observe' | 'enforce' = 'enforce'

  const apply = () => {
    stage.dataset.mode = mode
    modeBtns.forEach(btn => {
      const act = btn.dataset.limitsMode === mode
      btn.classList.toggle('is-active', act)
      btn.setAttribute('aria-pressed', act ? 'true' : 'false')
    })
    if (hintEl) {
      hintEl.textContent = mode === 'enforce'
        ? (hintEl.dataset.enforceHint ?? '')
        : (hintEl.dataset.observeHint ?? '')
    }
    rows.forEach(row => {
      const raw = Number(row.dataset.raw ?? '10')
      const cap = Number(row.dataset.cap ?? '5')
      const over = row.dataset.over === '1'
      const val = mode === 'enforce' && over ? cap : raw
      const rateEl = row.querySelector<HTMLElement>('[data-stream-rate]')
      if (rateEl) rateEl.textContent = `${val.toFixed(1)} MB/s`

      // 粗细与流速：超速在观察态粗而急（最高 16px、0.9s），执行态压为细而稳（4.5～9px、2.3s）且连续不断
      const beamPx = clamp((val / 17) * 16, 4.2, 16)
      const durSec = mode === 'observe' && over ? clamp(1.35 - (val - cap) * 0.06, 0.78, 1.2) : clamp(2.8 - val * 0.08, 1.85, 2.5)
      row.style.setProperty('--beam-scale', (beamPx / 16).toFixed(3))
      row.style.setProperty('--beam-dur', `${durSec.toFixed(2)}s`)
    })
    requestAnimationFrame(() => syncSegThumb(seg))
  }

  modeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.limitsMode === 'observe' ? 'observe' : 'enforce'
      if (next !== mode) { mode = next; apply() }
    })
  })

  window.addEventListener('resize', () => syncSegThumb(seg), { passive: true })
  window.addEventListener('gw:scene-change', (ev: Event) => {
    if ((ev as CustomEvent<{ scene: number }>).detail.scene === 3) {
      requestAnimationFrame(() => syncSegThumb(seg))
    }
  })

  apply()
}

/** 6. 第五屏：实时监控 5 秒心跳与手动刷新 */
function initObserveDemo() {
  const stage = document.querySelector<HTMLElement>('[data-observe-stage]')
  if (!stage) return

  const refreshBtn = stage.querySelector<HTMLButtonElement>('[data-obs-refresh]')
  const msNodes = Array.from(stage.querySelectorAll<HTMLElement>('[data-obs-ms]'))
  const totalEl = stage.querySelector<HTMLElement>('[data-obs-total]')
  const latQ = stage.querySelector<HTMLElement>('[data-lat-q]')
  const latR = stage.querySelector<HTMLElement>('[data-lat-r]')
  const latS = stage.querySelector<HTMLElement>('[data-lat-s]')
  const successEl = stage.querySelector<HTMLElement>('[data-obs-success]')

  const snapshots = [
    { ms: [18, 42, 14], q: 6, r: 2, s: 10, rate: '99.6%' },
    { ms: [16, 38, 15], q: 5, r: 2, s: 9, rate: '99.7%' },
    { ms: [19, 44, 13], q: 6, r: 3, s: 10, rate: '99.6%' },
  ]
  let idx = 0
  let inView = false
  let timer = 0

  const renderTick = () => {
    const snap = snapshots[idx % snapshots.length]
    msNodes.forEach((el, i) => {
      const v = snap.ms[i] ?? 18
      el.textContent = `302 ${v} ms`
    })
    if (totalEl) totalEl.textContent = `${snap.q + snap.r + snap.s} ms`
    if (latQ) latQ.textContent = `${snap.q} ms`
    if (latR) latR.textContent = `${snap.r} ms`
    if (latS) latS.textContent = `${snap.s} ms`
    if (successEl) successEl.textContent = snap.rate
    stage.classList.remove('is-pulsing')
    void stage.offsetWidth
    stage.classList.add('is-pulsing')
  }

  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => {
      idx++
      renderTick()
      refreshBtn.textContent = refreshBtn.dataset.labelDone ?? ''
      window.setTimeout(() => {
        refreshBtn.textContent = refreshBtn.dataset.labelIdle ?? ''
      }, 1200)
    })
  }

  window.addEventListener('gw:scene-change', (ev: Event) => {
    const visible = (ev as CustomEvent<{ scene: number }>).detail.scene === 4
    if (visible && !inView) {
      inView = true
      if (!REDUCED) {
        timer = window.setInterval(() => {
          if (document.visibilityState !== 'visible') return
          idx++
          renderTick()
        }, 5000)
      }
    } else if (!visible && inView) {
      inView = false
      if (timer) { window.clearInterval(timer); timer = 0 }
    }
  })
}

/** 7. 第六屏（02 分光四岛点击 + 存储/配合切换）与第七屏（授权范围 + 一键复制） */
function initEcosystemAndInstall() {
  const ecoStage = document.querySelector<HTMLElement>('[data-eco-stage]')
  if (ecoStage) {
    const seg = ecoStage.querySelector<HTMLElement>('[data-eco-seg]')
    const btns = Array.from(ecoStage.querySelectorAll<HTMLButtonElement>('[data-eco-pick]'))
    const panels = Array.from(ecoStage.querySelectorAll<HTMLElement>('[data-eco-panel]'))
    const islandBtns = Array.from(ecoStage.querySelectorAll<HTMLButtonElement>('[data-island-pin]'))
    const outName = ecoStage.querySelector<HTMLElement>('[data-island-out-name]')
    const outVia = ecoStage.querySelector<HTMLElement>('[data-island-out-via]')
    const outDesc = ecoStage.querySelector<HTMLElement>('[data-island-out-desc]')
    const outLink = ecoStage.querySelector<HTMLAnchorElement>('[data-island-out-link]')

    const selectIsland = (pinId: string) => {
      let chosen: HTMLButtonElement | null = null
      islandBtns.forEach(b => {
        const match = b.dataset.islandPin === pinId
        b.classList.toggle('is-active', match)
        b.setAttribute('aria-pressed', match ? 'true' : 'false')
        if (match && !chosen) chosen = b
      })
      if (chosen) {
        const el = chosen as HTMLButtonElement
        if (outName) outName.textContent = el.dataset.islandName ?? ''
        if (outVia) outVia.textContent = el.dataset.islandVia ?? ''
        if (outDesc) outDesc.textContent = el.dataset.islandDesc ?? ''
        if (outLink && el.dataset.islandHref) outLink.href = el.dataset.islandHref
      }
    }

    islandBtns.forEach(b => {
      b.addEventListener('click', () => selectIsland(b.dataset.islandPin ?? 'obs'))
    })

    const setTab = (tab: string) => {
      ecoStage.dataset.ecoTab = tab
      btns.forEach(b => {
        const act = b.dataset.ecoPick === tab
        b.classList.toggle('is-active', act)
        b.setAttribute('aria-selected', act ? 'true' : 'false')
      })
      panels.forEach(p => { p.hidden = p.dataset.ecoPanel !== tab })
      requestAnimationFrame(() => syncSegThumb(seg))
    }

    btns.forEach(b => b.addEventListener('click', () => setTab(b.dataset.ecoPick ?? 'islands')))
    window.addEventListener('resize', () => syncSegThumb(seg), { passive: true })
    window.addEventListener('gw:scene-change', (ev: Event) => {
      if ((ev as CustomEvent<{ scene: number }>).detail.scene === 5) {
        requestAnimationFrame(() => syncSegThumb(seg))
      }
    })
    setTab('islands')
  }

  const licStage = document.querySelector<HTMLElement>('[data-license-stage]')
  if (licStage) {
    const seg = licStage.querySelector<HTMLElement>('[data-lic-seg]')
    const btns = Array.from(licStage.querySelectorAll<HTMLButtonElement>('[data-lic-pick]'))
    const panels = Array.from(licStage.querySelectorAll<HTMLElement>('[data-lic-panel]'))

    const setTab = (tab: string) => {
      licStage.dataset.licTab = tab
      btns.forEach(b => {
        const act = b.dataset.licPick === tab
        b.classList.toggle('is-active', act)
        b.setAttribute('aria-selected', act ? 'true' : 'false')
      })
      panels.forEach(p => { p.hidden = p.dataset.licPanel !== tab })
      requestAnimationFrame(() => syncSegThumb(seg))
    }

    btns.forEach(b => b.addEventListener('click', () => setTab(b.dataset.licPick ?? 'need')))
    window.addEventListener('resize', () => syncSegThumb(seg), { passive: true })
    window.addEventListener('gw:scene-change', (ev: Event) => {
      if ((ev as CustomEvent<{ scene: number }>).detail.scene === 6) {
        requestAnimationFrame(() => syncSegThumb(seg))
      }
    })
    setTab('need')
  }

  const copyBtn = document.querySelector<HTMLButtonElement>('[data-gw-copy]')
  const codeEl = document.querySelector<HTMLElement>('[data-gw-install-code]')
  const labelEl = copyBtn?.querySelector<HTMLElement>('[data-gw-copy-label]')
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
      labelEl.textContent = copyBtn.dataset.labelCopied ?? 'Copied'
      window.setTimeout(() => {
        copyBtn.classList.remove('is-copied')
        labelEl.textContent = copyBtn.dataset.labelCopy ?? 'Copy'
      }, 2000)
    })
  }
}

/**
 * 8. 离散七屏一镜到底导演引擎（与首页 v3c 同一套滚动核心 + 按场景即时唤醒加载）
 */
function initSceneDirector() {
  const cinema = document.querySelector<HTMLElement>('[data-gw-cinema]')
  const scenes = Array.from(document.querySelectorAll<HTMLElement>('[data-scene-idx]'))
  const contents = scenes.map(scene => scene.querySelector<HTMLElement>('.gw-inner'))
  const dotBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-gw-dot]'))
  const barPill = document.querySelector<HTMLElement>('[data-bar-pill]')
  if (!cinema || scenes.length !== SCENE_COUNT) return

  document.documentElement.classList.add('gw-html')

  let currentScene = 0
  let targetScene = 0
  let scenePos = 0
  let animActive = false
  let animFrom = 0
  let animTo = 0
  let animOrigin = 0
  let animStart = 0
  let animDuration = 840
  let animRaf = 0
  let pendingNextDir = 0
  let programmaticScrollUntil = 0

  const metrics = { vh: Math.max(window.innerHeight, 1) }

  const measure = () => {
    metrics.vh = Math.max(window.innerHeight, 1)
    cinema.style.height = `${SCENE_COUNT * metrics.vh}px`
  }

  // 地址栏收起后视口比一屏高，末屏滚不到整数位置，按实际能滚到的最远处算
  const scrollYOf = (pos: number) =>
    Math.min(Math.round(pos * metrics.vh), document.documentElement.scrollHeight - window.innerHeight)

  const syncScrollBarToScene = (idx: number) => {
    programmaticScrollUntil = performance.now() + 380
    window.scrollTo({ top: scrollYOf(idx), behavior: 'auto' })
  }

  const paintScenePos = (pos: number) => {
    scenePos = clamp(pos, 0, SCENE_COUNT - 1)
    const activeIdx = Math.round(scenePos)
    // 保持 DOM 叠放顺序，交叉淡入时交换层级会在中点闪一下。

    scenes.forEach((el, idx) => {
      const delta = idx - scenePos
      const absD = Math.abs(delta)

      const inactive = idx !== activeIdx
      if (el.inert !== inactive) el.inert = inactive
      if (absD >= 1) {
        el.style.opacity = '0'
        el.classList.remove('is-active', 'is-moving')
        el.classList.add('is-scene-inert')
        return
      }

      const opacity = clamp(1 - absD ** 1.28, 0, 1)
      const shiftY = delta > 0 ? delta * 32 : delta * 22

      el.style.opacity = opacity.toFixed(4)
      const content = contents[idx]
      if (content) content.style.transform = `translate3d(0, ${shiftY.toFixed(2)}px, 0)`
      el.classList.toggle('is-active', idx === activeIdx)
      el.classList.toggle('is-moving', absD > 0)
      el.classList.toggle('is-scene-inert', inactive)
    })

    if (barPill) {
      barPill.classList.toggle('is-deep', scenePos > 0.15)
    }

    if (document.documentElement.dataset.gwScene === String(activeIdx)) return
    dotBtns.forEach((btn, i) => {
      const act = i === activeIdx
      btn.classList.toggle('is-active', act)
      if (act) btn.setAttribute('aria-current', 'step')
      else btn.removeAttribute('aria-current')
    })

    cinema.dataset.activeScene = String(activeIdx)
    document.documentElement.dataset.gwScene = String(activeIdx)
  }

  const onSceneSettled = (idx: number) => {
    currentScene = idx
    targetScene = idx
    document.documentElement.dataset.transitioning = '0'
    syncScrollBarToScene(idx)
    window.dispatchEvent(new CustomEvent('gw:scene-change', { detail: { scene: idx } }))
  }

  const transitionTo = (destRaw: number, duration = 840, isReversal = false) => {
    const dest = clamp(Math.round(destRaw), 0, SCENE_COUNT - 1)
    // 切屏前立即唤醒目标屏与相邻屏的图片加载，防止快速连滚或锚点直跳闪白
    markScenesReady(dest === 0 ? [0] : [dest, dest - 1, dest + 1])

    if (animRaf) { cancelAnimationFrame(animRaf); animRaf = 0 }

    if (REDUCED || duration <= 0 || Math.abs(scenePos - dest) < 0.002) {
      animActive = false
      pendingNextDir = 0
      paintScenePos(dest)
      onSceneSettled(dest)
      return
    }

    if (!isReversal) animOrigin = currentScene
    animActive = true
    animFrom = scenePos
    animTo = dest
    targetScene = dest
    animStart = performance.now()
    animDuration = duration
    pendingNextDir = 0
    document.documentElement.dataset.transitioning = '1'

    const tick = (now: number) => {
      animRaf = 0
      const t = clamp((now - animStart) / animDuration)
      const eased = easeCinema(t)
      paintScenePos(lerp(animFrom, animTo, eased))
      if (t < 1) {
        animRaf = requestAnimationFrame(tick)
      } else {
        animActive = false
        paintScenePos(animTo)
        const chainDir = pendingNextDir
        pendingNextDir = 0
        onSceneSettled(animTo)
        if (chainDir !== 0) {
          const next = clamp(animTo + chainDir, 0, SCENE_COUNT - 1)
          if (next !== animTo) transitionTo(next, 820)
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
      if (dest !== currentScene) onSceneSettled(dest)
      else document.documentElement.dataset.transitioning = '0'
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

  const canInnerScroll = (target: EventTarget | null, dir: number): boolean => {
    const activeEl = scenes[currentScene]
    if (!activeEl) return false
    if (target instanceof Node && !activeEl.contains(target)) return false
    const ov = getComputedStyle(activeEl).overflowY
    if (ov !== 'auto' && ov !== 'scroll') return false
    const maxInner = activeEl.scrollHeight - activeEl.clientHeight
    if (maxInner <= 28) return false
    if (dir > 0) return activeEl.scrollTop < maxInner - 2
    return activeEl.scrollTop > 2
  }

  // ----- 滚轮与触控板（360ms 手势判据） -----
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
        burstActive = false
        revAccum += dy
        if (Math.abs(revAccum) >= 24) {
          revAccum = 0
          const backDur = Math.max(380, Math.round(prog * 820))
          markBurstOngoing(dir)
          transitionTo(animOrigin, backDur, true)
        }
      } else {
        revAccum = 0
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

    if (burstActive && dir === lastConsumedDir) {
      markBurstOngoing(dir)
      lastWheelTs = now
      return
    }

    revAccum = 0
    if (dt > 280 || (wheelAccum !== 0 && Math.sign(wheelAccum) !== dir)) {
      wheelAccum = 0
    }
    wheelAccum += dy
    lastWheelTs = now

    if (Math.abs(wheelAccum) >= 28) {
      if (wheelIdleTimer) { window.clearTimeout(wheelIdleTimer); wheelIdleTimer = 0 }
      wheelAccum = 0
      const next = clamp(currentScene + dir, 0, SCENE_COUNT - 1)
      markBurstOngoing(dir)
      if (next !== currentScene) transitionTo(next, 840)
      else springBack(currentScene)
    } else {
      const nudge = clamp(wheelAccum / 340, -0.075, 0.075)
      paintScenePos(clamp(currentScene + nudge, 0, SCENE_COUNT - 1))
      if (wheelIdleTimer) window.clearTimeout(wheelIdleTimer)
      wheelIdleTimer = window.setTimeout(() => {
        wheelAccum = 0
        if (!animActive) springBack(currentScene)
      }, 240)
    }
  }, { passive: false })

  // ----- 键盘导航 -----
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
        transitionTo(next, Math.min(1000, Math.round(740 + dist * 85)))
      }
    }
  })

  // ----- 手机触摸一划一屏 -----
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
    return Boolean(target.closest('[data-lang-menu], .menu'))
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
    const totalDy = touchStartY - curY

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
      markScenesReady([Math.round(scenePos) + dir])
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
    const velocity = (touchPrevY - touchLastY) / dt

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

  // ----- 滚动条拖拽回正 + sticky 聚焦保护 -----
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
    if (now - lastContentPointerAt < 450) {
      syncScrollBarToScene(currentScene)
      return
    }
    const rawPos = clamp(window.scrollY / Math.max(metrics.vh, 1), 0, SCENE_COUNT - 1)
    markScenesReady([Math.floor(rawPos), Math.ceil(rawPos)])
    paintScenePos(rawPos)
    if (scrollSnapTimer) window.clearTimeout(scrollSnapTimer)
    scrollSnapTimer = window.setTimeout(() => {
      if (animActive || touchEngaged) return
      const nearest = clamp(Math.round(window.scrollY / Math.max(metrics.vh, 1)), 0, SCENE_COUNT - 1)
      transitionTo(nearest, 420)
    }, 150)
  }, { passive: true })

  // ----- 右侧圆点与页内锚点 -----
  dotBtns.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      if (idx === targetScene && !animActive) return
      const dist = Math.abs(idx - scenePos)
      transitionTo(idx, Math.min(1000, Math.round(740 + dist * 85)))
    })
  })

  document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach(link => {
    const id = link.getAttribute('href')?.slice(1) ?? ''
    if (id in ANCHOR_TO_SCENE) {
      link.addEventListener('click', e => {
        e.preventDefault()
        const dest = ANCHOR_TO_SCENE[id]
        const dist = Math.abs(dest - scenePos)
        transitionTo(dest, Math.min(1000, Math.round(740 + dist * 85)))
        history.replaceState(null, '', `#${id}`)
      })
    }
  })

  window.addEventListener('hashchange', () => {
    const id = location.hash.slice(1)
    if (id in ANCHOR_TO_SCENE) transitionTo(ANCHOR_TO_SCENE[id], 760)
  })

  // ----- Tab / Ctrl+F / 读屏可达 -----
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

  window.addEventListener('pageshow', event => {
    if (!event.persisted && location.hash.slice(1) in ANCHOR_TO_SCENE) {
      syncScrollBarToScene(currentScene)
      return
    }
    measure()
    const restored = clamp(Math.round(window.scrollY / Math.max(metrics.vh, 1)), 0, SCENE_COUNT - 1)
    transitionTo(restored, 0)
  })

  measure()
  const hashId = location.hash.slice(1)
  const initialScene = hashId in ANCHOR_TO_SCENE
    ? ANCHOR_TO_SCENE[hashId]
    : clamp(Math.round(window.scrollY / Math.max(metrics.vh, 1)), 0, SCENE_COUNT - 1)
  transitionTo(initialScene, 0)

  window.__gwScene = {
    getState: () => ({
      currentScene,
      targetScene,
      scenePos: Number(scenePos.toFixed(4)),
      animating: animActive,
      isSettled: !animActive && Math.abs(scenePos - Math.round(scenePos)) < 0.002,
    }),
    goTo: (scene: number, instant = false) => transitionTo(scene, instant ? 0 : 840),
  }
}

function boot() {
  if (!document.querySelector('[data-gw-cinema]')) return
  initPathDemo()
  initFailoverDemo()
  initLimitsDemo()
  initObserveDemo()
  initEcosystemAndInstall()
  initSceneDirector()
  void warmGatewayScenes()
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true })
} else {
  boot()
}
