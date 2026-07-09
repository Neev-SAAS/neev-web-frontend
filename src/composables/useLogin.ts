import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useForm, useField } from 'vee-validate'
import axios from 'axios'
import { useAuthStore } from '@/stores/auth'

export function useLogin() {
  const router = useRouter()
  const authStore = useAuthStore()
  const isLoading = ref(false)
  const showErrorToast = ref(false)
  const errorMessage = ref('')

  onMounted(() => {
    document.documentElement.classList.remove('dark')
  })

  const { handleSubmit, errors } = useForm({
    initialValues: {
      email: '',
      password: '',
    },
    validationSchema: {
      email(value: string) {
        if (!value) return 'Email is required'
        const regex = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,4}$/i
        if (!regex.test(value)) return 'Please enter a valid email address'
        return true
      },
      password(value: string) {
        if (!value) return 'Password is required'
        if (value.length < 6) return 'Password must be at least 6 characters'
        return true
      }
    }
  })

  const { value: email } = useField<string>('email')
  const { value: password } = useField<string>('password')

  const handleLogin = handleSubmit(async (values) => {
    isLoading.value = true
    showErrorToast.value = false
    errorMessage.value = ''
    
    try {
      const response = await axios.post('/api/auth/login', {
        email: values.email,
        password: values.password,
      })

      const data = response.data
      const token = data?.access_token || data?.accessToken || data?.token || data?.id_token || data?.idToken

      if (token) {
        try {
          localStorage.setItem('access_token', token)
        } catch (e) {}
      }

      // Use Pinia authStore to manage login state and user details extraction
      authStore.login(token)

      router.push('/dashboard')
    } catch (err: any) {
      if (err.response && err.response.data) {
        const data = err.response.data
        if (data.email_verified === false && data.redirect) {
          router.push(data.redirect)
          return
        }
        errorMessage.value = data.error || data.message || 'Login failed'
      } else {
        errorMessage.value = err.message || 'An error occurred during login'
      }
      showErrorToast.value = true
    } finally {
      isLoading.value = false
    }
  })

  return {
    email,
    password,
    isLoading,
    showErrorToast,
    errorMessage,
    handleLogin,
    errors,
  }
}