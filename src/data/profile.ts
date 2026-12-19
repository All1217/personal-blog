import type { Profile } from '../types'

export const profile: Profile = {
  name: { zh: 'All1217', en: 'All1217' },
  role: {
    zh: '全干工程师 · 开源 · 长期写作',
    en: 'All-Round Engineer · Open Source · Long-Term Writing'
  },
  bio: {
    zh: '在职全干工程师：前端、后端、小程序、测试、运维……偶尔还要干销售和产品经理。长期迭代开源项目、长期有写作计划，更新可能很慢。',
    en: 'An employed all-round engineer: frontend, backend, mini-programs, testing, operations... and occasionally sales and product management. Long-term open-source maintainer and long-term writing plans; updates may be slow.'
  },
  location: { zh: '地球', en: 'Earth' },
  availability: { zh: '前端 / 后端 / 大模型应用开发（学习中）', en: 'Frontend / Backend / Large Model Application Development (In Learning)' },
  skills: ['Vue 3', 'Java', 'Spring Boot', 'Spring AI', 'PostgreSQL', 'MySQL'],
  socials: [
    { id: 'github', label: { zh: 'GitHub', en: 'GitHub' }, href: 'https://github.com/All1217' },
    { id: 'Gmail', label: { zh: 'kyukki448@gmail.com', en: 'kyukki448@gmail.com' }, href: 'kyukki448@gmail.com' },
    { id: 'QQmail', label: { zh: '2231369037@qq.com', en: '2231369037@qq.com' }, href: '2231369037@qq.com' }
  ]
}
