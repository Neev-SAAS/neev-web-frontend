<script setup lang="ts">
import { useRouter } from 'vue-router'
import { AlertTriangle } from 'lucide-vue-next'
import { Button, Card, CardContent } from '@/components/ui'

const router = useRouter()

function goHome() {
  router.push('/dashboard')
}
</script>

<template>
  <div id="not-found-page" class="min-h-screen bg-slate-50 flex items-center justify-center p-4">
    <div class="w-full max-w-md space-y-8">
      <div class="text-center">
        <div class="mx-auto w-16 h-16 rounded-full bg-red-50 flex items-center justify-center text-red-500 shadow-sm mb-6">
          <AlertTriangle class="w-8 h-8" />
        </div>
        <h1 class="text-4xl font-extrabold tracking-tight text-slate-900">404</h1>
        <h2 class="text-2xl font-bold text-slate-800 mt-2">Page Not Found</h2>
        <p class="text-slate-500 mt-2">The page you are looking for does not exist or has been moved.</p>
      </div>

      <Card class="border-0 shadow-xl overflow-hidden bg-white">
        <CardContent class="pt-8 pb-8 px-8 text-center space-y-4">
          <p class="text-sm text-slate-500">
            If you are trying to access a verification link directly, please use the links provided during your signup process.
          </p>
          <Button id="back-home-btn" @click="goHome" class="w-full h-11 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold">
            Go to Home
          </Button>
        </CardContent>
      </Card>
    </div>
  </div>
</template>
