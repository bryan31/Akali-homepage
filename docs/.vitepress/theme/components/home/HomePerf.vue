<script setup lang="ts">
/**
 * 2.0.0（自研限流器）相对 1.1.5（基于 Sentinel）的吞吐倍数。
 * 数据来自 Akali 仓库的性能对比报告：JMH，JDK 17，Linux，16 线程。
 * 单位：百万次/秒，[1.1.5, 2.0.0, 倍数]。完整的 12 个场景见文档里的“性能”一页。
 */
import { onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { withBase } from 'vitepress'

interface Scenario {
  name: string
  before: number
  after: number
  times: number
}

const SCENARIOS: Scenario[] = [
  { name: '降级未触发，按 QPS', before: 7.95, after: 22.3, times: 2.8 },
  { name: '降级已触发，按 QPS', before: 12.0, after: 142, times: 12 },
  { name: '降级未触发，按线程数', before: 8.72, after: 17.2, times: 2.0 },
  { name: '降级已触发，按线程数', before: 12.1, after: 274, times: 23 },
  { name: '还不是热点，按 QPS', before: 1.25, after: 52.2, times: 42 },
  { name: '命中热点，直接返回', before: 3.95, after: 147, times: 37 },
  { name: '还不是热点，按线程数', before: 1.21, after: 10.5, times: 8.7 },
]

const AXIS_MAX = 45
const TICKS = [10, 20, 30, 40]

const chart = ref<HTMLElement>()
const shown = ref(false)
let observer: IntersectionObserver | undefined
let raf = 0

/* 倍数的数字跟着柱子一起从 0 滚到位 */
const displayed = reactive(SCENARIOS.map(() => 0))

function animateNumbers() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    SCENARIOS.forEach((scenario, index) => (displayed[index] = scenario.times))
    return
  }
  const start = performance.now()
  const duration = 1100
  const tick = (now: number) => {
    const t = Math.min(1, (now - start) / duration)
    const eased = 1 - Math.pow(1 - t, 4)
    SCENARIOS.forEach((scenario, index) => (displayed[index] = scenario.times * eased))
    if (t < 1) raf = requestAnimationFrame(tick)
  }
  raf = requestAnimationFrame(tick)
}

function formatTimes(value: number, target: number) {
  // 和报告保持一致：10 倍以上取整，10 倍以下保留一位小数
  return target >= 10 ? String(Math.round(value)) : value.toFixed(1)
}

/** 百万次/秒 → 中文读法 */
function formatRate(millions: number) {
  if (millions >= 100) return `${trim(millions / 100)} 亿`
  return `${trim(millions * 100).replace(/\B(?=(\d{3})+(?!\d))/g, ',')} 万`
}

function trim(value: number) {
  return String(Number(value.toPrecision(3)))
}

onMounted(() => {
  observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return
      shown.value = true
      animateNumbers()
      observer?.disconnect()
    },
    { threshold: 0.25 },
  )
  observer.observe(chart.value!)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  cancelAnimationFrame(raf)
})
</script>

<template>
  <section class="ak-section perf">
    <div class="ak-wrap">
      <header class="ak-section-head" data-reveal>
        <h2 class="ak-title">换掉 Sentinel 以后快了多少</h2>
        <p class="ak-lede">
          1.1.5 的限流基于 Sentinel，2.0.0 是自研限流器。同一套 JMH 基准，Linux 上 16 个线程同时压测，12 个场景全部更快，最少 2 倍，其中 8 个在 10 倍以上。
        </p>
      </header>

      <div data-reveal>
        <figure ref="chart" class="chart">
          <figcaption class="chart-caption">
            2.0.0 的吞吐是 1.1.5 的多少倍
            <span class="chart-tag">Linux</span>
            <span class="chart-tag">16 线程</span>
            <span class="chart-baseline"><i aria-hidden="true" />虚线是 1.1.5，也就是 1 倍</span>
          </figcaption>

          <div class="plot">
            <!-- 网格线和基准线，画在柱子所在的那一列后面 -->
            <div class="grid-lines" aria-hidden="true">
              <span class="baseline" :style="{ left: `${(1 / AXIS_MAX) * 100}%` }" />
              <span v-for="tick in TICKS" :key="tick" class="tick" :style="{ left: `${(tick / AXIS_MAX) * 100}%` }">
                <em>{{ tick }} 倍</em>
              </span>
            </div>

            <ul class="rows">
              <li v-for="(row, index) in SCENARIOS" :key="row.name" class="row" :style="{ '--i': index }" tabindex="0">
                <div class="row-label">
                  <span class="row-name">{{ row.name }}</span>
                  <span class="row-detail">{{ formatRate(row.before) }} → {{ formatRate(row.after) }} 次/秒</span>
                </div>
                <div class="row-bar">
                  <span class="bar" :style="{ width: shown ? `${(row.times / AXIS_MAX) * 100}%` : '0%' }" />
                  <span class="row-times" :style="{ left: shown ? `${(row.times / AXIS_MAX) * 100}%` : '0%' }">
                    <b>{{ formatTimes(displayed[index], row.times) }}</b> 倍
                  </span>
                </div>
              </li>
            </ul>
          </div>
        </figure>
      </div>

      <p class="note" data-reveal>
        这里是和限流器直接相关的 7 个场景。JDK 17，JMH 1.37，Linux 是 Docker 里的虚拟机（aarch64，15 vCPU）。被测方法体几乎为空，所以比的是框架自身的开销，不是业务吞吐。
        <a :href="withBase('/guide/performance.html')">查看全部 12 个场景和测试方法</a>
      </p>
    </div>
  </section>
</template>

<style scoped>
.perf .ak-section-head {
  margin-bottom: 40px;
}

.chart {
  margin: 0;
  padding: 28px 32px 30px;
  border-radius: 28px;
  border: 1px solid var(--ak-line);
  background: var(--ak-surface);
  box-shadow: var(--ak-shadow);
}

.chart-caption {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 10px;
  margin-bottom: 14px;
  color: var(--ak-ink);
  font-size: 15px;
  font-weight: 700;
  line-height: 1.5;
}

/* 测试条件直接写在图上，不用再去脚注里找 */
.chart-tag {
  padding: 2px 10px;
  border-radius: 999px;
  background: var(--ak-bg-alt);
  color: var(--ak-ink-2);
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.6;
}

.chart-baseline {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-left: 10px;
  color: var(--ak-ink-3);
  font-size: 13px;
  font-weight: 400;
}

.chart-baseline i {
  width: 0;
  height: 16px;
  border-left: 2px dashed var(--ak-ink-3);
}

.plot {
  --label: 270px;
  position: relative;
  padding-top: 26px;
}

.grid-lines {
  position: absolute;
  top: 0;
  bottom: 0;
  left: var(--label);
  right: 76px;
  pointer-events: none;
}

.tick,
.baseline {
  position: absolute;
  top: 22px;
  bottom: 0;
  width: 0;
  border-left: 1px solid var(--ak-line);
}

.baseline {
  border-left: 2px dashed var(--ak-ink-3);
  margin-left: -1px;
  opacity: 0.7;
}

.tick em {
  position: absolute;
  top: -22px;
  left: 0;
  transform: translateX(-50%);
  color: var(--ak-ink-3);
  font-size: 12px;
  font-style: normal;
  line-height: 1;
  white-space: nowrap;
}

.rows {
  position: relative;
  margin: 0;
  padding: 0;
  list-style: none;
}

.row {
  display: grid;
  grid-template-columns: var(--label) minmax(0, 1fr);
  align-items: center;
  min-height: 60px;
  margin: 0 -12px;
  padding: 0 12px;
  border-radius: 14px;
  transition: background-color 0.2s;
}

.row:hover,
.row:focus-visible {
  background: var(--ak-purple-soft);
}

.row-label {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding-right: 16px;
  min-width: 0;
}

.row-name {
  color: var(--ak-ink);
  font-size: 15px;
  font-weight: 600;
  line-height: 1.35;
}

.row-detail {
  color: var(--ak-ink-3);
  font-size: 12.5px;
  line-height: 1.35;
  font-variant-numeric: tabular-nums;
}

.row-bar {
  position: relative;
  height: 20px;
  margin-right: 76px;
}

.bar {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  min-width: 4px;
  border-radius: 0 4px 4px 0;
  background: var(--ak-purple);
  transition: width 1.1s var(--ak-ease-out);
  transition-delay: calc(var(--i) * 60ms);
}

.row-times {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  padding-left: 10px;
  color: var(--ak-ink-2);
  font-size: 13px;
  line-height: 1;
  white-space: nowrap;
  transition: left 1.1s var(--ak-ease-out);
  transition-delay: calc(var(--i) * 60ms);
}

.row-times b {
  color: var(--ak-ink);
  font-family: var(--ak-font-display);
  font-size: 26px;
  font-weight: 400;
  font-variant-numeric: tabular-nums;
}

.note {
  max-width: 62em;
  margin: 22px 0 0;
  color: var(--ak-ink-3);
  font-size: 13.5px;
  line-height: 1.8;
}

.note a {
  color: var(--ak-purple-text) !important;
  font-weight: 600;
  text-decoration: underline !important;
  text-decoration-color: color-mix(in srgb, var(--ak-purple) 45%, transparent) !important;
  text-underline-offset: 5px;
  white-space: nowrap;
}

.note a:hover {
  text-decoration-color: currentColor !important;
}

@media (max-width: 1023px) {
  .plot {
    --label: 210px;
  }
}

@media (max-width: 767px) {
  .chart {
    padding: 22px 18px 20px;
    border-radius: 22px;
  }

  /* 窄屏上名称和柱子上下排，网格线会从文字中间穿过去，只保留柱子和直接标注的数字 */
  .plot {
    --label: 0px;
    padding-top: 0;
  }

  .grid-lines,
  .chart-baseline {
    display: none;
  }

  .row {
    grid-template-columns: minmax(0, 1fr);
    gap: 8px;
    padding-top: 12px;
    padding-bottom: 12px;
  }

  .row-label {
    flex-direction: row;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 2px 10px;
    padding-right: 0;
  }

  .row-bar {
    margin-right: 64px;
  }

  .row-times b {
    font-size: 22px;
  }
}
</style>
