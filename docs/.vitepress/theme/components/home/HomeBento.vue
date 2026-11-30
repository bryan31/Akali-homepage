<script setup lang="ts">
import { onBeforeUnmount, onMounted, reactive, ref } from 'vue'

const grid = ref<HTMLElement>()
let active = false
let observer: IntersectionObserver | undefined
let timers: number[] = []

/* ---------- SpEL：把几种 key 的写法轮流打出来 ---------- */

const KEY_EXAMPLES = ['#skuCode', '#p0', '#query.id', '{#shopId, #skuCode}', '@skuKeys.of(#query)']
const typed = ref(KEY_EXAMPLES[0])
let exampleIndex = 0
let typeTimer = 0

function typeLoop(deleting: boolean) {
  const target = KEY_EXAMPLES[exampleIndex]
  let delay = 60
  if (!active) {
    delay = 600
  } else if (deleting) {
    typed.value = typed.value.slice(0, -1)
    delay = 26
    if (!typed.value) {
      exampleIndex = (exampleIndex + 1) % KEY_EXAMPLES.length
      deleting = false
      delay = 260
    }
  } else if (typed.value.length < target.length) {
    typed.value = target.slice(0, typed.value.length + 1)
  } else {
    deleting = true
    delay = 1700
  }
  typeTimer = window.setTimeout(() => typeLoop(deleting), delay)
}

/* ---------- 热点数据被放行的请求刷新 ---------- */

const PRICES = ['¥199.00', '¥189.00', '¥179.00', '¥185.00']
const priceIndex = ref(0)

function refreshPrice() {
  priceIndex.value = (priceIndex.value + 1) % PRICES.length
}

/* ---------- 指标计数器 ---------- */

const metrics = reactive([
  { result: 'pass', kind: 'pass', value: 1284, step: 7 },
  { result: 'hot_hit', kind: 'hot', value: 9731, step: 46 },
  { result: 'hot_load', kind: 'hot', value: 12, step: 0.12 },
  { result: 'fallback', kind: 'fallback', value: 308, step: 5 },
  { result: 'hot_skip', kind: 'skip', value: 0, step: 0 },
])

function tickMetrics() {
  if (!active) return
  for (const metric of metrics) {
    if (!metric.step) continue
    metric.value += metric.step < 1 ? (Math.random() < metric.step ? 1 : 0) : Math.round(metric.step * (0.4 + Math.random() * 1.2))
  }
}

const format = (value: number) => value.toLocaleString('en-US')

/* ---------- 鼠标经过时卡片上的一团光 ---------- */

function onPointerMove(event: PointerEvent) {
  const el = grid.value
  if (!el || event.pointerType === 'touch') return
  for (const tile of el.querySelectorAll<HTMLElement>('.tile')) {
    const rect = tile.getBoundingClientRect()
    tile.style.setProperty('--mx', `${event.clientX - rect.left}px`)
    tile.style.setProperty('--my', `${event.clientY - rect.top}px`)
  }
}

onMounted(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  observer = new IntersectionObserver(([entry]) => (active = entry.isIntersecting), { threshold: 0.05 })
  observer.observe(grid.value!)
  typeTimer = window.setTimeout(() => typeLoop(true), 1700)
  timers.push(window.setInterval(tickMetrics, 420))
})

onBeforeUnmount(() => {
  observer?.disconnect()
  clearTimeout(typeTimer)
  timers.forEach(clearInterval)
})
</script>

<template>
  <section class="ak-section bento">
    <div class="ak-wrap">
      <header class="ak-section-head" data-reveal>
        <h2 class="ak-title">2.0.0 换上了自研的内核</h2>
        <p class="ak-lede">限流计数不再依赖 Sentinel，代理层和热点缓存也一起重写了。用法没变，还是那两个注解。</p>
      </header>

      <div ref="grid" class="grid" @pointermove="onPointerMove">
        <!-- 自研限流器：这一版最重要的变化，单独占一整行 -->
        <article class="tile tile-limiter" data-reveal data-loop>
          <div class="tile-copy">
            <h3>内核不再依赖 Sentinel</h3>
            <p>
              1.1.5 把限流计数交给 Sentinel。2.0.0 换成了自研限流器，只为降级和热点这两件事而写：放行是一次 CAS，被限流时只读不写，没有规则要加载，也不往磁盘写日志。
            </p>
            <p class="limiter-fast">性能比基于 Sentinel 的 1.1.5 高出一截：命中热点快 37 倍，降级已触发快 12 ~ 23 倍。</p>
            <ul class="limiter-kinds" aria-label="四个专用的限流器">
              <li>按 QPS</li>
              <li>按并发数</li>
              <li>按 key 的窗口</li>
              <li>按 key 的并发数</li>
            </ul>
          </div>

          <!-- 两条跑道上小药丸的密度，就是两个版本吞吐的比例 -->
          <div class="race" aria-hidden="true">
            <div class="race-lane race-old">
              <div class="race-head">
                <span class="race-name">1.1.5<em>基于 Sentinel</em></span>
                <span class="race-value">395 万次/秒</span>
              </div>
              <div class="race-track"><span class="race-dot" /></div>
            </div>
            <div class="race-lane race-new">
              <div class="race-head">
                <span class="race-name">2.0.0<em>自研限流器</em></span>
                <span class="race-value">1.47 亿次/秒</span>
              </div>
              <div class="race-track">
                <span v-for="n in 6" :key="n" class="race-dot" :style="{ '--n': n - 1 }" />
              </div>
            </div>
            <p class="race-note">命中热点时的吞吐，Linux，16 线程</p>
          </div>
        </article>

        <!-- 零依赖 -->
        <article class="tile tile-deps" data-reveal data-loop>
          <div class="deps" aria-hidden="true">
            <div class="deps-count">
              <span class="odometer"><span class="odometer-roll"><i>4</i><i>3</i><i>2</i><i>1</i><i>0</i></span></span>
              <span class="deps-unit">个第三方依赖</span>
            </div>
            <div class="deps-chips">
              <span class="dep" style="--d: 0s">sentinel</span>
              <span class="dep" style="--d: 0.8s">hutool</span>
              <span class="dep" style="--d: 1.6s">fastjson</span>
              <span class="dep" style="--d: 2.4s">byte-buddy</span>
              <span class="dep dep-keep">spring <em>应用里已有</em></span>
            </div>
          </div>
          <div class="tile-copy">
            <h3>不带任何第三方依赖</h3>
            <p>1.1.5 依赖 Sentinel、Hutool、fastjson 和 ByteBuddy。2.0.0 一个都不带，只需要应用里已有的 Spring。</p>
          </div>
        </article>

        <!-- 原子计数 -->
        <article class="tile tile-atomic" data-reveal data-loop style="--i: 1">
          <div class="atomic" aria-hidden="true">
            <div class="atomic-cells">
              <span v-for="n in 10" :key="n" class="cell" :style="{ '--n': n - 1 }" />
            </div>
            <div class="atomic-meta">
              <span>count = 50</span>
              <span class="atomic-full">已放行 50，后面的不再放行</span>
            </div>
            <span v-for="n in 3" :key="n" class="bounce" :style="{ '--n': n - 1 }" />
          </div>
          <div class="tile-copy">
            <h3>计数不会超放</h3>
            <p>自研限流器的判断和计数是一步完成的。并发再高也不会超出 count，应用启动后的第一波请求同样受保护。</p>
          </div>
        </article>

        <!-- 防击穿 -->
        <article class="tile tile-flight" data-reveal data-loop style="--i: 2">
          <div class="flight" aria-hidden="true">
            <span class="flight-gate" />
            <span class="flight-method" />
            <span v-for="n in 5" :key="n" class="flight-dot" :class="{ lead: n === 3 }" :style="{ '--row': n - 1 }" />
          </div>
          <div class="tile-copy">
            <h3>防击穿</h3>
            <p>key 刚成为热点、还没有热点数据的那一瞬间，只放一个请求去执行，其余的等它的结果。</p>
          </div>
        </article>

        <!-- SpEL -->
        <article class="tile tile-spel" data-reveal>
          <div class="spel" aria-hidden="true">
            <span class="spel-anno">@AkaliHot</span>(…, key = "<span class="spel-key">{{ typed }}</span><span class="caret" />")
          </div>
          <div class="tile-copy">
            <h3>用 SpEL 指定热点 key</h3>
            <p>参数里有 traceId 这种每次都变的内容？指定只按哪些参数识别。表达式写错了，启动时就报错。</p>
          </div>
        </article>

        <!-- 最新结果 -->
        <article class="tile tile-fresh" data-reveal data-loop style="--i: 1">
          <div class="fresh" aria-hidden="true">
            <span class="fresh-track" />
            <span class="fresh-pill" @animationiteration="refreshPrice" />
            <span class="fresh-cache">
              <small>热点数据</small>
              <Transition name="flip" mode="out-in">
                <b :key="priceIndex">{{ PRICES[priceIndex] }}</b>
              </Transition>
            </span>
          </div>
          <div class="tile-copy">
            <h3>热点期间拿到的也是新数据</h3>
            <p>每个窗口仍有 count 次请求照常执行，返回值会刷新热点数据。被拦下的请求拿到的是最近一次真实结果。</p>
          </div>
        </article>

        <!-- 指标 -->
        <article class="tile tile-metrics" data-reveal>
          <div class="tile-copy">
            <h3>指标和监听，开箱就有</h3>
            <p>应用里有 Micrometer 就自动输出计数器 akali.calls。想在触发降级时告警，实现 AkaliListener 就行。</p>
          </div>
          <div class="metrics" aria-hidden="true">
            <div v-for="metric in metrics" :key="metric.result" class="metric" :class="metric.kind">
              <span class="metric-mark" />
              <span class="metric-name">akali.calls{result="<b>{{ metric.result }}</b>"}</span>
              <span class="metric-value">{{ format(metric.value) }}</span>
            </div>
          </div>
        </article>

        <!-- 兼容 -->
        <article class="tile tile-compat" data-reveal data-loop style="--i: 1">
          <div class="tile-copy">
            <h3>JDK 8 到 25，Spring Boot 2 到 4</h3>
            <p>同一个 jar，不用区分版本。</p>
          </div>
          <div class="compat" aria-hidden="true">
            <div class="compat-rows">
              <div class="compat-row">
                <span class="compat-label">JDK</span>
                <span v-for="(v, n) in ['8', '11', '17', '21', '25']" :key="v" class="ver" :style="{ '--n': n }">{{ v }}</span>
              </div>
              <div class="compat-row">
                <span class="compat-label">Spring Boot</span>
                <span v-for="(v, n) in ['2.x', '3.x', '4.x']" :key="v" class="ver" :style="{ '--n': n + 5 }">{{ v }}</span>
              </div>
            </div>
            <div class="compat-jar">
              <span>都用这一个</span>
              <span class="jar">akali-2.0.0.jar</span>
            </div>
          </div>
        </article>
      </div>
    </div>
  </section>
</template>

<style scoped>
.bento {
  background: var(--ak-bg-alt);
}

.grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 20px;
}

.tile {
  --mx: 50%;
  --my: 50%;
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 28px;
  min-width: 0;
  padding: 30px;
  border-radius: 28px;
  border: 1px solid var(--ak-line);
  background: var(--ak-surface);
  overflow: hidden;
  isolation: isolate;
}

/* 跟着鼠标走的一团光 */
.tile::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  background: radial-gradient(360px circle at var(--mx) var(--my), var(--ak-purple-soft), transparent 70%);
  opacity: 0;
  transition: opacity 0.4s;
}

.grid:hover .tile::before {
  opacity: 1;
}

.tile-limiter {
  grid-column: span 6;
  flex-direction: row;
  align-items: center;
  gap: 48px;
  padding: 40px;
  border: 2px solid var(--ak-purple);
}

.tile-deps,
.tile-atomic,
.tile-flight {
  grid-column: span 2;
}

.tile-spel,
.tile-fresh,
.tile-metrics,
.tile-compat {
  grid-column: span 3;
}

.tile-copy {
  min-width: 0;
}

.tile-limiter .tile-copy {
  flex: 1 1 52%;
}

.tile-deps .tile-copy,
.tile-flight .tile-copy,
.tile-spel .tile-copy,
.tile-fresh .tile-copy,
.tile-atomic .tile-copy {
  margin-top: auto;
}

.tile h3 {
  margin: 0;
  font-family: var(--ak-font-display);
  font-size: 27px;
  font-weight: 400;
  line-height: 1.25;
  color: var(--ak-ink);
}

.tile p {
  margin: 10px 0 0;
  color: var(--ak-ink-2);
  font-size: 15px;
  line-height: 1.75;
}

/* ---------- 自研限流器 ---------- */

.tile-limiter h3 {
  font-size: 38px;
  line-height: 1.15;
}

.tile-limiter p {
  font-size: 16px;
}

.tile-limiter .limiter-fast {
  margin-top: 14px;
  color: var(--ak-ink);
  font-weight: 600;
}

.limiter-kinds {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 20px 0 0;
  padding: 0;
  list-style: none;
}

.limiter-kinds li {
  padding: 6px 14px;
  border-radius: 999px;
  background: var(--ak-purple-soft);
  color: var(--ak-purple-text);
  font-size: 13px;
  font-weight: 600;
  line-height: 1.4;
}

.race {
  flex: 1 1 48%;
  min-width: 0;
  padding: 24px 26px 20px;
  border-radius: 20px;
  background: var(--ak-bg);
}

.race-lane + .race-lane {
  margin-top: 22px;
}

.race-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}

.race-name {
  color: var(--ak-ink);
  font-family: var(--ak-font-mono);
  font-size: 14px;
  font-weight: 700;
  line-height: 1.4;
}

.race-name em {
  margin-left: 8px;
  color: var(--ak-ink-3);
  font-family: var(--ak-font-text);
  font-size: 13px;
  font-style: normal;
  font-weight: 400;
}

.race-value {
  color: var(--ak-ink-2);
  font-family: var(--ak-font-display);
  font-size: 24px;
  line-height: 1.1;
  white-space: nowrap;
}

.race-new .race-value {
  color: var(--ak-ink);
  font-size: 32px;
}

.race-track {
  position: relative;
  height: 18px;
  margin-top: 8px;
  border-radius: 9px;
  background: var(--ak-line);
  overflow: hidden;
}

.race-dot {
  position: absolute;
  top: 5px;
  left: -16px;
  width: 16px;
  height: 8px;
  border-radius: 4px;
  background: var(--ak-ink-3);
  animation: race-run 7.4s linear infinite;
}

/* 6 颗、每颗 1.2 秒跑完：每秒 5 颗。上面那条 7.4 秒才 1 颗，正好差 37 倍 */
.race-new .race-dot {
  background: var(--ak-purple);
  animation-duration: 1.2s;
  animation-delay: calc(var(--n) * -0.2s);
}

@keyframes race-run {
  to {
    left: 100%;
  }
}

.race-note {
  margin: 16px 0 0 !important;
  color: var(--ak-ink-3) !important;
  font-size: 12.5px !important;
  line-height: 1.5 !important;
}

/* ---------- 零依赖 ---------- */

.deps {
  min-width: 0;
}

.deps-count {
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.odometer {
  display: inline-block;
  height: 84px;
  overflow: hidden;
  font-family: var(--ak-font-display);
  font-size: 84px;
  line-height: 84px;
  color: var(--ak-purple-text);
}

.odometer-roll {
  display: flex;
  flex-direction: column;
  animation: odometer 7s var(--ak-ease-out) infinite;
}

.odometer-roll i {
  display: block;
  height: 84px;
  font-style: normal;
}

.deps-unit {
  color: var(--ak-ink-2);
  font-size: 16px;
}

.deps-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 18px;
}

.dep {
  position: relative;
  padding: 7px 14px;
  border-radius: 999px;
  background: var(--ak-bg-alt);
  color: var(--ak-ink-2);
  font-family: var(--ak-font-mono);
  font-size: 13px;
  line-height: 1.3;
  white-space: nowrap;
  animation: dep-drop 7s ease-in-out infinite;
  animation-delay: var(--d);
}

/* 划掉的那一道 */
.dep::after {
  content: '';
  position: absolute;
  left: 8px;
  right: 8px;
  top: 50%;
  height: 2px;
  border-radius: 2px;
  background: var(--ak-pink);
  transform: scaleX(0);
  transform-origin: left;
  animation: dep-strike 7s ease-in-out infinite;
  animation-delay: var(--d);
}

.dep-keep {
  background: var(--ak-purple-solid);
  color: #fff;
  animation: none;
}

.dep-keep::after {
  display: none;
}

.dep-keep em {
  margin-left: 6px;
  font-family: var(--ak-font-text);
  font-size: 12px;
  font-style: normal;
  opacity: 0.8;
}

@keyframes dep-strike {
  0%,
  5% {
    transform: scaleX(0);
  }
  10%,
  60% {
    transform: scaleX(1);
  }
  62%,
  100% {
    transform: scaleX(0);
  }
}

@keyframes dep-drop {
  0%,
  11% {
    opacity: 1;
    transform: none;
  }
  17%,
  60% {
    opacity: 0;
    transform: translateY(26px) rotate(7deg);
  }
  61% {
    opacity: 0;
    transform: translateY(-14px);
  }
  67%,
  100% {
    opacity: 1;
    transform: none;
  }
}

/* 数字和上面的药丸同步：每掉一个减一，回来一个加一 */
@keyframes odometer {
  0%,
  14% {
    transform: translateY(0);
  }
  17%,
  25.5% {
    transform: translateY(-84px);
  }
  28.5%,
  37% {
    transform: translateY(-168px);
  }
  40%,
  48.5% {
    transform: translateY(-252px);
  }
  51.5%,
  63% {
    transform: translateY(-336px);
  }
  66%,
  74.5% {
    transform: translateY(-252px);
  }
  77.5%,
  86% {
    transform: translateY(-168px);
  }
  89%,
  97% {
    transform: translateY(-84px);
  }
  100% {
    transform: translateY(0);
  }
}

/* ---------- 防击穿 ---------- */

.flight {
  position: relative;
  height: 112px;
}

.flight-gate {
  position: absolute;
  left: 50%;
  top: 0;
  bottom: 0;
  width: 6px;
  margin-left: -3px;
  border-radius: 3px;
  background: var(--ak-purple);
}

.flight-method {
  position: absolute;
  right: 0;
  top: 22px;
  bottom: 22px;
  width: 22%;
  border-radius: 14px;
  border: 1.5px solid var(--ak-line-strong);
  background: var(--ak-bg);
  animation: flight-method 4.4s ease-in-out infinite;
}

.flight-dot {
  position: absolute;
  left: 0;
  top: calc(8px + var(--row) * 22px);
  width: 12px;
  height: 8px;
  border-radius: 4px;
  background: var(--ak-ink-3);
  animation: flight-wait 4.4s var(--ak-ease-out) infinite;
}

.flight-dot.lead {
  animation-name: flight-lead;
}

@keyframes flight-wait {
  0% {
    left: 0;
    opacity: 0;
    background: var(--ak-ink-3);
  }
  6% {
    opacity: 1;
  }
  22%,
  62% {
    left: calc(50% - 26px);
    background: var(--ak-ink-3);
    border-radius: 4px;
    width: 12px;
  }
  68% {
    left: calc(50% - 26px);
    background: var(--ak-pink);
    border-radius: 3px;
    width: 9px;
    opacity: 1;
  }
  90%,
  100% {
    left: 0;
    background: var(--ak-pink);
    border-radius: 3px;
    width: 9px;
    opacity: 0;
  }
}

@keyframes flight-lead {
  0% {
    left: 0;
    opacity: 0;
    background: var(--ak-ink-3);
  }
  6% {
    opacity: 1;
  }
  22% {
    left: calc(50% - 26px);
    background: var(--ak-purple);
  }
  38%,
  50% {
    left: calc(100% - 22% + 10px);
    background: var(--ak-purple);
    border-radius: 4px;
    width: 12px;
  }
  62%,
  68% {
    left: calc(50% - 26px);
    background: var(--ak-pink);
    border-radius: 3px;
    width: 9px;
    opacity: 1;
  }
  90%,
  100% {
    left: 0;
    background: var(--ak-pink);
    border-radius: 3px;
    width: 9px;
    opacity: 0;
  }
}

@keyframes flight-method {
  0%,
  36%,
  54%,
  100% {
    border-color: var(--ak-line-strong);
  }
  40%,
  50% {
    border-color: var(--ak-purple);
  }
}

/* ---------- SpEL ---------- */

.spel {
  min-height: 112px;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  padding: 0 18px;
  border-radius: 18px;
  background: var(--ak-bg);
  color: var(--ak-ink-2);
  font-family: var(--ak-font-mono);
  font-size: 13.5px;
  line-height: 1.9;
  white-space: pre-wrap;
  word-break: break-all;
}

.spel-anno {
  color: var(--ak-purple-text);
  font-weight: 700;
}

.spel-key {
  color: var(--ak-pink-text);
  font-weight: 700;
}

.caret {
  display: inline-block;
  width: 2px;
  height: 1.15em;
  margin: 0 1px;
  background: var(--ak-ink);
  vertical-align: -0.2em;
  animation: caret 1s steps(1) infinite;
}

@keyframes caret {
  50% {
    opacity: 0;
  }
}

/* ---------- 最新结果 ---------- */

.fresh {
  position: relative;
  height: 112px;
}

.fresh-track {
  position: absolute;
  left: 0;
  right: 46%;
  top: 50%;
  border-top: 2px dashed var(--ak-line-strong);
}

.fresh-pill {
  position: absolute;
  left: 0;
  top: 50%;
  width: 16px;
  height: 9px;
  margin-top: -4px;
  border-radius: 5px;
  background: var(--ak-purple);
  animation: fresh-move 2.4s cubic-bezier(0.5, 0, 0.6, 1) infinite;
}

@keyframes fresh-move {
  0% {
    left: 0;
    opacity: 0;
  }
  10% {
    opacity: 1;
  }
  88% {
    opacity: 1;
  }
  100% {
    left: calc(54% - 16px);
    opacity: 0;
  }
}

.fresh-cache {
  position: absolute;
  right: 0;
  top: 50%;
  width: 46%;
  transform: translateY(-50%);
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 14px 16px;
  border-radius: 16px;
  background: var(--ak-pink);
  color: #1b1338;
}

.fresh-cache small {
  font-size: 12px;
  line-height: 1.2;
  opacity: 0.85;
}

.fresh-cache b {
  display: block;
  font-family: var(--ak-font-mono);
  font-size: 19px;
  font-weight: 700;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
}

.flip-enter-active {
  transition:
    opacity 0.25s,
    transform 0.45s var(--ak-ease-spring);
}

.flip-leave-active {
  transition:
    opacity 0.12s,
    transform 0.12s;
}

.flip-enter-from {
  opacity: 0;
  transform: translateY(10px) scale(0.9);
}

.flip-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

/* ---------- 原子计数 ---------- */

.atomic {
  position: relative;
  height: 112px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 12px;
}

.atomic-cells {
  display: grid;
  grid-template-columns: repeat(10, 1fr);
  gap: 4px;
  width: 78%;
}

.cell {
  height: 26px;
  border-radius: 6px;
  background: var(--ak-line);
  animation: cell-fill 4.6s ease-out infinite;
  animation-delay: calc(var(--n) * 90ms);
}

@keyframes cell-fill {
  0%,
  6% {
    background: var(--ak-line);
    transform: none;
  }
  9% {
    background: var(--ak-purple);
    transform: scaleY(1.25);
  }
  12%,
  80% {
    background: var(--ak-purple);
    transform: none;
  }
  88%,
  100% {
    background: var(--ak-line);
  }
}

.atomic-meta {
  display: flex;
  gap: 14px;
  color: var(--ak-ink-3);
  font-family: var(--ak-font-mono);
  font-size: 12.5px;
  line-height: 1.4;
}

.atomic-full {
  font-family: var(--ak-font-text);
  color: var(--ak-ink-2);
  animation: atomic-full 4.6s ease-out infinite;
}

@keyframes atomic-full {
  0%,
  28% {
    opacity: 0;
    transform: translateX(-6px);
  }
  34%,
  80% {
    opacity: 1;
    transform: none;
  }
  88%,
  100% {
    opacity: 0;
  }
}

/* 满了以后再来的请求被弹回去 */
.bounce {
  position: absolute;
  right: 0;
  top: calc(31px + var(--n) * 9px);
  width: 12px;
  height: 7px;
  border-radius: 4px;
  background: var(--ak-ink-3);
  opacity: 0;
  animation: bounce-back 4.6s ease-in-out infinite;
  animation-delay: calc(var(--n) * 380ms);
}

@keyframes bounce-back {
  0%,
  34% {
    right: 0;
    opacity: 0;
  }
  38% {
    opacity: 1;
  }
  46% {
    right: calc(22% - 16px);
    opacity: 1;
    background: var(--ak-ink-3);
  }
  47% {
    background: var(--ak-yellow);
  }
  58%,
  100% {
    right: 0;
    opacity: 0;
    background: var(--ak-yellow);
  }
}

/* ---------- 指标 ---------- */

.metrics {
  display: grid;
  gap: 2px;
  padding: 10px;
  border-radius: 18px;
  background: var(--ak-bg);
}

.metric {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 10px;
  border-radius: 10px;
  font-family: var(--ak-font-mono);
  font-size: 13px;
  line-height: 1.5;
}

.metric-mark {
  flex: none;
  width: 12px;
  height: 7px;
  border-radius: 4px;
  background: var(--ak-ink-3);
}

.metric.pass .metric-mark {
  background: var(--ak-purple);
}

.metric.hot .metric-mark {
  width: 9px;
  height: 9px;
  margin: 0 1.5px;
  border-radius: 3px;
  background: var(--ak-pink);
}

.metric.fallback .metric-mark {
  background: var(--ak-yellow);
}

.metric-name {
  flex: 1;
  min-width: 0;
  color: var(--ak-ink-3);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.metric-name b {
  color: var(--ak-ink);
  font-weight: 600;
}

.metric-value {
  color: var(--ak-ink);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

/* ---------- 兼容 ---------- */

.compat {
  margin-top: auto;
  padding: 18px;
  border-radius: 18px;
  background: var(--ak-bg);
}

.compat-rows {
  display: grid;
  gap: 12px;
  min-width: 0;
}

.compat-jar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1.5px dashed var(--ak-line-strong);
  color: var(--ak-ink-3);
  font-size: 13px;
  line-height: 1.3;
}

.compat-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.compat-label {
  width: 88px;
  color: var(--ak-ink-3);
  font-size: 13px;
  line-height: 1.3;
}

.ver {
  min-width: 42px;
  padding: 6px 10px;
  border-radius: 10px;
  border: 1.5px solid var(--ak-line-strong);
  color: var(--ak-ink);
  font-family: var(--ak-font-mono);
  font-size: 13px;
  font-weight: 600;
  line-height: 1.3;
  text-align: center;
  animation: ver-on 5.6s ease-in-out infinite;
  animation-delay: calc(var(--n) * 0.32s);
}

@keyframes ver-on {
  0%,
  100% {
    background: transparent;
    border-color: var(--ak-line-strong);
    color: var(--ak-ink);
    transform: none;
  }
  5% {
    transform: translateY(-4px);
  }
  8%,
  44% {
    background: var(--ak-purple-solid);
    border-color: var(--ak-purple-solid);
    color: #fff;
    transform: none;
  }
  52% {
    background: transparent;
    border-color: var(--ak-line-strong);
    color: var(--ak-ink);
  }
}

.jar {
  flex: none;
  padding: 12px 16px;
  border-radius: 14px;
  background: var(--ak-yellow);
  color: #1b1338;
  font-family: var(--ak-font-mono);
  font-size: 13px;
  font-weight: 700;
  line-height: 1.3;
  white-space: nowrap;
}

/* ---------- 响应式 ---------- */

@media (max-width: 1023px) {
  .tile-limiter {
    flex-direction: column;
    align-items: stretch;
    gap: 28px;
    padding: 32px;
  }

  .tile-deps {
    grid-column: span 6;
  }

  .tile-flight,
  .tile-spel,
  .tile-fresh,
  .tile-atomic,
  .tile-metrics,
  .tile-compat {
    grid-column: span 3;
  }
}

@media (max-width: 767px) {
  .grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
  }

  .tile,
  .tile-limiter,
  .tile-deps,
  .tile-flight,
  .tile-spel,
  .tile-fresh,
  .tile-atomic,
  .tile-metrics,
  .tile-compat {
    grid-column: auto;
  }

  .tile {
    padding: 24px;
    border-radius: 22px;
  }

  .tile-limiter {
    padding: 24px;
  }

  .tile h3 {
    font-size: 24px;
  }

  .tile-limiter h3 {
    font-size: 28px;
  }

  .race {
    padding: 18px 16px 16px;
  }

  .race-name em {
    display: block;
    margin-left: 0;
  }

  .race-value {
    font-size: 20px;
  }

  .race-new .race-value {
    font-size: 25px;
  }

  .compat-label {
    width: 100%;
  }

  .metric {
    font-size: 11.5px;
    gap: 8px;
    padding: 6px 6px;
  }
}
</style>
