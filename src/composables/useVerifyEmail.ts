import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { logInfo, incrementCounter } from '@/lib/otel'

export function useVerifyEmail() {
  const router = useRouter()

  onMounted(() => {
    document.documentElement.classList.remove('dark')
    logInfo('User visited Verify Email page')
    incrementCounter('enterprise.auth.verify_email_visits', 1, 'Total visits to verify email page')
  })

  function goToLogin() {
    logInfo('User clicked go to login on Verify Email page')
    router.push('/login')
  }

  return {
    goToLogin,
  }
}
