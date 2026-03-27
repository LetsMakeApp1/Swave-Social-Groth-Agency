import { MessageSquareText } from 'lucide-react';
import { timeAgo } from './projectWorkflow';

export const ProjectUpdatesFeed = ({ updates = [], clientMode = false, dataTestId = 'project-updates-feed' }) => {
  const visibleUpdates = clientMode ? updates.filter((update) => update.visible_to_client) : updates;

  if (visibleUpdates.length === 0) {
    return <p className="text-xs text-swave-text-muted" data-testid={`${dataTestId}-empty`}>No updates yet.</p>;
  }

  return (
    <div className="space-y-2" data-testid={dataTestId}>
      {visibleUpdates.map((update) => (
        <div key={update.id || `${update.created_at}-${update.message}`} className="rounded-xl border border-swave-border/60 bg-swave-bg/60 p-3">
          <div className="flex items-start gap-2">
            <MessageSquareText className="mt-0.5 h-4 w-4 text-swave-primary" />
            <div className="min-w-0 flex-1">
              <p className="text-sm text-white">{update.message}</p>
              <p className="mt-1 text-[11px] text-swave-text-muted">{update.created_by || 'SWAVE team'} · {timeAgo(update.created_at)}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
