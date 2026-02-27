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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Loader2, Search, MapPin, Briefcase, Star, Plus, UserPlus, ExternalLink, X, CheckCircle, Users } from 'lucide-react'

const SOURCING_AGENT_ID = '69a1ba5eddd8356cffb794c5'

interface SourcingResult {
  candidates?: Array<{
    name?: string
    current_title?: string
    current_company?: string
    location?: string
    years_experience?: number
    key_skills?: string[]
    education?: string
    relevance_score?: number
    summary?: string
    is_top_pick?: boolean
    profile_url?: string
  }>
  search_summary?: string
  total_found?: number
}

export interface PipelineCandidateData {
  id: string
  name: string
  role: string
  score?: number
  stage: string
  company?: string
}

interface RequisitionSectionProps {
  onAddToPipeline: (candidate: PipelineCandidateData) => void
  setActiveAgent: (id: string | null) => void
}

export default function RequisitionSection({ onAddToPipeline, setActiveAgent }: RequisitionSectionProps) {
  const [jobTitle, setJobTitle] = useState('')
  const [jobDescription, setJobDescription] = useState('')
  const [requirements, setRequirements] = useState('')
  const [reqInput, setReqInput] = useState('')
  const [reqTags, setReqTags] = useState<string[]>([])
  const [salaryMin, setSalaryMin] = useState('')
  const [salaryMax, setSalaryMax] = useState('')
  const [location, setLocation] = useState('')
  const [experienceLevel, setExperienceLevel] = useState('')

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [results, setResults] = useState<SourcingResult | null>(null)
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set())

  const addReqTag = useCallback(() => {
    const trimmed = reqInput.trim()
    if (trimmed && !reqTags.includes(trimmed)) {
      setReqTags(prev => [...prev, trimmed])
      setReqInput('')
    }
  }, [reqInput, reqTags])

  const removeReqTag = useCallback((tag: string) => {
    setReqTags(prev => prev.filter(t => t !== tag))
  }, [])

  const handleSource = useCallback(async () => {
    if (!jobTitle.trim()) return
    setLoading(true)
    setError(null)
    setActiveAgent(SOURCING_AGENT_ID)

    try {
      const message = JSON.stringify({
        job_title: jobTitle,
        job_description: jobDescription,
        requirements: reqTags.length > 0 ? reqTags : requirements.split(',').map(r => r.trim()).filter(Boolean),
        salary_range: salaryMin || salaryMax ? { min: salaryMin ? Number(salaryMin) : undefined, max: salaryMax ? Number(salaryMax) : undefined } : undefined,
        location: location || undefined,
        experience_level: experienceLevel || undefined,
      })

      const result = await callAIAgent(message, SOURCING_AGENT_ID)

      if (result.success && result?.response?.result) {
        setResults(result.response.result as SourcingResult)
      } else {
        setError(result?.response?.message || 'Failed to source candidates. Please try again.')
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.')
    } finally {
      setLoading(false)
      setActiveAgent(null)
    }
  }, [jobTitle, jobDescription, reqTags, requirements, salaryMin, salaryMax, location, experienceLevel, setActiveAgent])

  const handleAddToPipeline = useCallback((candidate: SourcingResult['candidates'] extends Array<infer T> ? T : never, idx: number) => {
    const id = `sourced-${candidate?.name?.replace(/\s/g, '-')}-${idx}`
    onAddToPipeline({
      id,
      name: candidate?.name ?? 'Unknown',
      role: jobTitle || candidate?.current_title || 'Candidate',
      score: candidate?.relevance_score,
      stage: 'sourced',
      company: candidate?.current_company,
    })
    setAddedIds(prev => new Set(prev).add(id))
  }, [onAddToPipeline, jobTitle])

  const candidates = Array.isArray(results?.candidates) ? results.candidates : []

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Left Panel - Job Requisition Form */}
      <Card className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18]">
        <CardHeader>
          <CardTitle className="text-base font-semibold tracking-tight flex items-center gap-2">
            <Briefcase className="h-4 w-4" />
            Job Requisition
          </CardTitle>
          <CardDescription className="text-xs">Define the role to source matching candidates</CardDescription>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[calc(100vh-280px)]">
            <div className="space-y-4 pr-3">
              <div>
                <Label htmlFor="job-title" className="text-xs font-medium">Job Title *</Label>
                <Input
                  id="job-title"
                  placeholder="e.g., Senior Frontend Engineer"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  className="mt-1.5"
                />
              </div>

              <div>
                <Label htmlFor="job-desc" className="text-xs font-medium">Job Description</Label>
                <Textarea
                  id="job-desc"
                  placeholder="Describe the role, responsibilities, and team..."
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  rows={4}
                  className="mt-1.5"
                />
              </div>

              <div>
                <Label className="text-xs font-medium">Requirements / Skills</Label>
                <div className="flex gap-2 mt-1.5">
                  <Input
                    placeholder="Add a skill or requirement"
                    value={reqInput}
                    onChange={(e) => setReqInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addReqTag() }}}
                  />
                  <Button variant="outline" size="sm" onClick={addReqTag} className="shrink-0">
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                {reqTags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {reqTags.map(tag => (
                      <Badge key={tag} variant="secondary" className="text-xs gap-1 pr-1">
                        {tag}
                        <button onClick={() => removeReqTag(tag)} className="ml-0.5 hover:bg-muted rounded-full p-0.5">
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
                {reqTags.length === 0 && (
                  <div className="mt-1.5">
                    <Input
                      placeholder="Or enter comma-separated: React, TypeScript, Node.js"
                      value={requirements}
                      onChange={(e) => setRequirements(e.target.value)}
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="salary-min" className="text-xs font-medium">Salary Min ($)</Label>
                  <Input
                    id="salary-min"
                    type="number"
                    placeholder="80000"
                    value={salaryMin}
                    onChange={(e) => setSalaryMin(e.target.value)}
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label htmlFor="salary-max" className="text-xs font-medium">Salary Max ($)</Label>
                  <Input
                    id="salary-max"
                    type="number"
                    placeholder="150000"
                    value={salaryMax}
                    onChange={(e) => setSalaryMax(e.target.value)}
                    className="mt-1.5"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="location" className="text-xs font-medium">Location</Label>
                <Input
                  id="location"
                  placeholder="e.g., San Francisco, CA or Remote"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="mt-1.5"
                />
              </div>

              <div>
                <Label className="text-xs font-medium">Experience Level</Label>
                <Select value={experienceLevel} onValueChange={setExperienceLevel}>
                  <SelectTrigger className="mt-1.5">
                    <SelectValue placeholder="Select level" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="entry">Entry Level (0-2 years)</SelectItem>
                    <SelectItem value="mid">Mid Level (3-5 years)</SelectItem>
                    <SelectItem value="senior">Senior (6-9 years)</SelectItem>
                    <SelectItem value="staff">Staff / Lead (10+ years)</SelectItem>
                    <SelectItem value="executive">Executive</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Separator className="my-2" />

              <Button
                onClick={handleSource}
                disabled={loading || !jobTitle.trim()}
                className="w-full"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sourcing candidates...
                  </>
                ) : (
                  <>
                    <Search className="mr-2 h-4 w-4" />
                    Source Candidates
                  </>
                )}
              </Button>
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Right Panel - Sourcing Results */}
      <Card className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18]">
        <CardHeader>
          <CardTitle className="text-base font-semibold tracking-tight flex items-center gap-2">
            <Users className="h-4 w-4" />
            Sourcing Results
            {results?.total_found != null && (
              <Badge variant="secondary" className="ml-auto text-xs">{results.total_found} found</Badge>
            )}
          </CardTitle>
          {results?.search_summary && (
            <CardDescription className="text-xs">{results.search_summary}</CardDescription>
          )}
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[calc(100vh-280px)]">
            <div className="space-y-3 pr-3">
              {error && (
                <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3">
                  <p className="text-sm text-destructive">{error}</p>
                  <Button variant="outline" size="sm" onClick={handleSource} className="mt-2 text-xs">
                    Retry
                  </Button>
                </div>
              )}

              {!results && !loading && !error && (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <div className="p-3 rounded-full bg-muted/60 mb-3">
                    <Search className="h-6 w-6 text-muted-foreground" />
                  </div>
                  <p className="text-sm font-medium text-muted-foreground">No candidates sourced yet</p>
                  <p className="text-xs text-muted-foreground/70 mt-1 max-w-[220px]">Fill out the job requisition form and click Source Candidates to get started</p>
                </div>
              )}

              {loading && (
                <div className="flex flex-col items-center justify-center py-16">
                  <Loader2 className="h-8 w-8 animate-spin text-primary mb-3" />
                  <p className="text-sm text-muted-foreground">Searching for matching candidates...</p>
                </div>
              )}

              {candidates.map((candidate, idx) => {
                const candidateId = `sourced-${candidate?.name?.replace(/\s/g, '-')}-${idx}`
                const isAdded = addedIds.has(candidateId)
                return (
                  <div key={idx} className="rounded-lg border border-border/60 bg-white p-4 hover:shadow-sm transition-all">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-semibold truncate">{candidate?.name ?? 'Unknown'}</h4>
                          {candidate?.is_top_pick && (
                            <Badge className="bg-amber-100 text-amber-700 border-amber-200 text-[10px] shrink-0">Top Pick</Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {candidate?.current_title}{candidate?.current_company ? ` at ${candidate.current_company}` : ''}
                        </p>
                      </div>
                      {candidate?.relevance_score != null && (
                        <div className="flex items-center gap-1 shrink-0">
                          <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
                          <span className="text-sm font-semibold">{candidate.relevance_score}%</span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-muted-foreground">
                      {candidate?.location && (
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {candidate.location}
                        </span>
                      )}
                      {candidate?.years_experience != null && (
                        <span className="flex items-center gap-1">
                          <Briefcase className="h-3 w-3" />
                          {candidate.years_experience} yrs
                        </span>
                      )}
                      {candidate?.education && (
                        <Badge variant="outline" className="text-[10px] h-5">{candidate.education}</Badge>
                      )}
                    </div>

                    {Array.isArray(candidate?.key_skills) && candidate.key_skills.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {candidate.key_skills.slice(0, 5).map((skill, sidx) => (
                          <Badge key={sidx} variant="secondary" className="text-[10px] h-5">{skill}</Badge>
                        ))}
                        {candidate.key_skills.length > 5 && (
                          <Badge variant="secondary" className="text-[10px] h-5">+{candidate.key_skills.length - 5}</Badge>
                        )}
                      </div>
                    )}

                    {candidate?.summary && (
                      <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{candidate.summary}</p>
                    )}

                    <div className="flex items-center gap-2 mt-3">
                      <Button
                        variant={isAdded ? 'secondary' : 'default'}
                        size="sm"
                        className="text-xs h-7"
                        disabled={isAdded}
                        onClick={() => handleAddToPipeline(candidate, idx)}
                      >
                        {isAdded ? (
                          <>
                            <CheckCircle className="mr-1 h-3 w-3" />
                            Added
                          </>
                        ) : (
                          <>
                            <UserPlus className="mr-1 h-3 w-3" />
                            Add to Pipeline
                          </>
                        )}
                      </Button>
                      {candidate?.profile_url && (
                        <a
                          href={candidate.profile_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-primary hover:text-primary/80 transition-colors"
                        >
                          <ExternalLink className="h-3 w-3" />
                          Profile
                        </a>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  )
}
