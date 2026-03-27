import { CheckCircle2, CornerDownRight, MessageCircleWarning } from 'lucide-react';
import { timeAgo } from './projectWorkflow';

export const ProjectFeedbackList = ({ feedback = [], onResolve, resolvingId, isAdmin = false, dataTestId = 'project-feedback-list' }) => {
  if (!feedback.length) {
    return <p className="text-xs text-swave-text-muted" data-testid={`${dataTestId}-empty`}>No feedback yet.</p>;
  }

  return (
    <div className="space-y-2" data-testid={dataTestId}>
      {feedback.map((item) => (
        <div key={item.id || `${item.created_at}-${item.message}`} className="rounded-xl border border-swave-border/60 bg-swave-bg/60 p-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-medium text-white">{item.stage?.replace(/_/g, ' ') || 'Project feedback'}</p>
                <span className={`rounded-full px-2 py-0.5 text-[10px] uppercase tracking-[0.16em] ${item.status === 'resolved' ? 'bg-green-500/15 text-green-300' : 'bg-orange-500/15 text-orange-300'}`}>
                  {item.status}
                </span>
              </div>
              <p className="mt-2 text-sm text-swave-text-muted">{item.message}</p>
              {!!item.attachments?.length && <p className="mt-2 text-[11px] text-swave-text-muted">Attachments: {item.attachments.join(', ')}</p>}
              <p className="mt-2 text-[11px] text-swave-text-muted">{timeAgo(item.created_at)}</p>
              {item.response_message && (
                <div className="mt-3 rounded-lg border border-green-500/20 bg-green-500/10 p-2.5 text-xs text-green-100">
                  <div className="mb-1 flex items-center gap-1 font-medium text-green-200">
                    <CornerDownRight className="h-3.5 w-3.5" /> SWAVE response
                  </div>
                  <p>{item.response_message}</p>
                </div>
              )}
            </div>

            {isAdmin && item.status !== 'resolved' && onResolve && (
              <button
                type="button"
                onClick={() => onResolve(item.id)}
                className="inline-flex items-center rounded-full border border-green-500/25 bg-green-500/10 px-3 py-1 text-[11px] text-green-200 transition hover:bg-green-500/15"
                disabled={resolvingId === item.id}
                data-testid={`resolve-feedback-${item.id}`}
              >
                {resolvingId === item.id ? <MessageCircleWarning className="mr-1 h-3.5 w-3.5 animate-pulse" /> : <CheckCircle2 className="mr-1 h-3.5 w-3.5" />}
                Resolve
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};
