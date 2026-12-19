<template>
  <section class="opensource-index">
    <div class="page-wrap">
      <AppBreadcrumb :items="crumbs" />

      <header class="opensource-index__head">
        <h1>{{ t('sections.opensource') }}</h1>
        <p>{{ results.length }} {{ t('projects.unit') }}</p>
      </header>

      <div class="opensource-toolbar">
        <label class="search">
          <span class="sr-only">{{ t('projects.search') }}</span>
          <input :value="query" type="search" :placeholder="t('projects.search')" autocomplete="off"
            @input="onQueryInput" />
        </label>
        <div class="chips" role="tablist">
          <button v-for="item in tagOptions" :key="item" type="button" role="tab"
            :aria-selected="activeTag === item" :class="{ active: activeTag === item }" @click="selectTag(item)">
            {{ item === 'all' ? t('projects.all') : item }}
          </button>
        </div>
      </div>

      <div v-if="results.length" class="card-grid">
        <ProjectCard v-for="project in results" :key="project.id" :project="project" />
      </div>
      <p v-else class="empty">{{ t('projects.empty') }}</p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppBreadcrumb from '../components/AppBreadcrumb.vue'
import ProjectCard from '../components/ProjectCard.vue'
import { useProjectSearch, useProjectTags } from '../composables/useProjectSearch'
import { useI18n } from '../composables/useI18n'
import type { BreadcrumbItem } from '../types'

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const tags = useProjectTags()

const tagOptions = computed(() => ['all', ...tags.value])

/** 从地址栏读取标签；非法值回退到全部 */
const activeTag = computed(() => {
  const raw = route.query.tag
  return typeof raw === 'string' && tags.value.includes(raw) ? raw : 'all'
})

/** 搜索词与地址栏 q 同步 */
const query = computed(() => {
  const raw = route.query.q
  return typeof raw === 'string' ? raw : ''
})

const { results } = useProjectSearch(activeTag, query)

const crumbs = computed<BreadcrumbItem[]>(() => [
  { label: t('nav.home'), to: '/' },
  { label: t('sections.opensource') }
])

/** 写入搜索 query，不堆历史记录，保留当前标签 */
function onQueryInput(event: Event) {
  const value = (event.target as HTMLInputElement).value
  const nextQuery = { ...route.query }
  if (value.trim()) nextQuery.q = value
  else delete nextQuery.q
  router.replace({ path: route.path, query: nextQuery })
}

/** 切换标签，保留当前搜索词 */
function selectTag(tag: string) {
  const nextQuery = { ...route.query }
  if (tag === 'all') delete nextQuery.tag
  else nextQuery.tag = tag
  router.push({ path: '/opensource', query: nextQuery })
}
</script>

<style scoped lang="less">
.opensource-index {
  padding: 20px 0 40px;
}

.opensource-index__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;

  h1 {
    font-size: 1.25rem;
    letter-spacing: -0.02em;
    color: var(--text-heading);
  }

  p {
    font-size: 0.8rem;
    color: var(--text-muted);
  }
}

.opensource-toolbar {
  display: grid;
  gap: 10px;
  margin-bottom: 14px;
}

.search input {
  width: 100%;
  height: 38px;
  padding: 0 12px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg-elevated);
  color: var(--text);
  font: inherit;
  font-size: 0.88rem;
  outline: none;

  &:focus {
    border-color: var(--accent);
  }

  &::placeholder {
    color: var(--text-muted);
  }
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;

  button {
    height: 30px;
    padding: 0 10px;
    border: 1px solid var(--border);
    border-radius: 999px;
    background: var(--bg-elevated);
    color: var(--text-secondary);
    font: inherit;
    font-size: 0.78rem;
    cursor: pointer;

    &.active,
    &:hover {
      border-color: var(--accent);
      color: var(--accent);
    }
  }
}

.empty {
  padding: 20px 0 12px;
  font-size: 0.88rem;
  color: var(--text-muted);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  border: 0;
}
</style>
