<script setup lang="ts">
import { User, Shield, Bell, AlertTriangle, CheckCircle, Info, X, AlertCircle, ChevronDown, Eye, EyeOff, Check, Circle } from 'lucide-vue-next'
import { 
  Button, 
  Card, 
  CardHeader, 
  CardTitle, 
  CardContent, 
  CardDescription,
  CardFooter,
  Input, 
  Label,
  Avatar,
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent
} from '@/components/ui'
import { ref, computed } from 'vue'
import 'intl-tel-input/styles'
import { useProfile } from '@/composables/useProfile'
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()

const {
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
  handleSaveGeneral,
  handleChangePassword,
  confirmDeleteAccount,
  cancelDeleteAccount,
  proceedDeleteAccount,
  validateGeneralForm,
  originalMobileNumber,
  phoneInputRef,
  generalErrors,
  securityErrors,
} = useProfile()

// OTP Verification Modal State
const showOtpModal = ref(false)
const otpInput = ref('')
const otpError = ref('')
const generatedOtp = ref('')
const isSendingOtp = ref(false)

// Password visibility states
const showCurrentPassword = ref(false)
const showNewPassword = ref(false)
const showConfirmPassword = ref(false)

// Password strength calculations
const passwordStrength = computed(() => {
  const pwd = newPassword.value || ''
  
  const criteria = [
    { label: 'Minimum password length 8', met: pwd.length >= 8 },
    { label: 'At least one special character', met: /[^A-Za-z0-9]/.test(pwd) },
    { label: 'At least one number', met: /\d/.test(pwd) },
    { label: 'At least one lowercase and one uppercase character', met: /[a-z]/.test(pwd) && /[A-Z]/.test(pwd) }
  ]
  
  if (!pwd) {
    return {
      score: 0,
      text: 'Empty',
      colorClass: 'bg-muted',
      textColorClass: 'text-muted-foreground',
      criteria
    }
  }

  const score = criteria.filter(c => c.met).length
  
  let text = 'Very Weak'
  let colorClass = 'bg-destructive'
  let textColorClass = 'text-destructive'
  
  if (score === 1) {
    text = 'Weak'
    colorClass = 'bg-destructive'
    textColorClass = 'text-destructive'
  } else if (score === 2) {
    text = 'Fair'
    colorClass = 'bg-amber-500'
    textColorClass = 'text-amber-500'
  } else if (score === 3) {
    text = 'Good'
    colorClass = 'bg-blue-500'
    textColorClass = 'text-blue-500'
  } else if (score === 4) {
    text = 'Strong'
    colorClass = 'bg-emerald-500'
    textColorClass = 'text-emerald-500'
  }
  
  return {
    score,
    text,
    colorClass,
    textColorClass,
    criteria
  }
})

function startOtpVerification() {
  isSendingOtp.value = true
  // Mock sending OTP and generate a random 6-digit code
  generatedOtp.value = Math.floor(100000 + Math.random() * 900000).toString()
  otpInput.value = ''
  otpError.value = ''
  
  setTimeout(() => {
    isSendingOtp.value = false
    showOtpModal.value = true
    console.log(`[OTP Verification] Generated code for ${mobileNumber.value}: ${generatedOtp.value}`)
  }, 600)
}

async function handleSubmitGeneral() {
  const isValid = await validateGeneralForm()
  if (!isValid) {
    return
  }

  if (mobileNumber.value !== originalMobileNumber.value) {
    startOtpVerification()
  } else {
    handleSaveGeneral()
  }
}

function verifyOtpAndSave() {
  if (!otpInput.value || !otpInput.value.trim()) {
    otpError.value = 'Please enter the verification code'
    return
  }
  if (otpInput.value.trim() !== generatedOtp.value) {
    otpError.value = 'Invalid verification code. Please try again.'
    return
  }
  
  // Successful OTP Verification!
  originalMobileNumber.value = mobileNumber.value
  showOtpModal.value = false
  handleSaveGeneral()
}
</script>

<template>
  <div class="max-w-4xl mx-auto space-y-8">
    <div>
      <h2 class="text-3xl font-bold tracking-tight text-foreground">Profile Settings</h2>
      <p class="text-muted-foreground mt-1">Manage your account settings and preferences.</p>
    </div>

    <Tabs default-value="general" class="space-y-6">
      <TabsList class="bg-card border p-1 shadow-sm">
        <TabsTrigger value="general" class="gap-2">
          <User class="w-4 h-4" /> General
        </TabsTrigger>
        <TabsTrigger value="security" class="gap-2">
          <Shield class="w-4 h-4" /> Security
        </TabsTrigger>
        <TabsTrigger value="notifications" class="gap-2">
          <Bell class="w-4 h-4" /> Notifications
        </TabsTrigger>
      </TabsList>

      <!-- General Tab -->
      <TabsContent value="general">
        <form @submit.prevent="handleSubmitGeneral" novalidate>
          <Card class="border-0 shadow-sm">
            <CardHeader>
              <CardTitle>General Information</CardTitle>
              <CardDescription>Update your public profile and contact information.</CardDescription>
            </CardHeader>
            <CardContent class="space-y-8">
              <!-- Avatar Section -->
              <div class="flex items-center gap-6">
                <Avatar 
                  src="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-1.2.1&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80" 
                  class="w-20 h-20" 
                  fallback="JD" 
                />
                <div class="space-y-2">
                  <Button type="button" variant="outline" class="h-9 font-semibold border-border">Change Avatar</Button>
                  <p class="text-xs text-muted-foreground">JPG, GIF or PNG. Max size of 800K</p>
                </div>
              </div>

              <!-- Profile Form -->
              <div class="grid gap-6 md:grid-cols-2">
                <div class="space-y-2">
                  <Label for="firstName" :class="generalErrors.firstName ? 'text-destructive' : ''">First Name</Label>
                  <Input 
                    id="firstName" 
                    v-model="firstName" 
                    disabled
                    autocomplete="given-name" 
                    :class="generalErrors.firstName ? 'border-destructive focus-visible:ring-destructive' : ''"
                  />
                  <span v-if="generalErrors.firstName" class="text-xs text-destructive block mt-1">{{ generalErrors.firstName }}</span>
                </div>
                <div class="space-y-2">
                  <Label for="lastName" :class="generalErrors.lastName ? 'text-destructive' : ''">Last Name</Label>
                  <Input 
                    id="lastName" 
                    v-model="lastName" 
                    disabled
                    autocomplete="family-name" 
                    :class="generalErrors.lastName ? 'border-destructive focus-visible:ring-destructive' : ''"
                  />
                  <span v-if="generalErrors.lastName" class="text-xs text-destructive block mt-1">{{ generalErrors.lastName }}</span>
                </div>
                <div class="space-y-2">
                  <Label for="email" :class="generalErrors.email ? 'text-destructive' : ''">Email Address <span class="text-destructive">*</span></Label>
                  <Input 
                    id="email" 
                    type="email" 
                    v-model="email" 
                    autocomplete="email" 
                    :disabled="authStore.isSocialLogin"
                    :class="generalErrors.email ? 'border-destructive focus-visible:ring-destructive' : ''"
                  />
                  <p v-if="authStore.isSocialLogin" class="text-xs text-muted-foreground mt-1 flex items-center gap-1.5">
                    <Info class="w-3.5 h-3.5 shrink-0 text-indigo-500" />
                    <span>Email address cannot be modified for social accounts.</span>
                  </p>
                  <span v-if="generalErrors.email" class="text-xs text-destructive block mt-1">{{ generalErrors.email }}</span>
                </div>
                <div class="space-y-2">
                  <Label for="mobileNumber" :class="generalErrors.mobileNumber ? 'text-destructive' : ''">Mobile Number <span class="text-destructive">*</span></Label>
                  <div class="intl-tel-input-wrapper">
                    <input
                      ref="phoneInputRef"
                      id="mobileNumber"
                      type="tel"
                      class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 text-foreground"
                      :class="((generalErrors.mobileNumber || generalErrors.countryCode) ? 'border-destructive focus-visible:ring-destructive' : '')"
                    />
                  </div>
                  <span v-if="generalErrors.countryCode" class="text-xs text-destructive block mt-1">{{ generalErrors.countryCode }}</span>
                  <span v-if="generalErrors.mobileNumber" class="text-xs text-destructive block mt-1">{{ generalErrors.mobileNumber }}</span>
                </div>
              </div>
            </CardContent>
            <CardFooter class="bg-muted justify-end border-t border-border p-6">
              <Button type="submit" class="bg-primary hover:bg-primary/90 text-primary-foreground px-8 font-semibold">
                Save Changes
              </Button>
            </CardFooter>
          </Card>
        </form>
      </TabsContent>

      <!-- Security Tab -->
      <TabsContent value="security">
        <div class="space-y-6">
          <form @submit.prevent="handleChangePassword" novalidate>
            <Card class="border-0 shadow-sm">
              <CardHeader>
                <CardTitle>Change Password</CardTitle>
                <CardDescription>Ensure your account is using a long, random password to stay secure.</CardDescription>
              </CardHeader>
              <CardContent class="max-w-md space-y-4">
                <div v-if="authStore.isSocialLogin" class="bg-indigo-50/70 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/50 p-4 rounded-lg flex items-start gap-3">
                  <Info class="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
                  <div class="space-y-1">
                    <h4 class="text-sm font-semibold text-indigo-905 dark:text-indigo-300">Social Authentication Enabled</h4>
                    <p class="text-xs text-indigo-700/90 dark:text-indigo-400/95 leading-relaxed">
                      Your account is authenticated via an external social provider (Google or LinkedIn). Password settings and security policy options are managed directly with your identity provider.
                    </p>
                  </div>
                </div>
                <div v-else class="space-y-4">
                  <div class="space-y-2">
                    <Label for="currentPassword" :class="securityErrors.currentPassword ? 'text-destructive' : ''">Current Password</Label>
                    <div class="relative">
                      <Input 
                        id="currentPassword" 
                        :type="showCurrentPassword ? 'text' : 'password'" 
                        v-model="currentPassword" 
                        autocomplete="current-password" 
                        :class="`pr-10 ${securityErrors.currentPassword ? 'border-destructive focus-visible:ring-destructive' : ''}`"
                      />
                      <button 
                        type="button" 
                        class="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground focus:outline-none transition-colors"
                        @click="showCurrentPassword = !showCurrentPassword"
                      >
                        <Eye v-if="showCurrentPassword" class="w-4 h-4" />
                        <EyeOff v-else class="w-4 h-4" />
                      </button>
                    </div>
                    <span v-if="securityErrors.currentPassword" class="text-xs text-destructive block mt-1">{{ securityErrors.currentPassword }}</span>
                  </div>
                  <div class="space-y-2">
                    <Label for="newPassword" :class="securityErrors.newPassword ? 'text-destructive' : ''">New Password</Label>
                    <div class="relative">
                      <Input 
                        id="newPassword" 
                        :type="showNewPassword ? 'text' : 'password'" 
                        v-model="newPassword" 
                        autocomplete="new-password" 
                        :class="`pr-10 ${securityErrors.newPassword ? 'border-destructive focus-visible:ring-destructive' : ''}`"
                      />
                      <button 
                        type="button" 
                        class="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground focus:outline-none transition-colors"
                        @click="showNewPassword = !showNewPassword"
                      >
                        <Eye v-if="showNewPassword" class="w-4 h-4" />
                        <EyeOff v-else class="w-4 h-4" />
                      </button>
                    </div>
                    
                    <!-- Password Strength Indicator -->
                    <div class="mt-2 space-y-2">
                      <div class="flex items-center justify-between text-xs">
                        <span class="text-muted-foreground">Password strength:</span>
                        <span :class="['font-semibold', passwordStrength.textColorClass]">
                          {{ passwordStrength.text }}
                        </span>
                      </div>
                      
                      <!-- Progress meter -->
                      <div class="grid grid-cols-4 gap-1.5 h-1.5">
                        <div 
                          v-for="index in 4" 
                          :key="index"
                          :class="[
                            'h-full rounded-full transition-all duration-300',
                            index <= passwordStrength.score ? passwordStrength.colorClass : 'bg-muted'
                          ]"
                        />
                      </div>
                      
                      <!-- Criteria checklist -->
                      <div class="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 mt-2 text-xs">
                        <div 
                          v-for="criterion in passwordStrength.criteria" 
                          :key="criterion.label"
                          class="flex items-center gap-1.5 transition-colors duration-200"
                          :class="criterion.met ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-muted-foreground'"
                        >
                          <Check v-if="criterion.met" class="w-3.5 h-3.5 shrink-0" />
                          <Circle v-else class="w-3.5 h-3.5 text-muted-foreground/30 shrink-0" />
                          <span>{{ criterion.label }}</span>
                        </div>
                      </div>
                    </div>

                    <span v-if="securityErrors.newPassword" class="text-xs text-destructive block mt-1">{{ securityErrors.newPassword }}</span>
                  </div>
                  <div class="space-y-2">
                    <Label for="confirmNewPassword" :class="securityErrors.confirmPassword ? 'text-destructive' : ''">Confirm New Password</Label>
                    <div class="relative">
                      <Input 
                        id="confirmNewPassword" 
                        :type="showConfirmPassword ? 'text' : 'password'" 
                        v-model="confirmPassword" 
                        autocomplete="new-password" 
                        :class="`pr-10 ${securityErrors.confirmPassword ? 'border-destructive focus-visible:ring-destructive' : ''}`"
                      />
                      <button 
                        type="button" 
                        class="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground focus:outline-none transition-colors"
                        @click="showConfirmPassword = !showConfirmPassword"
                      >
                        <Eye v-if="showConfirmPassword" class="w-4 h-4" />
                        <EyeOff v-else class="w-4 h-4" />
                      </button>
                    </div>
                    <span v-if="securityErrors.confirmPassword" class="text-xs text-destructive block mt-1">{{ securityErrors.confirmPassword }}</span>
                  </div>
                </div>
              </CardContent>
              <CardFooter v-if="!authStore.isSocialLogin" class="bg-muted justify-end border-t border-border p-6">
                <Button type="submit" class="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold">
                  Update Password
                </Button>
              </CardFooter>
            </Card>
          </form>

          <Card class="border border-destructive/20 bg-destructive/10 shadow-none">
            <CardHeader>
              <CardTitle class="text-destructive flex items-center gap-2">
                <AlertTriangle class="w-5 h-5 text-destructive" /> Danger Zone
              </CardTitle>
              <CardDescription class="text-destructive/80">
                Permanently delete your account and all of your content. This action is not reversible.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="destructive" class="font-semibold" @click="confirmDeleteAccount">
                Delete Account
              </Button>
            </CardContent>
          </Card>
        </div>
      </TabsContent>

      <!-- Notifications Tab -->
      <TabsContent value="notifications">
        <Card class="border-0 shadow-sm">
          <CardHeader>
            <CardTitle>Notifications</CardTitle>
            <CardDescription>Choose how you want to be notified about updates.</CardDescription>
          </CardHeader>
          <CardContent>
            <p class="text-sm text-muted-foreground">Notification preferences coming soon...</p>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>

    <!-- Toast Popup Notification -->
    <Transition
      enter-active-class="transform ease-out duration-300 transition"
      enter-from-class="translate-y-2 opacity-0 sm:translate-y-0 sm:translate-x-2"
      enter-to-class="translate-y-0 opacity-100 sm:translate-x-0"
      leave-active-class="transition ease-in duration-100"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div v-if="showToast" class="fixed bottom-5 right-5 z-[9999] max-w-sm w-full shadow-lg rounded-lg pointer-events-auto border overflow-hidden"
        :class="{
          'bg-emerald-600 text-white border-emerald-500': toastType === 'success',
          'bg-blue-600 text-white border-blue-500': toastType === 'info',
          'bg-destructive text-destructive-foreground border-destructive/20': toastType === 'error',
        }"
      >
        <div class="p-4">
          <div class="flex items-start">
            <div class="flex-shrink-0">
              <CheckCircle v-if="toastType === 'success'" class="h-6 w-6 text-white" />
              <Info v-else class="h-6 w-6 text-white" />
            </div>
            <div class="ml-3 w-0 flex-1 pt-0.5">
              <p class="text-sm font-semibold text-white">{{ toastMessage }}</p>
            </div>
            <div class="ml-4 flex flex-shrink-0">
              <button @click="showToast = false" class="inline-flex rounded-md text-white/80 hover:text-white focus:outline-none">
                <span class="sr-only">Close</span>
                <X class="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>

    <!-- Custom Confirmation Modal -->
    <Transition
      enter-active-class="ease-out duration-300 transition"
      enter-from-class="opacity-0 scale-95"
      enter-to-class="opacity-100 scale-100"
      leave-active-class="ease-in duration-200 transition"
      leave-from-class="opacity-100 scale-100"
      leave-to-class="opacity-0 scale-95"
    >
      <div v-if="showDeleteConfirm" class="fixed inset-0 z-[99999] flex items-center justify-center p-4">
        <!-- Backdrop -->
        <div class="fixed inset-0 bg-black/60 backdrop-blur-sm" @click="cancelDeleteAccount"></div>
        
        <!-- Modal Card -->
        <div class="bg-background border border-border rounded-lg max-w-md w-full shadow-2xl relative z-10 overflow-hidden transform transition-all">
          <div class="p-6">
            <div class="flex items-start gap-4">
              <div class="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center flex-shrink-0">
                <AlertCircle class="h-6 w-6 text-destructive" />
              </div>
              <div class="space-y-2">
                <h3 class="text-lg font-bold text-foreground">Delete Account</h3>
                <p class="text-sm text-muted-foreground">
                  Are you sure you want to delete your account? This action is permanent and cannot be undone. All your data will be permanently removed.
                </p>
              </div>
            </div>
          </div>
          <div class="bg-muted px-6 py-4 flex justify-end gap-3 border-t border-border">
            <Button variant="outline" class="border-border" @click="cancelDeleteAccount">
              Cancel
            </Button>
            <Button variant="destructive" class="font-semibold" @click="proceedDeleteAccount">
              Delete Permanently
            </Button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- OTP Verification Modal -->
    <Transition
      enter-active-class="ease-out duration-300 transition"
      enter-from-class="opacity-0 scale-95"
      enter-to-class="opacity-100 scale-100"
      leave-active-class="ease-in duration-200 transition"
      leave-from-class="opacity-100 scale-100"
      leave-to-class="opacity-0 scale-95"
    >
      <div v-if="showOtpModal" class="fixed inset-0 z-[99999] flex items-center justify-center p-4">
        <!-- Backdrop -->
        <div class="fixed inset-0 bg-black/60 backdrop-blur-sm" @click="showOtpModal = false"></div>
        
        <!-- Modal Card -->
        <div class="bg-background border border-border rounded-lg max-w-md w-full shadow-2xl relative z-10 overflow-hidden transform transition-all">
          <div class="p-6">
            <div class="flex items-start gap-4">
              <div class="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Shield class="h-6 w-6 text-primary" />
              </div>
              <div class="space-y-2 w-full">
                <h3 class="text-lg font-bold text-foreground">Verify Mobile Number</h3>
                <p class="text-sm text-muted-foreground">
                  Since you changed your mobile number, we sent a 6-digit verification code to <span class="font-semibold text-foreground">{{ mobileNumber }}</span>.
                </p>
                
                <!-- Mock SMS Banner -->
                <div class="bg-blue-500/15 border border-blue-500/30 rounded p-3 text-xs text-blue-500 mt-2 flex flex-col gap-1">
                  <div class="font-semibold flex items-center gap-1">
                    <Info class="w-3.5 h-3.5" /> Simulation Sandbox SMS Gateway
                  </div>
                  <p>In production, an SMS is transmitted. For local testing, please enter the following code:</p>
                  <p class="font-mono text-sm tracking-widest text-center mt-1 bg-blue-500/20 py-1 rounded font-bold">{{ generatedOtp }}</p>
                </div>

                <div class="space-y-2 mt-4">
                  <Label for="otpInput" class="text-sm font-semibold">Verification Code</Label>
                  <Input 
                    id="otpInput" 
                    type="text" 
                    v-model="otpInput" 
                    placeholder="Enter 6-digit OTP"
                    maxlength="6"
                    class="font-mono text-center text-lg tracking-widest"
                    @keyup.enter="verifyOtpAndSave"
                    :class="otpError ? 'border-destructive focus-visible:ring-destructive' : ''"
                  />
                  <span v-if="otpError" class="text-xs text-destructive block mt-1">{{ otpError }}</span>
                </div>
              </div>
            </div>
          </div>
          <div class="bg-muted px-6 py-4 flex justify-end gap-3 border-t border-border">
            <Button variant="outline" class="border-border" @click="showOtpModal = false">
              Cancel
            </Button>
            <Button class="font-semibold bg-primary hover:bg-primary/90 text-primary-foreground" @click="verifyOtpAndSave">
              Verify & Submit
            </Button>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style>
/* Style override for intl-tel-input to align with shadcn theme */
.iti {
  display: flex !important;
  width: 100% !important;
}

.iti__country-list {
  background-color: var(--color-background, hsl(var(--background))) !important;
  border-color: var(--color-border, hsl(var(--border))) !important;
  color: var(--color-foreground, hsl(var(--foreground))) !important;
}

.iti__country:hover, .iti__country.iti__highlight {
  background-color: var(--color-accent, hsl(var(--accent))) !important;
  color: var(--color-accent-foreground, hsl(var(--accent-foreground))) !important;
}

.iti__search-input {
  background-color: var(--color-background, hsl(var(--background))) !important;
  color: var(--color-foreground, hsl(var(--foreground))) !important;
  border-color: var(--color-border, hsl(var(--border))) !important;
}

/* Ensure flags are rendered cleanly */
.iti__flag-container {
  border-radius: 4px 0 0 4px;
}
</style>
