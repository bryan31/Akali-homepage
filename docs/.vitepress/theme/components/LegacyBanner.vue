<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, withBase } from 'vitepress'

const route = useRoute()

const isLegacy = computed(() => route.path.startsWith(withBase('/v1/')))

/** 旧版的每一页在新版里都有同名页面 */
const latestLink = computed(() => route.path.replace(withBase('/v1/'), withBase('/')))
</script>

<template>
  <aside v-if="isLegacy" class="ak-legacy" role="note">
    <span class="mark" aria-hidden="true" />
    <p>
      你正在阅读 <strong>1.1.5</strong> 的文档。Akali 2.0.0 已经发布，
      <a :href="latestLink">查看这一页的最新版本</a>。
    </p>
  </aside>
</template>

<style scoped>
.ak-legacy {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 32px;
  padding: 14px 18px;
  border-radius: 16px;
  background: var(--ak-yellow-soft);
  color: var(--ak-ink);
}

.mark {
  flex: none;
  width: 22px;
  height: 10px;
  margin-top: 7px;
  border-radius: 4px;
  background: var(--ak-yellow);
}

p {
  margin: 0;
  font-size: 14px;
  line-height: 1.7;
}

a {
  color: var(--ak-purple-text);
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 4px;
}
</style>
