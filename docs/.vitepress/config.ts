import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitepress'

const GITEE_ICON =
  '<svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><title>Gitee</title><path d="M11.984 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.016 0zm6.09 5.333c.328 0 .593.266.592.593v1.482a.594.594 0 0 1-.593.592H9.777c-.982 0-1.778.796-1.778 1.778v5.63c0 .327.266.592.593.592h5.63c.982 0 1.778-.796 1.778-1.778v-.296a.593.593 0 0 0-.592-.593h-4.15a.592.592 0 0 1-.592-.592v-1.482a.593.593 0 0 1 .593-.592h6.815c.327 0 .593.265.593.592v3.408a4 4 0 0 1-4 4H5.926a.593.593 0 0 1-.593-.593V9.778a4.444 4.444 0 0 1 4.445-4.444h8.296z"/></svg>'

// 2.0.0 文档（默认）
const sidebarV2 = [
  {
    text: '开始',
    items: [
      { text: '介绍', link: '/guide/' },
      { text: '快速开始', link: '/guide/quick-start' },
    ],
  },
  {
    text: '使用',
    items: [
      { text: '热点处理', link: '/guide/hotspot' },
      { text: '热点 key', link: '/guide/hot-key' },
      { text: '降级处理', link: '/guide/fallback' },
      { text: '统计口径', link: '/guide/limits' },
      { text: '配置项', link: '/guide/config' },
      { text: '指标与监听', link: '/guide/metrics' },
    ],
  },
  {
    text: '深入',
    items: [
      { text: 'Spring 环境与 AOP', link: '/guide/env' },
      { text: '性能', link: '/guide/performance' },
      { text: '从 1.x 升级', link: '/guide/upgrade' },
    ],
  },
  {
    text: '社区',
    items: [{ text: '交流群', link: '/guide/chat' }],
  },
]

// 1.1.5 文档（原样保留）
const sidebarV1 = [
  {
    text: '1.1.5 使用向导',
    items: [
      { text: '介绍', link: '/v1/guide/' },
      { text: '热点处理', link: '/v1/guide/hotspot' },
      { text: '降级处理', link: '/v1/guide/fallback' },
      { text: '配置', link: '/v1/guide/config' },
      { text: 'Spring环境', link: '/v1/guide/env' },
      { text: '交流群', link: '/v1/guide/chat' },
    ],
  },
]

export default defineConfig({
  lang: 'zh-CN',
  title: 'Akali',
  titleTemplate: ':title - Akali',
  description: 'Akali 是一个轻量级本地化热点检测与降级框架：两个注解，零第三方依赖，支持 JDK 8 ~ 25 与 Spring Boot 2 ~ 4。',
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/logo.svg' }],
    ['meta', { name: 'theme-color', content: '#8759F2' }],
    ['meta', { name: 'keywords', content: 'Akali,热点检测,降级,限流,Spring Boot,hotkey,Dromara' }],
  ],
  lastUpdated: true,
  vite: {
    resolve: {
      // 明暗切换从开关换成图标按钮：替换默认主题内部的 VPSwitchAppearance
      alias: [
        {
          find: /^.*\/VPSwitchAppearance\.vue$/,
          replacement: fileURLToPath(new URL('./theme/components/AppearanceToggle.vue', import.meta.url)),
        },
      ],
    },
  },

  // 沿用旧站 /guide/hotspot.html 这样的地址，外部链接不会失效
  cleanUrls: false,
  appearance: true,

  markdown: {
    theme: { light: 'github-light', dark: 'material-theme-palenight' },
  },

  themeConfig: {
    logo: '/logo.svg',
    siteTitle: 'Akali',

    nav: [
      { text: '文档', link: '/guide/', activeMatch: '^/(v1/)?guide/(?!quick-start|performance)' },
      { text: '快速开始', link: '/guide/quick-start', activeMatch: '^/guide/quick-start' },
      { text: '性能', link: '/guide/performance', activeMatch: '^/guide/performance' },
    ],

    sidebar: {
      '/v1/guide/': sidebarV1,
      '/guide/': sidebarV2,
    },

    socialLinks: [
      { icon: 'github', link: 'https://github.com/bryan31/Akali', ariaLabel: 'GitHub 仓库' },
      { icon: { svg: GITEE_ICON }, link: 'https://gitee.com/dromara/Akali', ariaLabel: 'Gitee 仓库' },
    ],

    outline: { level: [2, 3], label: '本页目录' },
    docFooter: { prev: '上一页', next: '下一页' },
    lastUpdated: { text: '最后更新于', formatOptions: { dateStyle: 'medium' } },
    editLink: {
      pattern: 'https://github.com/bryan31/Akali-homepage/edit/master/docs/:path',
      text: '在 GitHub 上编辑此页',
    },

    darkModeSwitchLabel: '外观',
    lightModeSwitchTitle: '切换到浅色',
    darkModeSwitchTitle: '切换到深色',
    sidebarMenuLabel: '菜单',
    returnToTopLabel: '回到顶部',
    externalLinkIcon: true,

    notFound: {
      title: '这个页面不存在',
      quote: '地址可能写错了，或者这一页已经挪了位置。',
      linkLabel: '回到首页',
      linkText: '回到首页',
    },

    search: {
      provider: 'local',
      options: {
        // 旧版文档不进搜索，避免和新版的同名页面混在一起
        _render(src, env, md) {
          const html = md.render(src, env)
          if (env.frontmatter?.search === false) return ''
          if (env.relativePath.startsWith('v1/')) return ''
          return html
        },
        translations: {
          button: { buttonText: '搜索文档', buttonAriaLabel: '搜索文档' },
          modal: {
            displayDetails: '显示详细列表',
            resetButtonTitle: '清除搜索内容',
            backButtonTitle: '关闭搜索',
            noResultsText: '没有找到相关内容',
            footer: { selectText: '打开', navigateText: '切换', closeText: '关闭' },
          },
        },
      },
    },
  },
})
