<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { 
  LayoutDashboard, 
  Users, 
  BarChart3, 
  Settings, 
  Bell, 
  Search, 
  Menu, 
  LogOut,
  User,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  ChevronDown,
  AlertTriangle,
  Clock,
  RefreshCw,
  X
} from 'lucide-vue-next'
import axios from 'axios'
import { useAuthStore } from '@/stores/auth'
import { Button } from '@/components/ui'
import { Avatar } from '@/components/ui'
import { getCookie, decodeJwt, getAuthToken } from '@/lib/authHelpers'
import { 
  DropdownMenu, 
  DropdownMenuTrigger, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator,
  DropdownMenuPortal
} from '@/components/ui'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const isSidebarOpen = ref(true)
const isDark = ref(false)
const showLogoutError = ref(false)

const notifications = ref([
  { id: 1, title: 'New Registration', description: 'Jane Doe registered a new account.', time: '2 mins ago', unread: true },
  { id: 2, title: 'Traffic Spike', description: 'Organic search traffic is 25% higher than usual.', time: '1 hr ago', unread: true },
  { id: 3, title: 'Invoice Paid', description: 'Enterprise plan invoice paid by Olivia Martin.', time: '3 hrs ago', unread: false },
  { id: 4, title: 'Backup Successful', description: 'Automated database cluster backup completed.', time: '5 hrs ago', unread: false },
])

const unreadCount = computed(() => notifications.value.filter(n => n.unread).length)

function markAllAsRead() {
  notifications.value.forEach(n => n.unread = false)
}

// Session warning and automatic redirect state
const sessionWarningShown = ref(false)
const sessionCountdown = ref(60)
let sessionTimerId: any = null
let countdownTimerId: any = null

// Real session timeouts loaded from environment variables with fallback values in ms
const envIdleThreshold = (import.meta as any).env?.VITE_IDLE_THRESHOLD ? Number((import.meta as any).env.VITE_IDLE_THRESHOLD) * 1000 : null
const IDLE_THRESHOLD = envIdleThreshold !== null && !isNaN(envIdleThreshold) ? envIdleThreshold : 60 * 1000 // default 1 minute

const envInactivityLimit = (import.meta as any).env?.VITE_INACTIVITY_LIMIT ? Number((import.meta as any).env.VITE_INACTIVITY_LIMIT) * 1000 : null
const INACTIVITY_LIMIT = envInactivityLimit !== null && !isNaN(envInactivityLimit) ? envInactivityLimit : 5 * 60 * 1000 // default 5 minutes

const WARNING_BEFORE = Math.min(60 * 1000, Math.floor(INACTIVITY_LIMIT * 0.2)) // warn before expiration, maximum of 60s or 20% of limit

const lastActiveTime = ref(Date.now())

// Idle tracking states
const isUserIdle = ref(false)
const hasCheckedSessionWhileIdle = ref(false)

function updateActivity() {
  if (!sessionWarningShown.value) {
    lastActiveTime.value = Date.now()
    if (isUserIdle.value) {
      isUserIdle.value = false
      hasCheckedSessionWhileIdle.value = false // reset check state when user becomes active again
    }
  }
}

function keepSessionActive() {
  lastActiveTime.value = Date.now()
  sessionWarningShown.value = false
  isUserIdle.value = false
  hasCheckedSessionWhileIdle.value = false
  if (countdownTimerId) {
    clearInterval(countdownTimerId)
    countdownTimerId = null
  }
}

async function checkSessionValidityOnServer() {
  if (hasCheckedSessionWhileIdle.value) return
  hasCheckedSessionWhileIdle.value = true
  
  try {
    const token = getAuthToken()
    
    // Check if session is still valid by hitting Keycloak validate-session POST endpoint
    const response = await axios.post('/api/auth/validate-session', { token })
    
    if (response.data && response.data.valid === false) {
      console.warn('Idle Check: Session is invalid on server. Logging out...')
      triggerAutoLogout()
    } else {
      console.log('Idle Check: Session is still valid.')
    }
  } catch (error) {
    console.error('Idle Check: Session is invalid or expired. Logging out...', error)
    triggerAutoLogout()
  }
}

async function triggerAutoLogout() {
  if (sessionTimerId) {
    clearInterval(sessionTimerId)
    sessionTimerId = null
  }
  if (countdownTimerId) {
    clearInterval(countdownTimerId)
    countdownTimerId = null
  }
  try {
    authStore.isLoggingOut = true
    await axios.post('/api/auth/logout')
  } catch (apiErr) {
    console.warn('Backend logout call during auto-logout returned an error, proceeding with client-side cleanup:', apiErr)
  } finally {
    authStore.logout()
    router.push('/login?expired=true')
  }
}

const handleActivityEvent = () => {
  updateActivity()
}

// Check session status periodically
const checkSessionStatus = () => {
  // If user is already logged out or in the process of logging out, skip checks
  if (!authStore.isLoggedInState) return

  // Calculate inactivity duration once
  const msSinceActive = Date.now() - lastActiveTime.value

  // Check if the user is idle, and if so, check session validity
  if (msSinceActive >= IDLE_THRESHOLD && !isUserIdle.value) {
    isUserIdle.value = true
    checkSessionValidityOnServer()
  }

  // 1. Check real token if available
  const token = getAuthToken()
  if (token) {
    const payload = decodeJwt(token)
    if (payload && payload.exp) {
      const msLeft = (payload.exp * 1000) - Date.now()
      if (msLeft <= -300000) { // 5 minutes clock skew tolerance
        triggerAutoLogout()
        return
      } else if (msLeft > 0 && msLeft <= WARNING_BEFORE) {
        if (!sessionWarningShown.value) {
          sessionWarningShown.value = true
          sessionCountdown.value = Math.max(1, Math.round(msLeft / 1000))
          startCountdown()
        }
        return
      }
    }
  }

  // 2. Fallback to inactivity tracking
  const msLeft = INACTIVITY_LIMIT - msSinceActive

  if (msLeft <= 0) {
    triggerAutoLogout()
  } else if (msLeft <= WARNING_BEFORE) {
    if (!sessionWarningShown.value) {
      sessionWarningShown.value = true
      sessionCountdown.value = Math.max(1, Math.round(msLeft / 1000))
      startCountdown()
    }
  }
}

const startCountdown = () => {
  if (countdownTimerId) clearInterval(countdownTimerId)
  countdownTimerId = setInterval(() => {
    const msSinceActive = Date.now() - lastActiveTime.value
    const msLeft = INACTIVITY_LIMIT - msSinceActive

    if (msLeft <= 0) {
      clearInterval(countdownTimerId)
      countdownTimerId = null
      triggerAutoLogout()
    } else {
      sessionCountdown.value = Math.max(1, Math.round(msLeft / 1000))
    }
  }, 1000)
}

onMounted(() => {
  const savedTheme = localStorage.getItem('theme')
  if (savedTheme === 'dark') {
    isDark.value = true
    document.documentElement.classList.add('dark')
  } else {
    isDark.value = false
    document.documentElement.classList.remove('dark')
  }
  authStore.extractAndSetUserDetails()

  // Setup inactivity timers & event listeners
  const events = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart']
  events.forEach(evt => {
    window.addEventListener(evt, handleActivityEvent, { passive: true })
  })

  // Start periodic session check
  sessionTimerId = setInterval(checkSessionStatus, 1000)
})

onUnmounted(() => {
  const events = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart']
  events.forEach(evt => {
    window.removeEventListener(evt, handleActivityEvent)
  })
  if (sessionTimerId) clearInterval(sessionTimerId)
  if (countdownTimerId) clearInterval(countdownTimerId)
})

watch(isDark, (newVal) => {
  if (newVal) {
    document.documentElement.classList.add('dark')
    localStorage.setItem('theme', 'dark')
  } else {
    document.documentElement.classList.remove('dark')
    localStorage.setItem('theme', 'light')
  }
})

function toggleTheme() {
  isDark.value = !isDark.value
}

const navSections = [
  {
    title: 'Menu',
    items: [
      { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
      { name: 'Teams', path: '#', icon: Users },
      { name: 'Analytics', path: '/analytics', icon: BarChart3 },
    ]
  },
  {
    title: 'User',
    items: [
      { name: 'Profile', path: '/profile', icon: User },
      { name: 'Settings', path: '#', icon: Settings },
      { name: 'Logout', action: handleLogout, icon: LogOut },
    ]
  }
]

function toggleSidebar() {
  isSidebarOpen.value = !isSidebarOpen.value
}

async function handleLogout() {
  if (sessionTimerId) {
    clearInterval(sessionTimerId)
    sessionTimerId = null
  }
  if (countdownTimerId) {
    clearInterval(countdownTimerId)
    countdownTimerId = null
  }
  try {
    authStore.isLoggingOut = true
    await axios.post('/api/auth/logout')
  } catch (apiErr) {
    console.warn('Backend logout call returned an error, proceeding with client-side cleanup:', apiErr)
  } finally {
    authStore.logout()
    router.push('/login')
  }
}
</script>

<template>
  <div class="flex h-screen bg-background overflow-hidden">
    <!-- Sidebar -->
    <aside 
      :class="[
        'bg-card border-r border-border transition-all duration-300 ease-in-out flex flex-col',
        isSidebarOpen ? 'w-64' : 'w-20'
      ]"
    >
      <!-- Sidebar Header -->
      <div class="h-16 flex items-center px-6 border-b border-border">
        <div class="flex items-center gap-3 overflow-hidden">
          <div class="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shrink-0">
            <LayoutDashboard class="w-5 h-5 text-primary-foreground" />
          </div>
          <span v-if="isSidebarOpen" class="font-bold text-foreground truncate">InsightSaaS</span>
        </div>
      </div>

      <!-- Navigation -->
      <nav class="flex-1 py-4 px-4 space-y-6 overflow-y-auto">
        <div v-for="(section, sIndex) in navSections" :key="section.title" class="space-y-2">
          <!-- Section Divider/Header -->
          <div v-if="!isSidebarOpen && sIndex > 0" class="h-px bg-border/60 my-4"></div>
          <h3 
            v-if="isSidebarOpen" 
            class="px-3 text-[10px] font-bold text-muted-foreground uppercase tracking-widest"
          >
            {{ section.title }}
          </h3>
          
          <div class="space-y-1">
            <template v-for="item in section.items" :key="item.name">
              <!-- Router-link items (Dashboard, Teams, Analytics, Profile) -->
              <router-link 
                v-if="item.path && item.name !== 'Settings'" 
                :to="item.path"
                :class="[
                  'flex items-center gap-3 px-3 py-2 rounded-md transition-colors whitespace-nowrap text-sm w-full',
                  route.path === item.path 
                    ? 'bg-primary/10 text-primary font-medium' 
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                ]"
              >
                <component :is="item.icon" class="w-5 h-5 shrink-0" />
                <span v-if="isSidebarOpen">{{ item.name }}</span>
              </router-link>

              <!-- Settings (links to #) -->
              <router-link
                v-else-if="item.name === 'Settings'"
                to="#"
                class="flex items-center gap-3 px-3 py-2 rounded-md transition-colors whitespace-nowrap text-sm w-full text-left text-muted-foreground hover:bg-muted/50 hover:text-foreground cursor-pointer"
              >
                <component :is="item.icon" class="w-5 h-5 shrink-0" />
                <span v-if="isSidebarOpen">{{ item.name }}</span>
              </router-link>

              <!-- Action button items (Logout) -->
              <button
                v-else-if="item.action"
                type="button"
                @click="item.action"
                class="flex items-center gap-3 px-3 py-2 rounded-md transition-colors whitespace-nowrap text-sm w-full text-left text-muted-foreground hover:bg-destructive/10 hover:text-destructive cursor-pointer"
              >
                <component :is="item.icon" class="w-5 h-5 shrink-0" />
                <span v-if="isSidebarOpen">{{ item.name }}</span>
              </button>
            </template>
          </div>
        </div>
      </nav>

      <!-- Sidebar Footer -->
      <div class="p-4 border-t border-border">
        <Button variant="ghost" class="w-full justify-start gap-3 text-muted-foreground" @click="toggleSidebar">
          <ChevronLeft v-if="isSidebarOpen" class="w-5 h-5" />
          <ChevronRight v-else class="w-5 h-5" />
          <span v-if="isSidebarOpen">Collapse</span>
        </Button>
      </div>
    </aside>

    <!-- Main Content -->
    <div class="flex-1 flex flex-col overflow-hidden">
      <!-- Header -->
      <header class="h-16 bg-card border-b border-border flex items-center justify-between px-8 sticky top-0 z-10 shrink-0">
        <div class="flex items-center gap-4 flex-1">
          <div class="relative w-full max-w-md hidden md:block">
            <Search class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              id="searchBox"
              type="text" 
              placeholder="Search analytics..." 
              class="w-full bg-muted border-transparent focus:bg-background focus:border-primary focus:ring-0 rounded-md py-2 pl-10 pr-4 text-sm transition-all"
            />
          </div>
        </div>

        <div class="flex items-center gap-4">
          <Button variant="ghost" size="icon" class="text-muted-foreground" @click="toggleTheme">
            <Sun v-if="isDark" class="w-5 h-5" />
            <Moon v-else class="w-5 h-5" />
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger as-child>
              <Button variant="ghost" size="icon" class="text-muted-foreground relative">
                <Bell class="w-5 h-5" />
                <span v-if="unreadCount > 0" class="absolute top-1.5 right-1.5 flex h-2.5 w-2.5">
                  <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                  <span class="relative inline-flex rounded-full h-2.5 w-2.5 bg-indigo-600"></span>
                </span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuPortal>
              <DropdownMenuContent class="bg-popover text-popover-foreground border border-border rounded-lg shadow-xl p-0 w-80 mt-2 z-50 overflow-hidden">
                <div class="px-4 py-3 bg-muted border-b border-border flex items-center justify-between">
                  <span class="font-bold text-sm text-foreground flex items-center gap-2">
                    Notifications
                    <span v-if="unreadCount > 0" class="px-1.5 py-0.5 text-xs bg-indigo-600 text-white rounded-full font-semibold">
                      {{ unreadCount }} new
                    </span>
                  </span>
                  <button 
                    v-if="unreadCount > 0"
                    @click="markAllAsRead" 
                    class="text-xs text-indigo-600 hover:text-indigo-700 font-semibold"
                  >
                    Mark all as read
                  </button>
                </div>
                <div class="max-h-72 overflow-y-auto divide-y divide-border/50">
                  <div 
                    v-for="notification in notifications" 
                    :key="notification.id"
                    :class="[
                      'p-4 transition-colors hover:bg-muted/50 flex gap-3 items-start',
                      notification.unread ? 'bg-indigo-50/50 dark:bg-indigo-950/25' : ''
                    ]"
                  >
                    <!-- Unread indicator dot -->
                    <div class="mt-1 flex-shrink-0">
                      <span 
                        :class="[
                          'block w-2 w-2 rounded-full',
                          notification.unread ? 'bg-indigo-600' : 'bg-muted-foreground/30'
                        ]"
                      ></span>
                    </div>
                    <div class="flex-1 space-y-1">
                      <div class="flex items-center justify-between gap-2">
                        <span class="text-xs font-bold text-foreground">{{ notification.title }}</span>
                        <span class="text-[10px] text-muted-foreground whitespace-nowrap">{{ notification.time }}</span>
                      </div>
                      <p class="text-xs text-muted-foreground leading-normal">
                        {{ notification.description }}
                      </p>
                    </div>
                  </div>
                </div>
              </DropdownMenuContent>
            </DropdownMenuPortal>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger as-child>
              <button class="flex items-center gap-2 hover:bg-muted rounded-full md:rounded-lg py-1 px-2 transition-colors text-left">
                <Avatar src="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-1.2.1&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80" fallback="JD" />
                <span class="hidden md:inline-block text-sm font-semibold text-foreground/90 ml-1">{{ authStore.firstName }}</span>
                <ChevronDown class="w-4 h-4 text-muted-foreground ml-0.5" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuPortal>
              <DropdownMenuContent class="bg-popover text-popover-foreground border rounded-md shadow-lg p-1 min-w-[220px] mt-2 z-50">
                <div class="px-3 py-2 border-b border-border mb-1">
                  <p class="text-sm font-semibold text-foreground leading-none mb-1">{{ authStore.firstName }} {{ authStore.lastName }}</p>
                  <p class="text-xs text-muted-foreground leading-none truncate">{{ authStore.email }}</p>
                </div>
                <DropdownMenuLabel class="px-3 py-1.5 text-xs font-semibold text-muted-foreground">My Account</DropdownMenuLabel>
                <DropdownMenuSeparator class="h-px bg-border my-1" />
                <DropdownMenuItem class="px-3 py-2 text-sm hover:bg-accent rounded cursor-pointer flex items-center gap-2" @click="router.push('/profile')">
                  <User class="w-4 h-4" /> Profile
                </DropdownMenuItem>
                <DropdownMenuItem class="px-3 py-2 text-sm hover:bg-accent rounded cursor-pointer flex items-center gap-2" @click="router.push('#')">
                  <Settings class="w-4 h-4" /> Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator class="h-px bg-border my-1" />
                <DropdownMenuItem class="px-3 py-2 text-sm text-destructive hover:bg-destructive/10 rounded cursor-pointer flex items-center gap-2" @click="handleLogout">
                  <LogOut class="w-4 h-4" /> Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenuPortal>
          </DropdownMenu>
        </div>
      </header>

      <!-- Page Body -->
      <main class="flex-1 overflow-y-auto p-8">
        <slot />
      </main>
    </div>

    <!-- Toast Popup for logout error -->
    <Transition
      enter-active-class="transform ease-out duration-300 transition"
      enter-from-class="translate-y-2 opacity-0 sm:translate-y-0 sm:translate-x-2"
      enter-to-class="translate-y-0 opacity-100 sm:translate-x-0"
      leave-active-class="transition ease-in duration-100"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div v-if="showLogoutError" class="fixed bottom-5 right-5 z-[9999] max-w-sm w-full bg-destructive text-destructive-foreground shadow-lg rounded-lg pointer-events-auto border border-destructive/20 overflow-hidden">
        <div class="p-4">
          <div class="flex items-start">
            <div class="flex-shrink-0">
              <!-- Warning icon -->
              <svg class="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
              </svg>
            </div>
            <div class="ml-3 w-0 flex-1 pt-0.5">
              <p class="text-sm font-semibold text-white">Problem logging out</p>
              <p class="mt-1 text-xs text-white/90">Please try again or contact support if the issue persists.</p>
            </div>
            <div class="ml-4 flex flex-shrink-0">
              <button @click="showLogoutError = false" class="inline-flex rounded-md text-white/80 hover:text-white focus:outline-none">
                <span class="sr-only">Close</span>
                <svg class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
    <!-- Session Expiration Warning Toast -->
    <Transition
      enter-active-class="transform ease-out duration-300 transition"
      enter-from-class="translate-y-4 opacity-0 sm:translate-y-0 sm:translate-x-4"
      enter-to-class="translate-y-0 opacity-100 sm:translate-x-0"
      leave-active-class="transition ease-in duration-200"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div v-if="sessionWarningShown" class="fixed bottom-5 right-5 z-[9999] max-w-md w-full bg-card text-card-foreground shadow-2xl rounded-xl border border-primary/30 overflow-hidden ring-1 ring-black/5 dark:ring-white/10">
        <div class="p-5">
          <div class="flex items-start gap-4">
            <!-- Warning Pulse Icon -->
            <div class="flex-shrink-0 w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary animate-pulse">
              <Clock class="w-6 h-6 animate-spin-slow" />
            </div>
            
            <div class="flex-1 min-w-0">
              <h4 class="text-sm font-semibold text-foreground flex items-center gap-2">
                Session Expiration Warning
              </h4>
              <p class="mt-1.5 text-xs text-muted-foreground leading-relaxed">
                Your login session is about to expire. You will be automatically redirected to the login page in 
                <span class="font-bold text-primary text-sm inline-block px-1.5 bg-primary/10 rounded">{{ sessionCountdown }} seconds</span> 
                due to inactivity.
              </p>
 
              <!-- Progress bar countdown -->
              <div class="mt-3.5 w-full bg-muted rounded-full h-1.5 overflow-hidden">
                <div 
                  class="bg-primary h-1.5 rounded-full transition-all duration-1000 ease-linear"
                  :style="{ width: `${(sessionCountdown / Math.max(1, Math.round(WARNING_BEFORE / 1000))) * 100}%` }"
                />
              </div>
 
              <!-- Actions -->
              <div class="mt-4 flex items-center gap-3">
                <Button 
                  size="sm" 
                  variant="default"
                  class="bg-primary hover:bg-primary/90 text-primary-foreground font-medium text-xs py-1.5 px-3.5 h-8 gap-1.5 flex items-center shadow-sm transition-colors"
                  @click="keepSessionActive"
                >
                  <RefreshCw class="w-3.5 h-3.5" />
                  Keep Me Logged In
                </Button>
                <Button 
                  size="sm" 
                  variant="outline"
                  class="text-xs py-1.5 px-3.5 h-8 border-border hover:bg-accent text-muted-foreground hover:text-foreground"
                  @click="handleLogout"
                >
                  Logout Now
                </Button>
              </div>
            </div>

            <!-- Close icon button -->
            <div class="flex-shrink-0">
              <button 
                @click="keepSessionActive" 
                class="text-muted-foreground hover:text-foreground rounded p-1 hover:bg-accent focus:outline-none transition-colors"
              >
                <X class="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>

  </div>
</template>
