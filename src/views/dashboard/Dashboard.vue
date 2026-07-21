<script setup lang="ts">
import { 
  Download, 
  MoreHorizontal
} from 'lucide-vue-next'
import { 
  Button, 
  Card, 
  CardHeader, 
  CardTitle, 
  CardContent, 
  CardDescription,
  Avatar,
  Badge,
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell
} from '@/components/ui'
import { useDashboard } from '@/composables/useDashboard'

const {
  kpis,
  recentSales,
  recentUsers,
  getStatusVariant,
  downloadReport,
} = useDashboard()
</script>

<template>
  <div class="space-y-8">
    <div class="flex items-center justify-between">
      <h2 class="text-3xl font-bold tracking-tight text-foreground">Overview</h2>
      <Button @click="downloadReport" class="bg-primary hover:bg-primary/90 text-primary-foreground gap-2">
        <Download class="w-4 h-4" /> Download Report
      </Button>
    </div>

    <!-- KPI Grid -->
    <div class="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
      <Card v-for="kpi in kpis" :key="kpi.name" class="border-0 shadow-sm">
        <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle class="text-sm font-medium text-muted-foreground">{{ kpi.name }}</CardTitle>
          <component :is="kpi.icon" class="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div class="text-2xl font-bold text-foreground">{{ kpi.value }}</div>
          <p class="text-xs text-emerald-600 dark:text-emerald-400 mt-1 font-medium">{{ kpi.change }}</p>
        </CardContent>
      </Card>
    </div>

    <!-- Main Content Area -->
    <div class="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
      <!-- Revenue Overview (2/3) -->
      <Card class="md:col-span-1 lg:col-span-4 border-0 shadow-sm overflow-hidden">
        <CardHeader>
          <CardTitle>Revenue Overview</CardTitle>
          <CardDescription>Monthly revenue trends over the last year.</CardDescription>
        </CardHeader>
        <CardContent class="pl-2">
          <!-- Placeholder Chart -->
          <div class="h-[300px] w-full flex items-end gap-1 px-4">
            <div 
              v-for="i in 12" 
              :key="i"
              :style="{ height: `${Math.random() * 80 + 20}%` }"
              class="flex-1 bg-primary/20 hover:bg-primary transition-all rounded-t-sm"
            ></div>
          </div>
          <div class="flex justify-between px-4 mt-4">
            <span v-for="m in ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']" :key="m" class="text-xs text-muted-foreground font-medium">
              {{ m }}
            </span>
          </div>
        </CardContent>
      </Card>

      <!-- Recent Sales (1/3) -->
      <Card class="md:col-span-1 lg:col-span-3 border-0 shadow-sm">
        <CardHeader>
          <CardTitle>Recent Sales</CardTitle>
          <CardDescription>You made 265 sales this month.</CardDescription>
        </CardHeader>
        <CardContent>
          <div class="space-y-6">
            <div v-for="sale in recentSales" :key="sale.email" class="flex items-center gap-4">
              <Avatar :fallback="sale.avatar" class="bg-primary/10 text-primary font-semibold" />
              <div class="flex-1 space-y-1">
                <p class="text-sm font-medium leading-none text-foreground">{{ sale.name }}</p>
                <p class="text-xs text-muted-foreground">{{ sale.email }}</p>
              </div>
              <div class="text-sm font-semibold text-foreground">{{ sale.amount }}</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>

    <!-- Recent Users Table -->
    <Card class="border-0 shadow-sm">
      <CardHeader class="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Recent Users</CardTitle>
          <CardDescription>A list of recently joined users and their statuses.</CardDescription>
        </div>
        <Button variant="ghost" size="icon" class="text-slate-400">
          <MoreHorizontal class="w-5 h-5" />
        </Button>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead class="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow v-for="user in recentUsers" :key="user.email">
              <TableCell class="font-medium text-foreground">{{ user.name }}</TableCell>
              <TableCell>
                <Badge :variant="getStatusVariant(user.status)">{{ user.status }}</Badge>
              </TableCell>
              <TableCell class="text-muted-foreground">{{ user.email }}</TableCell>
              <TableCell class="text-muted-foreground">{{ user.role }}</TableCell>
              <TableCell class="text-right">
                <Button variant="ghost" size="icon" class="text-muted-foreground">
                  <MoreHorizontal class="w-4 h-4" />
                </Button>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  </div>
</template>
