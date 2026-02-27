'use client'

import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Calendar, Clock, User, Mail, DollarSign, Briefcase, ChevronRight, FileText } from 'lucide-react'

interface PipelineCandidate {
  id: string
  name: string
  role: string
  score?: number
  stage: string
  company?: string
}

interface InterviewOfferSectionProps {
  pipelineCandidates: PipelineCandidate[]
  onSelectCandidate: (candidate: PipelineCandidate) => void
  activeView: 'interviews' | 'offers'
}

const SAMPLE_INTERVIEWS = [
  { candidate: 'Alex Chen', role: 'Senior Frontend Engineer', interviewer: 'Sarah Johnson', time: '10:00 AM - 11:00 AM', date: 'Tomorrow', status: 'confirmed', type: 'Technical' },
  { candidate: 'Maria Garcia', role: 'Product Manager', interviewer: 'James Wilson', time: '2:00 PM - 3:00 PM', date: 'Wed, Mar 5', status: 'pending', type: 'Behavioral' },
  { candidate: 'David Kim', role: 'Data Scientist', interviewer: 'Lisa Park', time: '11:30 AM - 12:30 PM', date: 'Thu, Mar 6', status: 'confirmed', type: 'Case Study' },
]

export default function InterviewOfferSection({ pipelineCandidates, onSelectCandidate, activeView }: InterviewOfferSectionProps) {
  const interviewingCandidates = Array.isArray(pipelineCandidates) ? pipelineCandidates.filter(c => c.stage === 'interviewing') : []
  const offerCandidates = Array.isArray(pipelineCandidates) ? pipelineCandidates.filter(c => c.stage === 'offer') : []

  if (activeView === 'offers') {
    return (
      <div className="space-y-6">
        <Card className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18]">
          <CardHeader>
            <CardTitle className="text-base font-semibold tracking-tight flex items-center gap-2">
              <DollarSign className="h-4 w-4" />
              Offers & Negotiations
            </CardTitle>
          </CardHeader>
          <CardContent>
            {offerCandidates.length === 0 ? (
              <div className="text-center py-16">
                <div className="p-3 rounded-full bg-muted/60 mx-auto mb-3 w-fit">
                  <DollarSign className="h-6 w-6 text-muted-foreground" />
                </div>
                <p className="text-sm font-medium text-muted-foreground">No pending offers</p>
                <p className="text-xs text-muted-foreground/70 mt-1">Candidates will appear here after the offer stage is reached in the pipeline</p>
              </div>
            ) : (
              <div className="space-y-3">
                {offerCandidates.map((candidate) => (
                  <button
                    key={candidate.id}
                    onClick={() => onSelectCandidate(candidate)}
                    className="w-full text-left rounded-lg border border-border/60 bg-white p-4 hover:shadow-sm transition-all hover:border-border cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full bg-emerald-100 flex items-center justify-center">
                          <User className="h-5 w-5 text-emerald-600" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold">{candidate.name}</p>
                          <p className="text-xs text-muted-foreground flex items-center gap-1"><Briefcase className="h-3 w-3" />{candidate.role}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className="bg-emerald-100 text-emerald-700 text-xs">Offer Stage</Badge>
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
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

  return (
    <div className="space-y-6">
      {/* Interview calendar-like view */}
      <Card className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18]">
        <CardHeader>
          <CardTitle className="text-base font-semibold tracking-tight flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Scheduled Interviews
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[400px]">
            <div className="space-y-3">
              {SAMPLE_INTERVIEWS.map((interview, idx) => (
                <div key={idx} className="rounded-lg border border-border/60 bg-white p-4 hover:shadow-sm transition-all">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                      <div className="h-10 w-10 rounded-full bg-cyan-100 flex items-center justify-center shrink-0">
                        <User className="h-5 w-5 text-cyan-600" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold">{interview.candidate}</p>
                        <p className="text-xs text-muted-foreground">{interview.role}</p>
                        <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{interview.date}</span>
                          <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{interview.time}</span>
                        </div>
                        <div className="flex items-center gap-2 mt-1.5">
                          <span className="text-xs text-muted-foreground flex items-center gap-1"><Mail className="h-3 w-3" />{interview.interviewer}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      <Badge className={`text-[10px] ${interview.status === 'confirmed' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                        {interview.status === 'confirmed' ? 'Confirmed' : 'Pending'}
                      </Badge>
                      <Badge variant="outline" className="text-[10px]">{interview.type}</Badge>
                    </div>
                  </div>
                </div>
              ))}

              {interviewingCandidates.length > 0 && (
                <>
                  <Separator className="my-2" />
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Pipeline Candidates in Interview Stage</p>
                  {interviewingCandidates.map((candidate) => (
                    <button
                      key={candidate.id}
                      onClick={() => onSelectCandidate(candidate)}
                      className="w-full text-left rounded-lg border border-border/60 bg-white p-3 hover:shadow-sm transition-all hover:border-border cursor-pointer"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-cyan-100 flex items-center justify-center">
                            <User className="h-4 w-4 text-cyan-600" />
                          </div>
                          <div>
                            <p className="text-sm font-medium">{candidate.name}</p>
                            <p className="text-xs text-muted-foreground">{candidate.role}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button variant="outline" size="sm" className="text-xs h-7">
                            <FileText className="mr-1 h-3 w-3" />
                            View Details
                          </Button>
                        </div>
                      </div>
                    </button>
                  ))}
                </>
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  )
}
