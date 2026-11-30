<script setup lang="ts">
import { nextTick, provide } from 'vue'
import { useData } from 'vitepress'
import DefaultTheme from 'vitepress/theme-without-fonts'
import VersionSwitch from './components/VersionSwitch.vue'
import LegacyBanner from './components/LegacyBanner.vue'

const { isDark } = useData()

function canAnimateThemeSwitch() {
  return (
    'startViewTransition' in document &&
    window.matchMedia('(prefers-reduced-motion: no-preference)').matches
  )
}

/**
 * 明暗切换，两个方向互为倒放：
 *   变暗：浅色画面收拢进图标里
 *   变亮：浅色画面从图标里铺开
 */
provide('toggle-appearance', async ({ clientX: x, clientY: y }: MouseEvent) => {
  if (!canAnimateThemeSwitch()) {
    isDark.value = !isDark.value
    return
  }

  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  const small = `circle(0px at ${x}px ${y}px)`
  const large = `circle(${radius}px at ${x}px ${y}px)`

  const transition = (document as any).startViewTransition(async () => {
    isDark.value = !isDark.value
    await nextTick()
  })
  await transition.ready

  const toDark = isDark.value
  const animation = document.documentElement.animate(
    { clipPath: toDark ? [large, small] : [small, large] },
    {
      duration: 420,
      easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
      fill: 'forwards',
      pseudoElement: `::view-transition-${toDark ? 'old' : 'new'}(root)`,
    },
  )

  // 带 fill 的动画播完后会一直挂在根元素上。不取消的话，下一次反方向切换时，
  // 上一次留下的 circle(0) 会套到新的 ::view-transition-old 上，旧画面直接被裁没，看起来就是没有动画
  transition.finished.finally(() => animation.cancel())
})
</script>

<template>
  <DefaultTheme.Layout>
    <template #nav-bar-content-before>
      <VersionSwitch />
    </template>
    <template #doc-before>
      <LegacyBanner />
    </template>
  </DefaultTheme.Layout>
</template>
