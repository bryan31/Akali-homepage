<script setup lang="ts">
import { withBase } from 'vitepress'

const year = new Date().getFullYear()
</script>

<template>
  <footer class="closing">
    <div class="ak-wrap">
      <!-- 三个色块的摆法和 logo 一样：上面一道紫色的拱，下面一粉一黄 -->
      <div class="blocks">
        <section class="block block-arch" data-reveal>
          <h2 class="arch-title">先给一个方法加上注解试试</h2>
          <p class="arch-text">如果它帮你扛住了流量，欢迎到 Gitee 或 GitHub 点个 Star。</p>
          <div class="arch-actions">
            <a class="ak-btn btn-light" :href="withBase('/guide/quick-start.html')">快速开始</a>
            <a class="ak-btn btn-line" href="https://gitee.com/dromara/Akali" target="_blank" rel="noopener">
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <path fill="currentColor" d="M11.984 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.016 0zm6.09 5.333c.328 0 .593.266.592.593v1.482a.594.594 0 0 1-.593.592H9.777c-.982 0-1.778.796-1.778 1.778v5.63c0 .327.266.592.593.592h5.63c.982 0 1.778-.796 1.778-1.778v-.296a.593.593 0 0 0-.592-.593h-4.15a.592.592 0 0 1-.592-.592v-1.482a.593.593 0 0 1 .593-.592h6.815c.327 0 .593.265.593.592v3.408a4 4 0 0 1-4 4H5.926a.593.593 0 0 1-.593-.593V9.778a4.444 4.444 0 0 1 4.445-4.444h8.296z" />
              </svg>
              Gitee
            </a>
            <a class="ak-btn btn-line" href="https://github.com/bryan31/Akali" target="_blank" rel="noopener">
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <path fill="currentColor" d="M12 .5a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2.1c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.9 1.3 1.9 1.3 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.5.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.7 1.7.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.5 5.9.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A12 12 0 0 0 12 .5Z" />
              </svg>
              GitHub
            </a>
          </div>
        </section>

        <a class="block block-square" :href="withBase('/guide/chat.html')" data-reveal style="--i: 1">
          <span class="block-title">加入交流群</span>
          <span class="block-text">微信群里可以直接找到作者</span>
        </a>

        <a class="block block-bar" :href="withBase('/v1/guide/')" data-reveal style="--i: 2">
          <span class="block-title">还在用 1.1.5？</span>
          <span class="block-text">旧版文档原样保留，随时可以在导航栏的版本菜单里切换</span>
        </a>
      </div>

      <div class="legal">
        <a class="brand" :href="withBase('/')">
          <img :src="withBase('/logo.svg')" alt="" width="28" height="26" />
          <span>Akali</span>
        </a>
        <p class="legal-text">
          Released under the Apache 2.0 License. Copyright © 2024–{{ year }} 铂赛东
        </p>
        <nav class="legal-links" aria-label="相关项目">
          <a href="https://liteflow.cc/" target="_blank" rel="noopener">LiteFlow</a>
          <a href="https://tlog.yomahub.com/" target="_blank" rel="noopener">TLog</a>
          <a href="https://dromara.org/" target="_blank" rel="noopener">Dromara</a>
        </nav>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.closing {
  padding: 24px 0 40px;
}

.blocks {
  display: grid;
  grid-template-columns: minmax(0, 0.34fr) minmax(0, 1fr);
  gap: 20px;
}

.block {
  position: relative;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  transition:
    opacity 0.8s var(--ak-ease-out),
    transform 0.9s var(--ak-ease-out);
}

.block-arch {
  grid-column: 1 / -1;
  align-items: center;
  padding: 96px 32px 72px;
  border-radius: 280px 280px 44px 44px;
  background: var(--ak-purple-solid);
  color: #fff;
  text-align: center;
}

.arch-title {
  margin: 0;
  max-width: 14em;
  font-family: var(--ak-font-display);
  font-size: clamp(34px, 5.2vw, 64px);
  font-weight: 400;
  line-height: 1.12;
  letter-spacing: 0.01em;
}

.arch-text {
  margin: 18px 0 0;
  max-width: 28em;
  font-size: 17.5px;
  line-height: 1.75;
  color: rgba(255, 255, 255, 0.92);
}

.arch-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
  margin-top: 34px;
}

.btn-light {
  background: #fff;
  color: #4a22b8 !important;
}

.btn-line {
  border: 1.5px solid rgba(255, 255, 255, 0.55);
  color: #fff !important;
}

.btn-line:hover {
  border-color: #fff;
  background: rgba(255, 255, 255, 0.12);
}

.block-square,
.block-bar {
  justify-content: flex-end;
  min-height: 190px;
  padding: 28px 30px;
  border-radius: 44px;
  color: #1b1338 !important;
}

.block-square {
  background: var(--ak-pink);
}

.block-bar {
  background: var(--ak-yellow);
}

.block-title {
  font-family: var(--ak-font-display);
  font-size: 32px;
  line-height: 1.2;
  transition: transform 0.5s var(--ak-ease-out);
}

.block-text {
  margin-top: 8px;
  font-size: 15px;
  line-height: 1.6;
  transition: transform 0.5s var(--ak-ease-out) 0.03s;
}

.block-square:hover .block-title,
.block-bar:hover .block-title,
.block-square:hover .block-text,
.block-bar:hover .block-text {
  transform: translateX(8px);
}

/* 入场：拱从下面升上来，粉块和黄条从两边滑进来，拼成 logo 的样子 */
:global(.ak-reveal-ready .closing .block-square[data-reveal]:not([data-reveal='in'])) {
  transform: translateX(-60px);
}

:global(.ak-reveal-ready .closing .block-bar[data-reveal]:not([data-reveal='in'])) {
  transform: translateX(60px);
}

.legal {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 28px;
  margin-top: 44px;
  padding-top: 28px;
  border-top: 1px solid var(--ak-line);
  color: var(--ak-ink-3);
  font-size: 13.5px;
  line-height: 1.6;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: var(--ak-ink) !important;
  font-size: 17px;
  font-weight: 700;
}

.legal-text {
  flex: 1;
  min-width: 240px;
  margin: 0;
}

.legal-links {
  display: flex;
  gap: 22px;
}

.legal-links a {
  color: var(--ak-ink-2) !important;
  transition: color 0.2s;
}

.legal-links a:hover {
  color: var(--ak-purple-text) !important;
}

@media (max-width: 767px) {
  .blocks {
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
  }

  .block-arch {
    padding: 72px 22px 48px;
    border-radius: 120px 120px 32px 32px;
  }

  .arch-text {
    font-size: 16px;
  }

  .block-square,
  .block-bar {
    min-height: 140px;
    padding: 24px;
    border-radius: 32px;
  }

  .block-title {
    font-size: 28px;
  }
}
</style>
