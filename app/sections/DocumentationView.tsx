'use client'

import React, { useState, useRef } from 'react'
import { FiFileText, FiLoader, FiCopy, FiCheck, FiCheckCircle, FiXCircle, FiAlertCircle, FiClock } from 'react-icons/fi'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { copyToClipboard } from '@/lib/clipboard'

interface DocSection {
  section_title?: string
  section_id?: string
  content?: string
  subsections?: { title?: string; content?: string }[]
}

interface Documentation {
  title?: string
  generated_at?: string
  version?: string
  executive_summary?: string
  sections?: DocSection[]
}

interface ChecklistItem {
  item?: string
  category?: string
  status?: string
  notes?: string
}

interface DocumentationViewProps {
  documentation: Documentation | null
  checklist: ChecklistItem[]
  loading: boolean
  onGenerate: () => void
  statusMsg: { type: 'success' | 'error' | 'info'; text: string } | null
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) => i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part)
}

export default function DocumentationView({ documentation, checklist, loading, onGenerate, statusMsg }: DocumentationViewProps) {
  const [copied, setCopied] = useState(false)
  const [activeSection, setActiveSection] = useState<string | null>(null)
  const contentRef = useRef<HTMLDivElement>(null)

  const safeSections = Array.isArray(documentation?.sections) ? documentation.sections : []
  const safeChecklist = Array.isArray(checklist) ? checklist : []

  const handleCopy = async () => {
    if (!documentation) return
    let text = `# ${documentation.title ?? 'API Documentation'}\n\n`
    if (documentation.executive_summary) text += `## Executive Summary\n${documentation.executive_summary}\n\n`
    safeSections.forEach(s => {
      text += `## ${s?.section_title ?? ''}\n${s?.content ?? ''}\n\n`
      if (Array.isArray(s?.subsections)) {
        s.subsections.forEach(sub => {
          text += `### ${sub?.title ?? ''}\n${sub?.content ?? ''}\n\n`
        })
      }
    })
    if (safeChecklist.length > 0) {
      text += `## Deployment Checklist\n`
      safeChecklist.forEach(c => {
        text += `- [${(c?.status ?? '').toLowerCase() === 'complete' || (c?.status ?? '').toLowerCase() === 'passed' ? 'x' : ' '}] ${c?.item ?? ''} (${c?.category ?? ''})\n`
      })
    }
    await copyToClipboard(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const scrollToSection = (id: string) => {
    setActiveSection(id)
    const el = document.getElementById(`doc-section-${id}`)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const checkStatusIcon = (status?: string) => {
    const s = (status ?? '').toLowerCase()
    if (s === 'complete' || s === 'passed' || s === 'done') return <FiCheckCircle className="w-4 h-4 text-green-400" />
    if (s === 'failed' || s === 'error') return <FiXCircle className="w-4 h-4 text-red-400" />
    if (s === 'pending' || s === 'in_progress') return <FiClock className="w-4 h-4 text-yellow-400" />
    return <FiAlertCircle className="w-4 h-4 text-muted-foreground" />
  }

  return (
    <div className="flex-1 overflow-hidden flex flex-col">
      <div className="px-6 py-4 border-b border-border flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-sans font-bold text-foreground">Documentation</h1>
          <p className="text-sm text-muted-foreground mt-1">Auto-generated API integration docs</p>
        </div>
        <div className="flex items-center gap-3">
          {statusMsg && (
            <div className={`text-sm px-3 py-1.5 rounded-lg ${statusMsg.type === 'success' ? 'bg-green-900/30 text-green-400' : statusMsg.type === 'error' ? 'bg-red-900/30 text-red-400' : 'bg-blue-900/30 text-blue-400'}`}>
              {statusMsg.text}
            </div>
          )}
          {documentation && (
            <Button variant="outline" onClick={handleCopy} className="gap-2 border-border">
              {copied ? <FiCheck className="w-4 h-4 text-green-400" /> : <FiCopy className="w-4 h-4" />}
              {copied ? 'Copied' : 'Copy as Text'}
            </Button>
          )}
          <Button onClick={onGenerate} disabled={loading} className="gap-2" style={{ backgroundColor: 'hsl(346 65% 45%)', color: 'white' }}>
            {loading ? <FiLoader className="w-4 h-4 animate-spin" /> : <FiFileText className="w-4 h-4" />}
            Generate Docs
          </Button>
        </div>
      </div>

      {loading && !documentation && (
        <div className="flex-1 p-6 space-y-4">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-32 w-full" />
        </div>
      )}

      {!documentation && !loading && (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center py-16">
            <FiFileText className="w-16 h-16 mx-auto mb-4 text-muted-foreground/20" />
            <p className="text-lg font-medium text-foreground mb-2">No Documentation Generated</p>
            <p className="text-sm text-muted-foreground mb-6">Click Generate Docs to create comprehensive API documentation</p>
            <Button onClick={onGenerate} disabled={loading} className="gap-2" style={{ backgroundColor: 'hsl(346 65% 45%)', color: 'white' }}>
              <FiFileText className="w-4 h-4" /> Generate Documentation
            </Button>
          </div>
        </div>
      )}

      {documentation && (
        <div className="flex-1 flex overflow-hidden">
          {safeSections.length > 0 && (
            <div className="w-56 border-r border-border p-4 hidden lg:block">
              <p className="text-xs font-medium text-muted-foreground mb-3 uppercase tracking-wider">Contents</p>
              <nav className="space-y-1">
                <button onClick={() => scrollToSection('summary')} className={`w-full text-left text-sm py-1.5 px-2 rounded-md transition-colors ${activeSection === 'summary' ? 'text-foreground bg-secondary' : 'text-muted-foreground hover:text-foreground'}`}>
                  Executive Summary
                </button>
                {safeSections.map((s, idx) => (
                  <button key={s?.section_id ?? idx} onClick={() => scrollToSection(s?.section_id ?? String(idx))} className={`w-full text-left text-sm py-1.5 px-2 rounded-md transition-colors truncate ${activeSection === (s?.section_id ?? String(idx)) ? 'text-foreground bg-secondary' : 'text-muted-foreground hover:text-foreground'}`}>
                    {s?.section_title ?? `Section ${idx + 1}`}
                  </button>
                ))}
                {safeChecklist.length > 0 && (
                  <button onClick={() => scrollToSection('checklist')} className={`w-full text-left text-sm py-1.5 px-2 rounded-md transition-colors ${activeSection === 'checklist' ? 'text-foreground bg-secondary' : 'text-muted-foreground hover:text-foreground'}`}>
                    Deployment Checklist
                  </button>
                )}
              </nav>
            </div>
          )}

          <ScrollArea className="flex-1">
            <div ref={contentRef} className="p-6 max-w-4xl space-y-8">
              <div>
                <h2 className="text-xl font-sans font-bold text-foreground">{documentation.title ?? 'API Documentation'}</h2>
                <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                  {documentation.version && <Badge variant="outline" className="text-xs border-border">v{documentation.version}</Badge>}
                  {documentation.generated_at && <span>Generated: {documentation.generated_at}</span>}
                </div>
              </div>

              {documentation.executive_summary && (
                <div id="doc-section-summary">
                  <h3 className="text-base font-sans font-semibold text-foreground mb-3">Executive Summary</h3>
                  <Card className="bg-secondary/30 border-border">
                    <CardContent className="p-4 text-muted-foreground">
                      {renderMarkdown(documentation.executive_summary)}
                    </CardContent>
                  </Card>
                </div>
              )}

              {safeSections.map((section, idx) => (
                <div key={section?.section_id ?? idx} id={`doc-section-${section?.section_id ?? idx}`}>
                  <h3 className="text-base font-sans font-semibold text-foreground mb-3">{section?.section_title ?? `Section ${idx + 1}`}</h3>
                  {section?.content && (
                    <div className="text-muted-foreground mb-4">
                      {renderMarkdown(section.content)}
                    </div>
                  )}
                  {Array.isArray(section?.subsections) && section.subsections.length > 0 && (
                    <div className="space-y-4 ml-4 border-l-2 border-border pl-4">
                      {section.subsections.map((sub, si) => (
                        <div key={si}>
                          <h4 className="text-sm font-semibold text-foreground mb-1.5">{sub?.title ?? ''}</h4>
                          <div className="text-muted-foreground">
                            {renderMarkdown(sub?.content ?? '')}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  <Separator className="opacity-20 mt-6" />
                </div>
              ))}

              {safeChecklist.length > 0 && (
                <div id="doc-section-checklist">
                  <h3 className="text-base font-sans font-semibold text-foreground mb-3">Deployment Checklist</h3>
                  <div className="space-y-2">
                    {safeChecklist.map((item, idx) => (
                      <Card key={idx} className="bg-secondary/20 border-border">
                        <CardContent className="p-3 flex items-start gap-3">
                          {checkStatusIcon(item?.status)}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-0.5">
                              <span className="text-sm font-medium text-foreground">{item?.item ?? ''}</span>
                              <Badge variant="outline" className="text-[10px] border-border">{item?.category ?? ''}</Badge>
                            </div>
                            {item?.notes && <p className="text-xs text-muted-foreground">{item.notes}</p>}
                          </div>
                          <Badge className={`text-xs border-0 capitalize ${(item?.status ?? '').toLowerCase() === 'complete' || (item?.status ?? '').toLowerCase() === 'passed' ? 'bg-green-900/30 text-green-400' : (item?.status ?? '').toLowerCase() === 'failed' ? 'bg-red-900/30 text-red-400' : 'bg-yellow-900/30 text-yellow-400'}`}>
                            {item?.status ?? 'pending'}
                          </Badge>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>
        </div>
      )}
    </div>
  )
}
