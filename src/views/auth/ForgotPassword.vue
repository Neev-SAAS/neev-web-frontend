<script setup lang="ts">
import { KeyRound, ArrowLeft, LayoutDashboard, CheckCircle } from 'lucide-vue-next'
import { Button, Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter, Input, Label } from '@/components/ui'
import { useForgotPassword } from '@/composables/useForgotPassword'

const {
  email,
  isLoading,
  isSuccess,
  showErrorToast,
  errorMessage,
  handleResetPassword,
  errors,
} = useForgotPassword()
</script>

<template>
  <div class="min-h-screen bg-slate-50 flex items-center justify-center p-4">
    <div class="w-full max-w-md space-y-8">
      <div class="text-center">
        <div class="mx-auto w-12 h-12 rounded-xl bg-indigo-600 flex items-center justify-center shadow-lg mb-6">
          <LayoutDashboard class="w-7 h-7 text-white" />
        </div>
        <h1 class="text-3xl font-bold tracking-tight text-slate-900">
          {{ isSuccess ? 'Check your email' : 'Forgot password?' }}
        </h1>
        <p class="text-slate-500 mt-2">
          {{ isSuccess ? 'We\'ve sent recovery instructions.' : 'No worries, we\'ll send you reset instructions.' }}
        </p>
      </div>

      <Card class="border-0 shadow-xl overflow-hidden bg-white">
        <!-- Form State -->
        <CardContent v-if="!isSuccess" class="pt-8 px-8">
          <div class="w-16 h-16 rounded-full bg-indigo-50 flex items-center justify-center mb-6 mx-auto">
            <KeyRound class="w-8 h-8 text-indigo-600" />
          </div>

          <form @submit.prevent="handleResetPassword" novalidate class="space-y-6">
            <div class="space-y-2">
              <Label for="email" :class="errors.email ? 'text-destructive' : ''">Email Address</Label>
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

            <Button type="submit" :disabled="isLoading" class="w-full h-11 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold">
              <span v-if="isLoading">Sending instructions...</span>
              <span v-else>Reset Password</span>
            </Button>
          </form>
        </CardContent>

        <!-- Success State -->
        <CardContent v-else class="pt-8 px-8 flex flex-col items-center">
          <div class="w-16 h-16 rounded-full bg-emerald-50 flex items-center justify-center mb-6">
            <CheckCircle class="w-8 h-8 text-emerald-600" />
          </div>

          <div class="text-center space-y-4 w-full">
            <p class="text-slate-600 text-sm leading-relaxed">
              We have sent a secure password reset link to <strong class="text-slate-800">{{ email }}</strong> if an account exists under that address. Please check your inbox and click the link to reset your password.
            </p>
            <p class="text-xs text-slate-400">
              The link will expire in 60 minutes. Be sure to check your spam folder if you do not receive it shortly.
            </p>
          </div>

          <router-link to="/login" class="w-full mt-8">
            <Button class="w-full h-11 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold flex items-center justify-center gap-2">
              <ArrowLeft class="w-4 h-4" />
              Back to Login
            </Button>
          </router-link>
        </CardContent>

        <!-- Card Footer -->
        <CardFooter class="bg-slate-50/50 justify-center border-t border-slate-100 p-6">
          <p class="text-sm text-slate-600">
            Remembered your password?
            <router-link to="/login" class="font-semibold text-indigo-600 hover:text-indigo-500">Log in</router-link>
          </p>
        </CardFooter>
      </Card>
    </div>

    <!-- Error Toast -->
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
