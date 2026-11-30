<script setup lang="ts">
/**
 * 首页主视觉：一段在浏览器里真实运行的流量模拟。
 *
 * 热点模式严格按 @AkaliHot 的口径：同一个 key 从第一次调用起 duration 秒为一个窗口，
 * 窗口内最多放行 count 次，超出的直接返回热点数据。
 * 降级模式按 @AkaliFallback + THREAD 的口径：正在执行的调用达到 count，后面的走降级方法。
 * 参数与上方代码卡片里写的一致，只是为了看得清把数值取小了。
 */
import { nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useData } from 'vitepress'

type Mode = 'hot' | 'fallback'
type State = 'in' | 'pass' | 'ret' | 'exec' | 'fbDown' | 'fbRet'

interface Req {
  lane: number
  x: number
  y: number
  st: State
  age: number
  slot: number
  dur: number
}

const props = defineProps<{ mode: Mode }>()
const { isDark } = useData()

const KEYS = ['sku-1001', 'sku-1002', 'sku-1003', 'sku-1004']
const LANES = KEYS.length
const HOT_COUNT = 6
const HOT_DURATION = 3
const FB_COUNT = 4
const RETURN_LIFE = 0.75

const stageEl = ref<HTMLElement>()
const canvasEl = ref<HTMLCanvasElement>()
const playing = ref(true)

/** 给模板用的状态，每秒刷新几次即可 */
const view = reactive({
  ready: false,
  laneY: [] as number[],
  gx: 0,
  mx: 0,
  railY: 0,
  top: 0,
  burst: new Array(LANES).fill(false) as boolean[],
  hot: new Array(LANES).fill(false) as boolean[],
  slow: false,
  arrive: 0,
  exec: 0,
  saved: 0,
  running: 0,
})

/* ---------- 模拟状态（不需要响应式） ---------- */

let W = 0
let H = 0
let dpr = 1
let speed = 300
let mw = 200
let bottom = 0
let ctx: CanvasRenderingContext2D | null = null

let now = 0
let reqs: Req[] = []
let nextSpawn = new Array(LANES).fill(0) as number[]
let burstUntil = new Array(LANES).fill(0) as number[]
let wins = Array.from({ length: LANES }, () => ({ start: -1e9, count: 0 }))
let nodePulse = new Array(LANES).fill(0) as number[]
let slots = new Array(FB_COUNT).fill(false) as boolean[]
let running = 0
let slowUntil = 0
let methodPulse = 0
let gatePulse = 0
let lastUserAt = -1e9
let nextAutoAt = 0.6
const log = { arrive: [] as number[], exec: [] as number[], saved: [] as number[] }

let raf = 0
let lastFrame = 0
let visible = true
let statTimer = 0
let resizeObserver: ResizeObserver | undefined
let intersectionObserver: IntersectionObserver | undefined

const colors = {
  purple: '#8759f2',
  pink: '#ff3e80',
  yellow: '#ffc300',
  ink: '#1b1338',
  ink3: '#6b6490',
  line: '#e3dcf8',
  lineStrong: '#cfc5f0',
  surface: '#ffffff',
  mono: 'monospace',
  display: 'sans-serif',
  dark: false,
}

function readColors() {
  if (!stageEl.value) return
  const style = getComputedStyle(stageEl.value)
  const get = (name: string) => style.getPropertyValue(name).trim()
  colors.purple = get('--ak-purple')
  colors.pink = get('--ak-pink')
  colors.yellow = get('--ak-yellow')
  colors.ink = get('--ak-ink')
  colors.ink3 = get('--ak-ink-3')
  colors.line = get('--ak-line')
  colors.lineStrong = get('--ak-line-strong')
  colors.surface = get('--ak-surface')
  colors.mono = get('--ak-font-mono')
  colors.display = get('--ak-font-display')
  colors.dark = isDark.value
}

/* ---------- 布局 ---------- */

function layout() {
  const stage = stageEl.value
  const canvas = canvasEl.value
  if (!stage || !canvas) return
  const rect = canvas.getBoundingClientRect()
  W = rect.width
  H = rect.height
  if (!W || !H) return
  dpr = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = Math.round(W * dpr)
  canvas.height = Math.round(H * dpr)
  ctx = canvas.getContext('2d')

  const small = W < 720
  speed = Math.max(210, Math.min(400, W * 0.26))
  view.gx = Math.round(W * (small ? 0.48 : 0.5))
  mw = small ? Math.min(104, W * 0.27) : Math.min(248, W * 0.19)
  // 画布和正文同宽，方法块的右边缘就是正文的右边缘
  view.mx = Math.round(W - mw)
  view.top = small ? 72 : 80
  bottom = H - (small ? 86 : 96)
  view.railY = H - (small ? 34 : 38)
  view.laneY = Array.from({ length: LANES }, (_, i) => view.top + ((bottom - view.top) * i) / (LANES - 1))
  view.ready = true
}

/* ---------- 模拟 ---------- */

function reset() {
  now = 0
  reqs = []
  nextSpawn = Array.from({ length: LANES }, () => Math.random() * 0.8)
  burstUntil = new Array(LANES).fill(0)
  wins = Array.from({ length: LANES }, () => ({ start: -1e9, count: 0 }))
  nodePulse = new Array(LANES).fill(0)
  slots = new Array(FB_COUNT).fill(false)
  running = 0
  slowUntil = 0
  methodPulse = 0
  gatePulse = 0
  lastUserAt = -1e9
  nextAutoAt = 0.6
  log.arrive.length = log.exec.length = log.saved.length = 0
}

function laneRate(lane: number) {
  if (props.mode === 'hot') return now < burstUntil[lane] ? 15 : 0.75
  return (now < slowUntil ? 5.2 : 2) / LANES
}

function scheduleNext(lane: number) {
  nextSpawn[lane] = now + (0.55 + Math.random() * 0.9) / laneRate(lane)
}

function burst(lane: number, byUser: boolean) {
  burstUntil[lane] = now + 5.5
  nextSpawn[lane] = Math.min(nextSpawn[lane], now + 0.05)
  if (byUser) lastUserAt = now
  syncView()
}

function slowDown(byUser: boolean) {
  slowUntil = now + 6.5
  for (let lane = 0; lane < LANES; lane++) nextSpawn[lane] = Math.min(nextSpawn[lane], now + Math.random() * 0.4)
  if (byUser) lastUserAt = now
  syncView()
}

function autoTrigger() {
  if (now < nextAutoAt || now - lastUserAt < 12) return
  if (props.mode === 'hot') {
    const idle = [...Array(LANES).keys()].filter((lane) => now >= burstUntil[lane])
    if (idle.length) burst(idle[Math.floor(Math.random() * idle.length)], false)
    nextAutoAt = now + 7 + Math.random() * 2
  } else {
    slowDown(false)
    nextAutoAt = now + 11.5
  }
}

function arriveAtGate(r: Req) {
  log.arrive.push(now)
  if (props.mode === 'hot') {
    const win = wins[r.lane]
    if (now - win.start >= HOT_DURATION) {
      win.start = now
      win.count = 0
    }
    if (win.count < HOT_COUNT) {
      win.count++
      r.st = 'pass'
    } else {
      // 已经是热点：不再执行业务方法，直接把热点数据返回
      r.st = 'ret'
      r.age = 0
      r.y -= 10
      nodePulse[r.lane] = 1
      log.saved.push(now)
    }
    return
  }

  if (running < FB_COUNT) {
    running++
    r.slot = slots.indexOf(false)
    slots[r.slot] = true
    r.dur = now < slowUntil ? 2.6 + Math.random() * 0.8 : 0.7 + Math.random() * 0.5
    r.st = 'pass'
  } else {
    // 并发数已满：改走降级方法
    r.st = 'fbDown'
    r.x = view.gx - 12
    gatePulse = 1
    log.saved.push(now)
  }
}

function step(dt: number) {
  now += dt
  autoTrigger()

  for (let lane = 0; lane < LANES; lane++) {
    if (now >= nextSpawn[lane]) {
      reqs.push({ lane, x: -24, y: view.laneY[lane], st: 'in', age: 0, slot: lane, dur: 0.45 })
      scheduleNext(lane)
    }
  }

  const slotX = view.mx + 14
  for (let i = reqs.length - 1; i >= 0; i--) {
    const r = reqs[i]
    let done = false
    switch (r.st) {
      case 'in':
        r.y = view.laneY[r.lane]
        r.x += speed * dt
        if (r.x >= view.gx) {
          r.x = view.gx
          arriveAtGate(r)
        }
        break
      case 'pass': {
        const targetY = view.laneY[r.slot]
        r.y += (targetY - r.y) * Math.min(1, dt * 9)
        r.x += speed * dt
        if (r.x >= slotX) {
          r.x = slotX
          r.y = targetY
          r.st = 'exec'
          r.age = 0
        }
        break
      }
      case 'exec':
        r.age += dt
        if (r.age >= r.dur) {
          done = true
          methodPulse = 1
          log.exec.push(now)
          if (props.mode === 'fallback') {
            running--
            slots[r.slot] = false
          }
        }
        break
      case 'ret':
      case 'fbRet':
        r.age += dt
        r.x -= speed * 1.5 * dt
        done = r.age >= RETURN_LIFE
        break
      case 'fbDown':
        r.y += speed * 1.3 * dt
        if (r.y >= view.railY) {
          r.y = view.railY
          r.st = 'fbRet'
          r.age = 0
        }
        break
    }
    if (done) reqs.splice(i, 1)
  }

  methodPulse = Math.max(0, methodPulse - dt * 2.4)
  gatePulse = Math.max(0, gatePulse - dt * 2)
  for (let lane = 0; lane < LANES; lane++) nodePulse[lane] = Math.max(0, nodePulse[lane] - dt * 2.2)
}

function rate(list: number[]) {
  while (list.length && list[0] < now - 2) list.shift()
  return Math.round(list.length / 2)
}

function syncView() {
  view.arrive = rate(log.arrive)
  view.exec = rate(log.exec)
  view.saved = rate(log.saved)
  view.running = running
  view.slow = now < slowUntil
  for (let lane = 0; lane < LANES; lane++) {
    view.burst[lane] = now < burstUntil[lane]
    view.hot[lane] = isHot(lane)
  }
}

function isHot(lane: number) {
  const win = wins[lane]
  return win.count >= HOT_COUNT && now - win.start < HOT_DURATION
}

/* ---------- 绘制 ---------- */

function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2)
  c.beginPath()
  c.moveTo(x + radius, y)
  c.arcTo(x + w, y, x + w, y + h, radius)
  c.arcTo(x + w, y + h, x, y + h, radius)
  c.arcTo(x, y + h, x, y, radius)
  c.arcTo(x, y, x + w, y, radius)
  c.closePath()
}

function drawTrail(c: CanvasRenderingContext2D, x: number, y: number, dx: number, dy: number, color: string, alpha: number) {
  const length = 30
  const gradient = c.createLinearGradient(x - dx * length, y - dy * length, x, y)
  gradient.addColorStop(0, 'rgba(0,0,0,0)')
  gradient.addColorStop(1, color)
  c.globalAlpha = alpha * 0.75
  c.strokeStyle = gradient
  c.lineWidth = 4
  c.lineCap = 'round'
  c.beginPath()
  c.moveTo(x - dx * length, y - dy * length)
  c.lineTo(x, y)
  c.stroke()
}

function drawReq(c: CanvasRenderingContext2D, r: Req) {
  if (r.st === 'exec') return
  let color = colors.ink3
  let alpha = 1
  let dx = 1
  let dy = 0
  if (r.st === 'pass') color = colors.purple
  else if (r.st === 'ret') {
    color = colors.pink
    dx = -1
    alpha = 1 - r.age / RETURN_LIFE
  } else if (r.st === 'fbDown') {
    color = colors.yellow
    dx = 0
    dy = 1
  } else if (r.st === 'fbRet') {
    color = colors.yellow
    dx = -1
    alpha = 1 - r.age / RETURN_LIFE
  } else {
    alpha = 0.8
  }

  drawTrail(c, r.x, r.y, dx, dy, color, alpha)

  c.globalAlpha = alpha
  c.fillStyle = color
  if (colors.dark && r.st !== 'in') {
    c.shadowColor = color
    c.shadowBlur = 14
  }
  if (r.st === 'ret') {
    // 粉色方块：logo 里的那一块，代表热点数据
    roundRect(c, r.x - 5, r.y - 5, 10, 10, 3)
  } else if (r.st === 'fbDown') {
    roundRect(c, r.x - 3.5, r.y - 8, 7, 16, 3.5)
  } else if (r.st === 'fbRet') {
    // 黄色横条：logo 里的那一条，代表降级
    roundRect(c, r.x - 8, r.y - 3.5, 16, 7, 3.5)
  } else {
    roundRect(c, r.x - 6, r.y - 3.5, 12, 7, 3.5)
  }
  c.fill()
  c.shadowBlur = 0
  c.globalAlpha = 1
}

function draw() {
  const c = ctx
  if (!c || !W) return
  c.setTransform(dpr, 0, 0, dpr, 0, 0)
  c.clearRect(0, 0, W, H)

  const { gx, mx, laneY, railY, top } = view
  const hotMode = props.mode === 'hot'

  // 车道
  c.lineWidth = 1.5
  c.strokeStyle = colors.line
  c.setLineDash([2, 8])
  c.lineCap = 'round'
  for (const y of laneY) {
    c.beginPath()
    c.moveTo(0, y)
    c.lineTo(mx, y)
    c.stroke()
  }
  if (!hotMode) {
    c.strokeStyle = colors.yellow
    c.globalAlpha = 0.55
    c.beginPath()
    c.moveTo(gx - 12, railY)
    c.lineTo(Math.max(0, gx - speed * 1.5 * RETURN_LIFE), railY)
    c.stroke()
    c.globalAlpha = 1
  }
  c.setLineDash([])

  // 业务方法
  const blockY = top - 36
  const blockH = bottom - top + 72
  roundRect(c, mx, blockY, mw, blockH, 22)
  c.fillStyle = colors.surface
  c.fill()
  c.lineWidth = 1.5
  c.strokeStyle = colors.lineStrong
  c.stroke()
  if (methodPulse > 0) {
    c.globalAlpha = methodPulse * 0.9
    c.strokeStyle = colors.purple
    c.lineWidth = 2
    c.stroke()
    c.globalAlpha = 1
  }
  const slotW = mw - 28
  for (const y of laneY) {
    roundRect(c, mx + 14, y - 8, slotW, 16, 8)
    c.fillStyle = colors.line
    c.fill()
  }
  for (const r of reqs) {
    if (r.st !== 'exec') continue
    const progress = Math.min(1, r.age / r.dur)
    c.globalAlpha = hotMode ? 0.85 : 1
    roundRect(c, mx + 14, r.y - 8, Math.max(16, slotW * progress), 16, 8)
    c.fillStyle = colors.purple
    c.fill()
    c.globalAlpha = 1
  }

  for (const r of reqs) drawReq(c, r)

  // Akali 这道闸
  const gateTop = top - 30
  const gateH = bottom - top + 60
  if (colors.dark) {
    c.shadowColor = colors.purple
    c.shadowBlur = 26
  }
  roundRect(c, gx - 5, gateTop, 10, gateH, 5)
  c.fillStyle = colors.purple
  c.fill()
  c.shadowBlur = 0

  c.textAlign = 'center'
  c.textBaseline = 'middle'

  if (hotMode) {
    for (let lane = 0; lane < LANES; lane++) {
      const y = laneY[lane]
      const win = wins[lane]
      const active = now - win.start < HOT_DURATION
      const hot = active && win.count >= HOT_COUNT
      const pulse = nodePulse[lane]

      if (hot && pulse > 0) {
        c.globalAlpha = pulse * 0.45
        c.beginPath()
        c.arc(gx, y, 15 + (1 - pulse) * 14, 0, Math.PI * 2)
        c.fillStyle = colors.pink
        c.fill()
        c.globalAlpha = 1
      }

      c.beginPath()
      c.arc(gx, y, 15, 0, Math.PI * 2)
      c.fillStyle = hot ? colors.pink : colors.surface
      if (hot && colors.dark) {
        c.shadowColor = colors.pink
        c.shadowBlur = 22
      }
      c.fill()
      c.shadowBlur = 0
      c.lineWidth = 3
      c.strokeStyle = hot ? colors.pink : colors.lineStrong
      c.stroke()

      if (active && !hot) {
        // 窗口已经过去多少
        c.beginPath()
        c.arc(gx, y, 15, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ((now - win.start) / HOT_DURATION))
        c.strokeStyle = colors.purple
        c.stroke()
      }

      if (hot) {
        c.fillStyle = '#fff'
        c.font = `400 15px ${colors.display}`
        c.fillText('热', gx, y + 0.5)
      } else {
        c.fillStyle = colors.ink
        c.font = `600 12px ${colors.mono}`
        c.fillText(String(active ? win.count : 0), gx, y + 0.5)
      }
    }
  } else {
    const full = running >= FB_COUNT
    const y = (laneY[0] + laneY[LANES - 1]) / 2
    if (gatePulse > 0) {
      c.globalAlpha = gatePulse * 0.4
      roundRect(c, gx - 29 - (1 - gatePulse) * 10, y - 18 - (1 - gatePulse) * 10, 58 + (1 - gatePulse) * 20, 36 + (1 - gatePulse) * 20, 28)
      c.fillStyle = colors.yellow
      c.fill()
      c.globalAlpha = 1
    }
    roundRect(c, gx - 27, y - 16, 54, 32, 16)
    c.fillStyle = full ? colors.yellow : colors.surface
    if (full && colors.dark) {
      c.shadowColor = colors.yellow
      c.shadowBlur = 22
    }
    c.fill()
    c.shadowBlur = 0
    c.lineWidth = 3
    c.strokeStyle = full ? colors.yellow : colors.purple
    c.stroke()
    c.fillStyle = full ? '#1b1338' : colors.ink
    c.font = `600 13px ${colors.mono}`
    c.fillText(`${running}/${FB_COUNT}`, gx, y + 0.5)
  }
}

/* ---------- 驱动 ---------- */

function frame(time: number) {
  raf = requestAnimationFrame(frame)
  if (!visible || !playing.value) {
    lastFrame = time
    return
  }
  const dt = Math.min(0.05, (time - lastFrame) / 1000 || 0)
  lastFrame = time
  step(dt)
  draw()
}

/** 先悄悄跑一段，页面一打开画面里就已经有流量 */
function warmUp(seconds: number) {
  if (!W) return
  if (props.mode === 'hot') burst(1, false)
  for (let i = 0; i < seconds * 60; i++) step(1 / 60)
  syncView()
  draw()
}

function togglePlaying() {
  playing.value = !playing.value
}

watch(
  () => props.mode,
  () => {
    reset()
    warmUp(1.6)
  },
)

watch(isDark, async () => {
  await nextTick()
  readColors()
  draw()
})

onMounted(() => {
  readColors()
  layout()
  reset()

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  warmUp(reduced ? 3.2 : 2.2)
  // 系统要求减少动效时默认停在一帧上，由用户自己决定要不要播放
  playing.value = !reduced

  resizeObserver = new ResizeObserver(() => {
    layout()
    draw()
  })
  resizeObserver.observe(canvasEl.value!)

  intersectionObserver = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting), { rootMargin: '80px' })
  intersectionObserver.observe(stageEl.value!)

  // 字体加载完以后闸上的文字要重画一次
  document.fonts?.ready.then(() => {
    readColors()
    draw()
  })

  statTimer = window.setInterval(() => {
    if (visible && playing.value) syncView()
  }, 250)
  raf = requestAnimationFrame(frame)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  clearInterval(statTimer)
  resizeObserver?.disconnect()
  intersectionObserver?.disconnect()
})
</script>

<template>
  <div ref="stageEl" class="stage" :class="[`mode-${mode}`, { ready: view.ready }]">
    <div class="stage-canvas">
      <canvas ref="canvasEl" aria-hidden="true" />

      <span class="gate-label" :style="{ left: `${view.gx}px` }">Akali</span>

      <span class="method-label" :style="{ left: `${view.mx + 14}px`, top: `${view.top - 31}px` }">
        {{ mode === 'hot' ? 'getSkuInfo()' : 'sayHi()' }}
      </span>

      <template v-if="mode === 'hot'">
        <button
          v-for="(key, lane) in KEYS"
          :key="key"
          type="button"
          class="lane-chip"
          :class="{ burst: view.burst[lane], hot: view.hot[lane] }"
          :style="{ top: `${view.laneY[lane]}px` }"
          :aria-label="`给 ${key} 加流量`"
          @click="burst(lane, true)"
        >
          <span class="lane-key">{{ key }}</span>
        </button>
        <p class="hint hint-hot">
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <path d="M5 1.5v8.3l-1.7-1.5a1 1 0 0 0-1.4 1.4l3.4 4.1c.4.5 1 .7 1.6.7h3.6c1.2 0 2.2-.9 2.4-2l.5-3.5a1.5 1.5 0 0 0-1.3-1.7L8 6.6V1.5a1.5 1.5 0 0 0-3 0Z" fill="currentColor" />
          </svg>
          点一下左边的 sku，给它加流量
        </p>
      </template>

      <template v-else>
        <span class="rail-label" :style="{ top: `${view.railY}px`, left: `${Math.max(12, view.gx - 16)}px` }">
          sayHiFallback()
        </span>
        <button type="button" class="slow-button" :class="{ active: view.slow }" :disabled="view.slow" @click="slowDown(true)">
          <span class="slow-dot" aria-hidden="true" />
          {{ view.slow ? '下游正在变慢…' : '让下游变慢' }}
        </button>
      </template>

      <button type="button" class="play" :aria-label="playing ? '暂停动画' : '播放动画'" @click="togglePlaying">
        <svg v-if="playing" viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
          <rect x="3" y="2.5" width="3.6" height="11" rx="1.2" fill="currentColor" />
          <rect x="9.4" y="2.5" width="3.6" height="11" rx="1.2" fill="currentColor" />
        </svg>
        <svg v-else viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
          <path d="M4.5 2.8v10.4a.8.8 0 0 0 1.2.7l8-5.2a.8.8 0 0 0 0-1.4l-8-5.2a.8.8 0 0 0-1.2.7Z" fill="currentColor" />
        </svg>
        {{ playing ? '暂停' : '播放' }}
      </button>
    </div>

    <dl class="stats" aria-live="off">
      <div class="stat">
        <dt><span class="swatch swatch-in" aria-hidden="true" />到达</dt>
        <dd>
          <b>{{ view.arrive }}</b>
          <span>次/秒</span>
        </dd>
      </div>
      <div class="stat">
        <dt><span class="swatch swatch-pass" aria-hidden="true" />{{ mode === 'hot' ? '执行业务方法' : '正在执行' }}</dt>
        <dd v-if="mode === 'hot'">
          <b>{{ view.exec }}</b>
          <span>次/秒</span>
        </dd>
        <dd v-else>
          <b>{{ view.running }}</b>
          <span>/ {{ FB_COUNT }} 个线程</span>
        </dd>
      </div>
      <div class="stat">
        <dt>
          <span class="swatch" :class="mode === 'hot' ? 'swatch-hot' : 'swatch-fallback'" aria-hidden="true" />
          {{ mode === 'hot' ? '返回热点数据' : '走降级方法' }}
        </dt>
        <dd>
          <b>{{ view.saved }}</b>
          <span>次/秒</span>
        </dd>
      </div>
    </dl>
  </div>
</template>

<style scoped>
.stage {
  position: relative;
  width: 100%;
  /* 和正文同宽：左边的 sku 对齐正文左边缘，方法块和暂停按钮对齐右边缘 */
  max-width: calc(var(--ak-wrap) + var(--ak-gutter) * 2);
  margin: 0 auto;
  padding: 0 var(--ak-gutter);
  opacity: 0;
  transition: opacity 0.6s;
}

.stage.ready {
  opacity: 1;
}

.stage-canvas {
  position: relative;
  height: 356px;
}

canvas {
  display: block;
  width: 100%;
  height: 100%;
  -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 9%);
  mask-image: linear-gradient(90deg, transparent 0, #000 9%);
}

.gate-label,
.method-label,
.rail-label {
  position: absolute;
  font-family: var(--ak-font-mono);
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  pointer-events: none;
}

.gate-label {
  top: 14px;
  transform: translateX(-50%);
  padding: 6px 12px;
  border-radius: 999px;
  background: var(--ak-purple-solid);
  color: #fff;
  font-family: var(--ak-font-text);
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.02em;
}

.method-label {
  color: var(--ak-ink-2);
}

.rail-label {
  transform: translate(-100%, 12px);
  color: var(--ak-yellow-text);
}

.lane-chip {
  position: absolute;
  left: 0;
  transform: translateY(-50%);
  display: inline-flex;
  align-items: center;
  height: 30px;
  padding: 0 12px;
  border-radius: 999px;
  border: 1.5px solid var(--ak-line-strong);
  background: var(--ak-surface);
  color: var(--ak-ink-2);
  font-family: var(--ak-font-mono);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition:
    border-color 0.25s,
    background-color 0.25s,
    color 0.25s,
    transform 0.4s var(--ak-ease-spring);
}

.lane-chip:hover {
  border-color: var(--ak-purple);
  color: var(--ak-ink);
  transform: translateY(-50%) scale(1.06);
}

.lane-chip:active {
  transform: translateY(-50%) scale(0.96);
}

.lane-chip.burst {
  border-color: var(--ak-ink-3);
  color: var(--ak-ink);
}

.lane-chip.hot {
  border-color: var(--ak-pink);
  background: var(--ak-pink);
  color: #1b1338;
}

.hint {
  position: absolute;
  left: 0;
  bottom: 4px;
  margin: 0;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--ak-ink-3);
  font-size: 13px;
  line-height: 1.4;
}

.slow-button {
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 38px;
  padding: 0 16px;
  border-radius: 999px;
  border: 1.5px solid var(--ak-line-strong);
  background: var(--ak-surface);
  color: var(--ak-ink);
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
  transition:
    border-color 0.25s,
    background-color 0.25s,
    transform 0.4s var(--ak-ease-spring);
}

.slow-button:hover:not(:disabled) {
  border-color: var(--ak-yellow);
  transform: translateY(-50%) scale(1.05);
}

.slow-button.active {
  border-color: var(--ak-yellow);
  background: var(--ak-yellow-soft);
  cursor: default;
}

.slow-dot {
  width: 14px;
  height: 7px;
  border-radius: 4px;
  background: var(--ak-yellow);
}

.slow-button.active .slow-dot {
  animation: slow-blink 0.9s ease-in-out infinite;
}

@keyframes slow-blink {
  50% {
    opacity: 0.25;
  }
}

.play {
  position: absolute;
  right: 0;
  bottom: 0;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 28px;
  padding: 0 11px;
  border-radius: 999px;
  border: 1px solid var(--ak-line);
  background: color-mix(in srgb, var(--ak-surface) 70%, transparent);
  color: var(--ak-ink-3);
  font-size: 12px;
  cursor: pointer;
  transition:
    color 0.2s,
    border-color 0.2s;
}

.play:hover {
  color: var(--ak-ink);
  border-color: var(--ak-line-strong);
}

.stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin: 18px 0 0;
}

.stat {
  padding: 16px 20px 14px;
  border-radius: 20px;
  border: 1px solid var(--ak-line);
  background: color-mix(in srgb, var(--ak-surface) 78%, transparent);
}

.stat dt {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--ak-ink-2);
  font-size: 13.5px;
  line-height: 1.4;
}

.stat dd {
  margin: 6px 0 0;
  display: flex;
  align-items: baseline;
  gap: 6px;
  color: var(--ak-ink-3);
  font-size: 13px;
}

.stat dd b {
  min-width: 1.2em;
  color: var(--ak-ink);
  font-family: var(--ak-font-display);
  font-size: 40px;
  font-weight: 400;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

.swatch {
  flex: none;
  width: 12px;
  height: 7px;
  border-radius: 4px;
}

.swatch-in {
  background: var(--ak-ink-3);
}

.swatch-pass {
  background: var(--ak-purple);
}

.swatch-hot {
  width: 9px;
  height: 9px;
  border-radius: 3px;
  background: var(--ak-pink);
}

.swatch-fallback {
  width: 15px;
  background: var(--ak-yellow);
}

@media (max-width: 719px) {
  .stage-canvas {
    height: 304px;
  }

  .lane-chip {
    height: 26px;
    padding: 0 8px;
    font-size: 10.5px;
  }

  .hint {
    font-size: 12px;
  }

  .slow-button {
    height: 34px;
    padding: 0 12px;
    font-size: 12.5px;
  }

  .stats {
    gap: 8px;
  }

  .stat {
    padding: 12px 10px 10px;
    border-radius: 16px;
  }

  .stat dt {
    font-size: 11.5px;
    gap: 5px;
    white-space: nowrap;
  }

  .method-label {
    font-size: 10px;
    margin-left: -6px;
  }

  .stat dd {
    font-size: 11.5px;
    gap: 4px;
  }

  .stat dd b {
    font-size: 30px;
  }
}
</style>
