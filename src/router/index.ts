import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { logInfo, incrementCounter, trackSpan } from '@/lib/otel'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      redirect: '/login'
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/auth/Login.vue')
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('../views/auth/Register.vue')
    },
    {
      path: '/verify-email',
      name: 'verify-email',
      component: () => import('../views/auth/VerifyEmail.vue')
    },
    {
      path: '/forgot-password',
      name: 'forgot-password',
      component: () => import('../views/auth/ForgotPassword.vue')
    },
    {
      path: '/dashboard',
      name: 'dashboard',
      component: () => import('../views/dashboard/Dashboard.vue'),
      meta: { layout: 'DashboardLayout', requiresAuth: true }
    },
    {
      path: '/profile',
      name: 'profile',
      component: () => import('../views/dashboard/Profile.vue'),
      meta: { layout: 'DashboardLayout', requiresAuth: true }
    },
    {
      path: '/analytics',
      name: 'analytics',
      component: () => import('../views/dashboard/Analytics.vue'),
      meta: { layout: 'DashboardLayout', requiresAuth: true }
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('../views/NotFound.vue')
    }
  ]
})

// Implement navigation guards based on user requirements (using return-value based modern guards)
router.beforeEach(async (to, from) => {
  const authStore = useAuthStore()
  const loggedIn = await authStore.initializeAuth()

  // 1 & 3. User cannot visit restricted pages such as Dashboard, Profile, etc. without being logged in
  if (to.matched.some(record => record.meta.requiresAuth)) {
    if (!loggedIn) {
      return { name: 'login' }
    }
  }

  // 2. User cannot visit the login or register page if the user is already logged in
  if ((to.name === 'login' || to.name === 'register' || to.name === 'forgot-password') && loggedIn) {
    return { name: 'dashboard' }
  }

  // 4. No one can directly visit the verify email page by using the link; 
  // Only when redirected from login or register page can the user see the page, otherwise display a 404 error page.
  if (to.name === 'verify-email') {
    const allowedSources = ['login', 'register']
    const fromName = from.name as string | null | undefined
    if (!fromName || !allowedSources.includes(fromName)) {
      return { name: 'not-found' }
    }
  }
})

// Automatically track navigation metrics, logs, and spans on every page load/change
router.afterEach((to, from) => {
  const pageName = (to.name as string) || to.path
  
  // 1. Log transition at level INFO
  logInfo(`Navigation to page: ${pageName}`, {
    path: to.path,
    name: pageName,
    from: (from.name as string) || from.path || 'none'
  })

  // 2. Count page visit metric
  incrementCounter('enterprise.navigation.page_views', 1, 'Total number of page views across the application', {
    page: pageName
  })

  // 3. Trace route loading event with custom attributes
  trackSpan(`navigation.render_page.${pageName}`, (span) => {
    span.setAttribute('page.path', to.path)
    span.setAttribute('page.name', pageName)
    span.setAttribute('navigation.from', (from.name as string) || from.path || 'none')
  })
})

export default router
