<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { withBase } from 'vitepress'
import { highlightJava, highlightXml, toLines } from './highlight'

const DEPENDENCY = `<dependency>
  <groupId>com.yomahub</groupId>
  <artifactId>akali</artifactId>
  <version>2.0.0</version>
</dependency>`

const HOT = `@AkaliHot(grade = FlowGradeEnum.FLOW_GRADE_QPS,
          count = 50, duration = 5)
public SkuInfo getSkuInfo(String skuCode) {
    // 你原来的业务代码，一行不用改
}`

const FALLBACK = `@AkaliFallback(grade = FlowGradeEnum.FLOW_GRADE_THREAD,
               count = 100)
public String sayHi(String name) {
    return "hi," + name;
}

public String sayHiFallback(String name) {
    return "fallback str";
}`

const dependencyLines = toLines(highlightXml(DEPENDENCY))
const hotLines = toLines(highlightJava(HOT))
const fallbackLines = toLines(highlightJava(FALLBACK))

const copied = ref(false)
const list = ref<HTMLElement>()
let ticking = false

async function copyDependency() {
  try {
    await navigator.clipboard.writeText(DEPENDENCY)
    copied.value = true
    setTimeout(() => (copied.value = false), 1800)
  } catch {
    copied.value = false
  }
}

/** 左侧那条线跟着滚动往下长 */
function updateProgress() {
  ticking = false
  const el = list.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  const start = window.innerHeight * 0.75
  const progress = Math.max(0, Math.min(1, (start - rect.top) / rect.height))
  el.style.setProperty('--progress', progress.toFixed(4))
}

function onScroll() {
  if (ticking) return
  ticking = true
  requestAnimationFrame(updateProgress)
}

onMounted(() => {
  updateProgress()
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onScroll)
})
</script>

<template>
  <section class="ak-section steps">
    <div class="ak-wrap">
      <header class="ak-section-head" data-reveal>
        <h2 class="ak-title">接入只要两步</h2>
        <p class="ak-lede">不用部署服务端，也不用写配置。Akali 跑在你的应用进程里，统计只在当前实例内进行。</p>
      </header>

      <ol ref="list" class="list">
        <li class="step" data-reveal>
          <span class="num num-1" aria-hidden="true">1</span>
          <div class="body">
            <h3 class="step-title">引入依赖</h3>
            <p class="step-text">Akali 自身不带任何第三方依赖，只需要应用里已有的 Spring。</p>
            <div class="panel panel-xml">
              <button type="button" class="copy" :class="{ copied }" @click="copyDependency">
                {{ copied ? '已复制' : '复制' }}
              </button>
              <pre class="ak-code"><code><span v-for="(line, index) in dependencyLines" :key="index" class="line" v-html="line" /></code></pre>
            </div>
          </div>
        </li>

        <li class="step" data-reveal>
          <span class="num num-2" aria-hidden="true">2</span>
          <div class="body">
            <h3 class="step-title">给方法加注解</h3>
            <p class="step-text">想保护哪个方法，就标在哪个方法上。类只要是 Spring 容器里的 bean 就行。</p>

            <div class="pair">
              <article class="panel" data-reveal style="--i: 1">
                <header class="panel-head">
                  <span class="mark mark-hot" aria-hidden="true" />
                  <h4>热点处理</h4>
                </header>
                <pre class="ak-code"><code><span v-for="(line, index) in hotLines" :key="index" class="line" :class="{ added: index < 2 }" v-html="line || ' '" /></code></pre>
                <p class="panel-text">
                  同一个 skuCode 在 5 秒内超过 50 次调用，就被提为热点，直接返回最近一次的结果；调用降下来以后自动摘除。
                </p>
              </article>

              <article class="panel" data-reveal style="--i: 2">
                <header class="panel-head">
                  <span class="mark mark-fallback" aria-hidden="true" />
                  <h4>降级处理</h4>
                </header>
                <pre class="ak-code"><code><span v-for="(line, index) in fallbackLines" :key="index" class="line" :class="{ added: index < 2 }" v-html="line || ' '" /></code></pre>
                <p class="panel-text">
                  同时执行这个方法的线程达到 100 个，后面的调用改走 sayHiFallback；线程数降下来以后自动恢复。
                </p>
              </article>
            </div>
          </div>
        </li>

        <li class="step step-done" data-reveal>
          <span class="num num-done" aria-hidden="true">
            <svg viewBox="0 0 20 20" width="22" height="22">
              <path d="m4.5 10.5 3.6 3.6 7.4-8.2" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </span>
          <div class="body">
            <h3 class="step-title">没有第三步</h3>
            <p class="step-text">
              在 Spring Boot 里不需要任何配置，Akali 会自己找到这些方法。
              <a class="more" :href="withBase('/guide/quick-start.html')">看完整的快速开始</a>
            </p>
          </div>
        </li>
      </ol>
    </div>
  </section>
</template>

<style scoped>
.steps {
  padding-top: 128px;
}

.list {
  --progress: 0;
  position: relative;
  margin: 0;
  padding: 0;
  list-style: none;
}

/* 贯穿三步的线：底下一条浅色的，上面一条跟着滚动长出来 */
.list::before,
.list::after {
  content: '';
  position: absolute;
  left: 27px;
  top: 28px;
  bottom: 28px;
  width: 3px;
  border-radius: 3px;
  background: var(--ak-line);
}

.list::after {
  background: linear-gradient(var(--ak-purple), var(--ak-pink) 60%, var(--ak-yellow));
  transform: scaleY(var(--progress));
  transform-origin: top;
}

.step {
  position: relative;
  display: grid;
  grid-template-columns: 56px minmax(0, 1fr);
  gap: 28px;
  padding-bottom: 56px;
}

.step-done {
  padding-bottom: 0;
}

.num {
  position: relative;
  z-index: 1;
  display: grid;
  place-items: center;
  width: 56px;
  height: 56px;
  border-radius: 18px;
  color: #fff;
  font-family: var(--ak-font-display);
  font-size: 30px;
  line-height: 1;
  box-shadow: 0 0 0 8px var(--ak-bg);
}

.num-1 {
  background: var(--ak-purple);
}

.num-2 {
  background: var(--ak-pink);
}

.num-done {
  background: var(--ak-yellow);
  color: #1b1338;
}

.step-title {
  margin: 10px 0 0;
  font-family: var(--ak-font-display);
  font-size: 30px;
  font-weight: 400;
  line-height: 1.2;
  color: var(--ak-ink);
}

.step-text {
  margin: 10px 0 0;
  max-width: 38em;
  color: var(--ak-ink-2);
  font-size: 16.5px;
  line-height: 1.75;
}

.more {
  color: var(--ak-purple-text) !important;
  font-weight: 600;
  text-decoration: underline !important;
  text-decoration-color: color-mix(in srgb, var(--ak-purple) 45%, transparent) !important;
  text-underline-offset: 5px;
}

.more:hover {
  text-decoration-color: currentColor !important;
}

.panel {
  position: relative;
  margin-top: 24px;
  padding: 20px 0;
  border-radius: 24px;
  border: 1px solid var(--ak-line);
  background: var(--ak-surface);
  box-shadow: var(--ak-shadow);
}

.panel-xml {
  max-width: 520px;
}

.copy {
  position: absolute;
  top: 14px;
  right: 14px;
  height: 30px;
  padding: 0 12px;
  border-radius: 999px;
  border: 1px solid var(--ak-line);
  background: var(--ak-bg);
  color: var(--ak-ink-2);
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition:
    border-color 0.2s,
    color 0.2s,
    background-color 0.2s;
}

.copy:hover {
  border-color: var(--ak-purple);
  color: var(--ak-ink);
}

.copy.copied {
  border-color: var(--ak-purple);
  background: var(--ak-purple);
  color: #fff;
}

.pair {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
}

.panel-head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 22px 14px;
}

.panel-head h4 {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  line-height: 1.3;
  color: var(--ak-ink);
}

.mark-hot {
  width: 14px;
  height: 14px;
  border-radius: 4px;
  background: var(--ak-pink);
}

.mark-fallback {
  width: 24px;
  height: 12px;
  border-radius: 5px;
  background: var(--ak-yellow);
}

/* 你新加的只有注解这两行：进入视口时从左到右刷上底色 */
.line.added {
  background: linear-gradient(var(--ak-purple-soft), var(--ak-purple-soft)) no-repeat left / 0% 100%;
  transition: background-size 0.9s var(--ak-ease-out) 0.35s;
}

[data-reveal='in'] .line.added {
  background-size: 100% 100%;
}

.panel-text {
  margin: 16px 22px 0;
  color: var(--ak-ink-2);
  font-size: 14.5px;
  line-height: 1.75;
}

@media (max-width: 1023px) {
  .pair {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 767px) {
  .steps {
    padding-top: 96px;
  }

  .step {
    grid-template-columns: 44px minmax(0, 1fr);
    gap: 16px;
    padding-bottom: 44px;
  }

  .list::before,
  .list::after {
    left: 21px;
  }

  .num {
    width: 44px;
    height: 44px;
    border-radius: 14px;
    font-size: 24px;
  }

  .step-title {
    margin-top: 6px;
    font-size: 26px;
  }

  .panel {
    border-radius: 20px;
  }
}
</style>
