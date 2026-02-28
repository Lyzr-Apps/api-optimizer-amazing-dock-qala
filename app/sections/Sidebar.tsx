'use client'

import React from 'react'
import { FiGrid, FiLink, FiActivity, FiFileText, FiAlertTriangle, FiClock, FiChevronLeft, FiChevronRight, FiHeart } from 'react-icons/fi'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'

export type ViewType = 'dashboard' | 'integration' | 'metrics' | 'docs' | 'alerts' | 'schedules'

interface SidebarProps {
  activeView: ViewType
  onViewChange: (view: ViewType) => void
  collapsed: boolean
  onToggleCollapse: () => void
}

const navItems: { id: ViewType; label: string; icon: React.ReactNode }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <FiGrid className="w-5 h-5" /> },
  { id: 'integration', label: 'Integration Hub', icon: <FiLink className="w-5 h-5" /> },
  { id: 'metrics', label: 'Metrics', icon: <FiActivity className="w-5 h-5" /> },
  { id: 'docs', label: 'Documentation', icon: <FiFileText className="w-5 h-5" /> },
  { id: 'alerts', label: 'Alerts & Logs', icon: <FiAlertTriangle className="w-5 h-5" /> },
  { id: 'schedules', label: 'Schedules', icon: <FiClock className="w-5 h-5" /> },
]

export default function Sidebar({ activeView, onViewChange, collapsed, onToggleCollapse }: SidebarProps) {
  return (
    <div className={`flex flex-col h-screen border-r border-border transition-all duration-300 ${collapsed ? 'w-16' : 'w-60'}`} style={{ backgroundColor: 'hsl(350 30% 5%)' }}>
      <div className="flex items-center gap-2 px-3 py-4 min-h-[56px]">
        {!collapsed && (
          <div className="flex items-center gap-2 flex-1">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'hsl(346 65% 45%)' }}>
              <FiHeart className="w-4 h-4 text-white" />
            </div>
            <span className="font-sans font-bold text-base text-foreground tracking-tight">Darvin Dating</span>
          </div>
        )}
        {collapsed && (
          <div className="flex-1 flex justify-center">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: 'hsl(346 65% 45%)' }}>
              <FiHeart className="w-4 h-4 text-white" />
            </div>
          </div>
        )}
      </div>

      <Separator className="opacity-30" />

      <ScrollArea className="flex-1 py-2">
        <nav className="flex flex-col gap-1 px-2">
          {navItems.map((item) => (
            <Button
              key={item.id}
              variant="ghost"
              onClick={() => onViewChange(item.id)}
              className={`w-full justify-start gap-3 px-3 py-2.5 h-auto text-sm font-medium transition-all duration-200 ${activeView === item.id ? 'text-accent-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-secondary'} ${collapsed ? 'justify-center px-0' : ''}`}
              style={activeView === item.id ? { backgroundColor: 'hsl(346 65% 45% / 0.15)', color: 'hsl(346 65% 55%)' } : {}}
            >
              {item.icon}
              {!collapsed && <span>{item.label}</span>}
            </Button>
          ))}
        </nav>
      </ScrollArea>

      <Separator className="opacity-30" />

      <div className="p-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={onToggleCollapse}
          className="w-full text-muted-foreground hover:text-foreground"
        >
          {collapsed ? <FiChevronRight className="w-4 h-4" /> : <FiChevronLeft className="w-4 h-4" />}
          {!collapsed && <span className="ml-2 text-xs">Collapse</span>}
        </Button>
      </div>
    </div>
  )
}
