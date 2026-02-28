'use client'

import React, { useState } from 'react'
import { FiRefreshCw, FiLoader, FiTrendingUp, FiTrendingDown, FiMinus, FiAlertTriangle, FiCheckCircle, FiActivity } from 'react-icons/fi'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'

interface MetricItem {
  endpoint_name?: string
  category?: string
  avg_response_time_ms?: string
  p95_response_time_ms?: string
  error_rate_percent?: string
  throughput_rpm?: string
  uptime_percent?: string
  trend?: string
  status?: string
}

interface OverallHealth {
  health_score?: string
  total_endpoints?: string
  healthy_count?: string
  degraded_count?: string
  down_count?: string
  avg_latency_ms?: string
  overall_error_rate?: string
}

interface Recommendation {
  priority?: string
  category?: string
  issue?: string
  recommendation?: string
  expected_impact?: string
}

interface MetricsViewProps {
  metrics: MetricItem[]
  overallHealth: OverallHealth | null
  recommendations: Recommendation[]
  loading: boolean
  onRefresh: () => void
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

export default function MetricsView({ metrics, overallHealth, recommendations, loading, onRefresh, statusMsg }: MetricsViewProps) {
  const [timeRange, setTimeRange] = useState('24h')
  const [sortBy, setSortBy] = useState<string>('endpoint_name')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')

  const safeMetrics = Array.isArray(metrics) ? metrics : []
  const safeRecs = Array.isArray(recommendations) ? recommendations : []

  const healthScore = parseFloat(overallHealth?.health_score ?? '0')

  const latencyData = safeMetrics.map(m => ({
    name: (m?.endpoint_name ?? 'Unknown').slice(0, 15),
    avg: parseFloat(m?.avg_response_time_ms ?? '0'),
    p95: parseFloat(m?.p95_response_time_ms ?? '0'),
  }))

  const errorData = safeMetrics.map(m => ({
    name: (m?.endpoint_name ?? 'Unknown').slice(0, 15),
    rate: parseFloat(m?.error_rate_percent ?? '0'),
  }))

  const sortedMetrics = [...safeMetrics].sort((a, b) => {
    const av = (a as Record<string, unknown>)?.[sortBy] ?? ''
    const bv = (b as Record<string, unknown>)?.[sortBy] ?? ''
    const aNum = parseFloat(String(av))
    const bNum = parseFloat(String(bv))
    if (!isNaN(aNum) && !isNaN(bNum)) {
      return sortDir === 'asc' ? aNum - bNum : bNum - aNum
    }
    return sortDir === 'asc' ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av))
  })

  const handleSort = (col: string) => {
    if (sortBy === col) {
      setSortDir(prev => prev === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(col)
      setSortDir('asc')
    }
  }

  const trendIcon = (trend?: string) => {
    const t = (trend ?? '').toLowerCase()
    if (t === 'improving' || t === 'up') return <FiTrendingUp className="w-3.5 h-3.5 text-green-400" />
    if (t === 'declining' || t === 'down') return <FiTrendingDown className="w-3.5 h-3.5 text-red-400" />
    return <FiMinus className="w-3.5 h-3.5 text-muted-foreground" />
  }

  const statusColor = (status?: string) => {
    const s = (status ?? '').toLowerCase()
    if (s === 'healthy') return 'bg-green-900/30 text-green-400'
    if (s === 'degraded') return 'bg-yellow-900/30 text-yellow-400'
    if (s === 'down') return 'bg-red-900/30 text-red-400'
    return 'bg-muted text-muted-foreground'
  }

  const priorityColor = (p?: string) => {
    const pri = (p ?? '').toLowerCase()
    if (pri === 'high' || pri === 'critical') return 'bg-red-900/30 text-red-400'
    if (pri === 'medium') return 'bg-yellow-900/30 text-yellow-400'
    return 'bg-blue-900/30 text-blue-400'
  }

  const scoreColor = healthScore >= 80 ? 'text-green-400' : healthScore >= 50 ? 'text-yellow-400' : 'text-red-400'

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="p-6 max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-sans font-bold text-foreground">Performance Metrics</h1>
            <p className="text-sm text-muted-foreground mt-1">API performance monitoring and analysis</p>
          </div>
          <div className="flex items-center gap-3">
            {statusMsg && (
              <div className={`text-sm px-3 py-1.5 rounded-lg ${statusMsg.type === 'success' ? 'bg-green-900/30 text-green-400' : statusMsg.type === 'error' ? 'bg-red-900/30 text-red-400' : 'bg-blue-900/30 text-blue-400'}`}>
                {statusMsg.text}
              </div>
            )}
            <div className="flex bg-secondary rounded-lg p-0.5">
              {['1h', '6h', '24h', '7d', '30d'].map(tr => (
                <button key={tr} onClick={() => setTimeRange(tr)} className={`px-3 py-1 text-xs rounded-md transition-colors ${timeRange === tr ? 'bg-card text-foreground' : 'text-muted-foreground hover:text-foreground'}`}>
                  {tr}
                </button>
              ))}
            </div>
            <Button onClick={onRefresh} disabled={loading} className="gap-2" style={{ backgroundColor: 'hsl(346 65% 45%)', color: 'white' }}>
              {loading ? <FiLoader className="w-4 h-4 animate-spin" /> : <FiRefreshCw className="w-4 h-4" />}
              Refresh Metrics
            </Button>
          </div>
        </div>

        {overallHealth && (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
            <Card className="bg-card border-border">
              <CardContent className="p-3 text-center">
                <p className="text-xs text-muted-foreground mb-1">Health Score</p>
                <p className={`text-2xl font-bold ${scoreColor}`}>{overallHealth.health_score ?? '--'}</p>
              </CardContent>
            </Card>
            <Card className="bg-card border-border">
              <CardContent className="p-3 text-center">
                <p className="text-xs text-muted-foreground mb-1">Total</p>
                <p className="text-2xl font-bold text-foreground">{overallHealth.total_endpoints ?? '--'}</p>
              </CardContent>
            </Card>
            <Card className="bg-card border-border">
              <CardContent className="p-3 text-center">
                <p className="text-xs text-muted-foreground mb-1">Healthy</p>
                <p className="text-2xl font-bold text-green-400">{overallHealth.healthy_count ?? '--'}</p>
              </CardContent>
            </Card>
            <Card className="bg-card border-border">
              <CardContent className="p-3 text-center">
                <p className="text-xs text-muted-foreground mb-1">Degraded</p>
                <p className="text-2xl font-bold text-yellow-400">{overallHealth.degraded_count ?? '--'}</p>
              </CardContent>
            </Card>
            <Card className="bg-card border-border">
              <CardContent className="p-3 text-center">
                <p className="text-xs text-muted-foreground mb-1">Down</p>
                <p className="text-2xl font-bold text-red-400">{overallHealth.down_count ?? '--'}</p>
              </CardContent>
            </Card>
            <Card className="bg-card border-border">
              <CardContent className="p-3 text-center">
                <p className="text-xs text-muted-foreground mb-1">Avg Latency</p>
                <p className="text-2xl font-bold text-foreground">{overallHealth.avg_latency_ms ?? '--'}<span className="text-sm text-muted-foreground">ms</span></p>
              </CardContent>
            </Card>
            <Card className="bg-card border-border">
              <CardContent className="p-3 text-center">
                <p className="text-xs text-muted-foreground mb-1">Error Rate</p>
                <p className="text-2xl font-bold text-foreground">{overallHealth.overall_error_rate ?? '--'}<span className="text-sm text-muted-foreground">%</span></p>
              </CardContent>
            </Card>
          </div>
        )}

        {safeMetrics.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="bg-card border-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-sans">Latency (ms)</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={latencyData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(350 22% 15%)" />
                    <XAxis dataKey="name" tick={{ fill: 'hsl(350 15% 60%)', fontSize: 10 }} />
                    <YAxis tick={{ fill: 'hsl(350 15% 60%)', fontSize: 10 }} />
                    <Tooltip contentStyle={{ backgroundColor: 'hsl(350 30% 9%)', border: '1px solid hsl(350 22% 15%)', borderRadius: '8px', color: 'hsl(350 20% 95%)' }} />
                    <Bar dataKey="avg" name="Avg" fill="hsl(346 70% 55%)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="p95" name="P95" fill="hsl(330 60% 50%)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="bg-card border-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-sans">Error Rate (%)</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={errorData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(350 22% 15%)" />
                    <XAxis dataKey="name" tick={{ fill: 'hsl(350 15% 60%)', fontSize: 10 }} />
                    <YAxis tick={{ fill: 'hsl(350 15% 60%)', fontSize: 10 }} />
                    <Tooltip contentStyle={{ backgroundColor: 'hsl(350 30% 9%)', border: '1px solid hsl(350 22% 15%)', borderRadius: '8px', color: 'hsl(350 20% 95%)' }} />
                    <Bar dataKey="rate" name="Error Rate">
                      {errorData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.rate > 5 ? 'hsl(0 60% 55%)' : entry.rate > 1 ? 'hsl(10 65% 55%)' : 'hsl(346 70% 55%)'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        )}

        {sortedMetrics.length > 0 && (
          <Card className="bg-card border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-sans">Endpoint Metrics Table</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      {[
                        { key: 'endpoint_name', label: 'Endpoint' },
                        { key: 'category', label: 'Category' },
                        { key: 'avg_response_time_ms', label: 'Avg (ms)' },
                        { key: 'p95_response_time_ms', label: 'P95 (ms)' },
                        { key: 'error_rate_percent', label: 'Error %' },
                        { key: 'throughput_rpm', label: 'RPM' },
                        { key: 'uptime_percent', label: 'Uptime %' },
                        { key: 'trend', label: 'Trend' },
                        { key: 'status', label: 'Status' },
                      ].map(col => (
                        <th key={col.key} className="px-4 py-3 text-left text-xs font-medium text-muted-foreground cursor-pointer hover:text-foreground transition-colors" onClick={() => handleSort(col.key)}>
                          <span className="flex items-center gap-1">
                            {col.label}
                            {sortBy === col.key && <span className="text-accent">{sortDir === 'asc' ? '\u2191' : '\u2193'}</span>}
                          </span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sortedMetrics.map((m, idx) => (
                      <tr key={idx} className="border-b border-border/50 hover:bg-secondary/30 transition-colors">
                        <td className="px-4 py-3 font-medium text-foreground">{m?.endpoint_name ?? '--'}</td>
                        <td className="px-4 py-3 text-muted-foreground">{m?.category ?? '--'}</td>
                        <td className="px-4 py-3 text-foreground font-mono text-xs">{m?.avg_response_time_ms ?? '--'}</td>
                        <td className="px-4 py-3 text-foreground font-mono text-xs">{m?.p95_response_time_ms ?? '--'}</td>
                        <td className="px-4 py-3 text-foreground font-mono text-xs">{m?.error_rate_percent ?? '--'}</td>
                        <td className="px-4 py-3 text-foreground font-mono text-xs">{m?.throughput_rpm ?? '--'}</td>
                        <td className="px-4 py-3 text-foreground font-mono text-xs">{m?.uptime_percent ?? '--'}</td>
                        <td className="px-4 py-3">{trendIcon(m?.trend)}</td>
                        <td className="px-4 py-3"><Badge className={`${statusColor(m?.status)} border-0 text-xs`}>{m?.status ?? '--'}</Badge></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}

        {safeMetrics.length === 0 && !loading && (
          <Card className="bg-card border-border">
            <CardContent className="p-12 text-center">
              <FiActivity className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
              <p className="text-sm text-muted-foreground">No metrics data yet</p>
              <p className="text-xs text-muted-foreground mt-1">Click Refresh Metrics to gather performance data</p>
            </CardContent>
          </Card>
        )}

        {loading && safeMetrics.length === 0 && (
          <Card className="bg-card border-border">
            <CardContent className="p-6 space-y-3">
              <div className="animate-pulse bg-muted rounded-lg h-4 w-3/4" />
              <div className="animate-pulse bg-muted rounded-lg h-4 w-1/2" />
              <div className="animate-pulse bg-muted rounded-lg h-32 w-full" />
            </CardContent>
          </Card>
        )}

        {safeRecs.length > 0 && (
          <Card className="bg-card border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-sans flex items-center gap-2">
                <FiAlertTriangle className="w-4 h-4" style={{ color: 'hsl(346 65% 45%)' }} />
                Recommendations
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {safeRecs.map((rec, idx) => (
                  <div key={idx} className="p-3 bg-secondary/30 rounded-lg border border-border">
                    <div className="flex items-center gap-2 mb-2">
                      <Badge className={`${priorityColor(rec?.priority)} border-0 text-xs capitalize`}>{rec?.priority ?? 'low'}</Badge>
                      <Badge variant="outline" className="text-xs border-border">{rec?.category ?? ''}</Badge>
                    </div>
                    <p className="text-sm font-medium text-foreground mb-1">{rec?.issue ?? ''}</p>
                    <p className="text-sm text-muted-foreground">{rec?.recommendation ?? ''}</p>
                    {rec?.expected_impact && (
                      <p className="text-xs text-green-400 mt-1.5 flex items-center gap-1">
                        <FiTrendingUp className="w-3 h-3" />
                        Expected Impact: {rec.expected_impact}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
