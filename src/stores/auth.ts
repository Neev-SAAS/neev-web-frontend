import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import axios from 'axios'
import { getCookie, decodeJwt, getAuthToken } from '@/lib/authHelpers'

export const useAuthStore = defineStore('auth', () => {
  const firstName = ref('')
  const lastName = ref('')
  const email = ref('')
  const isLoggedInState = ref(false)

  const fullName = computed(() => `${firstName.value} ${lastName.value}`)

  function setProfile(data: { 
    given_name?: string; 
    firstName?: string; 
    first_name?: string; 
    givenName?: string;
    family_name?: string; 
    lastName?: string; 
    last_name?: string; 
    familyName?: string;
    email?: string 
  }) {
    const fn = data.given_name || data.firstName || data.first_name || data.givenName
    const ln = data.family_name || data.lastName || data.last_name || data.familyName
    
    if (fn) firstName.value = fn
    if (ln) lastName.value = ln
    if (data.email) email.value = data.email
    
    try {
      localStorage.setItem('user_profile', JSON.stringify({
        given_name: firstName.value,
        family_name: lastName.value,
        email: email.value
      }))
    } catch (e) {}
  }

  async function fetchUserProfile() {
    try {
      const response = await axios.get('/api/dashboard/profile')
      const data = response.data
      if (data) {
        setProfile({
          given_name: data.given_name || data.firstName || data.first_name || data.givenName,
          family_name: data.family_name || data.lastName || data.last_name || data.familyName,
          email: data.email
        })
      }
    } catch (error) {
      console.error('Error fetching user profile in authStore:', error)
    }
  }

  function login(token?: string) {
    isLoggedInState.value = true
    try {
      localStorage.setItem('is_logged_in', 'true')
      if (token) {
        localStorage.setItem('access_token', token)
        const cleanToken = token.trim()
        document.cookie = `access_token=${cleanToken}; path=/; max-age=3600; SameSite=Lax`
        document.cookie = `token=${cleanToken}; path=/; max-age=3600; SameSite=Lax`
        document.cookie = `id_token=${cleanToken}; path=/; max-age=3600; SameSite=Lax`
      }
    } catch (e) {}
    
    extractAndSetUserDetails(token)
    fetchUserProfile()
  }

  function logout() {
    firstName.value = ''
    lastName.value = ''
    email.value = ''
    isLoggedInState.value = false
    
    // Clear cookies thoroughly across common variations and domains to prevent logout issues
    try {
      const cookies = ["access_token", "refresh_token", "id_token", "token"]
      const domains = [window.location.hostname, "." + window.location.hostname, ""]
      
      cookies.forEach(cookieName => {
        document.cookie = `${cookieName}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
        document.cookie = `${cookieName}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=`;
        
        domains.forEach(domain => {
          if (domain) {
            document.cookie = `${cookieName}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=${domain}`;
            document.cookie = `${cookieName}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; domain=${domain}`;
          }
        });
      });
      
      localStorage.removeItem('user_profile')
      localStorage.removeItem('access_token')
      localStorage.removeItem('is_logged_in')
    } catch (e) {}
  }

  function extractAndSetUserDetails(explicitToken?: string) {
    const rawToken = explicitToken || getAuthToken()
    if (!rawToken) {
      // Fallback to cached profile details in localStorage
      try {
        const cachedProfile = localStorage.getItem('user_profile')
        if (cachedProfile) {
          const parsed = JSON.parse(cachedProfile)
          if (parsed) {
            if (parsed.given_name) firstName.value = parsed.given_name
            if (parsed.family_name) lastName.value = parsed.family_name
            if (parsed.email) email.value = parsed.email
          }
        }
      } catch (e) {}
      return
    }

    const payload = decodeJwt(rawToken)
    if (payload) {
      const fn = payload.given_name || payload.givenName || payload.first_name || payload.firstName || payload.name?.split(' ')[0] || payload.preferred_username || payload.username || (payload.email ? payload.email.split('@')[0] : '')
      const ln = payload.family_name || payload.familyName || payload.last_name || payload.lastName || (payload.name ? payload.name.split(' ').slice(1).join(' ') : '')
      const em = payload.email

      if (fn) firstName.value = fn
      if (ln) lastName.value = ln
      if (em) email.value = em

      if (fn || ln || em) {
        try {
          localStorage.setItem('user_profile', JSON.stringify({
            given_name: firstName.value,
            family_name: lastName.value,
            email: email.value
          }))
        } catch (e) {}
      }
    }
  }

  function checkAuthentication(): boolean {
    try {
      const token = getAuthToken()
      
      if (token) {
        const payload = decodeJwt(token)
        if (payload && payload.exp) {
          const isExpired = (payload.exp * 1000) < (Date.now() - 300000) // 5 minutes clock skew tolerance
          if (isExpired) {
            logout()
            return false
          }
        }
        
        isLoggedInState.value = true
        try {
          localStorage.setItem('is_logged_in', 'true')
          localStorage.setItem('access_token', token)
          // Make sure cookies are present for the proxy backend
          document.cookie = `access_token=${token}; path=/; max-age=3600; SameSite=Lax`
          document.cookie = `token=${token}; path=/; max-age=3600; SameSite=Lax`
          document.cookie = `id_token=${token}; path=/; max-age=3600; SameSite=Lax`
        } catch (e) {}
        
        // Ensure user details are extracted and synchronized when authenticated
        extractAndSetUserDetails(token)
        fetchUserProfile()
        return true
      }

      const isLoggedIn = localStorage.getItem('is_logged_in') === 'true'
      isLoggedInState.value = isLoggedIn
      if (isLoggedIn) {
        fetchUserProfile()
      }
      return isLoggedIn
    } catch (e) {
      isLoggedInState.value = false
      return false
    }
  }

  return {
    firstName,
    lastName,
    email,
    isLoggedInState,
    fullName,
    setProfile,
    login,
    logout,
    extractAndSetUserDetails,
    checkAuthentication,
    fetchUserProfile
  }
})
