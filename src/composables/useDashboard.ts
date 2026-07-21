import { onMounted } from 'vue'
import { 
  Users, 
  CreditCard, 
  Activity
} from 'lucide-vue-next'
import { logInfo, incrementCounter, trackSpan } from '@/lib/otel'

export function useDashboard() {
  onMounted(() => {
    logInfo('User loaded Main Dashboard page')
    incrementCounter('enterprise.dashboard.visits', 1, 'Total visits to dashboard overview')
  })

  const kpis = [
    { name: 'Total Revenue', value: '$45,231.89', change: '+20.1% from last month', icon: CreditCard, trend: 'up' },
    { name: 'Active Users', value: '+2,350', change: '+180.1% from last month', icon: Users, trend: 'up' },
    { name: 'Sales', value: '+12,234', change: '+19% from last month', icon: CreditCard, trend: 'up' },
    { name: 'Active Subscriptions', value: '+573', change: '+201 since last hour', icon: Activity, trend: 'up' },
  ]

  const recentSales = [
    { name: 'Olivia Martin', email: 'olivia.martin@email.com', amount: '+$1,999.00', avatar: 'OM' },
    { name: 'Jackson Lee', email: 'jackson.lee@email.com', amount: '+$39.00', avatar: 'JL' },
    { name: 'Isabella Nguyen', email: 'isabella.nguyen@email.com', amount: '+$299.00', avatar: 'IN' },
    { name: 'William Kim', email: 'will@email.com', amount: '+$99.00', avatar: 'WK' },
    { name: 'Sofia Davis', email: 'sofia.davis@email.com', amount: '+$39.00', avatar: 'SD' },
  ]

  const recentUsers = [
    { name: 'Liam Johnson', status: 'Active', email: 'liam@example.com', role: 'Admin' },
    { name: 'Emma Watson', status: 'Active', email: 'emma@example.com', role: 'User' },
    { name: 'Noah Williams', status: 'Pending', email: 'noah@example.com', role: 'Editor' },
    { name: 'Ava Brown', status: 'Review', email: 'ava@example.com', role: 'User' },
  ]

  function getStatusVariant(status: string) {
    switch (status) {
      case 'Active': return 'default'
      case 'Pending': return 'secondary'
      case 'Review': return 'outline'
      default: return 'default'
    }
  }

  function downloadReport() {
    logInfo('User clicked Download Report button')
    incrementCounter('enterprise.dashboard.report_downloads', 1, 'Total PDF/CSV reports downloaded')
    
    // Simulate generation span
    trackSpan('dashboard.download_report', (span) => {
      span.setAttribute('report.format', 'CSV')
      span.setAttribute('report.kpis_count', kpis.length)
      console.log('Report downloaded successfully')
    })
  }

  return {
    kpis,
    recentSales,
    recentUsers,
    getStatusVariant,
    downloadReport,
  }
}
