import type { Project } from '../types'

export const projects: Project[] = [
  {
    id: 'My-Chat',
    name: 'My-Chat',
    description: {
      zh: '基于 Vue 3 + Spring Boot + Spring AI 的大模型应用平台：内置可编程的自循环 Agent 内核，集成工具调用、RAG 知识库、MCP 与编辑工作区，并扩展出角色扮演、模拟炒股、股市分析等应用。',
      en: 'An LLM application platform built with Vue 3, Spring Boot, and Spring AI: it ships a programmable self-circulating Agent core with tool calling, RAG knowledge bases, MCP, and an editing workspace, and extends into roleplay, paper trading, and stock analysis apps.'
    },
    tags: ['Vue 3', 'Spring Boot', 'Spring AI', 'PostgreSQL', 'pgvector', 'MCP'],
    repo: 'https://github.com/All1217/My-Chat',
    language: 'Java/TS',
    stars: '0',
    status: { zh: '维护中', en: 'Active' }
  },
  {
    id: 'personal-blog',
    name: 'personal-blog',
    description: {
      zh: '基于 Vite + Vue 3 + TypeScript + Less 的个人博客，文章以 Markdown 存放，支持中英文切换、栏目筛选、模糊搜索与配图管理；你现在看到的就是这个网站。',
      en: 'A personal blog built with Vite, Vue 3, TypeScript, and Less. Articles live as Markdown with bilingual switching, category filtering, fuzzy search, and image support—this very website.'
    },
    tags: ['Vue 3', 'TypeScript', 'Vite', 'Less'],
    repo: 'https://github.com/All1217/personal-blog',
    language: 'TS',
    stars: '0',
    status: { zh: '稳定', en: 'Stable' }
  },
  {
    id: 'AniLink',
    name: 'AniLink',
    description: {
      zh: '仿 Bilibili 的全栈弹幕视频社区，采用 Spring Cloud 微服务 + Vue 3 前端 + Flask 推荐引擎，覆盖视频投稿与 HLS 播放、弹幕、评论、关注收藏、搜索、消息与管理端。',
      en: 'A full-stack Bilibili-inspired video community built with Spring Cloud microservices, a Vue 3 frontend, and a Flask recommendation engine, covering uploads and HLS playback, danmaku, comments, follows, favorites, search, messaging, and an admin console.'
    },
    tags: ['Spring Cloud', 'Vue 3', 'Flask', 'MySQL', 'Redis', 'RabbitMQ', 'MinIO', 'Elasticsearch'],
    repo: 'https://github.com/All1217/AniLink',
    language: 'Java',
    stars: '0',
    status: { zh: '维护中', en: 'Active' }
  },
  {
    id: 'Yellow-River-Culture',
    name: 'Yellow-River-Culture',
    description: {
      zh: '2025 年中国计算机设计大赛国赛二等奖作品——黄河水文化主题数字展示平台，通过导览、文化遗产、治水之智、河吏之鉴与现代之涌等板块，结合地图、图表与时间轴呈现黄河文化。',
      en: 'A National Second Prize winner in the 2025 Chinese Collegiate Computing Competition: a digital showcase of Yellow River water culture, presenting its heritage, water-management wisdom, river-governance history, and modern development through maps, charts, and timelines.'
    },
    tags: ['Vue 3', 'TypeScript', 'Element Plus', 'ECharts', 'Leaflet'],
    repo: 'https://github.com/All1217/Yellow-River-Culture',
    language: 'TS',
    stars: '1',
    status: { zh: '国赛二等奖', en: 'National 2nd Prize' }
  },
]
