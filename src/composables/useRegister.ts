import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useForm, useField } from 'vee-validate'
import axios from 'axios'

export function useRegister() {
  const router = useRouter()
  const isLoading = ref(false)
  const showErrorToast = ref(false)
  const errorMessage = ref('')

  onMounted(() => {
    document.documentElement.classList.remove('dark')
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
    
    try {
      await axios.post('/api/auth/register', {
        firstName: values.firstName,
        lastName: values.lastName,
        email: values.email,
        password: values.password,
      })

      // Success! Redirect to verify email message page
      router.push('/verify-email')
    } catch (err: any) {
      if (err.response && err.response.data) {
        const data = err.response.data
        errorMessage.value = data.error || data.message || 'Registration failed'
      } else {
        errorMessage.value = err.message || 'An error occurred during registration'
      }
      showErrorToast.value = true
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
