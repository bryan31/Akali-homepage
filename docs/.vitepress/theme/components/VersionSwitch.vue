<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, withBase } from 'vitepress'

/** 两个版本都有的页面，切换版本时停在同一页 */
const SHARED_PAGES = ['index', 'hotspot', 'fallback', 'config', 'env', 'chat']

const route = useRoute()
const open = ref(false)
const root = ref<HTMLElement>()

const isLegacy = computed(() => route.path.startsWith(withBase('/v1/')))

const page = computed(() => {
  const match = route.path.match(/\/(?:v1\/)?guide\/([^/.]*)/)
  return match ? match[1] || 'index' : null
})

function guide(prefix: string, name: string) {
  return withBase(`${prefix}/guide/${name === 'index' ? '' : `${name}.html`}`)
}

const versions = computed(() => {
  const current = page.value
  return [
    {
      version: '2.0.0',
      note: '最新版',
      active: !isLegacy.value,
      link: guide('', isLegacy.value && current ? current : 'index'),
    },
    {
      version: '1.1.5',
      note: '旧版文档',
      active: isLegacy.value,
      link: guide('/v1', !isLegacy.value && current && SHARED_PAGES.includes(current) ? current : 'index'),
    },
  ]
})

const currentVersion = computed(() => (isLegacy.value ? '1.1.5' : '2.0.0'))

function onDocumentClick(event: MouseEvent) {
  if (root.value && !root.value.contains(event.target as Node)) open.value = false
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') open.value = false
}

watch(
  () => route.path,
  () => (open.value = false),
)

onMounted(() => {
  document.addEventListener('click', onDocumentClick)
  document.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick)
  document.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <div ref="root" class="ak-version" :class="{ open, legacy: isLegacy }">
    <button
      type="button"
      class="ak-version-button"
      aria-haspopup="true"
      :aria-expanded="open"
      aria-label="切换文档版本"
      @click="open = !open"
    >
      <span class="dot" aria-hidden="true" />
      <span class="label">v{{ currentVersion }}</span>
      <svg class="chevron" viewBox="0 0 12 12" width="10" height="10" aria-hidden="true">
        <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </button>

    <div class="ak-version-menu" role="menu">
      <p class="hint">文档版本</p>
      <a
        v-for="item in versions"
        :key="item.version"
        :href="item.link"
        class="item"
        :class="{ active: item.active }"
        role="menuitem"
        :aria-current="item.active ? 'true' : undefined"
      >
        <span class="version">v{{ item.version }}</span>
        <span class="note">{{ item.note }}</span>
        <svg v-if="item.active" class="check" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </a>
    </div>
  </div>
</template>

<style scoped>
.ak-version {
  position: relative;
  display: flex;
  align-items: center;
  margin-left: 4px;
  pointer-events: auto;
}

.ak-version-button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 28px;
  padding: 0 10px 0 9px;
  border-radius: 999px;
  border: 1px solid var(--ak-line-strong);
  background: color-mix(in srgb, var(--ak-surface) 70%, transparent);
  color: var(--ak-ink-2);
  font-family: var(--ak-font-mono);
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
  transition:
    border-color 0.2s,
    color 0.2s,
    background-color 0.2s;
}

.ak-version-button:hover,
.ak-version.open .ak-version-button {
  border-color: var(--ak-purple);
  color: var(--ak-ink);
}

.dot {
  width: 7px;
  height: 7px;
  border-radius: 2px;
  background: var(--ak-purple);
}

.legacy .dot {
  background: var(--ak-yellow);
}

.chevron {
  transition: transform 0.3s var(--ak-ease-out);
}

.open .chevron {
  transform: rotate(180deg);
}

.ak-version-menu {
  position: absolute;
  top: calc(100% + 10px);
  left: 0;
  z-index: 30;
  min-width: 196px;
  padding: 8px;
  border-radius: 16px;
  border: 1px solid var(--ak-line);
  background: var(--ak-surface);
  box-shadow: var(--ak-shadow-lift);
  opacity: 0;
  visibility: hidden;
  transform: translateY(-6px) scale(0.98);
  transform-origin: top left;
  transition:
    opacity 0.2s,
    transform 0.3s var(--ak-ease-out),
    visibility 0.2s;
}

.open .ak-version-menu {
  opacity: 1;
  visibility: visible;
  transform: none;
}

.hint {
  margin: 0;
  padding: 4px 10px 6px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--ak-ink-3);
}

.item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 10px;
  border-radius: 10px;
  color: var(--ak-ink);
  font-size: 14px;
  line-height: 1.3;
  transition: background-color 0.2s;
}

.item:hover {
  background: var(--ak-purple-soft);
}

.item.active .version {
  color: var(--ak-purple-text);
}

.version {
  font-family: var(--ak-font-mono);
  font-weight: 600;
  font-size: 13px;
}

.note {
  flex: 1;
  color: var(--ak-ink-3);
  font-size: 12.5px;
}

.check {
  color: var(--ak-purple-text);
}

@media (max-width: 767px) {
  .ak-version {
    margin-left: 0;
  }
}
</style>
