import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useForm, useField } from 'vee-validate'
import axios from 'axios'
import { useAuthStore } from '@/stores/auth'
import { logInfo, logError, incrementCounter, trackSpan } from '@/lib/otel'

export function useLogin() {
  const router = useRouter()
  const authStore = useAuthStore()
  const isLoading = ref(false)
  const showErrorToast = ref(false)
  const errorMessage = ref('')

  onMounted(() => {
    document.documentElement.classList.remove('dark')
    logInfo('User visited Login page')
    incrementCounter('enterprise.auth.login_visits', 1, 'Total visits to login page')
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
    
    // Increment telemetry login attempt counter
    incrementCounter('enterprise.auth.login_attempts', 1, 'Total login attempts initiated', { email: values.email })
    logInfo('User initiated login attempt', { email: values.email })

    try {
      // Track login API via trace span
      await trackSpan('auth.login', async (span) => {
        span.setAttribute('user.email', values.email)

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
        
        logInfo('User successfully logged in', { email: values.email })
        incrementCounter('enterprise.auth.login_success', 1, 'Total successful logins', { email: values.email })
        
        router.push('/dashboard')
      }, { 'auth.flow': 'credentials' })

    } catch (err: any) {
      let isVerifiedError = false
      let msg = ''

      if (err.response && err.response.data) {
        const data = err.response.data
        if (data.email_verified === false && data.redirect) {
          logInfo('Login redirected - email verification required', { email: values.email })
          router.push(data.redirect)
          return
        }
        msg = data.error || data.message || 'Login failed'
      } else {
        msg = err.message || 'An error occurred during login'
      }

      errorMessage.value = msg
      showErrorToast.value = true

      // Log error & count failures
      logError('User login attempt failed', err, { email: values.email, reason: msg })
      incrementCounter('enterprise.auth.login_failure', 1, 'Total failed logins', { email: values.email, reason: msg })
    } finally {
      isLoading.value = false
    }
  })

  const handleSocialLogin = (provider: 'google' | 'linkedin') => {
    logInfo(`User initiated social login with ${provider}`, { provider })
    incrementCounter(`enterprise.auth.social_login_attempts`, 1, 'Total social login attempts', { provider })
    
    // Persist social login intent in localStorage
    try {
      localStorage.setItem('login_method', 'social')
    } catch (e) {}

    // Redirect to backend connect endpoint
    window.location.href = `/api/auth/connect/${provider}`
  }

  return {
    email,
    password,
    isLoading,
    showErrorToast,
    errorMessage,
    handleLogin,
    handleSocialLogin,
    errors,
  }
}
