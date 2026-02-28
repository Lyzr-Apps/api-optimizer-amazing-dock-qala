'use client'

import React, { useState } from 'react'
import { FiPlus, FiTrash2, FiPlay, FiCheck, FiX, FiLoader, FiChevronDown, FiChevronRight, FiCircle, FiSave } from 'react-icons/fi'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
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

interface IntegrationHubViewProps {
  endpoints: EndpointConfig[]
  onUpdateEndpoints: (eps: EndpointConfig[]) => void
  testResults: TestResultItem[]
  testSummary: TestSummary | null
  loadingTest: boolean
  onTestSingle: (endpoint: EndpointConfig) => void
  onTestAll: () => void
  statusMsg: { type: 'success' | 'error' | 'info'; text: string } | null
}

const methods = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH']
const categories: ('KYC' | 'Payments' | 'Messaging' | 'Geolocation')[] = ['KYC', 'Payments', 'Messaging', 'Geolocation']

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-2 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-2 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-3 mb-1">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{line.slice(2)}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{line}</p>
      })}
    </div>
  )
}

export default function IntegrationHubView({ endpoints, onUpdateEndpoints, testResults, testSummary, loadingTest, onTestSingle, onTestAll, statusMsg }: IntegrationHubViewProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({ KYC: true, Payments: true, Messaging: true, Geolocation: true })
  const [headerKey, setHeaderKey] = useState('')
  const [headerVal, setHeaderVal] = useState('')

  const selected = endpoints.find(e => e.id === selectedId) ?? null

  const toggleCategory = (cat: string) => {
    setExpandedCategories(prev => ({ ...prev, [cat]: !prev[cat] }))
  }

  const addEndpoint = (category: 'KYC' | 'Payments' | 'Messaging' | 'Geolocation') => {
    const newEp: EndpointConfig = {
      id: `ep_${Date.now()}`,
      name: `New ${category} Endpoint`,
      category,
      url: '',
      method: 'GET',
      headers: {},
      authType: 'none',
      authValue: '',
      payload: '',
      timeout: 30,
      status: 'not_configured',
    }
    const updated = [...endpoints, newEp]
    onUpdateEndpoints(updated)
    setSelectedId(newEp.id)
  }

  const deleteEndpoint = (id: string) => {
    const updated = endpoints.filter(e => e.id !== id)
    onUpdateEndpoints(updated)
    if (selectedId === id) setSelectedId(null)
  }

  const updateField = (field: keyof EndpointConfig, value: string | number) => {
    if (!selectedId) return
    const updated = endpoints.map(e => e.id === selectedId ? { ...e, [field]: value } : e)
    onUpdateEndpoints(updated)
  }

  const addHeader = () => {
    if (!selectedId || !headerKey.trim()) return
    const updated = endpoints.map(e => e.id === selectedId ? { ...e, headers: { ...e.headers, [headerKey]: headerVal } } : e)
    onUpdateEndpoints(updated)
    setHeaderKey('')
    setHeaderVal('')
  }

  const removeHeader = (key: string) => {
    if (!selectedId) return
    const updated = endpoints.map(e => {
      if (e.id !== selectedId) return e
      const newHeaders = { ...e.headers }
      delete newHeaders[key]
      return { ...e, headers: newHeaders }
    })
    onUpdateEndpoints(updated)
  }

  const saveConfig = () => {
    try {
      localStorage.setItem('darvin-endpoints', JSON.stringify(endpoints))
    } catch {}
  }

  const methodColor: Record<string, string> = {
    GET: 'bg-green-900/30 text-green-400',
    POST: 'bg-blue-900/30 text-blue-400',
    PUT: 'bg-yellow-900/30 text-yellow-400',
    DELETE: 'bg-red-900/30 text-red-400',
    PATCH: 'bg-purple-900/30 text-purple-400',
  }

  const statusDot = (status?: string) => {
    if (status === 'healthy') return 'bg-green-500'
    if (status === 'degraded') return 'bg-yellow-500'
    if (status === 'down') return 'bg-red-500'
    return 'bg-muted-foreground/40'
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="px-6 py-4 border-b border-border flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-sans font-bold text-foreground">Integration Hub</h1>
          <p className="text-sm text-muted-foreground mt-1">Configure and test API endpoints</p>
        </div>
        <div className="flex items-center gap-3">
          {statusMsg && (
            <div className={`text-sm px-3 py-1.5 rounded-lg ${statusMsg.type === 'success' ? 'bg-green-900/30 text-green-400' : statusMsg.type === 'error' ? 'bg-red-900/30 text-red-400' : 'bg-blue-900/30 text-blue-400'}`}>
              {statusMsg.text}
            </div>
          )}
          <Button onClick={onTestAll} disabled={loadingTest} className="gap-2" style={{ backgroundColor: 'hsl(346 65% 45%)', color: 'white' }}>
            {loadingTest ? <FiLoader className="w-4 h-4 animate-spin" /> : <FiPlay className="w-4 h-4" />}
            Test All
          </Button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        <div className="w-72 border-r border-border flex flex-col">
          <ScrollArea className="flex-1">
            <div className="p-3 space-y-1">
              {categories.map(cat => {
                const catEndpoints = endpoints.filter(e => e.category === cat)
                const expanded = expandedCategories[cat] ?? true
                return (
                  <div key={cat}>
                    <button
                      onClick={() => toggleCategory(cat)}
                      className="flex items-center justify-between w-full px-2 py-2 text-sm font-medium text-foreground hover:bg-secondary/50 rounded-md transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        {expanded ? <FiChevronDown className="w-3.5 h-3.5" /> : <FiChevronRight className="w-3.5 h-3.5" />}
                        <span>{cat}</span>
                        <Badge variant="outline" className="text-xs border-border ml-1">{catEndpoints.length}</Badge>
                      </div>
                      <button
                        onClick={(e) => { e.stopPropagation(); addEndpoint(cat); }}
                        className="p-1 hover:bg-muted rounded transition-colors"
                      >
                        <FiPlus className="w-3 h-3 text-muted-foreground" />
                      </button>
                    </button>
                    {expanded && catEndpoints.map(ep => (
                      <button
                        key={ep.id}
                        onClick={() => setSelectedId(ep.id)}
                        className={`flex items-center gap-2 w-full px-3 py-2 ml-2 text-sm rounded-md transition-colors ${selectedId === ep.id ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-secondary/30'}`}
                      >
                        <span className={`w-2 h-2 rounded-full flex-shrink-0 ${statusDot(ep.status)}`} />
                        <Badge className={`${methodColor[ep.method] ?? 'bg-muted text-muted-foreground'} border-0 text-[10px] px-1.5 py-0 font-mono`}>{ep.method}</Badge>
                        <span className="truncate text-xs">{ep.name}</span>
                      </button>
                    ))}
                  </div>
                )
              })}
            </div>
          </ScrollArea>
        </div>

        <div className="flex-1 flex flex-col overflow-hidden">
          <ScrollArea className="flex-1">
            <div className="p-6 space-y-6">
              {!selected ? (
                <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                  <FiCircle className="w-12 h-12 mb-3 opacity-30" />
                  <p className="text-sm">Select an endpoint or add a new one</p>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-sans font-semibold text-foreground">Configure Endpoint</h2>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => deleteEndpoint(selected.id)} className="gap-1 text-red-400 border-red-900/30 hover:bg-red-900/20">
                        <FiTrash2 className="w-3.5 h-3.5" /> Delete
                      </Button>
                      <Button variant="outline" size="sm" onClick={saveConfig} className="gap-1 border-border">
                        <FiSave className="w-3.5 h-3.5" /> Save
                      </Button>
                      <Button size="sm" onClick={() => onTestSingle(selected)} disabled={loadingTest} className="gap-1" style={{ backgroundColor: 'hsl(346 65% 45%)', color: 'white' }}>
                        {loadingTest ? <FiLoader className="w-3.5 h-3.5 animate-spin" /> : <FiPlay className="w-3.5 h-3.5" />} Test
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-xs text-muted-foreground">Endpoint Name</Label>
                      <Input value={selected.name} onChange={(e) => updateField('name', e.target.value)} className="bg-secondary border-border" />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs text-muted-foreground">Category</Label>
                      <Select value={selected.category} onValueChange={(v) => updateField('category', v)}>
                        <SelectTrigger className="bg-secondary border-border">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-[1fr_120px] gap-4">
                    <div className="space-y-2">
                      <Label className="text-xs text-muted-foreground">URL</Label>
                      <Input value={selected.url} onChange={(e) => updateField('url', e.target.value)} placeholder="https://api.example.com/v1/..." className="bg-secondary border-border font-mono text-sm" />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs text-muted-foreground">Method</Label>
                      <Select value={selected.method} onValueChange={(v) => updateField('method', v)}>
                        <SelectTrigger className="bg-secondary border-border">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {methods.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-xs text-muted-foreground">Auth Type</Label>
                      <Select value={selected.authType} onValueChange={(v) => updateField('authType', v)}>
                        <SelectTrigger className="bg-secondary border-border">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">None</SelectItem>
                          <SelectItem value="api_key">API Key</SelectItem>
                          <SelectItem value="bearer">Bearer Token</SelectItem>
                          <SelectItem value="oauth">OAuth 2.0</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs text-muted-foreground">Auth Value</Label>
                      <Input type="password" value={selected.authValue} onChange={(e) => updateField('authValue', e.target.value)} placeholder="Enter token or key..." className="bg-secondary border-border" />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground">Headers</Label>
                    <div className="space-y-2">
                      {Object.entries(selected.headers ?? {}).map(([k, v]) => (
                        <div key={k} className="flex items-center gap-2">
                          <code className="text-xs bg-muted px-2 py-1 rounded flex-1 text-foreground">{k}: {v}</code>
                          <Button variant="ghost" size="sm" onClick={() => removeHeader(k)} className="h-7 w-7 p-0 text-muted-foreground hover:text-red-400">
                            <FiX className="w-3 h-3" />
                          </Button>
                        </div>
                      ))}
                      <div className="flex gap-2">
                        <Input value={headerKey} onChange={(e) => setHeaderKey(e.target.value)} placeholder="Header key" className="bg-secondary border-border text-sm flex-1" />
                        <Input value={headerVal} onChange={(e) => setHeaderVal(e.target.value)} placeholder="Header value" className="bg-secondary border-border text-sm flex-1" />
                        <Button variant="outline" size="sm" onClick={addHeader} className="border-border">
                          <FiPlus className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-[1fr_120px] gap-4">
                    <div className="space-y-2">
                      <Label className="text-xs text-muted-foreground">Request Payload (JSON)</Label>
                      <Textarea value={selected.payload} onChange={(e) => updateField('payload', e.target.value)} placeholder='{"key": "value"}' className="bg-secondary border-border font-mono text-sm min-h-[100px]" />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-xs text-muted-foreground">Timeout (s)</Label>
                      <Input type="number" value={selected.timeout} onChange={(e) => updateField('timeout', parseInt(e.target.value) || 30)} className="bg-secondary border-border" />
                    </div>
                  </div>
                </>
              )}

              {Array.isArray(testResults) && testResults.length > 0 && (
                <>
                  <Separator className="opacity-30" />
                  <div>
                    <h3 className="text-base font-sans font-semibold text-foreground mb-4">Test Results</h3>
                    {testSummary && (
                      <Card className="bg-secondary/50 border-border mb-4">
                        <CardContent className="p-4">
                          <div className="flex items-center gap-6 flex-wrap">
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">Total:</span>
                              <span className="text-sm font-semibold text-foreground">{testSummary.total_endpoints ?? '--'}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <FiCheck className="w-3.5 h-3.5 text-green-400" />
                              <span className="text-xs text-muted-foreground">Passed:</span>
                              <span className="text-sm font-semibold text-green-400">{testSummary.passed ?? '--'}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <FiX className="w-3.5 h-3.5 text-red-400" />
                              <span className="text-xs text-muted-foreground">Failed:</span>
                              <span className="text-sm font-semibold text-red-400">{testSummary.failed ?? '--'}</span>
                            </div>
                            <Badge className={`${(testSummary.overall_status ?? '').toLowerCase() === 'pass' || (testSummary.overall_status ?? '').toLowerCase() === 'passed' ? 'bg-green-900/30 text-green-400' : 'bg-red-900/30 text-red-400'} border-0 text-xs`}>{testSummary.overall_status ?? 'Unknown'}</Badge>
                          </div>
                          {testSummary.recommendations && (
                            <div className="mt-3 text-sm text-muted-foreground">{renderMarkdown(testSummary.recommendations)}</div>
                          )}
                        </CardContent>
                      </Card>
                    )}
                    <div className="space-y-3">
                      {testResults.map((tr, idx) => {
                        const passed = (tr?.status ?? '').toLowerCase() === 'pass' || (tr?.status ?? '').toLowerCase() === 'passed'
                        return (
                          <Card key={idx} className="bg-secondary/30 border-border">
                            <CardContent className="p-4">
                              <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-2">
                                  {passed ? <FiCheck className="w-4 h-4 text-green-400" /> : <FiX className="w-4 h-4 text-red-400" />}
                                  <span className="font-medium text-sm text-foreground">{tr?.endpoint_name ?? 'Endpoint'}</span>
                                  <Badge className={`${methodColor[tr?.method ?? ''] ?? 'bg-muted text-muted-foreground'} border-0 text-[10px] px-1.5 font-mono`}>{tr?.method ?? '--'}</Badge>
                                  <Badge variant="outline" className="text-xs border-border">{tr?.category ?? ''}</Badge>
                                </div>
                                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                  <span>Status: <span className="text-foreground">{tr?.response_code ?? '--'}</span></span>
                                  <span>Time: <span className="text-foreground">{tr?.response_time_ms ?? '--'}ms</span></span>
                                </div>
                              </div>
                              {tr?.url && <p className="text-xs text-muted-foreground font-mono mb-2 truncate">{tr.url}</p>}
                              {tr?.diagnostics && (
                                <div className="text-xs bg-muted/50 p-2 rounded mt-2">
                                  <span className="text-muted-foreground font-medium">Diagnostics: </span>
                                  <span className="text-foreground">{tr.diagnostics}</span>
                                </div>
                              )}
                              {tr?.suggested_fix && (
                                <div className="text-xs bg-yellow-900/10 text-yellow-300 p-2 rounded mt-1.5">
                                  <span className="font-medium">Fix: </span>{tr.suggested_fix}
                                </div>
                              )}
                            </CardContent>
                          </Card>
                        )
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>
          </ScrollArea>
        </div>
      </div>
    </div>
  )
}
