'use client'

import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Users, Briefcase, Calendar, DollarSign, ChevronRight, Clock, UserCheck, Star } from 'lucide-react'

export interface PipelineCandidate {
  id: string
  name: string
  role: string
  score?: number
  stage: string
  company?: string
  addedAt?: string
}

interface DashboardSectionProps {
  pipelineCandidates: PipelineCandidate[]
  onSelectCandidate: (candidate: PipelineCandidate) => void
  onNavigate: (view: string) => void
}

const STAGES = [
  { key: 'sourced', label: 'Sourced', color: 'bg-blue-100 text-blue-700 border-blue-200' },
  { key: 'matched', label: 'Matched', color: 'bg-purple-100 text-purple-700 border-purple-200' },
  { key: 'evaluated', label: 'Evaluated', color: 'bg-amber-100 text-amber-700 border-amber-200' },
  { key: 'interviewing', label: 'Interviewing', color: 'bg-cyan-100 text-cyan-700 border-cyan-200' },
  { key: 'offer', label: 'Offer', color: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  { key: 'hired', label: 'Hired', color: 'bg-green-100 text-green-800 border-green-200' },
]

const ACTIVITY_ITEMS = [
  { action: 'Sourced 12 candidates', role: 'Senior Frontend Engineer', time: '2 hours ago', icon: Users },
  { action: 'Match analysis completed', role: 'Product Manager', time: '4 hours ago', icon: UserCheck },
  { action: 'Interview scheduled', role: 'Data Scientist', time: '5 hours ago', icon: Calendar },
  { action: 'Offer prepared', role: 'DevOps Lead', time: '1 day ago', icon: DollarSign },
]

export default function DashboardSection({ pipelineCandidates, onSelectCandidate, onNavigate }: DashboardSectionProps) {
  const getCandidatesForStage = (stage: string) => {
    return Array.isArray(pipelineCandidates)
      ? pipelineCandidates.filter(c => c.stage === stage)
      : []
  }

  const totalCandidates = Array.isArray(pipelineCandidates) ? pipelineCandidates.length : 0
  const interviewCount = getCandidatesForStage('interviewing').length
  const offerCount = getCandidatesForStage('offer').length
  const uniqueRoles = Array.isArray(pipelineCandidates)
    ? new Set(pipelineCandidates.map(c => c.role)).size
    : 0

  const stats = [
    { label: 'Open Roles', value: uniqueRoles || 0, icon: Briefcase, accent: 'text-blue-600' },
    { label: 'In Pipeline', value: totalCandidates, icon: Users, accent: 'text-purple-600' },
    { label: 'Interviews', value: interviewCount, icon: Calendar, accent: 'text-cyan-600' },
    { label: 'Pending Offers', value: offerCount, icon: DollarSign, accent: 'text-emerald-600' },
  ]

  return (
    <div className="space-y-6">
      {/* Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Card key={stat.label} className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18] shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{stat.label}</p>
                  <p className="text-2xl font-semibold mt-1 tracking-tight">{stat.value}</p>
                </div>
                <div className={`p-2.5 rounded-xl bg-muted/60 ${stat.accent}`}>
                  <stat.icon className="h-5 w-5" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        {/* Kanban Pipeline */}
        <div className="xl:col-span-3">
          <Card className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18]">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold tracking-tight">Hiring Pipeline</CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="w-full">
                <div className="flex gap-3 pb-2 min-w-[900px]">
                  {STAGES.map((stage) => {
                    const candidates = getCandidatesForStage(stage.key)
                    return (
                      <div key={stage.key} className="flex-1 min-w-[150px]">
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{stage.label}</span>
                          <Badge variant="secondary" className="text-[10px] h-5 px-1.5">{candidates.length}</Badge>
                        </div>
                        <div className="space-y-2 min-h-[120px]">
                          {candidates.length === 0 && (
                            <div className="rounded-lg border border-dashed border-border/60 p-4 text-center">
                              <p className="text-xs text-muted-foreground">No candidates</p>
                            </div>
                          )}
                          {candidates.map((candidate) => (
                            <button
                              key={candidate.id}
                              onClick={() => onSelectCandidate(candidate)}
                              className="w-full text-left rounded-lg border border-border/60 bg-white p-3 hover:shadow-sm transition-all hover:border-border cursor-pointer"
                            >
                              <p className="text-sm font-medium truncate">{candidate.name}</p>
                              <p className="text-xs text-muted-foreground mt-0.5 truncate">{candidate.role}</p>
                              {candidate.score != null && (
                                <div className="mt-2 flex items-center gap-1.5">
                                  <Star className="h-3 w-3 text-amber-500 fill-amber-500" />
                                  <span className="text-xs font-medium">{candidate.score}%</span>
                                </div>
                              )}
                            </button>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        {/* Activity Feed */}
        <div className="xl:col-span-1">
          <Card className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18]">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold tracking-tight">Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-1">
                {ACTIVITY_ITEMS.map((item, idx) => (
                  <React.Fragment key={idx}>
                    <div className="flex items-start gap-3 py-2.5">
                      <div className="p-1.5 rounded-lg bg-muted/60 mt-0.5">
                        <item.icon className="h-3.5 w-3.5 text-muted-foreground" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium leading-tight">{item.action}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{item.role}</p>
                        <div className="flex items-center gap-1 mt-1">
                          <Clock className="h-3 w-3 text-muted-foreground/60" />
                          <span className="text-[10px] text-muted-foreground/60">{item.time}</span>
                        </div>
                      </div>
                    </div>
                    {idx < ACTIVITY_ITEMS.length - 1 && <Separator className="opacity-50" />}
                  </React.Fragment>
                ))}
              </div>
              <button
                onClick={() => onNavigate('requisitions')}
                className="w-full mt-4 flex items-center justify-center gap-1.5 text-xs font-medium text-primary hover:text-primary/80 transition-colors py-2 rounded-lg hover:bg-muted/50"
              >
                View all activity
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
