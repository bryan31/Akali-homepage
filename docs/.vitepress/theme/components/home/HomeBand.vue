<script setup lang="ts">
import { withBase } from 'vitepress'

/*
 * 主视觉和正文之间的一排能力索引，每一栏通向对应的文档。
 * 标记沿用 logo 的三个形状和全站的配色约定：粉 = 热点，黄 = 降级，紫 = Akali 自己。
 */
const ITEMS = [
  {
    shape: 'square',
    title: '热点处理',
    link: '/guide/hotspot.html',
    text: '按参数识别热点，流量回落后自动摘除。支持用 SpEL 指定 key，自带防击穿。',
  },
  {
    shape: 'bar',
    title: '降级处理',
    link: '/guide/fallback.html',
    text: '按 QPS 或并发线程数触发，超出的调用改走你写的降级方法。',
  },
  {
    shape: 'arch',
    title: '指标与监听',
    link: '/guide/metrics.html',
    text: '应用里有 Micrometer 就自动输出 akali.calls，触发降级时可以用 AkaliListener 告警。',
  },
]
</script>

<template>
  <div class="ak-wrap">
    <ul class="band">
      <li v-for="item in ITEMS" :key="item.title" class="item">
        <a class="title" :href="withBase(item.link)">
          <span class="shape" :class="item.shape" aria-hidden="true" />
          {{ item.title }}
        </a>
        <p class="text">{{ item.text }}</p>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.band {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin: 0;
  padding: 0;
  list-style: none;
  border-top: 1px solid var(--ak-line);
  border-bottom: 1px solid var(--ak-line);
}

.item {
  padding: 30px 32px 32px;
}

.item:first-child {
  padding-left: 0;
}

.item:last-child {
  padding-right: 0;
}

.item + .item {
  border-left: 1px solid var(--ak-line);
}

.title {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: var(--ak-ink) !important;
  font-size: 17px;
  font-weight: 700;
  line-height: 1.4;
  text-underline-offset: 5px;
  text-decoration-thickness: 1.5px;
}

.title:hover {
  text-decoration: underline;
  text-decoration-color: var(--ak-line-strong);
}

.text {
  margin: 10px 0 0;
  max-width: 24em;
  color: var(--ak-ink-2);
  font-size: 14.5px;
  line-height: 1.75;
  text-wrap: pretty;
}

/* 标记就是 logo 里的三个形状 */
.shape {
  flex: none;
}

.shape.square {
  width: 11px;
  height: 11px;
  border-radius: 3px;
  background: var(--ak-pink);
}

.shape.bar {
  width: 18px;
  height: 9px;
  border-radius: 4px;
  background: var(--ak-yellow);
}

.shape.arch {
  width: 16px;
  height: 9px;
  border: 4px solid var(--ak-purple);
  border-bottom: 0;
  border-radius: 9px 9px 0 0;
}

@media (max-width: 767px) {
  .band {
    grid-template-columns: minmax(0, 1fr);
  }

  .item,
  .item:first-child,
  .item:last-child {
    padding: 22px 0 24px;
  }

  .item + .item {
    border-left: 0;
    border-top: 1px solid var(--ak-line);
  }
}
</style>
