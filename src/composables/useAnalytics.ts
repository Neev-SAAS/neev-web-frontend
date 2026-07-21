import { onMounted } from 'vue'
import { 
  Monitor, 
  Smartphone, 
  Tablet,
} from 'lucide-vue-next'
import { logInfo, incrementCounter, trackSpan } from '@/lib/otel'

export function useAnalytics() {
  onMounted(() => {
    logInfo('User loaded Analytics page')
    incrementCounter('enterprise.analytics.visits', 1, 'Total visits to analytics page')
  })

  const kpis = [
    { 
      title: 'Total Sessions', 
      value: '124.5K', 
      change: '+12.5%', 
      trend: 'up',
      data: [30, 40, 35, 50, 45, 60, 55, 70, 65, 80] 
    },
    { 
      title: 'Avg. Session Duration', 
      value: '3m 42s', 
      change: '+4.2%', 
      trend: 'up',
      data: [50, 45, 48, 52, 49, 55, 53, 58, 56, 60] 
    },
    { 
      title: 'Bounce Rate', 
      value: '42.8%', 
      change: '+2.1%', 
      trend: 'down', // Bounce rate up is usually bad
      data: [40, 42, 41, 43, 42, 44, 43, 45, 44, 46] 
    },
    { 
      title: 'Goal Completions', 
      value: '8,942', 
      change: '+18.4%', 
      trend: 'up',
      type: 'bar',
      data: [4, 7, 5, 8, 6, 9, 7, 10, 8, 12] 
    }
  ]

  const demographics = [
    { label: 'North America', value: 45, color: 'bg-indigo-500' },
    { label: 'Europe', value: 30, color: 'bg-indigo-400' },
    { label: 'Asia', value: 15, color: 'bg-indigo-300' },
    { label: 'Other', value: 10, color: 'bg-indigo-200' },
  ]

  const funnelSteps = [
    { name: 'Visitors', value: 100000, color: 'bg-indigo-600' },
    { name: 'Signups', value: 24000, color: 'bg-indigo-500' },
    { name: 'Active Users', value: 12000, color: 'bg-indigo-400' },
    { name: 'Paid Users', value: 3000, color: 'bg-indigo-300' },
  ]

  const devices = [
    { name: 'Desktop', value: 55, icon: Monitor, color: 'bg-indigo-600' },
    { name: 'Mobile', value: 35, icon: Smartphone, color: 'bg-indigo-400' },
    { name: 'Tablet', value: 10, icon: Tablet, color: 'bg-indigo-200' },
  ]

  // Mock data for the big area chart
  const trafficData = Array.from({ length: 31 }, (_, i) => ({
    day: i + 1,
    direct: Math.floor(Math.random() * 500) + 1000,
    organic: Math.floor(Math.random() * 800) + 1500,
    referral: Math.floor(Math.random() * 300) + 500,
  }))

  const maxTraffic = Math.max(...trafficData.flatMap(d => [d.direct, d.organic, d.referral]))

  function exportData() {
    logInfo('User clicked Export Data button')
    incrementCounter('enterprise.analytics.exports', 1, 'Total data export files generated')
    
    trackSpan('analytics.export_data', (span) => {
      span.setAttribute('export.range', 'Oct 1 - Oct 31, 2023')
      span.setAttribute('export.metrics', 'Sessions, Duration, BounceRate')
      console.log('Analytics data exported successfully')
    })
  }

  return {
    kpis,
    demographics,
    funnelSteps,
    devices,
    trafficData,
    maxTraffic,
    exportData,
  }
}
