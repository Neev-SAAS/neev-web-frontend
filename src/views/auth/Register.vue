<script setup lang="ts">
import { LayoutDashboard } from 'lucide-vue-next'
import { Button, Card, CardContent, CardFooter, Input, Label } from '@/components/ui'
import { useRegister } from '@/composables/useRegister'

const {
  firstName,
  lastName,
  email,
  password,
  confirmPassword,
  agreeToTerms,
  isLoading,
  showErrorToast,
  errorMessage,
  handleRegister,
  errors,
} = useRegister()
</script>

<template>
  <div class="min-h-screen bg-slate-50 flex items-center justify-center p-4">
    <div class="w-full max-w-xl space-y-8">
      <div class="text-center">
        <div class="mx-auto w-12 h-12 rounded-xl bg-indigo-600 flex items-center justify-center shadow-lg mb-6">
          <LayoutDashboard class="w-7 h-7 text-white" />
        </div>
        <h1 class="text-3xl font-bold tracking-tight text-slate-900">Create an account</h1>
        <p class="text-slate-500 mt-2">Start your 14-day free trial today.</p>
      </div>

      <Card class="border-0 shadow-xl overflow-hidden">
        <CardContent class="pt-8 px-8">
          <form @submit.prevent="handleRegister" novalidate class="space-y-6">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div class="space-y-2">
                <Label for="firstName" :class="errors.firstName ? 'text-destructive' : ''">First name</Label>
                <Input 
                  id="firstName" 
                  v-model="firstName" 
                  placeholder="Jane" 
                  :disabled="isLoading" 
                  autocomplete="given-name" 
                  :class="errors.firstName ? 'border-destructive focus-visible:ring-destructive' : ''"
                />
                <span v-if="errors.firstName" class="text-xs text-destructive block mt-1">{{ errors.firstName }}</span>
              </div>
              <div class="space-y-2">
                <Label for="lastName" :class="errors.lastName ? 'text-destructive' : ''">Last name</Label>
                <Input 
                  id="lastName" 
                  v-model="lastName" 
                  placeholder="Doe" 
                  :disabled="isLoading" 
                  autocomplete="family-name" 
                  :class="errors.lastName ? 'border-destructive focus-visible:ring-destructive' : ''"
                />
                <span v-if="errors.lastName" class="text-xs text-destructive block mt-1">{{ errors.lastName }}</span>
              </div>
            </div>

            <div class="space-y-2">
              <Label for="email" :class="errors.email ? 'text-destructive' : ''">Email address</Label>
              <Input 
                id="email" 
                type="email" 
                v-model="email" 
                placeholder="jane@example.com" 
                :disabled="isLoading" 
                autocomplete="email" 
                :class="errors.email ? 'border-destructive focus-visible:ring-destructive' : ''"
              />
              <span v-if="errors.email" class="text-xs text-destructive block mt-1">{{ errors.email }}</span>
            </div>

            <div class="space-y-2">
              <Label for="password" :class="errors.password ? 'text-destructive' : ''">Password</Label>
              <Input 
                id="password" 
                type="password" 
                v-model="password" 
                :disabled="isLoading" 
                autocomplete="new-password" 
                :class="errors.password ? 'border-destructive focus-visible:ring-destructive' : ''"
              />
              <span v-if="errors.password" class="text-xs text-destructive block mt-1">{{ errors.password }}</span>
            </div>

            <div class="space-y-2">
              <Label for="confirmPassword" :class="errors.confirmPassword ? 'text-destructive' : ''">Confirm Password</Label>
              <Input 
                id="confirmPassword" 
                type="password" 
                v-model="confirmPassword" 
                :disabled="isLoading" 
                autocomplete="new-password" 
                :class="errors.confirmPassword ? 'border-destructive focus-visible:ring-destructive' : ''"
              />
              <span v-if="errors.confirmPassword" class="text-xs text-destructive block mt-1">{{ errors.confirmPassword }}</span>
            </div>

            <div class="space-y-2">
              <div class="flex items-center space-x-2">
                <input 
                  id="terms" 
                  type="checkbox" 
                  v-model="agreeToTerms"
                  class="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-600 cursor-pointer"
                  :disabled="isLoading"
                />
                <Label for="terms" class="text-sm font-normal text-slate-500 cursor-pointer">
                  I agree to the <a href="#" class="text-indigo-600 hover:underline">Terms of Service</a> and <a href="#" class="text-indigo-600 hover:underline">Privacy Policy</a>.
                </Label>
              </div>
              <span v-if="errors.agreeToTerms" class="text-xs text-destructive block mt-1">{{ errors.agreeToTerms }}</span>
            </div>

            <Button type="submit" :disabled="isLoading" class="w-full h-11 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold">
              <span v-if="isLoading">Creating Account...</span>
              <span v-else>Create Account</span>
            </Button>
          </form>
        </CardContent>
        <CardFooter class="bg-slate-50/50 justify-center border-t border-slate-100 p-6 mt-8">
          <p class="text-sm text-slate-600">
            Already have an account? 
            <router-link to="/login" class="font-semibold text-indigo-600 hover:text-indigo-500">Log in</router-link>
          </p>
        </CardFooter>
      </Card>
    </div>

    <!-- Toast Popup for registration error -->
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