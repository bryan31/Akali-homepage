import type { Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme-without-fonts'

// 字体都打包在站点里，不依赖外部字体服务
import '@fontsource-variable/jetbrains-mono/wght.css'
import '@chinese-fonts/dyh/dist/SmileySans-Oblique/result.css'

import './styles/tokens.css'
import './styles/vitepress.css'
import './styles/doc.css'

import Layout from './Layout.vue'
import HomePage from './components/home/HomePage.vue'

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    app.component('HomePage', HomePage)
  },
} satisfies Theme
