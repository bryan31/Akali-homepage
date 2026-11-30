<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import '../../styles/home.css'
import HomeHero from './HomeHero.vue'
import HomeBand from './HomeBand.vue'
import HomeSteps from './HomeSteps.vue'
import HomeBento from './HomeBento.vue'
import HomePerf from './HomePerf.vue'
import HomeFooter from './HomeFooter.vue'

const root = ref<HTMLElement>()
const ready = ref(false)
let observer: IntersectionObserver | undefined

onMounted(() => {
  const el = root.value
  if (!el) return

  // data-reveal="in"：进过一次视口就保留，用来做入场动画
  // data-loop="live"：只在视口内才有，用来开关循环播放的小动画
  // 状态记在 data 属性上而不是 class 上：Vue 更新动态 class 时会整体覆盖 className
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const target = entry.target as HTMLElement
        const loops = target.hasAttribute('data-loop')
        if (entry.isIntersecting) {
          if (target.hasAttribute('data-reveal')) target.dataset.reveal = 'in'
          if (loops) target.dataset.loop = 'live'
          else observer?.unobserve(target)
        } else if (loops) {
          target.dataset.loop = ''
        }
      }
    },
    { rootMargin: '0px 0px -12% 0px', threshold: 0.08 },
  )
  el.querySelectorAll<HTMLElement>('[data-reveal], [data-loop]').forEach((node) => observer!.observe(node))
  ready.value = true
})

onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <div ref="root" class="ak-home" :class="{ 'ak-reveal-ready': ready }">
    <HomeHero />
    <HomeBand />
    <HomeSteps />
    <HomeBento />
    <HomePerf />
    <HomeFooter />
  </div>
</template>
