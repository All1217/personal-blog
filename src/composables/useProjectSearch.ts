import { computed, unref, type MaybeRef } from 'vue'
import Fuse from 'fuse.js'
import { projects } from '../data/projects'
import { useI18n } from './useI18n'
import type { Project } from '../types'

/** 所有项目标签（去重） */
export function useProjectTags() {
  return computed(() => Array.from(new Set(projects.flatMap((project) => project.tags))))
}

/** 按标签和关键词过滤项目（Fuse 模糊搜索） */
export function useProjectSearch(tag: MaybeRef<string>, query: MaybeRef<string>) {
  const { tx, locale } = useI18n()

  const scoped = computed(() => {
    const current = unref(tag)
    if (!current || current === 'all') return projects
    return projects.filter((project) => project.tags.includes(current))
  })

  /** 把名称、描述、标签、语言和状态摊平，供 Fuse 检索 */
  const searchable = computed(() =>
    scoped.value.map((project) => ({
      project,
      name: project.name,
      description: tx(project.description),
      tags: project.tags.join(' '),
      language: project.language,
      status: tx(project.status)
    }))
  )

  const fuse = computed(
    () =>
      new Fuse(searchable.value, {
        ignoreLocation: true,
        threshold: 0.36,
        keys: [
          { name: 'name', weight: 2 },
          { name: 'tags', weight: 1.4 },
          { name: 'description', weight: 1 },
          { name: 'language', weight: 0.8 },
          { name: 'status', weight: 0.5 }
        ]
      })
  )

  const results = computed<Project[]>(() => {
    const keyword = unref(query).trim()
    void locale.value
    if (!keyword) return scoped.value
    return fuse.value.search(keyword).map((hit) => hit.item.project)
  })

  return { scoped, results }
}
