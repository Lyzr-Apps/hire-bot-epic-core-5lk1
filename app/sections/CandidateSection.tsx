'use client'

import React, { useState, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Progress } from '@/components/ui/progress'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Loader2, User, AlertCircle, CheckCircle, ArrowLeft,
  BarChart3, ClipboardList, Calendar, DollarSign, Award,
  ChevronRight, Target, TrendingUp, AlertTriangle,
  Clock, Mail, MapPin, Briefcase, ThumbsUp, ThumbsDown,
  FileText, MessageSquare, Video
} from 'lucide-react'

const MATCHING_AGENT_ID = '69a1ba5ff2417c8ef5b3870a'
const EVALUATION_AGENT_ID = '69a1ba5fddd8356cffb794c7'
const SCHEDULER_AGENT_ID = '69a1ba788bb3a2f2a7fbee85'
const ANALYSIS_AGENT_ID = '69a1ba6063cead3f400eb1c5'
const COMPENSATION_AGENT_ID = '69a1ba601ceead1a00d44bd8'
const RECOMMENDATION_AGENT_ID = '69a1ba61826ad862d45158e1'

interface CandidateData {
  id: string
  name: string
  role: string
  score?: number
  stage: string
  company?: string
}

interface CandidateSectionProps {
  candidate: CandidateData
  onBack: () => void
  onUpdateStage: (id: string, stage: string) => void
  setActiveAgent: (id: string | null) => void
}

function ScoreGauge({ score, label, size = 'md' }: { score: number; label?: string; size?: 'sm' | 'md' | 'lg' }) {
  const radius = size === 'lg' ? 44 : size === 'md' ? 36 : 28
  const stroke = size === 'lg' ? 6 : size === 'md' ? 5 : 4
  const circumference = 2 * Math.PI * radius
  const filled = (score / 100) * circumference
  const svgSize = (radius + stroke) * 2
  const color = score >= 80 ? 'text-emerald-500' : score >= 60 ? 'text-amber-500' : 'text-red-500'
  const bgColor = score >= 80 ? 'stroke-emerald-100' : score >= 60 ? 'stroke-amber-100' : 'stroke-red-100'

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative" style={{ width: svgSize, height: svgSize }}>
        <svg width={svgSize} height={svgSize} className="-rotate-90">
          <circle cx={radius + stroke} cy={radius + stroke} r={radius} fill="none" className={bgColor} strokeWidth={stroke} />
          <circle cx={radius + stroke} cy={radius + stroke} r={radius} fill="none" className={`${color} transition-all duration-700`} strokeWidth={stroke} strokeDasharray={circumference} strokeDashoffset={circumference - filled} strokeLinecap="round" stroke="currentColor" />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className={`font-semibold ${size === 'lg' ? 'text-xl' : size === 'md' ? 'text-base' : 'text-sm'}`}>{score}</span>
        </div>
      </div>
      {label && <span className="text-[10px] text-muted-foreground text-center leading-tight">{label}</span>}
    </div>
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) {
          const parts = line.slice(2).split(/\*\*(.*?)\*\*/g)
          return <li key={i} className="ml-4 list-disc text-sm">{parts.length === 1 ? line.slice(2) : parts.map((p, j) => j % 2 === 1 ? <strong key={j} className="font-semibold">{p}</strong> : p)}</li>
        }
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{line.replace(/^\d+\.\s/, '')}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        const parts = line.split(/\*\*(.*?)\*\*/g)
        return <p key={i} className="text-sm">{parts.length === 1 ? line : parts.map((p, j) => j % 2 === 1 ? <strong key={j} className="font-semibold">{p}</strong> : p)}</p>
      })}
    </div>
  )
}

export default function CandidateSection({ candidate, onBack, onUpdateStage, setActiveAgent }: CandidateSectionProps) {
  const [activeTab, setActiveTab] = useState('overview')
  const [loading, setLoading] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Match Analysis state
  const [matchData, setMatchData] = useState<any>(null)

  // Evaluation state
  const [evalData, setEvalData] = useState<any>(null)

  // Interview Scheduler state
  const [scheduleData, setScheduleData] = useState<any>(null)
  const [interviewerEmail, setInterviewerEmail] = useState('')
  const [candidateEmail, setCandidateEmail] = useState('')
  const [preferredDateStart, setPreferredDateStart] = useState('')
  const [preferredDateEnd, setPreferredDateEnd] = useState('')
  const [interviewDuration, setInterviewDuration] = useState('60')
  const [timezone, setTimezone] = useState('America/New_York')

  // Interview Analysis state
  const [analysisData, setAnalysisData] = useState<any>(null)
  const [interviewNotes, setInterviewNotes] = useState('')

  // Compensation state
  const [compData, setCompData] = useState<any>(null)

  // Recommendation state
  const [recData, setRecData] = useState<any>(null)

  const callAgent = useCallback(async (agentId: string, message: string, setData: (data: any) => void, loadingKey: string) => {
    setLoading(loadingKey)
    setError(null)
    setActiveAgent(agentId)
    try {
      const result = await callAIAgent(message, agentId)
      if (result.success && result?.response?.result) {
        setData(result.response.result)
      } else {
        setError(result?.response?.message || 'Agent call failed. Please try again.')
      }
    } catch {
      setError('An unexpected error occurred.')
    } finally {
      setLoading(null)
      setActiveAgent(null)
    }
  }, [setActiveAgent])

  const handleMatch = useCallback(() => {
    callAgent(MATCHING_AGENT_ID, JSON.stringify({
      candidate_name: candidate.name,
      candidate_role: candidate.role,
      candidate_company: candidate.company,
      job_title: candidate.role,
    }), (data) => {
      setMatchData(data)
      onUpdateStage(candidate.id, 'matched')
    }, 'match')
  }, [candidate, callAgent, onUpdateStage])

  const handleEvaluate = useCallback(() => {
    callAgent(EVALUATION_AGENT_ID, JSON.stringify({
      candidate_name: candidate.name,
      candidate_role: candidate.role,
      job_title: candidate.role,
    }), (data) => {
      setEvalData(data)
      onUpdateStage(candidate.id, 'evaluated')
    }, 'evaluate')
  }, [candidate, callAgent, onUpdateStage])

  const handleSchedule = useCallback(() => {
    if (!interviewerEmail || !candidateEmail) return
    callAgent(SCHEDULER_AGENT_ID, JSON.stringify({
      interviewer_emails: interviewerEmail.split(',').map(e => e.trim()),
      candidate_email: candidateEmail,
      candidate_name: candidate.name,
      job_title: candidate.role,
      preferred_date_range: { start: preferredDateStart, end: preferredDateEnd },
      duration_minutes: Number(interviewDuration) || 60,
      timezone: timezone,
    }), (data) => {
      setScheduleData(data)
      onUpdateStage(candidate.id, 'interviewing')
    }, 'schedule')
  }, [candidate, interviewerEmail, candidateEmail, preferredDateStart, preferredDateEnd, interviewDuration, timezone, callAgent, onUpdateStage])

  const handleAnalyze = useCallback(() => {
    if (!interviewNotes.trim()) return
    callAgent(ANALYSIS_AGENT_ID, JSON.stringify({
      candidate_name: candidate.name,
      job_title: candidate.role,
      interview_notes: interviewNotes,
    }), setAnalysisData, 'analyze')
  }, [candidate, interviewNotes, callAgent])

  const handleCompensation = useCallback(() => {
    callAgent(COMPENSATION_AGENT_ID, JSON.stringify({
      candidate_name: candidate.name,
      job_title: candidate.role,
      candidate_experience: candidate.score ? `Relevance score: ${candidate.score}%` : undefined,
    }), (data) => {
      setCompData(data)
      onUpdateStage(candidate.id, 'offer')
    }, 'compensation')
  }, [candidate, callAgent, onUpdateStage])

  const handleRecommendation = useCallback(() => {
    callAgent(RECOMMENDATION_AGENT_ID, JSON.stringify({
      candidate_name: candidate.name,
      job_title: candidate.role,
      match_score: matchData?.ranked_candidates?.[0]?.overall_score,
      evaluation_score: evalData?.evaluation?.overall_score,
      interview_score: analysisData?.overall_score,
    }), setRecData, 'recommendation')
  }, [candidate, matchData, evalData, analysisData, callAgent])

  const isLoading = (key: string) => loading === key

  return (
    <div className="space-y-4">
      {/* Back button + Profile Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={onBack} className="h-8 px-2">
          <ArrowLeft className="h-4 w-4 mr-1" />
          Back
        </Button>
      </div>

      <Card className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18]">
        <CardContent className="p-5">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center">
              <User className="h-7 w-7 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-lg font-semibold tracking-tight">{candidate.name}</h2>
              <div className="flex items-center gap-3 text-sm text-muted-foreground mt-0.5">
                <span className="flex items-center gap-1"><Briefcase className="h-3.5 w-3.5" />{candidate.role}</span>
                {candidate.company && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{candidate.company}</span>}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {candidate.score != null && <ScoreGauge score={candidate.score} label="Relevance" size="sm" />}
              <Badge variant="secondary" className="text-xs capitalize">{candidate.stage}</Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 flex items-start gap-2">
          <AlertCircle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
          <div>
            <p className="text-sm text-destructive">{error}</p>
            <Button variant="outline" size="sm" onClick={() => setError(null)} className="mt-2 text-xs">Dismiss</Button>
          </div>
        </div>
      )}

      {/* Tabbed sections */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="w-full justify-start bg-muted/50 p-1 h-auto flex-wrap">
          <TabsTrigger value="overview" className="text-xs gap-1.5 data-[state=active]:bg-white"><User className="h-3.5 w-3.5" />Overview</TabsTrigger>
          <TabsTrigger value="match" className="text-xs gap-1.5 data-[state=active]:bg-white"><BarChart3 className="h-3.5 w-3.5" />Match</TabsTrigger>
          <TabsTrigger value="assessment" className="text-xs gap-1.5 data-[state=active]:bg-white"><ClipboardList className="h-3.5 w-3.5" />Assessment</TabsTrigger>
          <TabsTrigger value="interview" className="text-xs gap-1.5 data-[state=active]:bg-white"><Calendar className="h-3.5 w-3.5" />Interview</TabsTrigger>
          <TabsTrigger value="offer" className="text-xs gap-1.5 data-[state=active]:bg-white"><DollarSign className="h-3.5 w-3.5" />Offer</TabsTrigger>
          <TabsTrigger value="recommendation" className="text-xs gap-1.5 data-[state=active]:bg-white"><Award className="h-3.5 w-3.5" />Recommendation</TabsTrigger>
        </TabsList>

        {/* OVERVIEW TAB */}
        <TabsContent value="overview" className="mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18]">
              <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold">Candidate Details</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between text-sm"><span className="text-muted-foreground">Name</span><span className="font-medium">{candidate.name}</span></div>
                <Separator className="opacity-50" />
                <div className="flex justify-between text-sm"><span className="text-muted-foreground">Role Applied</span><span className="font-medium">{candidate.role}</span></div>
                <Separator className="opacity-50" />
                <div className="flex justify-between text-sm"><span className="text-muted-foreground">Current Company</span><span className="font-medium">{candidate.company ?? 'N/A'}</span></div>
                <Separator className="opacity-50" />
                <div className="flex justify-between text-sm"><span className="text-muted-foreground">Pipeline Stage</span><Badge variant="secondary" className="text-xs capitalize">{candidate.stage}</Badge></div>
                {candidate.score != null && (
                  <>
                    <Separator className="opacity-50" />
                    <div className="flex justify-between text-sm"><span className="text-muted-foreground">Relevance Score</span><span className="font-medium">{candidate.score}%</span></div>
                  </>
                )}
              </CardContent>
            </Card>
            <Card className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18]">
              <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold">Quick Actions</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                <Button variant="outline" size="sm" className="w-full justify-start text-xs" onClick={() => { setActiveTab('match'); if (!matchData) handleMatch() }}>
                  <BarChart3 className="mr-2 h-3.5 w-3.5" />Run Match Analysis<ChevronRight className="ml-auto h-3.5 w-3.5" />
                </Button>
                <Button variant="outline" size="sm" className="w-full justify-start text-xs" onClick={() => { setActiveTab('assessment'); if (!evalData) handleEvaluate() }}>
                  <ClipboardList className="mr-2 h-3.5 w-3.5" />Run Evaluation<ChevronRight className="ml-auto h-3.5 w-3.5" />
                </Button>
                <Button variant="outline" size="sm" className="w-full justify-start text-xs" onClick={() => setActiveTab('interview')}>
                  <Calendar className="mr-2 h-3.5 w-3.5" />Schedule Interview<ChevronRight className="ml-auto h-3.5 w-3.5" />
                </Button>
                <Button variant="outline" size="sm" className="w-full justify-start text-xs" onClick={() => { setActiveTab('offer'); if (!compData) handleCompensation() }}>
                  <DollarSign className="mr-2 h-3.5 w-3.5" />Prepare Offer<ChevronRight className="ml-auto h-3.5 w-3.5" />
                </Button>
                <Button variant="outline" size="sm" className="w-full justify-start text-xs" onClick={() => { setActiveTab('recommendation'); if (!recData) handleRecommendation() }}>
                  <Award className="mr-2 h-3.5 w-3.5" />Get Recommendation<ChevronRight className="ml-auto h-3.5 w-3.5" />
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* MATCH TAB */}
        <TabsContent value="match" className="mt-4">
          <Card className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18]">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold flex items-center gap-2"><Target className="h-4 w-4" />Match Analysis</CardTitle>
                <Button size="sm" className="text-xs h-7" onClick={handleMatch} disabled={isLoading('match')}>
                  {isLoading('match') ? <><Loader2 className="mr-1 h-3 w-3 animate-spin" />Analyzing...</> : matchData ? 'Re-analyze' : 'Run Analysis'}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {isLoading('match') && (
                <div className="flex flex-col items-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary mb-3" /><p className="text-sm text-muted-foreground">Analyzing candidate match...</p></div>
              )}
              {!isLoading('match') && !matchData && (
                <div className="text-center py-12"><Target className="h-8 w-8 text-muted-foreground/40 mx-auto mb-2" /><p className="text-sm text-muted-foreground">Click Run Analysis to evaluate this candidate against the job requirements</p></div>
              )}
              {matchData && (() => {
                const ranked = Array.isArray(matchData?.ranked_candidates) ? matchData.ranked_candidates : []
                const topCandidate = ranked[0]
                return (
                  <div className="space-y-4">
                    {matchData?.matching_summary && (
                      <div className="p-3 rounded-lg bg-muted/50 text-sm">{renderMarkdown(matchData.matching_summary)}</div>
                    )}
                    {topCandidate && (
                      <>
                        <div className="flex items-center justify-center gap-6 py-4">
                          <ScoreGauge score={topCandidate?.overall_score ?? 0} label="Overall" size="lg" />
                          <ScoreGauge score={topCandidate?.technical_skills_score ?? 0} label="Technical" size="md" />
                          <ScoreGauge score={topCandidate?.experience_score ?? 0} label="Experience" size="md" />
                          <ScoreGauge score={topCandidate?.education_score ?? 0} label="Education" size="md" />
                          <ScoreGauge score={topCandidate?.cultural_fit_score ?? 0} label="Culture Fit" size="md" />
                        </div>
                        <Separator />
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1"><ThumbsUp className="h-3 w-3 text-emerald-500" />Strengths</h4>
                            <div className="space-y-1.5">
                              {Array.isArray(topCandidate?.strengths) && topCandidate.strengths.map((s: string, i: number) => (
                                <div key={i} className="flex items-start gap-2 text-sm"><CheckCircle className="h-3.5 w-3.5 text-emerald-500 mt-0.5 shrink-0" /><span>{s}</span></div>
                              ))}
                            </div>
                          </div>
                          <div>
                            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1"><AlertTriangle className="h-3 w-3 text-amber-500" />Gaps</h4>
                            <div className="space-y-1.5">
                              {Array.isArray(topCandidate?.gaps) && topCandidate.gaps.map((g: string, i: number) => (
                                <div key={i} className="flex items-start gap-2 text-sm"><AlertCircle className="h-3.5 w-3.5 text-amber-500 mt-0.5 shrink-0" /><span>{g}</span></div>
                              ))}
                            </div>
                          </div>
                        </div>
                        {topCandidate?.recommendation && (
                          <div className="p-3 rounded-lg bg-primary/5 border border-primary/10">
                            <p className="text-xs font-semibold text-muted-foreground uppercase mb-1">Recommendation</p>
                            <p className="text-sm">{topCandidate.recommendation}</p>
                          </div>
                        )}
                        {topCandidate?.justification && (
                          <div className="p-3 rounded-lg bg-muted/30">{renderMarkdown(topCandidate.justification)}</div>
                        )}
                      </>
                    )}
                  </div>
                )
              })()}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ASSESSMENT TAB */}
        <TabsContent value="assessment" className="mt-4">
          <Card className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18]">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold flex items-center gap-2"><ClipboardList className="h-4 w-4" />Candidate Evaluation</CardTitle>
                <Button size="sm" className="text-xs h-7" onClick={handleEvaluate} disabled={isLoading('evaluate')}>
                  {isLoading('evaluate') ? <><Loader2 className="mr-1 h-3 w-3 animate-spin" />Evaluating...</> : evalData ? 'Re-evaluate' : 'Run Evaluation'}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {isLoading('evaluate') && (
                <div className="flex flex-col items-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary mb-3" /><p className="text-sm text-muted-foreground">Evaluating candidate...</p></div>
              )}
              {!isLoading('evaluate') && !evalData && (
                <div className="text-center py-12"><ClipboardList className="h-8 w-8 text-muted-foreground/40 mx-auto mb-2" /><p className="text-sm text-muted-foreground">Click Run Evaluation to generate screening questions and assessment</p></div>
              )}
              {evalData && (
                <div className="space-y-5">
                  {/* Screening Questions */}
                  {Array.isArray(evalData?.screening_questions) && evalData.screening_questions.length > 0 && (
                    <div>
                      <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-1"><MessageSquare className="h-3 w-3" />Screening Questions</h4>
                      <div className="space-y-2">
                        {evalData.screening_questions.map((q: any, i: number) => (
                          <div key={i} className="p-3 rounded-lg bg-muted/30 border border-border/40">
                            <div className="flex items-start gap-2">
                              <span className="text-xs font-semibold text-primary bg-primary/10 rounded-full h-5 w-5 flex items-center justify-center shrink-0 mt-0.5">{i + 1}</span>
                              <div>
                                <p className="text-sm font-medium">{q?.question ?? ''}</p>
                                <div className="flex gap-2 mt-1.5">
                                  {q?.category && <Badge variant="outline" className="text-[10px] h-5">{q.category}</Badge>}
                                  {q?.expected_competency && <Badge variant="secondary" className="text-[10px] h-5">{q.expected_competency}</Badge>}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Evaluation scores */}
                  {evalData?.evaluation && (
                    <div>
                      <Separator className="mb-4" />
                      <div className="flex items-center gap-4 mb-4">
                        <ScoreGauge score={evalData.evaluation?.overall_score ?? 0} label="Overall Score" size="lg" />
                        {evalData.evaluation?.category && (
                          <div>
                            <Badge className={`text-sm ${evalData.evaluation.category === 'Strong Hire' || evalData.evaluation.category === 'Hire' ? 'bg-emerald-100 text-emerald-700' : evalData.evaluation.category === 'No Hire' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>
                              {evalData.evaluation.category}
                            </Badge>
                          </div>
                        )}
                      </div>

                      {Array.isArray(evalData.evaluation?.competency_scores) && (
                        <div className="space-y-2">
                          {evalData.evaluation.competency_scores.map((cs: any, i: number) => (
                            <div key={i} className="flex items-center gap-3">
                              <span className="text-xs text-muted-foreground w-32 shrink-0 truncate">{cs?.competency ?? ''}</span>
                              <Progress value={cs?.score ?? 0} className="flex-1 h-2" />
                              <span className="text-xs font-medium w-8 text-right">{cs?.score ?? 0}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {Array.isArray(evalData.evaluation?.red_flags) && evalData.evaluation.red_flags.length > 0 && (
                        <div className="mt-4">
                          <h4 className="text-xs font-semibold text-destructive uppercase tracking-wider mb-2 flex items-center gap-1"><AlertTriangle className="h-3 w-3" />Red Flags</h4>
                          <div className="space-y-1">
                            {evalData.evaluation.red_flags.map((rf: string, i: number) => (
                              <div key={i} className="flex items-start gap-2 text-sm"><AlertCircle className="h-3.5 w-3.5 text-destructive mt-0.5 shrink-0" /><span>{rf}</span></div>
                            ))}
                          </div>
                        </div>
                      )}

                      {evalData.evaluation?.summary && (
                        <div className="mt-4 p-3 rounded-lg bg-muted/30">{renderMarkdown(evalData.evaluation.summary)}</div>
                      )}

                      {Array.isArray(evalData.evaluation?.follow_up_questions) && evalData.evaluation.follow_up_questions.length > 0 && (
                        <div className="mt-4">
                          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Follow-up Questions</h4>
                          <ul className="space-y-1">
                            {evalData.evaluation.follow_up_questions.map((q: string, i: number) => (
                              <li key={i} className="text-sm flex items-start gap-2"><ChevronRight className="h-3.5 w-3.5 text-primary mt-0.5 shrink-0" />{q}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* INTERVIEW TAB */}
        <TabsContent value="interview" className="mt-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Scheduler */}
            <Card className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18]">
              <CardHeader>
                <CardTitle className="text-sm font-semibold flex items-center gap-2"><Calendar className="h-4 w-4" />Schedule Interview</CardTitle>
                <CardDescription className="text-xs">Set up interview details for {candidate.name}</CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[420px]">
                  <div className="space-y-3 pr-3">
                    <div>
                      <Label className="text-xs font-medium">Interviewer Email(s) *</Label>
                      <Input placeholder="interviewer@company.com" type="email" value={interviewerEmail} onChange={(e) => setInterviewerEmail(e.target.value)} className="mt-1" />
                      <p className="text-[10px] text-muted-foreground mt-0.5">Comma-separated for multiple interviewers</p>
                    </div>
                    <div>
                      <Label className="text-xs font-medium">Candidate Email *</Label>
                      <Input placeholder="candidate@email.com" type="email" value={candidateEmail} onChange={(e) => setCandidateEmail(e.target.value)} className="mt-1" />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <Label className="text-xs font-medium">Date From</Label>
                        <Input type="date" value={preferredDateStart} onChange={(e) => setPreferredDateStart(e.target.value)} className="mt-1" />
                      </div>
                      <div>
                        <Label className="text-xs font-medium">Date To</Label>
                        <Input type="date" value={preferredDateEnd} onChange={(e) => setPreferredDateEnd(e.target.value)} className="mt-1" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <Label className="text-xs font-medium">Duration (min)</Label>
                        <Select value={interviewDuration} onValueChange={setInterviewDuration}>
                          <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="30">30 min</SelectItem>
                            <SelectItem value="45">45 min</SelectItem>
                            <SelectItem value="60">60 min</SelectItem>
                            <SelectItem value="90">90 min</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className="text-xs font-medium">Timezone</Label>
                        <Select value={timezone} onValueChange={setTimezone}>
                          <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="America/New_York">Eastern</SelectItem>
                            <SelectItem value="America/Chicago">Central</SelectItem>
                            <SelectItem value="America/Denver">Mountain</SelectItem>
                            <SelectItem value="America/Los_Angeles">Pacific</SelectItem>
                            <SelectItem value="UTC">UTC</SelectItem>
                            <SelectItem value="Europe/London">London</SelectItem>
                            <SelectItem value="Asia/Kolkata">IST</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <Button onClick={handleSchedule} disabled={isLoading('schedule') || !interviewerEmail || !candidateEmail} className="w-full mt-2">
                      {isLoading('schedule') ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Scheduling...</> : <><Calendar className="mr-2 h-4 w-4" />Schedule Interview</>}
                    </Button>

                    {scheduleData && (
                      <div className="mt-3 space-y-3">
                        {scheduleData?.scheduling_status && (
                          <Badge className="bg-emerald-100 text-emerald-700">{scheduleData.scheduling_status}</Badge>
                        )}
                        {scheduleData?.message && <p className="text-sm">{scheduleData.message}</p>}
                        {Array.isArray(scheduleData?.suggested_slots) && scheduleData.suggested_slots.length > 0 && (
                          <div>
                            <p className="text-xs font-semibold text-muted-foreground uppercase mb-2">Suggested Slots</p>
                            {scheduleData.suggested_slots.map((slot: any, i: number) => (
                              <div key={i} className="p-2 rounded-lg bg-muted/30 border border-border/40 mb-1.5 text-sm">
                                <div className="flex items-center gap-2"><Clock className="h-3 w-3 text-muted-foreground" />{slot?.date} {slot?.start_time} - {slot?.end_time}</div>
                                {slot?.reasoning && <p className="text-xs text-muted-foreground mt-1">{slot.reasoning}</p>}
                              </div>
                            ))}
                          </div>
                        )}
                        {scheduleData?.confirmed_event && (
                          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                            <p className="text-xs font-semibold text-emerald-700 uppercase mb-1.5">Confirmed</p>
                            <p className="text-sm font-medium">{scheduleData.confirmed_event?.event_title}</p>
                            <p className="text-xs text-muted-foreground mt-1">{scheduleData.confirmed_event?.date} {scheduleData.confirmed_event?.start_time} - {scheduleData.confirmed_event?.end_time}</p>
                            {Array.isArray(scheduleData.confirmed_event?.attendees) && (
                              <div className="flex flex-wrap gap-1 mt-1.5">
                                {scheduleData.confirmed_event.attendees.map((a: string, i: number) => (
                                  <Badge key={i} variant="outline" className="text-[10px]"><Mail className="h-2.5 w-2.5 mr-0.5" />{a}</Badge>
                                ))}
                              </div>
                            )}
                            {scheduleData.confirmed_event?.video_link && (
                              <a href={scheduleData.confirmed_event.video_link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-primary mt-2 hover:underline">
                                <Video className="h-3 w-3" />Join Video Call
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>

            {/* Interview Analysis */}
            <Card className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18]">
              <CardHeader>
                <CardTitle className="text-sm font-semibold flex items-center gap-2"><FileText className="h-4 w-4" />Interview Analysis</CardTitle>
                <CardDescription className="text-xs">Paste interview notes for AI analysis</CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[420px]">
                  <div className="space-y-3 pr-3">
                    <div>
                      <Label className="text-xs font-medium">Interview Notes *</Label>
                      <Textarea
                        placeholder="Paste your interview notes, observations, and candidate responses here..."
                        value={interviewNotes}
                        onChange={(e) => setInterviewNotes(e.target.value)}
                        rows={6}
                        className="mt-1"
                      />
                    </div>
                    <Button onClick={handleAnalyze} disabled={isLoading('analyze') || !interviewNotes.trim()} className="w-full">
                      {isLoading('analyze') ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Analyzing...</> : <><BarChart3 className="mr-2 h-4 w-4" />Analyze Interview</>}
                    </Button>

                    {isLoading('analyze') && (
                      <div className="flex flex-col items-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary mb-2" /><p className="text-xs text-muted-foreground">Analyzing interview performance...</p></div>
                    )}

                    {analysisData && !isLoading('analyze') && (
                      <div className="space-y-4 mt-2">
                        <div className="flex items-center gap-4">
                          <ScoreGauge score={analysisData?.overall_score ?? 0} label="Score" size="md" />
                          {analysisData?.recommendation && (
                            <Badge className={`text-sm ${analysisData.recommendation === 'Strong Hire' || analysisData.recommendation === 'Hire' ? 'bg-emerald-100 text-emerald-700' : analysisData.recommendation === 'No Hire' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>
                              {analysisData.recommendation}
                            </Badge>
                          )}
                        </div>

                        {Array.isArray(analysisData?.dimension_scores) && (
                          <div className="space-y-2">
                            {analysisData.dimension_scores.map((d: any, i: number) => (
                              <div key={i}>
                                <div className="flex items-center justify-between mb-1">
                                  <span className="text-xs text-muted-foreground">{d?.dimension ?? ''}</span>
                                  <span className="text-xs font-medium">{d?.score ?? 0}/100</span>
                                </div>
                                <Progress value={d?.score ?? 0} className="h-1.5" />
                                {d?.evidence && <p className="text-[10px] text-muted-foreground mt-0.5">{d.evidence}</p>}
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-3">
                          {Array.isArray(analysisData?.strengths) && analysisData.strengths.length > 0 && (
                            <div>
                              <h5 className="text-xs font-semibold text-emerald-600 mb-1.5">Strengths</h5>
                              {analysisData.strengths.map((s: string, i: number) => (
                                <div key={i} className="flex items-start gap-1.5 text-xs mb-1"><CheckCircle className="h-3 w-3 text-emerald-500 mt-0.5 shrink-0" />{s}</div>
                              ))}
                            </div>
                          )}
                          {Array.isArray(analysisData?.concerns) && analysisData.concerns.length > 0 && (
                            <div>
                              <h5 className="text-xs font-semibold text-amber-600 mb-1.5">Concerns</h5>
                              {analysisData.concerns.map((c: string, i: number) => (
                                <div key={i} className="flex items-start gap-1.5 text-xs mb-1"><AlertTriangle className="h-3 w-3 text-amber-500 mt-0.5 shrink-0" />{c}</div>
                              ))}
                            </div>
                          )}
                        </div>

                        {analysisData?.detailed_analysis && (
                          <div className="p-3 rounded-lg bg-muted/30">{renderMarkdown(analysisData.detailed_analysis)}</div>
                        )}

                        {Array.isArray(analysisData?.follow_up_questions) && analysisData.follow_up_questions.length > 0 && (
                          <div>
                            <h5 className="text-xs font-semibold text-muted-foreground uppercase mb-1.5">Follow-up Questions</h5>
                            {analysisData.follow_up_questions.map((q: string, i: number) => (
                              <div key={i} className="flex items-start gap-1.5 text-xs mb-1"><ChevronRight className="h-3 w-3 text-primary mt-0.5 shrink-0" />{q}</div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* OFFER TAB */}
        <TabsContent value="offer" className="mt-4">
          <Card className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18]">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold flex items-center gap-2"><DollarSign className="h-4 w-4" />Compensation & Offer</CardTitle>
                <Button size="sm" className="text-xs h-7" onClick={handleCompensation} disabled={isLoading('compensation')}>
                  {isLoading('compensation') ? <><Loader2 className="mr-1 h-3 w-3 animate-spin" />Preparing...</> : compData ? 'Recalculate' : 'Prepare Offer'}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {isLoading('compensation') && (
                <div className="flex flex-col items-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary mb-3" /><p className="text-sm text-muted-foreground">Analyzing compensation data...</p></div>
              )}
              {!isLoading('compensation') && !compData && (
                <div className="text-center py-12"><DollarSign className="h-8 w-8 text-muted-foreground/40 mx-auto mb-2" /><p className="text-sm text-muted-foreground">Click Prepare Offer to generate compensation analysis</p></div>
              )}
              {compData && (
                <div className="space-y-5">
                  {/* Recommended Offer */}
                  {compData?.recommended_offer && (
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                      {[
                        { label: 'Base Salary', value: compData.recommended_offer?.base_salary, prefix: '$' },
                        { label: 'Bonus', value: compData.recommended_offer?.bonus_percentage, suffix: '%' },
                        { label: 'Equity', value: compData.recommended_offer?.equity_value, prefix: '$' },
                        { label: 'Total Comp', value: compData.recommended_offer?.total_compensation, prefix: '$' },
                        { label: 'Market Position', value: compData.recommended_offer?.market_positioning },
                      ].map((item, i) => (
                        <div key={i} className="p-3 rounded-lg bg-muted/30 border border-border/40 text-center">
                          <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{item.label}</p>
                          <p className="text-lg font-semibold mt-1">
                            {item.prefix ?? ''}{typeof item.value === 'number' ? item.value.toLocaleString() : item.value ?? 'N/A'}{item.suffix ?? ''}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Market Benchmarks */}
                  {compData?.market_benchmarks && (
                    <div>
                      <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1"><TrendingUp className="h-3 w-3" />Market Benchmarks</h4>
                      <div className="grid grid-cols-3 gap-3">
                        {[
                          { label: '25th Percentile', value: compData.market_benchmarks?.percentile_25 },
                          { label: '50th Percentile', value: compData.market_benchmarks?.percentile_50 },
                          { label: '75th Percentile', value: compData.market_benchmarks?.percentile_75 },
                        ].map((item, i) => (
                          <div key={i} className="p-3 rounded-lg bg-blue-50 border border-blue-100 text-center">
                            <p className="text-[10px] text-muted-foreground">{item.label}</p>
                            <p className="text-base font-semibold mt-0.5">${typeof item.value === 'number' ? item.value.toLocaleString() : item.value ?? 'N/A'}</p>
                          </div>
                        ))}
                      </div>
                      {compData.market_benchmarks?.data_source && (
                        <p className="text-[10px] text-muted-foreground mt-1.5">Source: {compData.market_benchmarks.data_source}</p>
                      )}
                    </div>
                  )}

                  {/* Negotiation Scenarios */}
                  {Array.isArray(compData?.negotiation_scenarios) && compData.negotiation_scenarios.length > 0 && (
                    <div>
                      <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Negotiation Scenarios</h4>
                      <div className="space-y-2">
                        {compData.negotiation_scenarios.map((scenario: any, i: number) => (
                          <div key={i} className="p-3 rounded-lg border border-border/60 bg-white">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-sm font-medium">{scenario?.scenario_name ?? `Scenario ${i + 1}`}</span>
                              <div className="text-right">
                                <p className="text-xs text-muted-foreground">Base: ${typeof scenario?.base_salary === 'number' ? scenario.base_salary.toLocaleString() : scenario?.base_salary ?? 'N/A'}</p>
                                <p className="text-sm font-semibold">Total: ${typeof scenario?.total_comp === 'number' ? scenario.total_comp.toLocaleString() : scenario?.total_comp ?? 'N/A'}</p>
                              </div>
                            </div>
                            {Array.isArray(scenario?.talking_points) && scenario.talking_points.length > 0 && (
                              <div className="space-y-1">
                                {scenario.talking_points.map((tp: string, j: number) => (
                                  <div key={j} className="flex items-start gap-1.5 text-xs text-muted-foreground"><ChevronRight className="h-3 w-3 text-primary mt-0.5 shrink-0" />{tp}</div>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Risks */}
                  {Array.isArray(compData?.risks) && compData.risks.length > 0 && (
                    <div>
                      <h4 className="text-xs font-semibold text-destructive uppercase tracking-wider mb-2 flex items-center gap-1"><AlertTriangle className="h-3 w-3" />Risks</h4>
                      <div className="space-y-1">
                        {compData.risks.map((r: string, i: number) => (
                          <div key={i} className="flex items-start gap-2 text-sm"><AlertCircle className="h-3.5 w-3.5 text-destructive mt-0.5 shrink-0" />{r}</div>
                        ))}
                      </div>
                    </div>
                  )}

                  {compData?.summary && (
                    <div className="p-3 rounded-lg bg-muted/30">{renderMarkdown(compData.summary)}</div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* RECOMMENDATION TAB */}
        <TabsContent value="recommendation" className="mt-4">
          <Card className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18]">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold flex items-center gap-2"><Award className="h-4 w-4" />Hiring Recommendation</CardTitle>
                <Button size="sm" className="text-xs h-7" onClick={handleRecommendation} disabled={isLoading('recommendation')}>
                  {isLoading('recommendation') ? <><Loader2 className="mr-1 h-3 w-3 animate-spin" />Analyzing...</> : recData ? 'Re-evaluate' : 'Get Recommendation'}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {isLoading('recommendation') && (
                <div className="flex flex-col items-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary mb-3" /><p className="text-sm text-muted-foreground">Generating hiring recommendation...</p></div>
              )}
              {!isLoading('recommendation') && !recData && (
                <div className="text-center py-12"><Award className="h-8 w-8 text-muted-foreground/40 mx-auto mb-2" /><p className="text-sm text-muted-foreground">Click Get Recommendation for a final hiring verdict</p></div>
              )}
              {recData && (
                <div className="space-y-5">
                  {/* Verdict */}
                  <div className="flex items-center gap-4 p-4 rounded-lg bg-muted/30 border border-border/40">
                    <div className={`p-3 rounded-full ${recData?.recommendation === 'Hire' || recData?.recommendation === 'Strong Hire' ? 'bg-emerald-100' : recData?.recommendation === 'No Hire' ? 'bg-red-100' : 'bg-amber-100'}`}>
                      {recData?.recommendation === 'Hire' || recData?.recommendation === 'Strong Hire' ? <ThumbsUp className="h-6 w-6 text-emerald-600" /> : recData?.recommendation === 'No Hire' ? <ThumbsDown className="h-6 w-6 text-red-600" /> : <AlertCircle className="h-6 w-6 text-amber-600" />}
                    </div>
                    <div>
                      <p className="text-lg font-semibold">{recData?.recommendation ?? 'Pending'}</p>
                      {recData?.confidence_score != null && (
                        <p className="text-sm text-muted-foreground">Confidence: {recData.confidence_score}%</p>
                      )}
                    </div>
                    {recData?.composite_score != null && (
                      <div className="ml-auto">
                        <ScoreGauge score={recData.composite_score} label="Composite" size="md" />
                      </div>
                    )}
                  </div>

                  {/* Dimension Scores */}
                  {Array.isArray(recData?.dimension_scores) && recData.dimension_scores.length > 0 && (
                    <div>
                      <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Dimension Scores</h4>
                      <div className="space-y-2">
                        {recData.dimension_scores.map((d: any, i: number) => (
                          <div key={i} className="flex items-center gap-3">
                            <span className="text-xs text-muted-foreground w-28 shrink-0 truncate">{d?.dimension ?? ''}</span>
                            <Progress value={d?.score ?? 0} className="flex-1 h-2" />
                            <span className="text-xs font-medium w-8 text-right">{d?.score ?? 0}</span>
                            {d?.weight != null && <span className="text-[10px] text-muted-foreground w-10">({d.weight}x)</span>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Reasons + Risks */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {Array.isArray(recData?.reasons_to_hire) && recData.reasons_to_hire.length > 0 && (
                      <div>
                        <h4 className="text-xs font-semibold text-emerald-600 uppercase tracking-wider mb-2 flex items-center gap-1"><CheckCircle className="h-3 w-3" />Reasons to Hire</h4>
                        <div className="space-y-1.5">
                          {recData.reasons_to_hire.map((r: string, i: number) => (
                            <div key={i} className="flex items-start gap-2 text-sm"><CheckCircle className="h-3.5 w-3.5 text-emerald-500 mt-0.5 shrink-0" />{r}</div>
                          ))}
                        </div>
                      </div>
                    )}
                    {Array.isArray(recData?.risks_and_concerns) && recData.risks_and_concerns.length > 0 && (
                      <div>
                        <h4 className="text-xs font-semibold text-amber-600 uppercase tracking-wider mb-2 flex items-center gap-1"><AlertTriangle className="h-3 w-3" />Risks & Concerns</h4>
                        <div className="space-y-1.5">
                          {recData.risks_and_concerns.map((r: string, i: number) => (
                            <div key={i} className="flex items-start gap-2 text-sm"><AlertCircle className="h-3.5 w-3.5 text-amber-500 mt-0.5 shrink-0" />{r}</div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {recData?.conditions && (
                    <div className="p-3 rounded-lg bg-blue-50 border border-blue-100">
                      <p className="text-xs font-semibold text-blue-700 uppercase mb-1">Conditions</p>
                      <p className="text-sm">{recData.conditions}</p>
                    </div>
                  )}

                  {recData?.detailed_justification && (
                    <div className="p-3 rounded-lg bg-muted/30">{renderMarkdown(recData.detailed_justification)}</div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
