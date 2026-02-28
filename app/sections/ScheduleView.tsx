'use client'

import React, { useState, useEffect } from 'react'
import { FiClock, FiLoader, FiPlay, FiPause, FiRefreshCw, FiCheckCircle, FiXCircle, FiCalendar } from 'react-icons/fi'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { listSchedules, getScheduleLogs, pauseSchedule, resumeSchedule, triggerScheduleNow, cronToHuman } from '@/lib/scheduler'
import type { Schedule, ExecutionLog } from '@/lib/scheduler'

const SCHEDULE_IDS = {
  performanceMonitor: '69a23bf025d4d77f732effbd',
  failureAlert: '69a23bf025d4d77f732effbe',
}

const AGENT_IDS = {
  performanceMonitor: '69a23bccbcf118394782550a',
  failureAlert: '69a23be627b2efe3a887db0e',
}

interface ScheduleViewProps {
  statusMsg: { type: 'success' | 'error' | 'info'; text: string } | null
  onStatusMsg: (msg: { type: 'success' | 'error' | 'info'; text: string } | null) => void
}

export default function ScheduleView({ statusMsg, onStatusMsg }: ScheduleViewProps) {
  const [schedules, setSchedules] = useState<Schedule[]>([])
  const [logs, setLogs] = useState<Record<string, ExecutionLog[]>>({})
  const [loading, setLoading] = useState(false)
  const [loadingAction, setLoadingAction] = useState<string | null>(null)
  const [selectedLogSchedule, setSelectedLogSchedule] = useState<string | null>(null)

  const loadSchedules = async () => {
    setLoading(true)
    const result = await listSchedules()
    if (result.success) {
      setSchedules(result.schedules)
    } else {
      onStatusMsg({ type: 'error', text: result.error ?? 'Failed to load schedules' })
    }
    setLoading(false)
  }

  const loadLogs = async (scheduleId: string) => {
    const result = await getScheduleLogs(scheduleId, { limit: 10 })
    if (result.success) {
      setLogs(prev => ({ ...prev, [scheduleId]: result.executions }))
    }
  }

  useEffect(() => {
    loadSchedules()
  }, [])

  const handleToggle = async (schedule: Schedule) => {
    setLoadingAction(schedule.id)
    if (schedule.is_active) {
      const result = await pauseSchedule(schedule.id)
      if (result.success) {
        onStatusMsg({ type: 'success', text: 'Schedule paused successfully' })
      } else {
        onStatusMsg({ type: 'error', text: result.error ?? 'Failed to pause' })
      }
    } else {
      const result = await resumeSchedule(schedule.id)
      if (result.success) {
        onStatusMsg({ type: 'success', text: 'Schedule resumed successfully' })
      } else {
        onStatusMsg({ type: 'error', text: result.error ?? 'Failed to resume' })
      }
    }
    await loadSchedules()
    setLoadingAction(null)
  }

  const handleTrigger = async (scheduleId: string) => {
    setLoadingAction(scheduleId)
    const result = await triggerScheduleNow(scheduleId)
    if (result.success) {
      onStatusMsg({ type: 'success', text: 'Schedule triggered successfully' })
    } else {
      onStatusMsg({ type: 'error', text: result.error ?? 'Failed to trigger' })
    }
    setLoadingAction(null)
  }

  const handleViewLogs = async (scheduleId: string) => {
    if (selectedLogSchedule === scheduleId) {
      setSelectedLogSchedule(null)
      return
    }
    setSelectedLogSchedule(scheduleId)
    await loadLogs(scheduleId)
  }

  const getScheduleInfo = (scheduleId: string) => {
    if (scheduleId === SCHEDULE_IDS.performanceMonitor) return { name: 'Performance Monitor', desc: 'Monitors API response times & health metrics', agentId: AGENT_IDS.performanceMonitor }
    if (scheduleId === SCHEDULE_IDS.failureAlert) return { name: 'Failure Alert', desc: 'Detects failures & sends Slack alerts', agentId: AGENT_IDS.failureAlert }
    return { name: 'Unknown Schedule', desc: '', agentId: '' }
  }

  const relevantSchedules = schedules.filter(s => s.id === SCHEDULE_IDS.performanceMonitor || s.id === SCHEDULE_IDS.failureAlert || s.agent_id === AGENT_IDS.performanceMonitor || s.agent_id === AGENT_IDS.failureAlert)

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="p-6 max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-sans font-bold text-foreground">Schedule Management</h1>
            <p className="text-sm text-muted-foreground mt-1">Manage automated monitoring schedules</p>
          </div>
          <div className="flex items-center gap-3">
            {statusMsg && (
              <div className={`text-sm px-3 py-1.5 rounded-lg ${statusMsg.type === 'success' ? 'bg-green-900/30 text-green-400' : statusMsg.type === 'error' ? 'bg-red-900/30 text-red-400' : 'bg-blue-900/30 text-blue-400'}`}>
                {statusMsg.text}
              </div>
            )}
            <Button onClick={loadSchedules} disabled={loading} variant="outline" className="gap-2 border-border">
              {loading ? <FiLoader className="w-4 h-4 animate-spin" /> : <FiRefreshCw className="w-4 h-4" />}
              Refresh
            </Button>
          </div>
        </div>

        {loading && schedules.length === 0 && (
          <div className="space-y-4">
            <Skeleton className="h-40 w-full rounded-xl" />
            <Skeleton className="h-40 w-full rounded-xl" />
          </div>
        )}

        {relevantSchedules.length === 0 && !loading && (
          <Card className="bg-card border-border">
            <CardContent className="p-12 text-center">
              <FiClock className="w-12 h-12 mx-auto mb-3 text-muted-foreground/20" />
              <p className="text-sm text-muted-foreground">No schedules found</p>
              <p className="text-xs text-muted-foreground mt-1">Schedules for Performance Monitor and Failure Alert agents will appear here</p>
            </CardContent>
          </Card>
        )}

        {(relevantSchedules.length > 0 ? relevantSchedules : schedules.slice(0, 2)).map(schedule => {
          const info = getScheduleInfo(schedule.id)
          const safeLogs = Array.isArray(logs[schedule.id]) ? logs[schedule.id] : []
          const isLoadingThis = loadingAction === schedule.id
          const isShowingLogs = selectedLogSchedule === schedule.id

          return (
            <Card key={schedule.id} className="bg-card border-border">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'hsl(346 65% 45% / 0.15)', color: 'hsl(346 65% 55%)' }}>
                      <FiClock className="w-5 h-5" />
                    </div>
                    <div>
                      <CardTitle className="text-base font-sans">{info.name || schedule.agent_id?.slice(0, 8)}</CardTitle>
                      <p className="text-xs text-muted-foreground mt-0.5">{info.desc || `Agent: ${schedule.agent_id ?? ''}`}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={`text-xs border-0 ${schedule.is_active ? 'bg-green-900/30 text-green-400' : 'bg-muted text-muted-foreground'}`}>
                      {schedule.is_active ? 'Active' : 'Paused'}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0 space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Schedule</p>
                    <p className="text-foreground font-medium text-xs">{schedule.cron_expression ? cronToHuman(schedule.cron_expression) : '--'}</p>
                    <p className="text-[10px] text-muted-foreground font-mono mt-0.5">{schedule.cron_expression ?? '--'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Timezone</p>
                    <p className="text-foreground text-xs">{schedule.timezone ?? 'UTC'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Last Run</p>
                    <p className="text-foreground text-xs">{schedule.last_run_at ?? 'Never'}</p>
                    {schedule.last_run_success !== null && schedule.last_run_success !== undefined && (
                      <div className="flex items-center gap-1 mt-0.5">
                        {schedule.last_run_success ? <FiCheckCircle className="w-3 h-3 text-green-400" /> : <FiXCircle className="w-3 h-3 text-red-400" />}
                        <span className={`text-[10px] ${schedule.last_run_success ? 'text-green-400' : 'text-red-400'}`}>{schedule.last_run_success ? 'Success' : 'Failed'}</span>
                      </div>
                    )}
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Next Run</p>
                    <p className="text-foreground text-xs">{schedule.next_run_time ?? 'N/A'}</p>
                  </div>
                </div>

                <Separator className="opacity-20" />

                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={() => handleToggle(schedule)} disabled={isLoadingThis} className={`gap-1.5 text-xs border-border ${schedule.is_active ? 'hover:text-yellow-400' : 'hover:text-green-400'}`}>
                    {isLoadingThis ? <FiLoader className="w-3.5 h-3.5 animate-spin" /> : schedule.is_active ? <FiPause className="w-3.5 h-3.5" /> : <FiPlay className="w-3.5 h-3.5" />}
                    {schedule.is_active ? 'Pause Schedule' : 'Resume Schedule'}
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => handleTrigger(schedule.id)} disabled={isLoadingThis} className="gap-1.5 text-xs border-border">
                    {isLoadingThis ? <FiLoader className="w-3.5 h-3.5 animate-spin" /> : <FiPlay className="w-3.5 h-3.5" />}
                    Trigger Now
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => handleViewLogs(schedule.id)} className="gap-1.5 text-xs text-muted-foreground">
                    <FiCalendar className="w-3.5 h-3.5" />
                    {isShowingLogs ? 'Hide Logs' : 'View Logs'}
                  </Button>
                </div>

                {isShowingLogs && (
                  <div className="mt-3">
                    <h4 className="text-sm font-medium text-foreground mb-2">Execution Logs</h4>
                    {safeLogs.length === 0 ? (
                      <p className="text-xs text-muted-foreground py-4 text-center">No execution logs yet</p>
                    ) : (
                      <ScrollArea className="max-h-[240px]">
                        <div className="space-y-2">
                          {safeLogs.map((log, idx) => (
                            <div key={log.id ?? idx} className="p-3 bg-secondary/30 rounded-lg border border-border text-xs">
                              <div className="flex items-center justify-between mb-1.5">
                                <div className="flex items-center gap-2">
                                  {log.success ? <FiCheckCircle className="w-3.5 h-3.5 text-green-400" /> : <FiXCircle className="w-3.5 h-3.5 text-red-400" />}
                                  <span className={log.success ? 'text-green-400' : 'text-red-400'}>{log.success ? 'Success' : 'Failed'}</span>
                                  <Badge variant="outline" className="text-[10px] border-border">Attempt {log.attempt ?? 1}/{log.max_attempts ?? 1}</Badge>
                                </div>
                                <span className="text-muted-foreground">{log.executed_at ?? '--'}</span>
                              </div>
                              {log.response_status !== undefined && (
                                <span className="text-muted-foreground">HTTP {log.response_status}</span>
                              )}
                              {log.error_message && (
                                <p className="text-red-400 mt-1">{log.error_message}</p>
                              )}
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
