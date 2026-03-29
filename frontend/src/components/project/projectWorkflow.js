export const PROJECT_TYPE_LABELS = {
  social: 'Social',
  website: 'Website',
  app: 'App',
  branding: 'Branding',
  campaign: 'Campaign',
  automation: 'Automation',
  custom: 'Custom',
};

export const STAGE_LABELS = {
  discovery: 'Discovery',
  planning_strategy: 'Planning / Strategy',
  wireframe_structure: 'Wireframe / Structure',
  design_ui_ux: 'Design (UI/UX)',
  development: 'Development',
  review_revisions: 'Review / Revisions',
  final_approval: 'Final Approval',
  launch: 'Launch',
  post_launch_support: 'Post-Launch Support',
  concept_development: 'Concept Development',
  design_drafts: 'Design Drafts',
  final_delivery: 'Final Delivery',
  audit_current_process: 'Audit Current Process',
  system_design: 'System Design',
  setup_integration: 'Setup / Integration',
  testing: 'Testing',
  deployment: 'Deployment',
  creative_buildout: 'Creative Buildout',
  optimization_reporting: 'Optimization / Reporting',
  strategy_setup: 'Strategy Setup',
  content_planning: 'Content Planning',
  content_creation: 'Content Creation',
  publishing_reporting: 'Publishing / Reporting',
  delivery: 'Delivery',
};

export const CLIENT_REVIEW_STAGE_IDS = ['review_revisions', 'final_approval'];

export function normalizeStages(project) {
  const raw = project?.stages || [];
  if (!raw.length) return [];
  if (typeof raw[0] === 'string') {
    const currentStage = project?.current_stage || project?.stage || raw[0];
    const currentIndex = raw.indexOf(currentStage);
    return raw.map((stageId, index) => ({
      id: stageId,
      name: STAGE_LABELS[stageId] || stageId.replace(/_/g, ' '),
      status: index < currentIndex ? 'completed' : index === currentIndex ? 'active' : 'pending',
      started_at: null,
      completed_at: null,
    }));
  }
  return raw.map((stage) => ({
    ...stage,
    id: stage.id || stage.name,
    name: stage.name || STAGE_LABELS[stage.id] || stage.id,
  }));
}

export function getCurrentStage(project) {
  const stages = normalizeStages(project);
  return stages.find((stage) => stage.status === 'active') || stages[stages.length - 1] || null;
}

export function getProgress(project) {
  return project?.progress_percentage ?? project?.progress ?? 0;
}

export function timeAgo(dateStr) {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

export function formatTargetDate(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function getStageTargetStatus(stage) {
  if (!stage?.target_date || stage?.status === 'completed') return null;
  const diff = new Date(stage.target_date).getTime() - Date.now();
  const twoDays = 2 * 24 * 60 * 60 * 1000;
  if (diff < 0) return { label: 'Overdue', className: 'bg-red-500/15 text-red-300 border-red-500/25' };
  if (diff <= twoDays) return { label: 'Approaching', className: 'bg-yellow-500/15 text-yellow-300 border-yellow-500/25' };
  return { label: 'On track', className: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25' };
}

export function needsClientInput(project) {
  const currentStage = getCurrentStage(project);
  const openFeedback = (project?.project_feedback || []).some((item) => item.status === 'open');
  return openFeedback || CLIENT_REVIEW_STAGE_IDS.includes(currentStage?.id);
}

export function isClientReviewStage(project) {
  const currentStage = getCurrentStage(project);
  return CLIENT_REVIEW_STAGE_IDS.includes(currentStage?.id);
}

export function getOpenFeedbackCount(project, stageId = null) {
  return (project?.project_feedback || []).filter((item) => {
    if (item.status !== 'open') return false;
    if (!stageId) return true;
    return item.stage === stageId;
  }).length;
}

export function getLatestVisibleUpdate(project) {
  return (project?.project_updates || []).find((item) => item.visible_to_client !== false) || null;
}

export function getNextActionSummary(project) {
  const currentStage = getCurrentStage(project);
  const openFeedbackCount = getOpenFeedbackCount(project, currentStage?.id);

  if (!project?.workflow_ready) {
    return {
      label: 'Legacy tracking',
      description: 'SWAVE is tracking progress here, but the newer approval workflow is only enabled on current workflow projects.',
      tone: 'muted',
    };
  }

  if (project?.status === 'completed') {
    return {
      label: 'Project complete',
      description: 'Delivery is complete. Review the final updates and any post-launch notes here.',
      tone: 'success',
    };
  }

  if (openFeedbackCount > 0) {
    return {
      label: 'Feedback in progress',
      description: `${openFeedbackCount} open feedback item${openFeedbackCount === 1 ? '' : 's'} is currently with the SWAVE team.`,
      tone: 'warning',
    };
  }

  if (CLIENT_REVIEW_STAGE_IDS.includes(currentStage?.id)) {
    return {
      label: 'Your approval is needed',
      description: `Review the ${currentStage?.name || 'current stage'} and either approve it or request changes.`,
      tone: 'primary',
    };
  }

  return {
    label: 'SWAVE is currently working',
    description: `The team is progressing through ${currentStage?.name || 'the current stage'}. You can still leave guidance anytime.`,
    tone: 'info',
  };
}
