import { CheckCircle2, Clock3 } from 'lucide-react';
import { normalizeStages } from './projectWorkflow';

export const ProjectStageTimeline = ({ project, compact = false, dataTestIdPrefix = 'project-stage' }) => {
  const stages = normalizeStages(project);

  return (
    <div className={compact ? 'space-y-2' : 'space-y-3'} data-testid={`${dataTestIdPrefix}-timeline`}>
      {stages.map((stage, index) => {
        const isActive = stage.status === 'active';
        const isCompleted = stage.status === 'completed';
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
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
