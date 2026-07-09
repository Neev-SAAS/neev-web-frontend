<script setup lang="ts">
import { Mail, ArrowLeft, LayoutDashboard } from 'lucide-vue-next'
import { Button, Card, CardContent, CardFooter } from '@/components/ui'
import { useVerifyEmail } from '@/composables/useVerifyEmail'

const { goToLogin } = useVerifyEmail()
</script>

<template>
  <div class="min-h-screen bg-slate-50 flex items-center justify-center p-4">
    <div class="w-full max-w-md space-y-8">
      <div class="text-center">
        <div class="mx-auto w-12 h-12 rounded-xl bg-indigo-600 flex items-center justify-center shadow-lg mb-6">
          <LayoutDashboard class="w-7 h-7 text-white" />
        </div>
        <h1 class="text-3xl font-bold tracking-tight text-slate-900">Verify your email</h1>
        <p class="text-slate-500 mt-2">Almost there! Let's get your account verified.</p>
      </div>

      <Card class="border-0 shadow-xl overflow-hidden bg-white">
        <CardContent class="pt-8 px-8 flex flex-col items-center">
          <div class="w-16 h-16 rounded-full bg-indigo-50 flex items-center justify-center mb-6">
            <Mail class="w-8 h-8 text-indigo-600" />
          </div>
          
          <div class="text-center space-y-4 w-full">
            <p class="text-slate-600 text-sm leading-relaxed">
              Thank you for registering! We have sent a verification link to your email address. 
              Please check your inbox and click the link to verify your account.
            </p>
            <p class="text-xs text-slate-400">
              Didn't receive the email? Please check your spam folder or try registering again.
            </p>
          </div>

          <Button 
            @click="goToLogin" 
            class="w-full h-11 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold flex items-center justify-center gap-2 mt-8"
          >
            <ArrowLeft class="w-4 h-4" />
            Back to Login
          </Button>
        </CardContent>
        <CardFooter class="bg-slate-50/50 justify-center border-t border-slate-100 p-6 mt-8">
          <p class="text-sm text-slate-600">
            Already verified? 
            <router-link to="/login" class="font-semibold text-indigo-600 hover:text-indigo-500">Log in</router-link>
          </p>
        </CardFooter>
      </Card>
    </div>
  </div>
</template>
