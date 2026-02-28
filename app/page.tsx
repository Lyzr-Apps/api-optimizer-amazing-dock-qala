'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import Sidebar from './sections/Sidebar'
import type { ViewType } from './sections/Sidebar'
import DashboardView from './sections/DashboardView'
import IntegrationHubView from './sections/IntegrationHubView'
import MetricsView from './sections/MetricsView'
import DocumentationView from './sections/DocumentationView'
import AlertsView from './sections/AlertsView'
import ScheduleView from './sections/ScheduleView'

// ---------------------------------------------------------------------------
// ErrorBoundary
// ---------------------------------------------------------------------------

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ---------------------------------------------------------------------------
// Agent IDs
// ---------------------------------------------------------------------------

const AGENT_IDS = {
  apiIntegration: '69a23bccbcf1183947825508',
  performanceMonitor: '69a23bccbcf118394782550a',
  documentation: '69a23bcdf89af5d059caa2a1',
  failureAlert: '69a23be627b2efe3a887db0e',
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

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

interface TestResultItem {
  endpoint_name?: string
  category?: string
  url?: string
  method?: string
  status?: string
  response_code?: string
  response_time_ms?: string
  diagnostics?: string
  suggested_fix?: string
}

interface TestSummary {
  total_endpoints?: string
  passed?: string
  failed?: string
  overall_status?: string
  recommendations?: string
}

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

interface Documentation {
  title?: string
  generated_at?: string
  version?: string
  executive_summary?: string
  sections?: { section_title?: string; section_id?: string; content?: string; subsections?: { title?: string; content?: string }[] }[]
}

interface ChecklistItem {
  item?: string
  category?: string
  status?: string
  notes?: string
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

interface HealthSummary {
  total_checked?: string
  healthy?: string
  warnings?: string
  critical?: string
  overall_status?: string
  check_timestamp?: string
  next_check?: string
}

// ---------------------------------------------------------------------------
// Sample Data
// ---------------------------------------------------------------------------

const SAMPLE_ENDPOINTS: EndpointConfig[] = [
  { id: 'ep_1', name: 'Identity Verification', category: 'KYC', url: 'https://api.veriff.com/v1/verify', method: 'POST', headers: { 'Content-Type': 'application/json' }, authType: 'api_key', authValue: '', payload: '{"userId": "123"}', timeout: 30, status: 'healthy', lastChecked: '2 min ago', responseTime: '245' },
  { id: 'ep_2', name: 'Document Check', category: 'KYC', url: 'https://api.veriff.com/v1/documents', method: 'POST', headers: { 'Content-Type': 'application/json' }, authType: 'api_key', authValue: '', payload: '', timeout: 30, status: 'healthy', lastChecked: '2 min ago', responseTime: '312' },
  { id: 'ep_3', name: 'Process Payment', category: 'Payments', url: 'https://api.stripe.com/v1/charges', method: 'POST', headers: {}, authType: 'bearer', authValue: '', payload: '{"amount": 1000}', timeout: 30, status: 'healthy', lastChecked: '5 min ago', responseTime: '189' },
  { id: 'ep_4', name: 'Create Subscription', category: 'Payments', url: 'https://api.stripe.com/v1/subscriptions', method: 'POST', headers: {}, authType: 'bearer', authValue: '', payload: '', timeout: 30, status: 'degraded', lastChecked: '5 min ago', responseTime: '1850' },
  { id: 'ep_5', name: 'Send Message', category: 'Messaging', url: 'https://api.twilio.com/v1/messages', method: 'POST', headers: {}, authType: 'api_key', authValue: '', payload: '{"to": "+1234567890"}', timeout: 30, status: 'healthy', lastChecked: '1 min ago', responseTime: '156' },
  { id: 'ep_6', name: 'Push Notification', category: 'Messaging', url: 'https://fcm.googleapis.com/v1/send', method: 'POST', headers: {}, authType: 'bearer', authValue: '', payload: '', timeout: 30, status: 'healthy', lastChecked: '1 min ago', responseTime: '98' },
  { id: 'ep_7', name: 'Geocode Address', category: 'Geolocation', url: 'https://maps.googleapis.com/maps/api/geocode/json', method: 'GET', headers: {}, authType: 'api_key', authValue: '', payload: '', timeout: 30, status: 'healthy', lastChecked: '3 min ago', responseTime: '78' },
  { id: 'ep_8', name: 'Nearby Search', category: 'Geolocation', url: 'https://maps.googleapis.com/maps/api/place/nearbysearch/json', method: 'GET', headers: {}, authType: 'api_key', authValue: '', payload: '', timeout: 30, status: 'down', lastChecked: '3 min ago', responseTime: '0' },
]

const SAMPLE_TEST_RESULTS: TestResultItem[] = [
  { endpoint_name: 'Identity Verification', category: 'KYC', url: 'https://api.veriff.com/v1/verify', method: 'POST', status: 'pass', response_code: '200', response_time_ms: '245', diagnostics: 'Response format valid, auth successful', suggested_fix: '' },
  { endpoint_name: 'Process Payment', category: 'Payments', url: 'https://api.stripe.com/v1/charges', method: 'POST', status: 'pass', response_code: '200', response_time_ms: '189', diagnostics: 'Payment gateway responding normally', suggested_fix: '' },
  { endpoint_name: 'Create Subscription', category: 'Payments', url: 'https://api.stripe.com/v1/subscriptions', method: 'POST', status: 'fail', response_code: '429', response_time_ms: '1850', diagnostics: 'Rate limit exceeded, high latency detected', suggested_fix: 'Implement exponential backoff and request queuing' },
  { endpoint_name: 'Nearby Search', category: 'Geolocation', url: 'https://maps.googleapis.com/maps/api/place/nearbysearch/json', method: 'GET', status: 'fail', response_code: '403', response_time_ms: '0', diagnostics: 'API key invalid or quota exceeded', suggested_fix: 'Verify API key permissions and billing status' },
]

const SAMPLE_SUMMARY: TestSummary = { total_endpoints: '8', passed: '6', failed: '2', overall_status: 'Degraded', recommendations: 'Fix rate limiting on Payments API and verify Geolocation API key' }

const SAMPLE_METRICS: MetricItem[] = [
  { endpoint_name: 'Identity Verification', category: 'KYC', avg_response_time_ms: '245', p95_response_time_ms: '520', error_rate_percent: '0.2', throughput_rpm: '150', uptime_percent: '99.9', trend: 'stable', status: 'healthy' },
  { endpoint_name: 'Process Payment', category: 'Payments', avg_response_time_ms: '189', p95_response_time_ms: '380', error_rate_percent: '0.5', throughput_rpm: '320', uptime_percent: '99.8', trend: 'improving', status: 'healthy' },
  { endpoint_name: 'Create Subscription', category: 'Payments', avg_response_time_ms: '1850', p95_response_time_ms: '4200', error_rate_percent: '8.3', throughput_rpm: '45', uptime_percent: '94.2', trend: 'declining', status: 'degraded' },
  { endpoint_name: 'Send Message', category: 'Messaging', avg_response_time_ms: '156', p95_response_time_ms: '290', error_rate_percent: '0.1', throughput_rpm: '500', uptime_percent: '99.95', trend: 'stable', status: 'healthy' },
  { endpoint_name: 'Nearby Search', category: 'Geolocation', avg_response_time_ms: '0', p95_response_time_ms: '0', error_rate_percent: '100', throughput_rpm: '0', uptime_percent: '0', trend: 'down', status: 'down' },
]

const SAMPLE_OVERALL_HEALTH: OverallHealth = { health_score: '72', total_endpoints: '8', healthy_count: '6', degraded_count: '1', down_count: '1', avg_latency_ms: '365', overall_error_rate: '3.1' }

const SAMPLE_RECOMMENDATIONS: Recommendation[] = [
  { priority: 'critical', category: 'Geolocation', issue: 'Nearby Search endpoint is completely down', recommendation: 'Check Google Maps API key and billing. Verify Places API is enabled.', expected_impact: 'Restore geolocation features for user matching' },
  { priority: 'high', category: 'Payments', issue: 'Subscription endpoint has 8.3% error rate and high latency', recommendation: 'Implement request queuing with exponential backoff', expected_impact: 'Reduce error rate to <1% and latency by 60%' },
  { priority: 'medium', category: 'KYC', issue: 'P95 latency for verification is 520ms', recommendation: 'Add response caching for repeated verification checks', expected_impact: 'Reduce P95 by 40%' },
]

const SAMPLE_ALERTS: AlertItem[] = [
  { alert_id: 'alert_001', severity: 'critical', endpoint_name: 'Nearby Search', category: 'Geolocation', error_message: 'API key invalid - 403 Forbidden', status_code: '403', root_cause: 'Google Maps API key has been revoked or billing is disabled', suggested_fix: 'Generate a new API key and enable Places API in Google Cloud Console', timestamp: '2 min ago', is_recurring: 'true' },
  { alert_id: 'alert_002', severity: 'warning', endpoint_name: 'Create Subscription', category: 'Payments', error_message: 'Rate limit exceeded - 429 Too Many Requests', status_code: '429', root_cause: 'Exceeding Stripe API rate limits during peak hours', suggested_fix: 'Implement request queuing and exponential backoff', timestamp: '15 min ago', is_recurring: 'true' },
  { alert_id: 'alert_003', severity: 'info', endpoint_name: 'Identity Verification', category: 'KYC', error_message: 'Elevated P95 latency detected (520ms)', status_code: '200', root_cause: 'Increased verification volume during registration spike', suggested_fix: 'Consider adding response caching for repeat checks', timestamp: '1 hour ago', is_recurring: 'false' },
]

const SAMPLE_HEALTH_SUMMARY: HealthSummary = { total_checked: '8', healthy: '6', warnings: '1', critical: '1', overall_status: 'Degraded', check_timestamp: 'Just now', next_check: 'In 15 minutes' }

// ---------------------------------------------------------------------------
// Main Page
// ---------------------------------------------------------------------------

export default function Page() {
  const [activeView, setActiveView] = useState<ViewType>('dashboard')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [sampleMode, setSampleMode] = useState(false)

  const [dashboardStatus, setDashboardStatus] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null)
  const [integrationStatus, setIntegrationStatus] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null)
  const [metricsStatus, setMetricsStatus] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null)
  const [docsStatus, setDocsStatus] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null)
  const [alertsStatus, setAlertsStatus] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null)
  const [scheduleStatus, setScheduleStatus] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null)

  const [endpoints, setEndpoints] = useState<EndpointConfig[]>([])
  const [testResults, setTestResults] = useState<TestResultItem[]>([])
  const [testSummary, setTestSummary] = useState<TestSummary | null>(null)
  const [loadingTest, setLoadingTest] = useState(false)

  const [metrics, setMetrics] = useState<MetricItem[]>([])
  const [overallHealth, setOverallHealth] = useState<OverallHealth | null>(null)
  const [recommendations, setRecommendations] = useState<Recommendation[]>([])
  const [loadingMetrics, setLoadingMetrics] = useState(false)

  const [documentation, setDocumentation] = useState<Documentation | null>(null)
  const [docChecklist, setDocChecklist] = useState<ChecklistItem[]>([])
  const [loadingDocs, setLoadingDocs] = useState(false)

  const [alerts, setAlerts] = useState<AlertItem[]>([])
  const [healthSummary, setHealthSummary] = useState<HealthSummary | null>(null)
  const [slackNotification, setSlackNotification] = useState('')
  const [loadingHealth, setLoadingHealth] = useState(false)

  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  useEffect(() => {
    try {
      const saved = localStorage.getItem('darvin-endpoints')
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed) && parsed.length > 0) {
          setEndpoints(parsed)
          return
        }
      }
    } catch {}
    setEndpoints([])
  }, [])

  const updateEndpoints = useCallback((newEndpoints: EndpointConfig[]) => {
    setEndpoints(newEndpoints)
    try {
      localStorage.setItem('darvin-endpoints', JSON.stringify(newEndpoints))
    } catch {}
  }, [])

  const clearStatus = (setter: React.Dispatch<React.SetStateAction<{ type: 'success' | 'error' | 'info'; text: string } | null>>) => {
    setTimeout(() => setter(null), 5000)
  }

  useEffect(() => {
    if (sampleMode) {
      setEndpoints(SAMPLE_ENDPOINTS)
      setTestResults(SAMPLE_TEST_RESULTS)
      setTestSummary(SAMPLE_SUMMARY)
      setMetrics(SAMPLE_METRICS)
      setOverallHealth(SAMPLE_OVERALL_HEALTH)
      setRecommendations(SAMPLE_RECOMMENDATIONS)
      setAlerts(SAMPLE_ALERTS)
      setHealthSummary(SAMPLE_HEALTH_SUMMARY)
      setSlackNotification('Alert posted to #darvin-alerts channel')
      setDocumentation({
        title: 'Darvin Dating API Integration Guide',
        generated_at: new Date().toISOString().split('T')[0],
        version: '1.0',
        executive_summary: 'This document provides a comprehensive overview of the Darvin Dating platform API integrations covering KYC verification, payment processing, real-time messaging, and geolocation services. The platform integrates with 8 API endpoints across 4 service categories.',
        sections: [
          { section_title: 'KYC Integration', section_id: 'kyc', content: 'The KYC module uses Veriff for identity verification and document checking. All endpoints require API key authentication.', subsections: [{ title: 'Identity Verification', content: 'POST to /v1/verify with user data. Returns verification status and confidence score.' }, { title: 'Document Check', content: 'POST to /v1/documents with document image. Validates ID documents.' }] },
          { section_title: 'Payment Processing', section_id: 'payments', content: 'Stripe handles all payment operations including one-time charges and recurring subscriptions.', subsections: [{ title: 'Charge API', content: 'Create one-time charges via POST /v1/charges.' }, { title: 'Subscriptions', content: 'Manage recurring billing via POST /v1/subscriptions.' }] },
          { section_title: 'Messaging', section_id: 'messaging', content: 'Twilio for SMS and Firebase for push notifications power the messaging layer.', subsections: [] },
          { section_title: 'Geolocation', section_id: 'geo', content: 'Google Maps Platform provides geocoding and nearby search capabilities for user matching.', subsections: [] },
        ],
      })
      setDocChecklist([
        { item: 'KYC API endpoints validated', category: 'Integration', status: 'complete', notes: 'All endpoints passing' },
        { item: 'Payment gateway tested', category: 'Integration', status: 'complete', notes: 'Stripe connected' },
        { item: 'Rate limiting configured', category: 'Security', status: 'pending', notes: 'Needs implementation' },
        { item: 'Error handling verified', category: 'Reliability', status: 'complete', notes: 'All error codes handled' },
        { item: 'Geolocation API key active', category: 'Integration', status: 'failed', notes: 'Key revoked' },
      ])
    } else {
      try {
        const saved = localStorage.getItem('darvin-endpoints')
        if (saved) {
          const parsed = JSON.parse(saved)
          if (Array.isArray(parsed)) setEndpoints(parsed)
          else setEndpoints([])
        } else {
          setEndpoints([])
        }
      } catch {
        setEndpoints([])
      }
      setTestResults([])
      setTestSummary(null)
      setMetrics([])
      setOverallHealth(null)
      setRecommendations([])
      setAlerts([])
      setHealthSummary(null)
      setSlackNotification('')
      setDocumentation(null)
      setDocChecklist([])
    }
  }, [sampleMode])

  // ---------------------------------------------------------------------------
  // Agent Call Handlers
  // ---------------------------------------------------------------------------

  const handleTestAll = async () => {
    setLoadingTest(true)
    setActiveAgentId(AGENT_IDS.apiIntegration)
    setDashboardStatus({ type: 'info', text: 'Testing all endpoints...' })
    setIntegrationStatus({ type: 'info', text: 'Testing all endpoints...' })
    try {
      const message = `Test the following API endpoints for the Darvin Dating platform:\n${JSON.stringify(endpoints.map(e => ({ name: e.name, category: e.category, url: e.url, method: e.method, timeout: e.timeout })))}`
      const result = await callAIAgent(message, AGENT_IDS.apiIntegration)
      if (result.success) {
        const data = result?.response?.result
        if (Array.isArray(data?.endpoint_results)) {
          setTestResults(data.endpoint_results)
          const updatedEndpoints = endpoints.map(ep => {
            const matchingResult = (data.endpoint_results as TestResultItem[]).find((r) => r?.endpoint_name === ep.name || r?.url === ep.url)
            if (matchingResult) {
              const passed = (matchingResult?.status ?? '').toLowerCase() === 'pass' || (matchingResult?.status ?? '').toLowerCase() === 'passed'
              return { ...ep, status: (passed ? 'healthy' : 'down') as EndpointConfig['status'], lastChecked: 'Just now', responseTime: matchingResult?.response_time_ms ?? ep.responseTime }
            }
            return ep
          })
          updateEndpoints(updatedEndpoints)
        }
        if (data?.summary) setTestSummary(data.summary)
        setDashboardStatus({ type: 'success', text: 'Endpoint tests complete' })
        setIntegrationStatus({ type: 'success', text: 'Endpoint tests complete' })
      } else {
        setDashboardStatus({ type: 'error', text: result?.error ?? 'Test failed' })
        setIntegrationStatus({ type: 'error', text: result?.error ?? 'Test failed' })
      }
    } catch {
      setDashboardStatus({ type: 'error', text: 'Failed to test endpoints' })
      setIntegrationStatus({ type: 'error', text: 'Failed to test endpoints' })
    }
    setLoadingTest(false)
    setActiveAgentId(null)
    clearStatus(setDashboardStatus)
    clearStatus(setIntegrationStatus)
  }

  const handleTestSingle = async (endpoint: EndpointConfig) => {
    setLoadingTest(true)
    setActiveAgentId(AGENT_IDS.apiIntegration)
    setIntegrationStatus({ type: 'info', text: `Testing ${endpoint.name}...` })
    try {
      const message = `Test this API endpoint: ${JSON.stringify({ name: endpoint.name, category: endpoint.category, url: endpoint.url, method: endpoint.method, headers: endpoint.headers, payload: endpoint.payload, timeout: endpoint.timeout })}`
      const result = await callAIAgent(message, AGENT_IDS.apiIntegration)
      if (result.success) {
        const data = result?.response?.result
        if (Array.isArray(data?.endpoint_results)) {
          setTestResults(prev => {
            const existing = prev.filter(r => r?.endpoint_name !== endpoint.name)
            return [...existing, ...data.endpoint_results]
          })
        }
        if (data?.summary) setTestSummary(data.summary)
        setIntegrationStatus({ type: 'success', text: `${endpoint.name} test complete` })
      } else {
        setIntegrationStatus({ type: 'error', text: result?.error ?? 'Test failed' })
      }
    } catch {
      setIntegrationStatus({ type: 'error', text: 'Failed to test endpoint' })
    }
    setLoadingTest(false)
    setActiveAgentId(null)
    clearStatus(setIntegrationStatus)
  }

  const handleRefreshMetrics = async () => {
    setLoadingMetrics(true)
    setActiveAgentId(AGENT_IDS.performanceMonitor)
    setMetricsStatus({ type: 'info', text: 'Gathering performance metrics...' })
    try {
      const message = `Analyze performance metrics for the Darvin Dating platform API endpoints:\n${JSON.stringify(endpoints.map(e => ({ name: e.name, category: e.category, url: e.url })))}`
      const result = await callAIAgent(message, AGENT_IDS.performanceMonitor)
      if (result.success) {
        const data = result?.response?.result
        if (Array.isArray(data?.metrics)) setMetrics(data.metrics)
        if (data?.overall_health) setOverallHealth(data.overall_health)
        if (Array.isArray(data?.recommendations)) setRecommendations(data.recommendations)
        setMetricsStatus({ type: 'success', text: 'Metrics refreshed successfully' })
      } else {
        setMetricsStatus({ type: 'error', text: result?.error ?? 'Failed to get metrics' })
      }
    } catch {
      setMetricsStatus({ type: 'error', text: 'Failed to refresh metrics' })
    }
    setLoadingMetrics(false)
    setActiveAgentId(null)
    clearStatus(setMetricsStatus)
  }

  const handleGenerateDocs = async () => {
    setLoadingDocs(true)
    setActiveAgentId(AGENT_IDS.documentation)
    setDocsStatus({ type: 'info', text: 'Generating documentation...' })
    try {
      const message = `Generate comprehensive API integration documentation for the Darvin Dating platform with these endpoints:\n${JSON.stringify(endpoints.map(e => ({ name: e.name, category: e.category, url: e.url, method: e.method })))}`
      const result = await callAIAgent(message, AGENT_IDS.documentation)
      if (result.success) {
        const data = result?.response?.result
        if (data?.documentation) setDocumentation(data.documentation)
        if (Array.isArray(data?.checklist)) setDocChecklist(data.checklist)
        setDocsStatus({ type: 'success', text: 'Documentation generated successfully' })
      } else {
        setDocsStatus({ type: 'error', text: result?.error ?? 'Failed to generate docs' })
      }
    } catch {
      setDocsStatus({ type: 'error', text: 'Failed to generate documentation' })
    }
    setLoadingDocs(false)
    setActiveAgentId(null)
    clearStatus(setDocsStatus)
  }

  const handleRunHealthCheck = async (slackChannel?: string) => {
    setLoadingHealth(true)
    setActiveAgentId(AGENT_IDS.failureAlert)
    setDashboardStatus({ type: 'info', text: 'Running health check...' })
    setAlertsStatus({ type: 'info', text: 'Running health check...' })
    try {
      let message = `Run a health check on the Darvin Dating platform API endpoints:\n${JSON.stringify(endpoints.map(e => ({ name: e.name, category: e.category, url: e.url, method: e.method })))}`
      if (slackChannel) {
        message += `\n\nPost alerts to Slack channel: ${slackChannel}`
      }
      const result = await callAIAgent(message, AGENT_IDS.failureAlert)
      if (result.success) {
        const data = result?.response?.result
        if (Array.isArray(data?.alerts)) setAlerts(data.alerts)
        if (data?.health_summary) setHealthSummary(data.health_summary)
        if (data?.slack_notification_sent) setSlackNotification(data.slack_notification_sent)
        setDashboardStatus({ type: 'success', text: 'Health check complete' })
        setAlertsStatus({ type: 'success', text: 'Health check complete' })
      } else {
        setDashboardStatus({ type: 'error', text: result?.error ?? 'Health check failed' })
        setAlertsStatus({ type: 'error', text: result?.error ?? 'Health check failed' })
      }
    } catch {
      setDashboardStatus({ type: 'error', text: 'Failed to run health check' })
      setAlertsStatus({ type: 'error', text: 'Failed to run health check' })
    }
    setLoadingHealth(false)
    setActiveAgentId(null)
    clearStatus(setDashboardStatus)
    clearStatus(setAlertsStatus)
  }

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex">
        <Sidebar activeView={activeView} onViewChange={setActiveView} collapsed={sidebarCollapsed} onToggleCollapse={() => setSidebarCollapsed(prev => !prev)} />

        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="h-12 border-b border-border flex items-center justify-end px-4 gap-3 flex-shrink-0">
            {activeAgentId && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground mr-auto">
                <span className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: 'hsl(346 65% 45%)' }} />
                Agent Active: {activeAgentId === AGENT_IDS.apiIntegration ? 'API Integration' : activeAgentId === AGENT_IDS.performanceMonitor ? 'Performance Monitor' : activeAgentId === AGENT_IDS.documentation ? 'Documentation' : 'Failure Alert'}
              </div>
            )}
            <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground">Sample Data</Label>
            <Switch id="sample-toggle" checked={sampleMode} onCheckedChange={setSampleMode} />
          </div>

          {activeView === 'dashboard' && (
            <DashboardView
              endpoints={endpoints}
              alerts={alerts}
              loadingTest={loadingTest}
              loadingHealth={loadingHealth}
              onTestAll={handleTestAll}
              onRunHealthCheck={() => handleRunHealthCheck()}
              statusMsg={dashboardStatus}
            />
          )}

          {activeView === 'integration' && (
            <IntegrationHubView
              endpoints={endpoints}
              onUpdateEndpoints={updateEndpoints}
              testResults={testResults}
              testSummary={testSummary}
              loadingTest={loadingTest}
              onTestSingle={handleTestSingle}
              onTestAll={handleTestAll}
              statusMsg={integrationStatus}
            />
          )}

          {activeView === 'metrics' && (
            <MetricsView
              metrics={metrics}
              overallHealth={overallHealth}
              recommendations={recommendations}
              loading={loadingMetrics}
              onRefresh={handleRefreshMetrics}
              statusMsg={metricsStatus}
            />
          )}

          {activeView === 'docs' && (
            <DocumentationView
              documentation={documentation}
              checklist={docChecklist}
              loading={loadingDocs}
              onGenerate={handleGenerateDocs}
              statusMsg={docsStatus}
            />
          )}

          {activeView === 'alerts' && (
            <AlertsView
              alerts={alerts}
              healthSummary={healthSummary}
              slackNotification={slackNotification}
              loading={loadingHealth}
              onRunHealthCheck={handleRunHealthCheck}
              statusMsg={alertsStatus}
            />
          )}

          {activeView === 'schedules' && (
            <ScheduleView
              statusMsg={scheduleStatus}
              onStatusMsg={setScheduleStatus}
            />
          )}
        </div>
      </div>
    </ErrorBoundary>
  )
}
