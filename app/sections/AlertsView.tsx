'use client'

import React, { useState } from 'react'
import { FiAlertTriangle, FiLoader, FiZap, FiCheckCircle, FiXCircle, FiAlertCircle, FiFilter, FiSlack, FiRefreshCw } from 'react-icons/fi'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'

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

interface HealthSummary {
  total_checked?: string
  healthy?: string
  warnings?: string
  critical?: string
  overall_status?: string
  check_timestamp?: string
  next_check?: string
}

interface AlertsViewProps {
  alerts: AlertItem[]
  healthSummary: HealthSummary | null
  slackNotification: string
  loading: boolean
  onRunHealthCheck: (slackChannel?: string) => void
  statusMsg: { type: 'success' | 'error' | 'info'; text: string } | null
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{line.slice(2)}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{line}</p>
      })}
    </div>
  )
}

export default function AlertsView({ alerts, healthSummary, slackNotification, loading, onRunHealthCheck, statusMsg }: AlertsViewProps) {
  const [severityFilter, setSeverityFilter] = useState<string[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [slackChannel, setSlackChannel] = useState('')

  const safeAlerts = Array.isArray(alerts) ? alerts : []

  const filteredAlerts = safeAlerts.filter(a => {
    if (severityFilter.length > 0 && !severityFilter.includes((a?.severity ?? '').toLowerCase())) return false
    if (searchTerm && !(a?.endpoint_name ?? '').toLowerCase().includes(searchTerm.toLowerCase()) && !(a?.error_message ?? '').toLowerCase().includes(searchTerm.toLowerCase())) return false
    return true
  })

  const toggleSeverityFilter = (sev: string) => {
    setSeverityFilter(prev => prev.includes(sev) ? prev.filter(s => s !== sev) : [...prev, sev])
  }

  const sevIcon = (sev?: string) => {
    const s = (sev ?? '').toLowerCase()
    if (s === 'critical') return <FiXCircle className="w-4 h-4 text-red-400" />
    if (s === 'warning') return <FiAlertCircle className="w-4 h-4 text-yellow-400" />
    return <FiAlertTriangle className="w-4 h-4 text-blue-400" />
  }

  const sevBadge = (sev?: string) => {
    const s = (sev ?? '').toLowerCase()
    if (s === 'critical') return 'bg-red-900/30 text-red-400'
    if (s === 'warning') return 'bg-yellow-900/30 text-yellow-400'
    return 'bg-blue-900/30 text-blue-400'
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="p-6 max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-sans font-bold text-foreground">Alerts & Health</h1>
            <p className="text-sm text-muted-foreground mt-1">Monitor endpoint failures and health status</p>
          </div>
          <div className="flex items-center gap-3">
            {statusMsg && (
              <div className={`text-sm px-3 py-1.5 rounded-lg ${statusMsg.type === 'success' ? 'bg-green-900/30 text-green-400' : statusMsg.type === 'error' ? 'bg-red-900/30 text-red-400' : 'bg-blue-900/30 text-blue-400'}`}>
                {statusMsg.text}
              </div>
            )}
            <Button onClick={() => onRunHealthCheck(slackChannel || undefined)} disabled={loading} className="gap-2" style={{ backgroundColor: 'hsl(346 65% 45%)', color: 'white' }}>
              {loading ? <FiLoader className="w-4 h-4 animate-spin" /> : <FiZap className="w-4 h-4" />}
              Run Health Check
            </Button>
          </div>
        </div>

        {healthSummary && (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
            <Card className="bg-card border-border">
              <CardContent className="p-3 text-center">
                <p className="text-xs text-muted-foreground mb-1">Total Checked</p>
                <p className="text-2xl font-bold text-foreground">{healthSummary.total_checked ?? '--'}</p>
              </CardContent>
            </Card>
            <Card className="bg-card border-border">
              <CardContent className="p-3 text-center">
                <p className="text-xs text-muted-foreground mb-1">Healthy</p>
                <p className="text-2xl font-bold text-green-400">{healthSummary.healthy ?? '--'}</p>
              </CardContent>
            </Card>
            <Card className="bg-card border-border">
              <CardContent className="p-3 text-center">
                <p className="text-xs text-muted-foreground mb-1">Warnings</p>
                <p className="text-2xl font-bold text-yellow-400">{healthSummary.warnings ?? '--'}</p>
              </CardContent>
            </Card>
            <Card className="bg-card border-border">
              <CardContent className="p-3 text-center">
                <p className="text-xs text-muted-foreground mb-1">Critical</p>
                <p className="text-2xl font-bold text-red-400">{healthSummary.critical ?? '--'}</p>
              </CardContent>
            </Card>
            <Card className="bg-card border-border">
              <CardContent className="p-3 text-center">
                <p className="text-xs text-muted-foreground mb-1">Status</p>
                <Badge className={`text-xs border-0 ${(healthSummary.overall_status ?? '').toLowerCase() === 'healthy' ? 'bg-green-900/30 text-green-400' : 'bg-red-900/30 text-red-400'}`}>
                  {healthSummary.overall_status ?? '--'}
                </Badge>
              </CardContent>
            </Card>
            <Card className="bg-card border-border">
              <CardContent className="p-3 text-center">
                <p className="text-xs text-muted-foreground mb-1">Checked At</p>
                <p className="text-xs font-medium text-foreground">{healthSummary.check_timestamp ?? '--'}</p>
              </CardContent>
            </Card>
            <Card className="bg-card border-border">
              <CardContent className="p-3 text-center">
                <p className="text-xs text-muted-foreground mb-1">Next Check</p>
                <p className="text-xs font-medium text-foreground">{healthSummary.next_check ?? '--'}</p>
              </CardContent>
            </Card>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-3 space-y-4">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-1">
                <FiFilter className="w-4 h-4 text-muted-foreground" />
                <span className="text-xs text-muted-foreground mr-1">Severity:</span>
                {['critical', 'warning', 'info'].map(sev => (
                  <Button key={sev} variant={severityFilter.includes(sev) ? 'default' : 'outline'} size="sm" onClick={() => toggleSeverityFilter(sev)} className={`text-xs h-7 capitalize ${severityFilter.includes(sev) ? '' : 'border-border'}`} style={severityFilter.includes(sev) ? { backgroundColor: 'hsl(346 65% 45%)', color: 'white' } : {}}>
                    {sev}
                  </Button>
                ))}
              </div>
              <Input value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Search endpoints..." className="bg-secondary border-border max-w-xs h-8 text-sm" />
            </div>

            {filteredAlerts.length === 0 && !loading && (
              <Card className="bg-card border-border">
                <CardContent className="p-12 text-center">
                  <FiCheckCircle className="w-12 h-12 mx-auto mb-3 text-muted-foreground/20" />
                  <p className="text-sm text-muted-foreground">No alerts to display</p>
                  <p className="text-xs text-muted-foreground mt-1">Run a health check to scan for issues</p>
                </CardContent>
              </Card>
            )}

            {loading && safeAlerts.length === 0 && (
              <Card className="bg-card border-border">
                <CardContent className="p-6 space-y-3">
                  <div className="animate-pulse bg-muted rounded-lg h-20 w-full" />
                  <div className="animate-pulse bg-muted rounded-lg h-20 w-full" />
                  <div className="animate-pulse bg-muted rounded-lg h-20 w-full" />
                </CardContent>
              </Card>
            )}

            <div className="space-y-3">
              {filteredAlerts.map((alert, idx) => (
                <Card key={alert?.alert_id ?? idx} className="bg-card border-border hover:border-border/80 transition-colors">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        {sevIcon(alert?.severity)}
                        <Badge className={`${sevBadge(alert?.severity)} border-0 text-xs capitalize`}>{alert?.severity ?? 'info'}</Badge>
                        <Badge variant="outline" className="text-xs border-border">{alert?.category ?? ''}</Badge>
                        {(alert?.is_recurring ?? '').toLowerCase() === 'true' && <Badge variant="outline" className="text-xs border-yellow-800/50 text-yellow-400">Recurring</Badge>}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        {alert?.status_code && <span>HTTP {alert.status_code}</span>}
                        <span>{alert?.timestamp ?? ''}</span>
                      </div>
                    </div>
                    <h4 className="text-sm font-semibold text-foreground mb-1">{alert?.endpoint_name ?? 'Unknown Endpoint'}</h4>
                    <p className="text-sm text-muted-foreground mb-2">{alert?.error_message ?? ''}</p>
                    {alert?.root_cause && (
                      <div className="text-xs bg-secondary/50 p-2.5 rounded-md mb-2">
                        <span className="text-muted-foreground font-medium">Root Cause: </span>
                        <span className="text-foreground">{alert.root_cause}</span>
                      </div>
                    )}
                    {alert?.suggested_fix && (
                      <div className="text-xs bg-green-900/10 p-2.5 rounded-md text-green-300">
                        <span className="font-medium">Suggested Fix: </span>{alert.suggested_fix}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <Card className="bg-card border-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-sans flex items-center gap-2">
                  <FiSlack className="w-4 h-4" />
                  Slack Notifications
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  <Label className="text-xs text-muted-foreground">Channel Name</Label>
                  <Input value={slackChannel} onChange={(e) => setSlackChannel(e.target.value)} placeholder="#alerts" className="bg-secondary border-border text-sm" />
                  <p className="text-xs text-muted-foreground">Alert notifications will be posted to this channel</p>
                </div>
                {slackNotification && (
                  <div className="text-xs bg-blue-900/20 text-blue-400 p-2 rounded-md">
                    {slackNotification}
                  </div>
                )}
              </CardContent>
            </Card>

            {slackNotification && (
              <Card className="bg-card border-border">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-sans">Notification Status</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-2">
                    <FiCheckCircle className="w-4 h-4 text-green-400" />
                    <span className="text-sm text-green-400">Slack alert sent</span>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
