<script setup lang="ts">
/**
 * 替换默认主题的 VPSwitchAppearance（见 config.ts 里的 alias）：
 * 导航栏、"..." 菜单和手机菜单里的明暗切换都从开关换成一个图标按钮。
 * 图标表示当前的外观，title 说明点了之后会切到哪个。
 */
import { inject, ref, watchPostEffect } from 'vue'
import { useData } from 'vitepress'

const { isDark, theme } = useData()

const toggleAppearance = inject('toggle-appearance', () => {
  isDark.value = !isDark.value
})

// 服务端渲染时不知道用户的外观，挂载后再填，避免水合不一致
const title = ref('')

watchPostEffect(() => {
  title.value = isDark.value
    ? theme.value.lightModeSwitchTitle || 'Switch to light theme'
    : theme.value.darkModeSwitchTitle || 'Switch to dark theme'
})
</script>

<template>
  <button type="button" class="AkAppearance" :title="title" :aria-label="title" @click="toggleAppearance">
    <span class="vpi-sun sun" aria-hidden="true" />
    <span class="vpi-moon moon" aria-hidden="true" />
  </button>
</template>

<style scoped>
.AkAppearance {
  position: relative;
  display: inline-flex;
  justify-content: center;
  align-items: center;
  flex: none;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  color: var(--vp-c-text-2);
  transition:
    color 0.25s,
    background-color 0.25s;
}

.AkAppearance:hover {
  color: var(--vp-c-text-1);
  background-color: var(--ak-purple-soft);
}

.AkAppearance:focus-visible {
  outline: 2px solid var(--ak-purple);
  outline-offset: 1px;
}

.sun,
.moon {
  position: absolute;
  width: 20px;
  height: 20px;
}

.moon,
.dark .sun {
  display: none;
}

.dark .moon {
  display: block;
}
</style>
