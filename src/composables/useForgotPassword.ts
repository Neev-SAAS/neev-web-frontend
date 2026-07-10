import { ref, onMounted } from 'vue'
import { useForm, useField } from 'vee-validate'
import axios from 'axios'

export function useForgotPassword() {
  const isLoading = ref(false)
  const isSuccess = ref(false)
  const showErrorToast = ref(false)
  const errorMessage = ref('')

  onMounted(() => {
    document.documentElement.classList.remove('dark')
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

    try {
      await axios.post('/api/auth/reset-password', {
        email: values.email,
      })
      isSuccess.value = true
    } catch (err: any) {
      if (err.response && err.response.data) {
        const data = err.response.data
        errorMessage.value = data.error || data.message || 'Failed to send reset link'
      } else {
        errorMessage.value = err.message || 'An error occurred. Please try again'
      }
      showErrorToast.value = true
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
