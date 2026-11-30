<script setup lang="ts">
import { ref } from 'vue'
import { withBase } from 'vitepress'
import FlowStage from './FlowStage.vue'

type Mode = 'hot' | 'fallback'

/* 说明里的数字就是下方模拟用的参数，和 FlowStage 里的常量保持一致 */
const MODES: Record<Mode, { name: string; note: string }> = {
  hot: {
    name: '@AkaliHot',
    note: '同一个 skuCode 在 3 秒内被调用超过 6 次，就成了热点：之后直接返回最近一次的结果，不再执行方法。流量回落后自动恢复。',
  },
  fallback: {
    name: '@AkaliFallback',
    note: '同时执行 sayHi() 的线程达到 4 个，新来的调用改走 sayHiFallback()，不再压向下游。线程数降下来后自动恢复。',
  },
}

const mode = ref<Mode>('hot')
</script>

<template>
  <section class="hero">
    <div class="hero-dots" aria-hidden="true" />

    <div class="ak-wrap hero-top">
      <h1 class="headline">
        <span class="row">
          <span class="row-inner">热点自动缓存<span class="stop stop-hot" aria-hidden="true" /></span>
        </span>
        <span class="row">
          <span class="row-inner">过载自动降级<span class="stop stop-fallback" aria-hidden="true" /></span>
        </span>
      </h1>

      <div class="intro">
        <p class="lede">
          给 Java 方法加一个注解就能用。Akali 在应用进程内按参数统计调用量，不用部署任何服务，流量回落后自动恢复原样。
        </p>

        <div class="actions">
          <a class="ak-btn ak-btn-primary" :href="withBase('/guide/quick-start.html')">快速开始</a>
          <a class="ak-btn ak-btn-ghost" href="https://github.com/bryan31/Akali" target="_blank" rel="noopener">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path fill="currentColor" d="M12 .5a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2.1c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.9 1.3 1.9 1.3 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.7 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .5Z" />
            </svg>
            GitHub
          </a>
        </div>

        <p class="facts">
          2.0.0 起零第三方依赖，支持 <span class="nowrap">JDK 8 ~ 25</span> 和 <span class="nowrap">Spring Boot 2 ~ 4</span>。
        </p>
      </div>
    </div>

    <div class="ak-wrap demo-bar">
      <div class="modes" role="group" aria-label="切换下方演示的注解">
        <button
          v-for="(item, key) in MODES"
          :key="key"
          type="button"
          class="mode"
          :class="[key, { active: mode === key }]"
          :aria-pressed="mode === key"
          @click="mode = key"
        >
          <span class="mode-mark" aria-hidden="true" />
          {{ item.name }}
        </button>
      </div>

      <Transition name="swap" mode="out-in">
        <p :key="mode" class="demo-note" aria-live="polite">{{ MODES[mode].note }}</p>
      </Transition>
    </div>

    <FlowStage :mode="mode" />
  </section>
</template>

<style scoped>
.hero {
  position: relative;
  margin-top: calc(var(--vp-nav-height) * -1);
  padding: calc(var(--vp-nav-height) + 72px) 0 72px;
  overflow: hidden;
}

/* 很淡的点阵，往下逐渐消失 */
.hero-dots {
  position: absolute;
  inset: 0;
  background-image: radial-gradient(var(--ak-line-strong) 1.2px, transparent 1.2px);
  background-size: 26px 26px;
  -webkit-mask-image: radial-gradient(120% 60% at 20% 0%, #000 0%, transparent 70%);
  mask-image: radial-gradient(120% 60% at 20% 0%, #000 0%, transparent 70%);
  opacity: 0.55;
  pointer-events: none;
}

/* 标题在左，说明和按钮在右并与标题底部对齐 */
.hero-top {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  align-items: end;
  gap: 56px;
}

/* ---------- 标题 ----------
 * 按自身宽度定字号，每行 6 个字加一个句点形状，永远不折行。
 * 句点换成 logo 里的两个形状：粉色方块是热点，黄色横条是降级，和下方演示里的颜色一致。 */

.headline {
  container-type: inline-size;
  min-width: 0;
  margin: 0;
  font-family: var(--ak-font-display);
  font-weight: 400;
  color: var(--ak-ink);
}

.row {
  display: block;
  /* 斜体字右上角会探出去一点，留出余量再裁切 */
  padding: 0.04em 0.12em 0.06em 0;
  margin: -0.04em 0 -0.06em;
  overflow: hidden;
  font-size: min(104px, 14.6cqw);
  line-height: 1.12;
  letter-spacing: 0.01em;
  white-space: nowrap;
}

.row-inner {
  display: inline-block;
  animation: slide-up 1s var(--ak-ease-out) both;
}

.row + .row .row-inner {
  animation-delay: 0.12s;
}

.stop {
  display: inline-block;
  margin-left: 0.1em;
  vertical-align: baseline;
  transform: skewX(-9deg);
  animation: stop-in 0.7s var(--ak-ease-spring) both;
}

.stop-hot {
  width: 0.2em;
  height: 0.2em;
  border-radius: 0.06em;
  background: var(--ak-pink);
  animation-delay: 0.62s;
}

.stop-fallback {
  width: 0.36em;
  height: 0.17em;
  border-radius: 0.07em;
  background: var(--ak-yellow);
  animation-delay: 0.76s;
}

/* ---------- 右侧说明 ---------- */

.intro {
  /* 和标题最后一行的字身底部对齐 */
  padding-bottom: 0.6em;
  animation: fade 0.9s var(--ak-ease-out) 0.35s both;
}

.lede {
  margin: 0;
  max-width: 27em;
  color: var(--ak-ink-2);
  font-size: 18px;
  line-height: 1.8;
  /* 三行左右的短段落，让每行长度接近，避免最后一行只剩一两个字 */
  text-wrap: balance;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 28px;
}

.facts {
  margin: 18px 0 0;
  color: var(--ak-ink-3);
  font-size: 13.5px;
  line-height: 1.6;
}

.nowrap {
  white-space: nowrap;
}

/* ---------- 演示切换 ---------- */

.demo-bar {
  position: relative;
  display: flex;
  align-items: center;
  gap: 28px;
  margin: 64px auto 20px;
  animation: fade 0.9s var(--ak-ease-out) 0.5s both;
}

.modes {
  flex: none;
  display: inline-flex;
  gap: 4px;
  padding: 4px;
  border-radius: 999px;
  border: 1px solid var(--ak-line);
  background: var(--ak-bg-alt);
}

.mode {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  height: 38px;
  padding: 0 16px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--ak-ink-3);
  font-family: var(--ak-font-mono) !important;
  font-size: 13.5px;
  font-weight: 700;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background-color 0.25s,
    color 0.25s,
    box-shadow 0.25s;
}

.mode:hover {
  color: var(--ak-ink);
}

.mode.active {
  background: var(--ak-surface);
  color: var(--ak-ink);
  box-shadow: var(--ak-shadow);
}

.mode-mark {
  flex: none;
  width: 9px;
  height: 9px;
  border-radius: 3px;
  background: var(--ak-pink);
  transition:
    transform 0.4s var(--ak-ease-spring),
    opacity 0.25s;
}

.mode.fallback .mode-mark {
  width: 15px;
  height: 7px;
  border-radius: 4px;
  background: var(--ak-yellow);
}

.mode:not(.active) .mode-mark {
  transform: scale(0.75);
  opacity: 0.55;
}

.demo-note {
  flex: 1;
  min-width: 0;
  max-width: 44em;
  margin: 0;
  color: var(--ak-ink-2);
  font-size: 14.5px;
  line-height: 1.7;
  text-wrap: pretty;
}

.swap-enter-active,
.swap-leave-active {
  transition:
    opacity 0.2s,
    transform 0.25s var(--ak-ease-out);
}

.swap-enter-from {
  opacity: 0;
  transform: translateY(6px);
}

.swap-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

@keyframes slide-up {
  from {
    transform: translateY(108%);
  }
}

@keyframes stop-in {
  from {
    transform: skewX(-9deg) scale(0);
  }
}

@keyframes fade {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
}

@media (max-width: 1023px) {
  .hero-top {
    grid-template-columns: minmax(0, 1fr);
    gap: 28px;
  }

  .row {
    font-size: min(92px, 14.6cqw);
  }

  .intro {
    padding-bottom: 0;
  }

  .demo-bar {
    flex-direction: column;
    align-items: flex-start;
    gap: 14px;
    margin-top: 52px;
  }
}

@media (max-width: 767px) {
  .hero {
    padding-top: calc(var(--vp-nav-height) + 40px);
    padding-bottom: 56px;
  }

  .lede {
    font-size: 16.5px;
  }

  .actions .ak-btn {
    flex: 1;
  }

  .demo-bar {
    margin-top: 44px;
  }

  .modes {
    display: grid;
    grid-template-columns: 1fr 1fr;
    width: 100%;
  }

  .mode {
    justify-content: center;
    padding: 0 10px;
    font-size: 12.5px;
  }

  .demo-note {
    font-size: 14px;
  }
}
</style>
