// ダッシュボード用の型定義

export interface DashboardData {
  stats: DashboardStats | null
  realtime: RealtimeStats | null
  charts: ChartData | null
  alerts: AlertData | null
  health: HealthData | null
  events: EventsData | null
  performance: PerformanceData | null
}

export interface DashboardStats {
  totalUsers: number
  totalTeams: number
  newUsersThisMonth: number
  newTeamsThisMonth: number
  activeUsers: number
  toolActivity: number
  adminActivity: number
}

export interface RealtimeStats {
  activeUsers: {
    current: number
    trend: 'up' | 'down'
    change: number
  }
  systemLoad: {
    cpu: number
    memory: number
    disk: number
    status: 'normal' | 'warning' | 'critical'
  }
  errorRate: {
    current: string
    trend: 'up' | 'down'
    change: string
  }
  responseTime: {
    average: number
    p95: number
    status: 'fast' | 'normal' | 'slow'
  }
  lastUpdated: string
}

export interface ChartData {
  userGrowth: Array<{
    month: string
    users: number
    teams: number
  }>
  activity: Array<{
    date: string
    toolActivity: number
    adminActivity: number
    totalActivity: number
  }>
  usage: {
    database: number
    storage: number
    bandwidth: number
    cache: number
  }
  performance: Array<{
    date: string
    responseTime: number
    uptime: number
    errors: number
  }>
  lastUpdated: string
}

export interface AlertData {
  systemAlerts: Array<{
    id: string
    type: 'warning' | 'error' | 'info' | 'success'
    title: string
    message: string
    timestamp: string
    severity: 'low' | 'medium' | 'high' | 'critical'
    status: 'active' | 'resolved' | 'dismissed'
  }>
  pendingTasks: Array<{
    id: string
    title: string
    description: string
    priority: 'low' | 'medium' | 'high' | 'critical'
    dueDate: string
    assignee: string
    status: 'pending' | 'in_progress' | 'completed'
  }>
  maintenanceSchedule: Array<{
    id: string
    title: string
    description: string
    scheduledDate: string
    duration: number
    type: 'scheduled' | 'emergency' | 'optimization'
    status: 'upcoming' | 'in_progress' | 'completed'
  }>
  urgentNotifications: Array<{
    id: string
    type: 'critical' | 'warning' | 'info'
    title: string
    message: string
    timestamp: string
    actionRequired: boolean
  }>
  lastUpdated: string
}

export interface HealthData {
  database: {
    status: 'healthy' | 'warning' | 'critical'
    connectionCount: number
    responseTime: number
    uptime: number
    size: {
      used: number
      total: number
      percentage: number
    }
  }
  api: {
    status: 'healthy' | 'warning' | 'critical'
    averageResponseTime: number
    p95ResponseTime: number
    successRate: number
    requestsPerMinute: number
  }
  storage: {
    status: 'healthy' | 'warning' | 'critical'
    total: {
      size: number
      used: number
      percentage: number
    }
    breakdown: {
      database: number
      logs: number
      backups: number
    }
  }
  system: {
    cpu: {
      usage: number
      cores: number
      temperature: number
    }
    memory: {
      usage: number
      total: number
      used: number
      swap: {
        usage: number
      }
    }
    disk: {
      usage: number
      total: number
      used: number
    }
  }
  network: {
    status: 'healthy' | 'warning' | 'critical'
    bandwidth: {
      incoming: number
      outgoing: number
    }
    latency: {
      average: number
    }
    connections: {
      active: number
    }
    errors: {
      dropped: number
      retransmitted: number
      checksum: number
    }
  }
  lastUpdated: string
}

export interface EventsData {
  summary: {
    totalEvents: number
    criticalEvents: number
    highEvents: number
    unresolvedEvents: number
  }
  systemErrors: Array<{
    id: string
    type: string
    message: string
    timestamp: string
    severity: 'low' | 'medium' | 'high' | 'critical'
    resolved: boolean
  }>
  securityEvents: Array<{
    id: string
    type: string
    description: string
    timestamp: string
    severity: 'low' | 'medium' | 'high' | 'critical'
  }>
  configChanges: Array<{
    id: string
    type: string
    description: string
    timestamp: string
    changedBy: string
  }>
  maintenanceEvents: Array<{
    id: string
    type: string
    description: string
    timestamp: string
    duration: number
  }>
  lastUpdated: string
}

export interface PerformanceData {
  summary: {
    overallScore: number
    bottlenecks: string[]
    recommendations: string[]
  }
  pageLoadTimes: {
    average: number
    p95: number
    trend: 'improving' | 'stable' | 'degrading'
    pages: Array<{
      name: string
      loadTime: number
      bounceRate: number
    }>
  }
  memoryUsage: {
    percentage: number
    current: number
    total: number
    trend: 'increasing' | 'stable' | 'decreasing'
    breakdown: {
      heap: number
      stack: number
      cache: number
      buffers: number
    }
    garbageCollection: {
      efficiency: number
      averagePause: number
    }
  }
  cpuUsage: {
    current: number
    cores: number
    peak: number
    average: number
    temperature: number
    frequency: number
    processes: Array<{
      name: string
      cpu: number
      memory: number
    }>
  }
  databasePerformance: {
    connections: {
      active: number
      max: number
    }
    queryTimes: {
      average: number
      p95: number
      slowQueries: number
    }
    cache: {
      hitRate: number
    }
    locks: {
      deadlocks: number
    }
  }
  lastUpdated: string
}

export interface ApiResponse<T> {
  success: boolean
  data: T | null
  error?: string
}
