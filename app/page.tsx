'use client'

import React, { useState, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import {
  Search, Users, Briefcase, Calendar, DollarSign, LayoutDashboard,
  ChevronLeft, ChevronRight, Bell, User, Zap, Bot, CheckCircle,
  Loader2
} from 'lucide-react'

import DashboardSection from './sections/DashboardSection'
import RequisitionSection from './sections/RequisitionSection'
import CandidateSection from './sections/CandidateSection'
import InterviewOfferSection from './sections/InterviewOfferSection'

import type { PipelineCandidate } from './sections/DashboardSection'

// --- ErrorBoundary ---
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
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">Try again</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// --- Agent Config ---
const AGENTS = [
  { id: '69a1ba5eddd8356cffb794c5', name: 'Sourcing', purpose: 'Search and identify potential candidates' },
  { id: '69a1ba5ff2417c8ef5b3870a', name: 'Matching', purpose: 'Score and rank candidates against job requirements' },
  { id: '69a1ba5fddd8356cffb794c7', name: 'Evaluation', purpose: 'Generate screening questions and assessments' },
  { id: '69a1ba788bb3a2f2a7fbee85', name: 'Scheduler', purpose: 'Schedule interviews via Google Calendar' },
  { id: '69a1ba6063cead3f400eb1c5', name: 'Analysis', purpose: 'Analyze interview notes and score performance' },
  { id: '69a1ba601ceead1a00d44bd8', name: 'Compensation', purpose: 'Generate compensation analysis and offer strategies' },
  { id: '69a1ba61826ad862d45158e1', name: 'Recommendation', purpose: 'Final hire/no-hire verdict with justification' },
]

// --- Sample Data ---
const SAMPLE_CANDIDATES: PipelineCandidate[] = [
  { id: 's1', name: 'Alex Chen', role: 'Senior Frontend Engineer', score: 92, stage: 'sourced', company: 'Meta' },
  { id: 's2', name: 'Maria Garcia', role: 'Senior Frontend Engineer', score: 87, stage: 'sourced', company: 'Stripe' },
  { id: 's3', name: 'David Kim', role: 'Product Manager', score: 85, stage: 'matched', company: 'Google' },
  { id: 's4', name: 'Priya Patel', role: 'Data Scientist', score: 90, stage: 'evaluated', company: 'Netflix' },
  { id: 's5', name: 'James Wilson', role: 'DevOps Lead', score: 78, stage: 'interviewing', company: 'AWS' },
  { id: 's6', name: 'Sophie Martin', role: 'UX Designer', score: 88, stage: 'offer', company: 'Figma' },
  { id: 's7', name: 'Ryan Brooks', role: 'Backend Engineer', score: 94, stage: 'hired', company: 'Uber' },
]

// --- Navigation Items ---
const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'requisitions', label: 'Requisitions', icon: Briefcase },
  { key: 'candidates', label: 'Candidates', icon: Users },
  { key: 'interviews', label: 'Interviews', icon: Calendar },
  { key: 'offers', label: 'Offers', icon: DollarSign },
]

export default function Page() {
  // --- State ---
  const [activeView, setActiveView] = useState('dashboard')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [showSampleData, setShowSampleData] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [pipelineCandidates, setPipelineCandidates] = useState<PipelineCandidate[]>([])
  const [selectedCandidate, setSelectedCandidate] = useState<PipelineCandidate | null>(null)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  const displayCandidates = showSampleData
    ? [...SAMPLE_CANDIDATES, ...pipelineCandidates]
    : pipelineCandidates

  // --- Handlers ---
  const handleAddToPipeline = useCallback((candidate: PipelineCandidate) => {
    setPipelineCandidates(prev => {
      if (prev.some(c => c.id === candidate.id)) return prev
      return [...prev, candidate]
    })
  }, [])

  const handleSelectCandidate = useCallback((candidate: PipelineCandidate) => {
    setSelectedCandidate(candidate)
    setActiveView('candidates')
  }, [])

  const handleUpdateStage = useCallback((id: string, stage: string) => {
    setPipelineCandidates(prev => prev.map(c => c.id === id ? { ...c, stage } : c))
  }, [])

  const handleNavigate = useCallback((view: string) => {
    setActiveView(view)
    if (view !== 'candidates') setSelectedCandidate(null)
  }, [])

  const handleBackFromCandidate = useCallback(() => {
    setSelectedCandidate(null)
    setActiveView('dashboard')
  }, [])

  // --- Render Content ---
  const renderContent = () => {
    if (activeView === 'candidates' && selectedCandidate) {
      return (
        <CandidateSection
          candidate={selectedCandidate}
          onBack={handleBackFromCandidate}
          onUpdateStage={handleUpdateStage}
          setActiveAgent={setActiveAgentId}
        />
      )
    }
    if (activeView === 'candidates' && !selectedCandidate) {
      const candidates = displayCandidates
      return (
        <div className="space-y-4">
          <Card className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18]">
            <CardContent className="p-5">
              <h2 className="text-base font-semibold tracking-tight mb-4 flex items-center gap-2"><Users className="h-4 w-4" />All Candidates</h2>
              {candidates.length === 0 ? (
                <div className="text-center py-16">
                  <Users className="h-8 w-8 text-muted-foreground/40 mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">No candidates in the pipeline yet</p>
                  <p className="text-xs text-muted-foreground/70 mt-1">Source candidates from the Requisitions tab</p>
                  <Button variant="outline" size="sm" className="mt-3 text-xs" onClick={() => setActiveView('requisitions')}>
                    <Briefcase className="mr-1 h-3 w-3" />Go to Requisitions
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {candidates.map(c => (
                    <button
                      key={c.id}
                      onClick={() => handleSelectCandidate(c)}
                      className="text-left rounded-lg border border-border/60 bg-white p-4 hover:shadow-md transition-all hover:border-border cursor-pointer"
                    >
                      <div className="flex items-start gap-3">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                          <User className="h-5 w-5 text-primary" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold truncate">{c.name}</p>
                          <p className="text-xs text-muted-foreground truncate">{c.role}</p>
                          {c.company && <p className="text-xs text-muted-foreground/70 truncate">{c.company}</p>}
                          <div className="flex items-center gap-2 mt-2">
                            <Badge variant="secondary" className="text-[10px] capitalize">{c.stage}</Badge>
                            {c.score != null && (
                              <span className="text-xs font-medium text-amber-600">{c.score}%</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )
    }
    if (activeView === 'requisitions') {
      return (
        <RequisitionSection
          onAddToPipeline={handleAddToPipeline}
          setActiveAgent={setActiveAgentId}
        />
      )
    }
    if (activeView === 'interviews') {
      return (
        <InterviewOfferSection
          pipelineCandidates={displayCandidates}
          onSelectCandidate={handleSelectCandidate}
          activeView="interviews"
        />
      )
    }
    if (activeView === 'offers') {
      return (
        <InterviewOfferSection
          pipelineCandidates={displayCandidates}
          onSelectCandidate={handleSelectCandidate}
          activeView="offers"
        />
      )
    }
    return (
      <DashboardSection
        pipelineCandidates={displayCandidates}
        onSelectCandidate={handleSelectCandidate}
        onNavigate={handleNavigate}
      />
    )
  }

  return (
    <ErrorBoundary>
      <TooltipProvider>
        <div className="min-h-screen bg-[hsl(210,40%,98%)] text-foreground flex">
          {/* Sidebar */}
          <aside className={`${sidebarCollapsed ? 'w-16' : 'w-56'} shrink-0 bg-[hsl(210,40%,97%)] border-r border-[hsl(214,32%,91%)] flex flex-col transition-all duration-200 h-screen sticky top-0`}>
            <div className={`p-4 flex items-center ${sidebarCollapsed ? 'justify-center' : 'gap-2.5'}`}>
              <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center shrink-0">
                <Zap className="h-4 w-4 text-primary-foreground" />
              </div>
              {!sidebarCollapsed && (
                <div>
                  <h1 className="text-sm font-semibold tracking-tight leading-none">TalentFlow</h1>
                  <p className="text-[10px] text-muted-foreground leading-none mt-0.5">AI Recruitment</p>
                </div>
              )}
            </div>
            <Separator className="opacity-50" />
            <nav className="flex-1 py-3 px-2 space-y-0.5">
              {NAV_ITEMS.map((item) => {
                const isActive = activeView === item.key
                return (
                  <Tooltip key={item.key} delayDuration={sidebarCollapsed ? 0 : 9999}>
                    <TooltipTrigger asChild>
                      <button
                        onClick={() => handleNavigate(item.key)}
                        className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors ${isActive ? 'bg-primary text-primary-foreground font-medium' : 'text-muted-foreground hover:bg-muted hover:text-foreground'} ${sidebarCollapsed ? 'justify-center px-2' : ''}`}
                      >
                        <item.icon className="h-4 w-4 shrink-0" />
                        {!sidebarCollapsed && <span>{item.label}</span>}
                      </button>
                    </TooltipTrigger>
                    {sidebarCollapsed && (
                      <TooltipContent side="right"><p>{item.label}</p></TooltipContent>
                    )}
                  </Tooltip>
                )
              })}
            </nav>
            <div className="p-2 border-t border-[hsl(214,32%,91%)]">
              <button
                onClick={() => setSidebarCollapsed(prev => !prev)}
                className="w-full flex items-center justify-center rounded-lg py-2 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              >
                {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
              </button>
            </div>
          </aside>

          {/* Main Content */}
          <div className="flex-1 flex flex-col min-h-screen min-w-0">
            {/* Header */}
            <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-[16px] border-b border-[hsl(214,32%,91%)] px-6 py-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <h2 className="text-base font-semibold tracking-tight capitalize">
                    {activeView === 'candidates' && selectedCandidate ? selectedCandidate.name : activeView}
                  </h2>
                  {activeAgentId && (
                    <Badge variant="secondary" className="text-[10px] gap-1 animate-pulse">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      AI Processing
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <div className="relative hidden md:block">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                    <Input
                      placeholder="Search candidates..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-8 h-8 w-52 text-xs"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">Sample Data</Label>
                    <Switch id="sample-toggle" checked={showSampleData} onCheckedChange={setShowSampleData} />
                  </div>
                  <Separator orientation="vertical" className="h-6" />
                  <Button variant="ghost" size="icon" className="h-8 w-8 relative">
                    <Bell className="h-4 w-4" />
                    {showSampleData && (
                      <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-destructive" />
                    )}
                  </Button>
                  <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <User className="h-4 w-4 text-primary" />
                  </div>
                </div>
              </div>
            </header>

            {/* Page Content */}
            <main className="flex-1 p-6 overflow-y-auto">
              {renderContent()}
            </main>

            {/* Agent Status Footer */}
            <footer className="border-t border-[hsl(214,32%,91%)] bg-white/60 backdrop-blur-[8px] px-6 py-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 shrink-0">
                  <Bot className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">AI Agents</span>
                </div>
                <div className="flex items-center gap-2 overflow-x-auto ml-3">
                  {AGENTS.map((agent) => {
                    const isActive = activeAgentId === agent.id
                    return (
                      <Tooltip key={agent.id} delayDuration={0}>
                        <TooltipTrigger asChild>
                          <div className={`flex items-center gap-1 px-2 py-1 rounded-md text-[10px] transition-all whitespace-nowrap shrink-0 ${isActive ? 'bg-primary/10 text-primary font-medium' : 'bg-muted/40 text-muted-foreground'}`}>
                            {isActive ? (
                              <Loader2 className="h-2.5 w-2.5 animate-spin" />
                            ) : (
                              <CheckCircle className="h-2.5 w-2.5 text-emerald-500" />
                            )}
                            {agent.name}
                          </div>
                        </TooltipTrigger>
                        <TooltipContent side="top" className="text-xs max-w-[200px]">
                          <p className="font-medium">{agent.name}</p>
                          <p className="text-muted-foreground">{agent.purpose}</p>
                        </TooltipContent>
                      </Tooltip>
                    )
                  })}
                </div>
              </div>
            </footer>
          </div>
        </div>
      </TooltipProvider>
    </ErrorBoundary>
  )
}
