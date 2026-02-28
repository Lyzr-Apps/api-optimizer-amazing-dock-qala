'use client'

import React, { useState } from 'react'
import { FiShield, FiCreditCard, FiMessageCircle, FiMapPin, FiPlay, FiZap, FiCheckCircle, FiAlertCircle, FiXCircle, FiClock, FiLoader } from 'react-icons/fi'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { Checkbox } from '@/components/ui/checkbox'
import { Separator } from '@/components/ui/separator'

interface EndpointConfig {
  id: string
  name: string
  category: 'KYC' | 'Payments' | 'Messaging' | 'Geolocation'
  url: string
  method: string
  headers: Record<string, string>
  authType: string
  authValue: string
  payload: string
  timeout: number
  status?: 'healthy' | 'degraded' | 'down' | 'not_configured'
  lastChecked?: string
  responseTime?: string
}

interface AlertItem {
  alert_id?: string
  severity?: string
  endpoint_name?: string
  category?: string
  error_message?: string
  status_code?: string
  root_cause?: string
  suggested_fix?: string
  timestamp?: string
  is_recurring?: string
}

interface DashboardViewProps {
  endpoints: EndpointConfig[]
  alerts: AlertItem[]
  loadingTest: boolean
  loadingHealth: boolean
  onTestAll: () => void
  onRunHealthCheck: () => void
  statusMsg: { type: 'success' | 'error' | 'info'; text: string } | null
}

const categoryIcons: Record<string, React.ReactNode> = {
  KYC: <FiShield className="w-5 h-5" />,
  Payments: <FiCreditCard className="w-5 h-5" />,
  Messaging: <FiMessageCircle className="w-5 h-5" />,
  Geolocation: <FiMapPin className="w-5 h-5" />,
}

const categoryColors: Record<string, string> = {
  KYC: 'hsl(346 65% 45%)',
  Payments: 'hsl(330 60% 50%)',
  Messaging: 'hsl(10 65% 55%)',
  Geolocation: 'hsl(320 55% 55%)',
}

function getStatusBadge(status?: string) {
  switch (status) {
    case 'healthy':
      return <Badge className="bg-green-900/30 text-green-400 border-green-800/50 text-xs">Healthy</Badge>
    case 'degraded':
      return <Badge className="bg-yellow-900/30 text-yellow-400 border-yellow-800/50 text-xs">Degraded</Badge>
    case 'down':
      return <Badge className="bg-red-900/30 text-red-400 border-red-800/50 text-xs">Down</Badge>
    default:
      return <Badge className="bg-muted text-muted-foreground border-border text-xs">Not Configured</Badge>
  }
}

const defaultChecklist = [
  { id: 'kyc', label: 'KYC API Verified', checked: false },
  { id: 'payments', label: 'Payment Gateway Connected', checked: false },
  { id: 'messaging', label: 'Messaging Service Active', checked: false },
  { id: 'geo', label: 'Geolocation API Ready', checked: false },
  { id: 'ssl', label: 'SSL Certificates Valid', checked: false },
  { id: 'ratelimit', label: 'Rate Limiting Configured', checked: false },
  { id: 'monitoring', label: 'Health Monitoring Active', checked: false },
  { id: 'docs', label: 'API Documentation Generated', checked: false },
]

export default function DashboardView({ endpoints, alerts, loadingTest, loadingHealth, onTestAll, onRunHealthCheck, statusMsg }: DashboardViewProps) {
  const [checklist, setChecklist] = useState(defaultChecklist)

  const categories: ('KYC' | 'Payments' | 'Messaging' | 'Geolocation')[] = ['KYC', 'Payments', 'Messaging', 'Geolocation']

  const getCategoryStatus = (cat: string) => {
    const catEndpoints = endpoints.filter(e => e.category === cat)
    if (catEndpoints.length === 0) return 'not_configured'
    const hasDown = catEndpoints.some(e => e.status === 'down')
    if (hasDown) return 'down'
    const hasDegraded = catEndpoints.some(e => e.status === 'degraded')
    if (hasDegraded) return 'degraded'
    const allHealthy = catEndpoints.every(e => e.status === 'healthy')
    if (allHealthy) return 'healthy'
    return 'not_configured'
  }

  const getCategoryResponseTime = (cat: string) => {
    const catEndpoints = endpoints.filter(e => e.category === cat && e.responseTime)
    if (catEndpoints.length === 0) return '--'
    const total = catEndpoints.reduce((sum, e) => sum + parseFloat(e.responseTime || '0'), 0)
    return `${Math.round(total / catEndpoints.length)}ms`
  }

  const getCategoryLastChecked = (cat: string) => {
    const catEndpoints = endpoints.filter(e => e.category === cat && e.lastChecked)
    if (catEndpoints.length === 0) return 'Never'
    return catEndpoints[0]?.lastChecked ?? 'Never'
  }

  const toggleChecklist = (id: string) => {
    setChecklist(prev => prev.map(item => item.id === id ? { ...item, checked: !item.checked } : item))
  }

  const checkedCount = checklist.filter(c => c.checked).length
  const readinessPercent = Math.round((checkedCount / checklist.length) * 100)

  return (
    <div className="flex-1 p-6 overflow-y-auto">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-sans font-bold text-foreground">Dashboard</h1>
            <p className="text-sm text-muted-foreground mt-1">Darvin Dating API Integration Overview</p>
          </div>
          <div className="flex items-center gap-3">
            {statusMsg && (
              <div className={`text-sm px-3 py-1.5 rounded-lg ${statusMsg.type === 'success' ? 'bg-green-900/30 text-green-400' : statusMsg.type === 'error' ? 'bg-red-900/30 text-red-400' : 'bg-blue-900/30 text-blue-400'}`}>
                {statusMsg.text}
              </div>
            )}
            <Button onClick={onRunHealthCheck} disabled={loadingHealth} variant="outline" className="gap-2 border-border">
              {loadingHealth ? <FiLoader className="w-4 h-4 animate-spin" /> : <FiZap className="w-4 h-4" />}
              Run Health Check
            </Button>
            <Button onClick={onTestAll} disabled={loadingTest} className="gap-2" style={{ backgroundColor: 'hsl(346 65% 45%)', color: 'white' }}>
              {loadingTest ? <FiLoader className="w-4 h-4 animate-spin" /> : <FiPlay className="w-4 h-4" />}
              Test All Endpoints
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {categories.map((cat) => {
            const status = getCategoryStatus(cat)
            return (
              <Card key={cat} className="bg-card border-border">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${categoryColors[cat]}20`, color: categoryColors[cat] }}>
                      {categoryIcons[cat]}
                    </div>
                    {getStatusBadge(status)}
                  </div>
                  <h3 className="font-sans font-semibold text-foreground text-sm">{cat}</h3>
                  <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <FiClock className="w-3 h-3" />
                      {getCategoryLastChecked(cat)}
                    </span>
                    <span>{getCategoryResponseTime(cat)} avg</span>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="bg-card border-border">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base font-sans">Deployment Readiness</CardTitle>
                <Badge variant="outline" className="text-xs border-border">{readinessPercent}%</Badge>
              </div>
              <div className="w-full bg-muted rounded-full h-2 mt-2">
                <div className="h-2 rounded-full transition-all duration-500" style={{ width: `${readinessPercent}%`, backgroundColor: 'hsl(346 65% 45%)' }} />
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="space-y-2.5">
                {checklist.map((item) => (
                  <div key={item.id} className="flex items-center gap-3 py-1">
                    <Checkbox
                      checked={item.checked}
                      onCheckedChange={() => toggleChecklist(item.id)}
                      className="border-border data-[state=checked]:bg-[hsl(346_65%_45%)] data-[state=checked]:border-[hsl(346_65%_45%)]"
                    />
                    <span className={`text-sm ${item.checked ? 'text-muted-foreground line-through' : 'text-foreground'}`}>
                      {item.label}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card border-border">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base font-sans">Recent Alerts</CardTitle>
                <Badge variant="outline" className="text-xs border-border">{Array.isArray(alerts) ? alerts.length : 0}</Badge>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <ScrollArea className="h-[280px]">
                {!Array.isArray(alerts) || alerts.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-muted-foreground py-8">
                    <FiCheckCircle className="w-8 h-8 mb-2 opacity-50" />
                    <p className="text-sm">No alerts yet</p>
                    <p className="text-xs mt-1">Run a health check to detect issues</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {alerts.slice(0, 10).map((alert, idx) => {
                      const sev = (alert?.severity ?? '').toLowerCase()
                      const sevColor = sev === 'critical' ? 'text-red-400 bg-red-900/20' : sev === 'warning' ? 'text-yellow-400 bg-yellow-900/20' : 'text-blue-400 bg-blue-900/20'
                      return (
                        <div key={alert?.alert_id ?? idx} className="p-3 rounded-lg bg-secondary/50 border border-border">
                          <div className="flex items-center justify-between mb-1.5">
                            <div className="flex items-center gap-2">
                              {sev === 'critical' ? <FiXCircle className="w-3.5 h-3.5 text-red-400" /> : sev === 'warning' ? <FiAlertCircle className="w-3.5 h-3.5 text-yellow-400" /> : <FiAlertCircle className="w-3.5 h-3.5 text-blue-400" />}
                              <Badge className={`${sevColor} border-0 text-xs capitalize`}>{alert?.severity ?? 'info'}</Badge>
                            </div>
                            <span className="text-xs text-muted-foreground">{alert?.timestamp ?? ''}</span>
                          </div>
                          <p className="text-sm font-medium text-foreground">{alert?.endpoint_name ?? 'Unknown Endpoint'}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">{alert?.error_message ?? ''}</p>
                        </div>
                      )
                    })}
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <div className="flex items-center gap-6 text-xs text-muted-foreground">
              <span className="font-semibold text-foreground text-sm">Agent Status</span>
              <Separator orientation="vertical" className="h-4" />
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-green-500" />API Integration</span>
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-green-500" />Performance Monitor</span>
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-green-500" />Documentation</span>
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-green-500" />Failure Alert</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
