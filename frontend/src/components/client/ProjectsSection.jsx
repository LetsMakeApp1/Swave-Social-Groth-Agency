import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { CalendarClock, CheckCircle2, Globe, Loader2, Package, Smartphone } from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';

import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Input } from '../ui/input';
import { Progress } from '../ui/progress';
import { Textarea } from '../ui/textarea';
import { ProjectFeedbackList } from '../project/ProjectFeedbackList';
import { ProjectStageTimeline } from '../project/ProjectStageTimeline';
import {
  PROJECT_TYPE_LABELS,
  getCurrentStage,
  getLatestVisibleUpdate,
  getNextActionSummary,
  getOpenFeedbackCount,
  getProgress,
  isClientReviewStage,
  needsClientInput,
  timeAgo,
} from '../project/projectWorkflow';
import { ProjectUpdatesFeed } from '../project/ProjectUpdatesFeed';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

const SERVICE_ICONS = {
  website: Globe,
  app: Smartphone,
  mobile: Smartphone,
};

const STATUS_STYLES = {
  pending: { label: 'Pending', color: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30' },
  in_progress: { label: 'In Progress', color: 'bg-blue-500/15 text-blue-400 border-blue-500/30' },
  completed: { label: 'Completed', color: 'bg-green-500/15 text-green-400 border-green-500/30' },
};

function getIcon(serviceId, serviceName) {
  const key = Object.keys(SERVICE_ICONS).find(
    (value) => (serviceId || '').toLowerCase().includes(value) || (serviceName || '').toLowerCase().includes(value)
  );
  return key ? SERVICE_ICONS[key] : Package;
}

export default function ProjectsSection({ token }) {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [attachmentInput, setAttachmentInput] = useState('');
  const [submittingAction, setSubmittingAction] = useState(false);

  useEffect(() => {
    if (token) {
      loadProjects();
    }
  }, [token]);

  const loadProjects = async () => {
    try {
      const res = await axios.get(`${API_URL}/projects/my`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setProjects(res.data);
      const stillSelected = res.data.some((project) => project.id === selectedProjectId);
      if ((!selectedProjectId || !stillSelected) && res.data?.[0]?.id) {
        setSelectedProjectId(res.data[0].id);
      }
    } catch (err) {
      console.error('Failed to load projects:', err);
      toast.error('Failed to load project workflow');
    } finally {
      setLoading(false);
    }
  };

  const pendingCount = projects.filter((project) => project.status === 'pending').length;
  const inProgressCount = projects.filter((project) => project.status === 'in_progress').length;
  const completedCount = projects.filter((project) => project.status === 'completed').length;
  const selectedProject = useMemo(() => projects.find((project) => project.id === selectedProjectId) || projects[0], [projects, selectedProjectId]);
  const selectedStage = selectedProject ? getCurrentStage(selectedProject) : null;
  const reviewStageActive = selectedProject ? isClientReviewStage(selectedProject) : false;
  const openFeedbackCount = selectedProject ? getOpenFeedbackCount(selectedProject, selectedStage?.id) : 0;
  const latestVisibleUpdate = selectedProject ? getLatestVisibleUpdate(selectedProject) : null;
  const nextAction = selectedProject ? getNextActionSummary(selectedProject) : null;
  const currentStageTargetDate = selectedStage?.target_date
    ? new Date(selectedStage.target_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
    : null;
  const canApproveStage = Boolean(selectedProject?.workflow_ready && reviewStageActive && openFeedbackCount === 0 && selectedProject?.status !== 'completed');
  const canRequestRevision = Boolean(selectedProject?.workflow_ready && reviewStageActive && selectedProject?.status !== 'completed');

  const nextActionTone = {
    primary: 'border-swave-primary/30 bg-swave-primary/10 text-swave-text',
    warning: 'border-orange-500/25 bg-orange-500/10 text-orange-100',
    success: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-100',
    info: 'border-sky-500/25 bg-sky-500/10 text-sky-100',
    muted: 'border-swave-border/70 bg-swave-bg/60 text-swave-text',
  };

  const submitFeedback = async (mode) => {
    if (!selectedProject || !feedbackMessage.trim()) {
      toast.error('Please add a message first');
      return;
    }
    setSubmittingAction(true);
    try {
      const payload = {
        stage: selectedProject.current_stage || selectedProject.stage,
        message: feedbackMessage.trim(),
        attachments: attachmentInput.split(',').map((item) => item.trim()).filter(Boolean),
      };
      const endpoint = mode === 'revision' ? 'request-revision' : 'feedback';
      await axios.post(`${API_URL}/projects/${selectedProject.id}/${endpoint}`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success(mode === 'revision' ? 'Revision request sent' : 'Feedback sent');
      setFeedbackMessage('');
      setAttachmentInput('');
      await loadProjects();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to send feedback');
    } finally {
      setSubmittingAction(false);
    }
  };

  const approveStage = async () => {
    if (!selectedProject) return;
    setSubmittingAction(true);
    try {
      await axios.post(`${API_URL}/projects/${selectedProject.id}/approve-stage`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success('Stage approved');
      await loadProjects();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to approve stage');
    } finally {
      setSubmittingAction(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16" data-testid="projects-loading-state">
        <Loader2 className="w-8 h-8 animate-spin text-swave-primary" />
      </div>
    );
  }

  if (projects.length === 0) {
    return (
      <div className="space-y-4" data-testid="projects-section">
        <Card className="overflow-hidden border-swave-primary/20 bg-gradient-to-r from-swave-primary/10 via-swave-secondary/10 to-transparent">
          <CardContent className="relative p-4 md:p-5">
            <div className="absolute inset-0 bg-swave-bg/84" />
            <div className="relative">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <Badge className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">My Services</Badge>
                <Badge variant="outline" className="border-swave-border/70 text-swave-text-muted">0 active projects</Badge>
              </div>
              <h2 className="font-outfit text-2xl font-bold tracking-tight">Your delivery tracker will appear here.</h2>
              <p className="mt-2 max-w-2xl text-sm text-swave-text-muted leading-relaxed">
                As soon as SWAVE assigns a structured service, you&apos;ll see stages, updates, feedback, and approvals in one place.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4" data-testid="projects-section">
      <Card className="overflow-hidden border-swave-primary/20 bg-gradient-to-r from-swave-primary/10 via-swave-secondary/10 to-transparent">
        <CardContent className="relative p-4 md:p-5">
          <div className="absolute inset-0 bg-swave-bg/84" />
          <div className="relative grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(320px,0.85fr)] xl:items-start">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <Badge className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">My Services</Badge>
                <Badge variant="outline" className="border-swave-border/70 text-swave-text-muted">{projects.length} active project{projects.length === 1 ? '' : 's'}</Badge>
              </div>
              <h2 className="font-outfit text-2xl font-bold tracking-tight">Track each delivery stage from kickoff to completion.</h2>
              <p className="mt-2 max-w-2xl text-sm text-swave-text-muted leading-relaxed">
                Projects created with the new workflow include stage tracking, visible team updates, and client approvals in one clean view.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2.5" data-testid="projects-summary-metrics">
              {[
                { label: 'Pending', value: pendingCount, tone: 'text-yellow-400' },
                { label: 'In progress', value: inProgressCount, tone: 'text-blue-400' },
                { label: 'Completed', value: completedCount, tone: 'text-green-400' },
              ].map((item) => (
                <div key={item.label} className="rounded-2xl border border-swave-border/70 bg-swave-surface/80 p-3">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-swave-text-muted">{item.label}</p>
                  <p className={`mt-1 text-lg font-semibold ${item.tone}`}>{item.value}</p>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 xl:grid-cols-[minmax(320px,0.95fr)_minmax(0,1.35fr)]">
        <div className="grid gap-3">
          {projects.map((project, index) => {
            const Icon = getIcon(project.service_id, project.service_name);
            const statusStyle = STATUS_STYLES[project.status] || STATUS_STYLES.pending;
            const currentStage = getCurrentStage(project);
            const isSelected = selectedProject?.id === project.id;
            const cardAction = getNextActionSummary(project);
            return (
              <motion.div key={project.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }}>
                <Card
                  className={`cursor-pointer transition-all ${isSelected ? 'border-swave-primary/40 bg-swave-surface shadow-[0_0_0_1px_rgba(0,212,170,0.18)]' : 'bg-swave-surface border-swave-border hover:border-swave-primary/20'}`}
                  data-testid={`project-card-${project.id}`}
                  onClick={() => setSelectedProjectId(project.id)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-xl bg-swave-primary/15 flex items-center justify-center flex-shrink-0">
                        <Icon className="w-5 h-5 text-swave-primary" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <h3 className="font-medium text-sm truncate">{project.service_name}</h3>
                          <Badge className={`text-xs ${statusStyle.color}`} data-testid={`project-status-${project.id}`}>{statusStyle.label}</Badge>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 mb-3">
                          <Badge variant="outline" className="border-swave-border/60 text-swave-text-muted text-[10px]">{PROJECT_TYPE_LABELS[project.project_type] || 'Custom'}</Badge>
                          {project.workflow_ready && <Badge variant="outline" className="border-emerald-500/20 text-emerald-300 text-[10px]">Workflow enabled</Badge>}
                        </div>
                        <div className="flex items-center gap-3 mb-2">
                          <Progress value={getProgress(project)} className="flex-1 h-2" />
                          <span className="text-xs font-medium text-swave-text-muted w-10 text-right">{getProgress(project)}%</span>
                        </div>
                        <div className="flex items-center justify-between gap-3 border-t border-swave-border/50 pt-2.5 text-[11px] text-swave-text-muted">
                          <span>{currentStage?.name || project.current_stage_name || project.stage}</span>
                          <span>{timeAgo(project.updated_at)}</span>
                        </div>
                        <p className="mt-2 text-xs text-swave-text-muted" data-testid={`project-card-next-action-${project.id}`}>{cardAction.description}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>

        {selectedProject && (
          <Card className="bg-swave-surface border-swave-border" data-testid="project-detail-view">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <Badge className="bg-swave-primary/15 text-swave-primary border-swave-primary/25">{PROJECT_TYPE_LABELS[selectedProject.project_type] || 'Custom'} Workflow</Badge>
                    {needsClientInput(selectedProject) && <Badge className="bg-orange-500/15 text-orange-200 border border-orange-500/25">Feedback Required</Badge>}
                    {!selectedProject.workflow_ready && <Badge variant="outline" className="border-yellow-500/25 text-yellow-300">Legacy project</Badge>}
                  </div>
                  <CardTitle className="font-outfit text-xl">{selectedProject.service_name}</CardTitle>
                  <p className="mt-1 text-sm text-swave-text-muted">Current stage: {selectedProject.current_stage_name || getCurrentStage(selectedProject)?.name || '—'}</p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-swave-text-muted">Progress</p>
                  <p className="text-2xl font-semibold text-white">{getProgress(selectedProject)}%</p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {nextAction && (
                <div className={`rounded-2xl border p-4 ${nextActionTone[nextAction.tone] || nextActionTone.muted}`} data-testid="project-next-action-summary">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs uppercase tracking-[0.16em] text-swave-text-muted">Next step</p>
                      <p className="mt-1 text-sm font-medium">{nextAction.label}</p>
                      <p className="mt-1 text-sm opacity-90">{nextAction.description}</p>
                    </div>
                    {currentStageTargetDate && (
                      <div className="flex items-center gap-2 text-sm" data-testid="project-current-stage-target-date">
                        <CalendarClock className="w-4 h-4" />
                        Target: {currentStageTargetDate}
                      </div>
                    )}
                  </div>
                  {latestVisibleUpdate && (
                    <div className="mt-3 border-t border-white/10 pt-3 text-xs text-swave-text-muted" data-testid="project-last-visible-update">
                      Latest client update {timeAgo(latestVisibleUpdate.created_at)}: {latestVisibleUpdate.message}
                    </div>
                  )}
                </div>
              )}

              <div className="rounded-2xl border border-swave-border/70 bg-swave-bg/60 p-4">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <p className="text-sm font-medium text-white">Delivery timeline</p>
                  {selectedProject.workflow_ready && <span className="text-[11px] text-swave-text-muted">Stage-by-stage workflow</span>}
                </div>
                <ProjectStageTimeline
                  project={selectedProject}
                  dataTestIdPrefix="client-project"
                  feedbackRequiredStageId={needsClientInput(selectedProject) ? (selectedProject.current_stage || getCurrentStage(selectedProject)?.id) : null}
                />
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <div className="rounded-2xl border border-swave-border/70 bg-swave-bg/60 p-4">
                  <p className="mb-3 text-sm font-medium text-white">Updates</p>
                  <ProjectUpdatesFeed updates={selectedProject.project_updates || []} clientMode dataTestId="client-project-updates" />
                </div>

                <div className="rounded-2xl border border-swave-border/70 bg-swave-bg/60 p-4">
                  <p className="mb-3 text-sm font-medium text-white">Feedback & approvals</p>
                  <ProjectFeedbackList feedback={selectedProject.project_feedback || []} dataTestId="client-project-feedback" />
                </div>
              </div>

              <div className="rounded-2xl border border-swave-border/70 bg-swave-bg/60 p-4">
                <p className="mb-3 text-sm font-medium text-white">Take action</p>
                {selectedProject.workflow_ready ? (
                  <div className="space-y-3">
                    <div className="rounded-2xl border border-swave-border/70 bg-swave-surface/70 p-3 text-sm text-swave-text-muted" data-testid="project-review-guidance">
                      {reviewStageActive
                        ? 'This stage is ready for your review. Approve it to move forward, or request changes if something needs another pass.'
                        : 'You can leave guidance anytime. Formal approve / revision actions unlock when SWAVE moves the project into a review milestone.'}
                    </div>
                    <Textarea
                      value={feedbackMessage}
                      onChange={(event) => setFeedbackMessage(event.target.value)}
                      placeholder="Share feedback, approvals, or requested changes"
                      className="min-h-[90px] bg-swave-surface border-swave-border"
                      data-testid="project-feedback-textarea"
                    />
                    <Input
                      value={attachmentInput}
                      onChange={(event) => setAttachmentInput(event.target.value)}
                      placeholder="Optional attachment references (comma separated links or filenames)"
                      className="bg-swave-surface border-swave-border"
                      data-testid="project-feedback-attachments-input"
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button onClick={() => submitFeedback('feedback')} disabled={submittingAction} className="bg-swave-primary hover:bg-swave-primary-glow" data-testid="project-send-feedback-btn">
                        {submittingAction ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                        Send guidance
                      </Button>
                      <Button variant="outline" onClick={() => submitFeedback('revision')} disabled={submittingAction || !canRequestRevision} data-testid="project-request-revision-btn">
                        Request revision
                      </Button>
                      <Button variant="outline" onClick={approveStage} disabled={submittingAction || !canApproveStage} data-testid="project-approve-stage-btn">
                        <CheckCircle2 className="w-4 h-4 mr-2" /> Approve stage
                      </Button>
                    </div>
                    {!reviewStageActive && (
                      <p className="text-xs text-swave-text-muted" data-testid="project-review-gate-note">
                        Approvals and revision requests become available during Review / Revisions and Final Approval stages.
                      </p>
                    )}
                    {reviewStageActive && openFeedbackCount > 0 && (
                      <p className="text-xs text-orange-200" data-testid="project-open-feedback-note">
                        Resolve current open feedback with the SWAVE team before approving this stage.
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-swave-text-muted" data-testid="legacy-project-note">
                    This is an older project entry, so you can still track stage and progress here, but the full feedback workflow applies to newly created workflow projects.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
