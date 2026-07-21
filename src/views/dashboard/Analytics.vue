<script setup lang="ts">
import { 
  Download, 
  Calendar, 
  ChevronDown,
  Globe,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-vue-next'
import { 
  Button, 
  Card, 
  CardHeader, 
  CardTitle, 
  CardContent, 
  CardDescription,
} from '@/components/ui'
import { useAnalytics } from '@/composables/useAnalytics'

const {
  kpis,
  demographics,
  funnelSteps,
  devices,
  trafficData,
  maxTraffic,
  exportData,
} = useAnalytics()
</script>

<template>
  <div class="space-y-8">
    <!-- Header -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <h2 class="text-3xl font-bold tracking-tight text-foreground">Analytics</h2>
        <p class="text-muted-foreground mt-1">Real-time data and performance metrics for your application.</p>
      </div>
      <div class="flex items-center gap-3">
        <Button variant="outline" class="bg-card border-border shadow-sm gap-2">
          <Calendar class="w-4 h-4 text-muted-foreground" />
          <span>Oct 1 - Oct 31, 2023</span>
          <ChevronDown class="w-4 h-4 text-muted-foreground" />
        </Button>
        <Button @click="exportData" class="bg-primary hover:bg-primary/90 text-primary-foreground gap-2">
          <Download class="w-4 h-4" /> Export Data
        </Button>
      </div>
    </div>

    <!-- KPI Cards -->
    <div class="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
      <Card v-for="kpi in kpis" :key="kpi.title" class="border-0 shadow-sm">
        <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle class="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {{ kpi.title }}
          </CardTitle>
          <div :class="[
            'p-1 rounded-full',
            kpi.trend === 'up' ? 'text-emerald-600 bg-emerald-50 dark:bg-emerald-500/10' : 'text-red-600 bg-red-50 dark:bg-red-500/10'
          ]">
            <component :is="kpi.trend === 'up' ? ArrowUpRight : ArrowDownRight" class="w-3 h-3" />
          </div>
        </CardHeader>
        <CardContent>
          <div class="flex items-end justify-between">
            <div class="space-y-1">
              <div class="text-2xl font-bold text-foreground">{{ kpi.value }}</div>
              <p :class="[
                'text-xs font-medium',
                kpi.trend === 'up' ? 'text-emerald-600' : 'text-red-600'
              ]">
                {{ kpi.change }} <span class="text-muted-foreground font-normal">vs last month</span>
              </p>
            </div>
            
            <!-- Sparkline -->
            <div class="h-10 w-20 flex items-end gap-0.5">
              <template v-if="kpi.type === 'bar'">
                <div 
                  v-for="(val, idx) in kpi.data" 
                  :key="idx"
                  :style="{ height: `${(val / Math.max(...kpi.data)) * 100}%` }"
                  class="flex-1 bg-primary/20 hover:bg-primary transition-all rounded-t-sm"
                ></div>
              </template>
              <svg v-else class="w-full h-full overflow-visible" viewBox="0 0 100 40">
                <path
                  :d="`M ${kpi.data.map((val, i) => `${(i / (kpi.data.length - 1)) * 100} ${40 - (val / Math.max(...kpi.data)) * 30}`).join(' L ')}`"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  class="text-primary"
                />
              </svg>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>

    <!-- Main Charts Section -->
    <div class="grid gap-6 lg:grid-cols-3">
      <!-- Traffic Over Time -->
      <Card class="lg:col-span-2 border-0 shadow-sm">
        <CardHeader class="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Traffic Over Time</CardTitle>
            <CardDescription>Daily visitors split by channel.</CardDescription>
          </div>
          <div class="flex items-center gap-4">
            <div class="flex items-center gap-1.5">
              <div class="w-3 h-3 rounded-full bg-indigo-600"></div>
              <span class="text-xs text-muted-foreground">Organic</span>
            </div>
            <div class="flex items-center gap-1.5">
              <div class="w-3 h-3 rounded-full bg-indigo-400"></div>
              <span class="text-xs text-muted-foreground">Direct</span>
            </div>
            <div class="flex items-center gap-1.5">
              <div class="w-3 h-3 rounded-full bg-indigo-200"></div>
              <span class="text-xs text-muted-foreground">Referral</span>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div class="h-[300px] w-full relative pt-4">
            <!-- Y-Axis Labels -->
            <div class="absolute left-0 top-0 h-full flex flex-col justify-between text-[10px] text-muted-foreground">
              <span>3k</span>
              <span>2k</span>
              <span>1k</span>
              <span>0</span>
            </div>
            
            <!-- Grid Lines -->
            <div class="h-full ml-6 flex flex-col justify-between border-l border-border/50">
              <div v-for="i in 4" :key="i" class="w-full border-t border-border/50"></div>
            </div>

            <!-- SVG Area Chart -->
            <svg class="absolute inset-x-0 bottom-0 h-full ml-6 w-[calc(100%-1.5rem)] overflow-visible" preserveAspectRatio="none">
              <!-- Organic Area -->
              <path
                :d="`M 0 300 ${trafficData.map((d, i) => `${(i / (trafficData.length - 1)) * 100}% ${300 - (d.organic / 3000) * 300}`).join(' L ')} L 100% 300 Z`"
                class="fill-indigo-600/10"
              />
              <path
                :d="`M 0 ${300 - (trafficData[0].organic / 3000) * 300} ${trafficData.map((d, i) => `${(i / (trafficData.length - 1)) * 100}% ${300 - (d.organic / 3000) * 300}`).join(' L ')}`"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                class="text-indigo-600"
              />
              
              <!-- Direct Area -->
              <path
                :d="`M 0 300 ${trafficData.map((d, i) => `${(i / (trafficData.length - 1)) * 100}% ${300 - (d.direct / 3000) * 300}`).join(' L ')} L 100% 300 Z`"
                class="fill-indigo-400/10"
              />
              <path
                :d="`M 0 ${300 - (trafficData[0].direct / 3000) * 300} ${trafficData.map((d, i) => `${(i / (trafficData.length - 1)) * 100}% ${300 - (d.direct / 3000) * 300}`).join(' L ')}`"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                class="text-indigo-400"
              />
            </svg>
          </div>
          <!-- X-Axis Labels -->
          <div class="flex justify-between ml-6 mt-2">
            <span v-for="i in [1, 5, 10, 15, 20, 25, 30]" :key="i" class="text-[10px] text-muted-foreground font-medium">
              Oct {{ i }}
            </span>
          </div>
        </CardContent>
      </Card>

      <!-- User Demographics -->
      <Card class="border-0 shadow-sm">
        <CardHeader>
          <CardTitle>User Demographics</CardTitle>
          <CardDescription>Sessions by geographic region.</CardDescription>
        </CardHeader>
        <CardContent class="flex flex-col items-center">
          <!-- Donut Chart -->
          <div class="relative w-48 h-48 mb-8">
            <svg viewBox="0 0 100 100" class="w-full h-full -rotate-90">
              <circle
                v-for="(item, idx) in demographics"
                :key="item.label"
                cx="50"
                cy="50"
                r="40"
                fill="transparent"
                stroke="currentColor"
                stroke-width="12"
                :stroke-dasharray="`${item.value} 100`"
                :stroke-dashoffset="`-${demographics.slice(0, idx).reduce((acc, curr) => acc + curr.value, 0)}`"
                :class="item.color.replace('bg-', 'text-')"
              />
            </svg>
            <div class="absolute inset-0 flex flex-col items-center justify-center">
              <Globe class="w-6 h-6 text-muted-foreground mb-1" />
              <span class="text-2xl font-bold text-foreground">Global</span>
            </div>
          </div>
          
          <div class="w-full space-y-3">
            <div v-for="item in demographics" :key="item.label" class="flex items-center justify-between">
              <div class="flex items-center gap-2">
                <div :class="['w-3 h-3 rounded-full', item.color]"></div>
                <span class="text-sm font-medium text-muted-foreground">{{ item.label }}</span>
              </div>
              <span class="text-sm font-bold text-foreground">{{ item.value }}%</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>

    <!-- Bottom Section -->
    <div class="grid gap-6 lg:grid-cols-2">
      <!-- Conversion Funnel -->
      <Card class="border-0 shadow-sm">
        <CardHeader>
          <CardTitle>Conversion Funnel</CardTitle>
          <CardDescription>User progression from visitor to customer.</CardDescription>
        </CardHeader>
        <CardContent>
          <div class="space-y-6">
            <div v-for="step in funnelSteps" :key="step.name" class="space-y-2">
              <div class="flex justify-between items-end">
                <span class="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{{ step.name }}</span>
                <span class="text-sm font-bold text-foreground">{{ step.value.toLocaleString() }}</span>
              </div>
              <div class="h-6 w-full bg-muted rounded-full overflow-hidden">
                <div 
                  :class="['h-full rounded-full transition-all duration-1000', step.color]"
                  :style="{ width: `${(step.value / funnelSteps[0].value) * 100}%` }"
                ></div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <!-- Device Breakdown -->
      <Card class="border-0 shadow-sm">
        <CardHeader>
          <CardTitle>Device Breakdown</CardTitle>
          <CardDescription>Distribution of user session devices.</CardDescription>
        </CardHeader>
        <CardContent class="flex flex-col h-full justify-between pb-8">
          <div class="flex gap-1 h-12 w-full rounded-xl overflow-hidden mb-12">
            <div 
              v-for="device in devices" 
              :key="device.name"
              :class="['h-full', device.color]"
              :style="{ width: `${device.value}%` }"
              v-tooltip="device.name"
            ></div>
          </div>

          <div class="grid grid-cols-3 gap-4">
            <div v-for="device in devices" :key="device.name" class="flex flex-col items-center p-4 rounded-xl border border-border bg-card shadow-sm">
              <component :is="device.icon" class="w-5 h-5 text-muted-foreground mb-2" />
              <span class="text-xs font-medium text-muted-foreground mb-1">{{ device.name }}</span>
              <span class="text-xl font-bold text-foreground">{{ device.value }}%</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  </div>
</template>
