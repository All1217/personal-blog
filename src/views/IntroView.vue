<template>
  <section class="intro-page">
    <div class="page-wrap">
      <AppBreadcrumb :items="crumbs" />
      <ProfileIntro embedded />
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AppBreadcrumb from '../components/AppBreadcrumb.vue'
import ProfileIntro from '../components/ProfileIntro.vue'
import { useI18n } from '../composables/useI18n'
import type { BreadcrumbItem } from '../types'

const { t } = useI18n()

const crumbs = computed<BreadcrumbItem[]>(() => [
  { label: t('nav.home'), to: '/' },
  { label: t('nav.intro') }
])
</script>

<style scoped lang="less">
.intro-page {
  padding: 20px 0 40px;
}
</style>
