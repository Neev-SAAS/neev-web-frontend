import { onMounted } from 'vue'
import { useRouter } from 'vue-router'

export function useVerifyEmail() {
  const router = useRouter()

  onMounted(() => {
    document.documentElement.classList.remove('dark')
  })

  function goToLogin() {
    router.push('/login')
  }

  return {
    goToLogin,
  }
}
