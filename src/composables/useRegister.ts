import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useForm, useField } from 'vee-validate'
import axios from 'axios'
import { logInfo, logError, incrementCounter, trackSpan } from '@/lib/otel'

export function useRegister() {
  const router = useRouter()
  const isLoading = ref(false)
  const showErrorToast = ref(false)
  const errorMessage = ref('')

  onMounted(() => {
    document.documentElement.classList.remove('dark')
    logInfo('User visited Register page')
    incrementCounter('enterprise.auth.register_visits', 1, 'Total visits to register page')
  })

  const { handleSubmit, errors } = useForm({
    initialValues: {
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      confirmPassword: '',
      agreeToTerms: false,
    },
    validationSchema: {
      firstName(value: string) {
        if (!value || !value.trim()) return 'First name is required'
        return true
      },
      lastName(value: string) {
        if (!value || !value.trim()) return 'Last name is required'
        return true
      },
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
      },
      confirmPassword(value: string) {
        if (!value) return 'Please confirm your password'
        if (value !== password.value) return 'Passwords do not match'
        return true
      },
      agreeToTerms(value: boolean) {
        if (!value) return 'You must agree to the terms and conditions'
        return true
      }
    }
  })

  const { value: firstName } = useField<string>('firstName')
  const { value: lastName } = useField<string>('lastName')
  const { value: email } = useField<string>('email')
  const { value: password } = useField<string>('password')
  const { value: confirmPassword } = useField<string>('confirmPassword')
  const { value: agreeToTerms } = useField<boolean>('agreeToTerms')

  const handleRegister = handleSubmit(async (values) => {
    isLoading.value = true
    showErrorToast.value = false
    errorMessage.value = ''
    
    incrementCounter('enterprise.auth.register_attempts', 1, 'Total registration attempts initiated', { email: values.email })
    logInfo('User initiated registration attempt', { email: values.email })

    try {
      await trackSpan('auth.register', async (span) => {
        span.setAttribute('user.email', values.email)
        span.setAttribute('user.firstName', values.firstName)
        span.setAttribute('user.lastName', values.lastName)

        await axios.post('/api/auth/register', {
          firstName: values.firstName,
          lastName: values.lastName,
          email: values.email,
          password: values.password,
        })

        logInfo('User successfully registered, pending email verification', { email: values.email })
        incrementCounter('enterprise.auth.register_success', 1, 'Total successful registrations', { email: values.email })

        // Success! Redirect to verify email message page
        router.push('/verify-email')
      }, { 'auth.flow': 'registration' })
    } catch (err: any) {
      let msg = ''
      if (err.response && err.response.data) {
        const data = err.response.data
        msg = data.error || data.message || 'Registration failed'
      } else {
        msg = err.message || 'An error occurred during registration'
      }
      errorMessage.value = msg
      showErrorToast.value = true

      logError('User registration attempt failed', err, { email: values.email, reason: msg })
      incrementCounter('enterprise.auth.register_failure', 1, 'Total failed registrations', { email: values.email, reason: msg })
    } finally {
      isLoading.value = false
    }
  })

  return {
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
  }
}
