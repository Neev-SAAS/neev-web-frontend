import { ref, onMounted } from 'vue'
import { useForm, useField } from 'vee-validate'
import axios from 'axios'
import { logInfo, logError, incrementCounter, trackSpan } from '@/lib/otel'

export function useForgotPassword() {
  const isLoading = ref(false)
  const isSuccess = ref(false)
  const showErrorToast = ref(false)
  const errorMessage = ref('')

  onMounted(() => {
    document.documentElement.classList.remove('dark')
    logInfo('User visited Forgot Password page')
    incrementCounter('enterprise.auth.forgot_password_visits', 1, 'Total visits to forgot password page')
  })

  const { handleSubmit, errors } = useForm({
    initialValues: {
      email: '',
    },
    validationSchema: {
      email(value: string) {
        if (!value) return 'Email is required'
        const regex = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,4}$/i
        if (!regex.test(value)) return 'Please enter a valid email address'
        return true
      }
    }
  })

  const { value: email } = useField<string>('email')

  const handleResetPassword = handleSubmit(async (values) => {
    isLoading.value = true
    showErrorToast.value = false
    errorMessage.value = ''
    isSuccess.value = false

    incrementCounter('enterprise.auth.reset_password_attempts', 1, 'Total reset password attempts', { email: values.email })
    logInfo('User requested a password reset link', { email: values.email })

    try {
      await trackSpan('auth.reset-password', async (span) => {
        span.setAttribute('user.email', values.email)
        
        await axios.post('/api/auth/reset-password', {
          email: values.email,
        })
        isSuccess.value = true
        logInfo('Password reset instructions successfully sent', { email: values.email })
        incrementCounter('enterprise.auth.reset_password_success', 1, 'Total successful reset requests', { email: values.email })
      })
    } catch (err: any) {
      let msg = ''
      if (err.response && err.response.data) {
        const data = err.response.data
        msg = data.error || data.message || 'Failed to send reset link'
      } else {
        msg = err.message || 'An error occurred. Please try again'
      }
      errorMessage.value = msg
      showErrorToast.value = true
      
      logError('Password reset request failed', err, { email: values.email, error: msg })
      incrementCounter('enterprise.auth.reset_password_failure', 1, 'Total failed reset requests', { email: values.email, error: msg })
    } finally {
      isLoading.value = false
    }
  })

  return {
    email,
    isLoading,
    isSuccess,
    showErrorToast,
    errorMessage,
    handleResetPassword,
    errors,
  }
}
