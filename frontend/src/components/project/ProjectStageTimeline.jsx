import { CheckCircle2, Clock3 } from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { formatTargetDate, getStageTargetStatus, normalizeStages } from './projectWorkflow';

export const ProjectStageTimeline = ({
  project,
  compact = false,
  dataTestIdPrefix = 'project-stage',
  feedbackRequiredStageId = null,
  editableTargetDates = false,
  targetDateDrafts = {},
  onTargetDateDraftChange,
  onSaveTargetDate,
  savingTargetDateId,
}) => {
  const stages = normalizeStages(project);

  return (
    <div className={compact ? 'space-y-2' : 'space-y-3'} data-testid={`${dataTestIdPrefix}-timeline`}>
      {stages.map((stage, index) => {
        const isActive = stage.status === 'active';
        const isCompleted = stage.status === 'completed';
        const targetStatus = getStageTargetStatus(stage);
        const targetValue = targetDateDrafts?.[stage.id] ?? (stage.target_date ? stage.target_date.slice(0, 10) : '');
        return (
          <div key={`${stage.id}-${index}`} className="flex items-start gap-3">
            <div className={`mt-0.5 flex h-7 w-7 items-center justify-center rounded-full border ${isCompleted ? 'border-green-500/30 bg-green-500/15 text-green-400' : isActive ? 'border-swave-primary/40 bg-swave-primary/15 text-swave-primary' : 'border-swave-border bg-swave-bg text-swave-text-muted'}`}>
              {isCompleted ? <CheckCircle2 className="h-4 w-4" /> : <Clock3 className="h-4 w-4" />}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className={`text-sm font-medium ${isActive ? 'text-white' : isCompleted ? 'text-green-300' : 'text-swave-text-muted'}`}>{stage.name}</p>
                <span className={`rounded-full px-2 py-0.5 text-[10px] uppercase tracking-[0.16em] ${isCompleted ? 'bg-green-500/15 text-green-300' : isActive ? 'bg-swave-primary/15 text-swave-primary' : 'bg-swave-bg text-swave-text-muted border border-swave-border/60'}`}>
                  {stage.status}
                </span>
                {feedbackRequiredStageId === stage.id && (
                  <span className="rounded-full border border-orange-500/25 bg-orange-500/15 px-2 py-0.5 text-[10px] uppercase tracking-[0.16em] text-orange-200">
                    Feedback Required
                  </span>
                )}
                {targetStatus && (
                  <span className={`rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-[0.16em] ${targetStatus.className}`}>
                    {targetStatus.label}
                  </span>
                )}
              </div>
              {stage.target_date && <p className="mt-1 text-[11px] text-swave-text-muted">Target date: {formatTargetDate(stage.target_date)}</p>}

              {editableTargetDates && (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <Input
                    type="date"
                    value={targetValue}
                    onChange={(event) => onTargetDateDraftChange?.(stage.id, event.target.value)}
                    className="h-8 w-[170px] bg-swave-bg border-swave-border text-xs"
                    data-testid={`${dataTestIdPrefix}-target-date-${stage.id}`}
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8"
                    onClick={() => onSaveTargetDate?.(stage.id, targetValue)}
                    disabled={savingTargetDateId === stage.id}
                    data-testid={`${dataTestIdPrefix}-save-target-date-${stage.id}`}
                  >
                    Save date
                  </Button>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
