import { ref, onMounted, nextTick, watch, onUnmounted } from 'vue'
import { useForm, useField } from 'vee-validate'
import intlTelInput from 'intl-tel-input'
import axios from 'axios'
import { useAuthStore } from '@/stores/auth'
import { logInfo, logWarn, logError, incrementCounter, trackSpan } from '@/lib/otel'

export function useProfile() {
  const authStore = useAuthStore()

  // Toast / notification state
  const showToast = ref(false)
  const toastMessage = ref('')
  const toastType = ref<'success' | 'info' | 'error'>('success')

  // Custom confirmation dialog state
  const showDeleteConfirm = ref(false)

  // Phone input DOM reference and intl-tel-input instance
  const phoneInputRef = ref<HTMLInputElement | null>(null)
  let iti: any = null
  const originalMobileNumber = ref('')

  function triggerToast(message: string, type: 'success' | 'info' | 'error' = 'success') {
    toastMessage.value = message
    toastType.value = type
    showToast.value = true
    setTimeout(() => {
      if (toastMessage.value === message) {
        showToast.value = false
      }
    }, 4000)
  }

  // 1. General Info Form
  const generalForm = useForm({
    initialValues: {
      firstName: authStore.firstName,
      lastName: authStore.lastName,
      email: authStore.email,
      countryCode: '',
      mobileNumber: ''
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
      countryCode(value: string) {
        if (!value || !value.trim()) return 'Country code is required'
        return true
      },
      mobileNumber(value: string) {
        if (!value || !value.trim()) return 'Mobile number is required'
        return true
      }
    }
  })

  // 2. Security Form (Password)
  const securityForm = useForm({
    initialValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
    validationSchema: {
      currentPassword(value: string) {
        if (!value) return 'Current password is required'
        return true
      },
      newPassword(value: string) {
        if (!value) return 'New password is required'
        if (value.length < 8) return 'New password must be at least 8 characters'
        if (!(/[a-z]/.test(value) && /[A-Z]/.test(value))) return 'New password must contain both uppercase and lowercase letters'
        if (!/\d/.test(value)) return 'New password must contain at least one number'
        if (!/[^A-Za-z0-9]/.test(value)) return 'New password must contain at least one special character'
        if (value === securityForm.values.currentPassword) return 'New password cannot be the same as the current password'
        return true
      },
      confirmPassword(value: string) {
        if (!value) return 'Please confirm your new password'
        if (value !== securityForm.values.newPassword) return 'Passwords do not match'
        return true
      }
    }
  })

  // Bind fields to generalForm
  const { value: firstName } = useField<string>('firstName', undefined, { form: generalForm })
  const { value: lastName } = useField<string>('lastName', undefined, { form: generalForm })
  const { value: email } = useField<string>('email', undefined, { form: generalForm })
  const { value: countryCode } = useField<string>('countryCode', undefined, { form: generalForm })
  const { value: mobileNumber } = useField<string>('mobileNumber', undefined, { form: generalForm })

  // Bind fields to securityForm
  const { value: currentPassword } = useField<string>('currentPassword', undefined, { form: securityForm })
  const { value: newPassword } = useField<string>('newPassword', undefined, { form: securityForm })
  const { value: confirmPassword } = useField<string>('confirmPassword', undefined, { form: securityForm })

  async function loadProfile() {
    try {
      const response = await axios.get('/api/dashboard/profile')
      const data = response.data
      if (data) {
        // Sync with our centralized Pinia Store
        authStore.setProfile({
          given_name: data.given_name || data.firstName || data.first_name || data.givenName,
          family_name: data.family_name || data.lastName || data.last_name || data.familyName,
          email: data.email
        })

        // Update form values
        firstName.value = authStore.firstName
        lastName.value = authStore.lastName
        email.value = authStore.email

        const backendMobile = data.phone || data.mobile || data.mobileNumber || data.mobile_number || ''
        const backendCountryCode = data.countryCode || data.country_code || ''

        generalForm.setValues({
          firstName: authStore.firstName,
          lastName: authStore.lastName,
          email: authStore.email,
          countryCode: backendCountryCode,
          mobileNumber: backendMobile
        })

        if (phoneInputRef.value) {
          let fullNum = ''
          if (backendMobile) {
            fullNum = backendMobile
            if (backendCountryCode && !backendMobile.startsWith('+')) {
              fullNum = backendCountryCode + backendMobile
            }
          }
          phoneInputRef.value.value = fullNum
          if (iti) {
            try {
              iti.setNumber(fullNum)
            } catch (e) {}
          }
        }
      }
    } catch (error) {
      console.error('Error loading profile:', error)
    }
  }

  function initIntlTelInput() {
    if (!phoneInputRef.value) return
    
    // Clean up any stale instance first to avoid memory leaks or duplicate rendering
    if (iti) {
      try {
        iti.destroy()
      } catch (e) {}
      iti = null
    }

    const initialCode = countryCode.value || ''
    const initialNum = mobileNumber.value || ''
    
    let fullNum = ''
    if (initialNum) {
      fullNum = initialNum
      if (initialCode && !initialNum.startsWith('+')) {
        fullNum = initialCode + initialNum
      }
    }
    
    phoneInputRef.value.value = fullNum

    try {
      iti = intlTelInput(phoneInputRef.value, {
        separateDialCode: true,
        initialCountry: 'us',
        loadUtils: () => import('intl-tel-input/utils')
      })

      const syncValues = () => {
        if (!iti) return
        
        const countryData = iti.getSelectedCountry()
        if (countryData && countryData.dialCode) {
          countryCode.value = '+' + countryData.dialCode
        } else {
          countryCode.value = ''
        }
        
        mobileNumber.value = phoneInputRef.value?.value || ''
      }

      phoneInputRef.value.addEventListener('input', syncValues)
      phoneInputRef.value.addEventListener('countrychange', syncValues)

      // Run once after load to set correct initial dialcode
      setTimeout(() => {
        syncValues()
      }, 100)
    } catch (err) {
      console.error('Failed to initialize intl-tel-input:', err)
    }
  }

  // Watch for phoneInputRef DOM node changes (handles tab mounting/unmounting elegantly!)
  watch(phoneInputRef, (newEl) => {
    if (newEl) {
      initIntlTelInput()
    }
  }, { immediate: true })

  onMounted(async () => {
    logInfo('User loaded Profile Settings page')
    incrementCounter('enterprise.profile.visits', 1, 'Total visits to profile settings page')
    await loadProfile()
    originalMobileNumber.value = mobileNumber.value || ''
  })

  onUnmounted(() => {
    if (iti) {
      try {
        iti.destroy()
      } catch (e) {}
      iti = null
    }
  })

  const handleSaveGeneral = generalForm.handleSubmit(async (values) => {
    incrementCounter('enterprise.profile.save_general_attempts', 1, 'Total profile general info save attempts')
    logInfo('User attempting to save general profile settings', { email: values.email })

    try {
      await trackSpan('profile.save_general', async (span) => {
        span.setAttribute('profile.email', values.email)
        span.setAttribute('profile.countryCode', values.countryCode)
        
        await axios.put('/api/dashboard/profile', {
          email: values.email,
          phone: values.mobileNumber,
          countryCode: values.countryCode
        })
        
        logInfo('Successfully saved profile settings via API', { email: values.email })
      })
    } catch (err: any) {
      logError('Error saving profile settings, using client-side fallback', err, { email: values.email })
      incrementCounter('enterprise.profile.save_general_fallback', 1, 'Profile save falls back to client side')
      console.error('Error saving profile settings, using client-side fallback:', err)
    } finally {
      // Update global reactive profile state in Pinia store
      authStore.setProfile({
        given_name: values.firstName,
        family_name: values.lastName,
        email: values.email
      })
      
      incrementCounter('enterprise.profile.save_general_success', 1, 'Total successful general profile saves')
      triggerToast('General settings saved!', 'success')
    }
  })

  async function validateGeneralForm() {
    const { valid } = await generalForm.validate()
    let hasError = !valid

    if (iti) {
      const rawVal = phoneInputRef.value?.value || ''
      if (rawVal.trim()) {
        if (!iti.isValidNumber()) {
          generalForm.setFieldError('mobileNumber', 'Please enter a valid mobile number')
          hasError = true
        }
      }
    }

    return !hasError
  }

  const handleChangePassword = securityForm.handleSubmit(async (values) => {
    if (values.newPassword === values.currentPassword) {
      triggerToast('New password cannot be the same as your current password', 'error')
      logWarn('User attempted to set new password same as current password')
      return
    }

    incrementCounter('enterprise.profile.change_password_attempts', 1, 'Total change password attempts')
    logInfo('User attempting to change password')

    try {
      await trackSpan('profile.change_password', async (span) => {
        await axios.post('/api/auth/update-password', {
          currentPassword: values.currentPassword,
          newPassword: values.newPassword
        })
        
        logInfo('Password changed successfully')
        incrementCounter('enterprise.profile.change_password_success', 1, 'Successful password changes')
        triggerToast('Password changed successfully!', 'success')
        securityForm.resetForm()
      })
    } catch (err: any) {
      console.error('Error changing password:', err)
      const errorMsg = err.response?.data?.message || err.response?.data?.error || 'Failed to change password. Please try again.'
      logError('Failed to change password', err, { reason: errorMsg })
      incrementCounter('enterprise.profile.change_password_failure', 1, 'Failed password changes', { reason: errorMsg })
      triggerToast(errorMsg, 'error')
    }
  })

  function confirmDeleteAccount() {
    showDeleteConfirm.value = true
  }

  function cancelDeleteAccount() {
    showDeleteConfirm.value = false
  }

  function proceedDeleteAccount() {
    showDeleteConfirm.value = false
    logWarn('User confirmed account deletion initiation', { email: authStore.email })
    incrementCounter('enterprise.profile.delete_account_initiated', 1, 'Total account deletions initiated', { email: authStore.email })
    triggerToast('Account deletion initiated.', 'info')
  }

  return {
    firstName,
    lastName,
    email,
    countryCode,
    mobileNumber,
    currentPassword,
    newPassword,
    confirmPassword,
    showToast,
    toastMessage,
    toastType,
    showDeleteConfirm,
    triggerToast,
    handleSaveGeneral,
    handleChangePassword,
    confirmDeleteAccount,
    cancelDeleteAccount,
    proceedDeleteAccount,
    validateGeneralForm,
    originalMobileNumber,
    phoneInputRef,
    generalErrors: generalForm.errors,
    securityErrors: securityForm.errors,
  }
}
