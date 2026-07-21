<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Linkedin, LayoutDashboard, AlertCircle } from 'lucide-vue-next'
import { Button, Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter, Input, Label } from '@/components/ui'
import { useLogin } from '@/composables/useLogin'

const {
  email,
  password,
  isLoading,
  showErrorToast,
  errorMessage,
  handleLogin,
  handleSocialLogin,
  errors,
} = useLogin()

const route = useRoute()
const router = useRouter()
const showExpiredAlert = ref(false)

onMounted(() => {
  if (route.query.expired === 'true') {
    showExpiredAlert.value = true
    
    // Cleanly clear the expired query parameter from the URL bar immediately
    const nextQuery = { ...route.query }
    delete nextQuery.expired
    router.replace({ path: route.path, query: nextQuery })

    // Also use native history API as a robust fallback to ensure it is immediately stripped from the window location
    try {
      const url = new URL(window.location.href)
      if (url.searchParams.has('expired')) {
        url.searchParams.delete('expired')
        window.history.replaceState(null, '', url.pathname + url.search)
      }
    } catch (e) {
      console.warn('Failed to strip expired query parameter from window location:', e)
    }
  }
})
</script>

<template>
  <div class="min-h-screen bg-slate-50 flex items-center justify-center p-4">
    <div class="w-full max-w-md space-y-8">
      <!-- Session Expired Alert -->
      <Transition
        enter-active-class="transform ease-out duration-300 transition"
        enter-from-class="translate-y-2 opacity-0"
        enter-to-class="translate-y-0 opacity-100"
        leave-active-class="transition ease-in duration-200"
        leave-from-class="opacity-100"
        leave-to-class="opacity-0"
      >
        <div v-if="showExpiredAlert" class="bg-indigo-50/70 dark:bg-indigo-950/25 border-l-4 border-indigo-500 dark:border-indigo-600 p-4 rounded-r-lg shadow-sm flex items-start gap-3 transition-all duration-300">
          <AlertCircle class="h-5 w-5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5 animate-pulse" />
          <div class="flex-1">
            <h3 class="text-sm font-bold text-indigo-600 dark:text-indigo-400">Session Expired</h3>
            <p class="text-xs text-indigo-600 dark:text-indigo-400 mt-0.5 leading-relaxed">
              Your login session has expired due to inactivity or security timeout. Please sign in again to access your dashboard safely.
            </p>
          </div>
          <button @click="showExpiredAlert = false" class="text-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors">
            <svg class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
              <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
            </svg>
          </button>
        </div>
      </Transition>

      <div class="text-center">
        <div class="mx-auto w-12 h-12 rounded-xl bg-indigo-600 flex items-center justify-center shadow-lg mb-6">
          <LayoutDashboard class="w-7 h-7 text-white" />
        </div>
        <h1 class="text-3xl font-bold tracking-tight text-slate-900">Welcome back</h1>
        <p class="text-slate-500 mt-2">Enter your credentials to access your account.</p>
      </div>

      <Card class="border-0 shadow-xl overflow-hidden">
        <CardContent class="pt-8 px-8">
          <form @submit.prevent="handleLogin" novalidate class="space-y-6">
            <div class="space-y-2">
              <Label for="email" :class="errors.email ? 'text-destructive' : ''">Email</Label>
              <Input 
                id="email" 
                type="email" 
                placeholder="name@example.com" 
                v-model="email" 
                :disabled="isLoading"
                autocomplete="email"
                :class="errors.email ? 'border-destructive focus-visible:ring-destructive' : ''"
              />
              <span v-if="errors.email" class="text-xs text-destructive block mt-1">{{ errors.email }}</span>
            </div>
            <div class="space-y-2">
              <div class="flex items-center justify-between">
                <Label for="password" :class="errors.password ? 'text-destructive' : ''">Password</Label>
                <router-link to="/forgot-password" class="text-sm font-medium text-indigo-600 hover:text-indigo-500">Forgot password?</router-link>
              </div>
              <Input 
                id="password" 
                type="password" 
                v-model="password" 
                :disabled="isLoading"
                autocomplete="current-password"
                :class="errors.password ? 'border-destructive focus-visible:ring-destructive' : ''"
              />
              <span v-if="errors.password" class="text-xs text-destructive block mt-1">{{ errors.password }}</span>
            </div>
            <Button type="submit" :disabled="isLoading" class="w-full h-11 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold">
              <span v-if="isLoading">Signing In...</span>
              <span v-else>Sign In</span>
            </Button>
          </form>

          <div class="mt-8 relative">
            <div class="absolute inset-0 flex items-center">
              <div class="w-full border-t border-slate-200"></div>
            </div>
            <div class="relative flex justify-center text-sm uppercase">
              <span class="bg-white px-4 text-slate-500 font-medium">Or continue with</span>
            </div>
          </div>

          <div class="mt-8 grid grid-cols-2 gap-4">
            <Button 
              type="button" 
              variant="outline" 
              class="h-11 gap-2 border-slate-200 hover:bg-slate-50"
              @click="handleSocialLogin('google')"
            >
              <svg class="h-5 w-5" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
              </svg>
              Google
            </Button>
            <Button 
              type="button" 
              variant="outline" 
              class="h-11 gap-2 border-slate-200 hover:bg-slate-50 text-[#0077B5] hover:text-[#0077B5]/90"
              @click="handleSocialLogin('linkedin')"
            >
              <Linkedin class="h-5 w-5 fill-current" />
              LinkedIn
            </Button>
          </div>
        </CardContent>
        <CardFooter class="bg-slate-50/50 justify-center border-t border-slate-100 p-6 mt-8">
          <p class="text-sm text-slate-600">
            Don't have an account? 
            <router-link to="/register" class="font-semibold text-indigo-600 hover:text-indigo-500">Sign up</router-link>
          </p>
        </CardFooter>
      </Card>
    </div>

    <!-- Toast Popup for login error -->
    <Transition
      enter-active-class="transform ease-out duration-300 transition"
      enter-from-class="translate-y-2 opacity-0 sm:translate-y-0 sm:translate-x-2"
      enter-to-class="translate-y-0 opacity-100 sm:translate-x-0"
      leave-active-class="transition ease-in duration-100"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div v-if="showErrorToast" class="fixed bottom-5 right-5 z-[9999] max-w-sm w-full bg-destructive text-destructive-foreground shadow-lg rounded-lg pointer-events-auto border border-destructive/20 overflow-hidden">
        <div class="p-4">
          <div class="flex items-start">
            <div class="flex-shrink-0">
              <!-- Warning icon -->
              <svg class="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
              </svg>
            </div>
            <div class="ml-3 w-0 flex-1 pt-0.5">
              <p class="text-sm font-semibold text-white">{{ errorMessage }}</p>
            </div>
            <div class="ml-4 flex flex-shrink-0">
              <button @click="showErrorToast = false" class="inline-flex rounded-md text-white/80 hover:text-white focus:outline-none">
                <span class="sr-only">Close</span>
                <svg class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>
