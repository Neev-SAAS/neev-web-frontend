<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import DashboardLayout from './layouts/DashboardLayout.vue'

const route = useRoute()

const layout = computed(() => {
  if (route.meta.layout === 'DashboardLayout') {
    return DashboardLayout
  }
  return null
})
</script>

<template>
  <component :is="layout" v-if="layout">
    <router-view />
  </component>
  <router-view v-else />
</template>
