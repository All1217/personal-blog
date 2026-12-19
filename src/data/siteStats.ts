import type { Locale, ProfileStat } from '../types'
import { writings } from './loadWritings'
import { projects } from './projects'

/** 首页统计中无法从内容自动推导的值 */
const experienceYears = '0.5'

/**
 * 粗略估算正文字数：中文按字、英文按词计。
 * 忽略 Markdown 标记、图片、链接和代码块，只求数量级准确。
 */
export function estimateWritingWords(body: string): number {
  const text = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`\n]*`/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/https?:\/\/\S+/g, ' ')

  const cjk = text.match(/[\u3400-\u4dbf\u4e00-\u9fff]/g)?.length ?? 0
  const latin =
    text
      .replace(/[\u3400-\u4dbf\u4e00-\u9fff]/g, ' ')
      .match(/[A-Za-z0-9]+/g)?.length ?? 0

  return cjk + latin
}

/** 全站文章总创作字数（以中文正文为准，缺失时回退英文正文） */
export function getTotalWritingWords(): number {
  return writings.reduce((total, writing) => total + estimateWritingWords(writing.body.zh), 0)
}

/** 把总字数格式化成首页展示用的约数 */
export function formatTotalWritingWords(total: number, locale: Locale): string {
  if (locale === 'zh') {
    return total >= 10000 ? `约 ${(total / 10000).toFixed(1)} 万字` : `约 ${total} 字`
  }
  return total >= 1000 ? `~${(total / 1000).toFixed(0)}k words` : `~${total} words`
}

/** 首页右侧统计：公开仓库、技术笔记篇数与总创作字数从站点内容自动统计 */
export function getProfileStats(locale: Locale): ProfileStat[] {
  const technicalNotes = writings.filter((writing) => writing.category === 'notes').length
  const totalWords = getTotalWritingWords()

  return [
    {
      value: String(projects.length),
      label: { zh: '公开仓库', en: 'Public repos' }
    },
    {
      value: experienceYears,
      label: { zh: '年工程经验', en: 'Years building' }
    },
    {
      value: String(technicalNotes),
      label: { zh: '篇技术笔记', en: 'Technical notes' }
    },
    {
      value: formatTotalWritingWords(totalWords, locale),
      label: { zh: '总创作字数', en: 'Total words written' }
    }
  ]
}
