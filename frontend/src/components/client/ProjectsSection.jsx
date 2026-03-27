import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Globe, Smartphone, Package, Clock, CheckCircle2, Loader2
} from 'lucide-react';
import { Card, CardContent } from '../ui/card';
import { Badge } from '../ui/badge';
import { Progress } from '../ui/progress';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

const SERVICE_ICONS = {
  website: Globe,
  app: Smartphone,
  mobile: Smartphone
};

const STATUS_STYLES = {
  pending: { label: 'Pending', color: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30' },
  in_progress: { label: 'In Progress', color: 'bg-blue-500/15 text-blue-400 border-blue-500/30' },
  completed: { label: 'Completed', color: 'bg-green-500/15 text-green-400 border-green-500/30' }
};

const STAGE_LABELS = {
  discovery: "Discovery", planning: "Planning", design: "Design",
  ui_ux: "UI/UX", development: "Development", review: "Review",
  testing: "Testing", launch: "Launch", deployment: "Deployment",
  completed: "Completed"
};

function getIcon(serviceId, serviceName) {
  const key = Object.keys(SERVICE_ICONS).find(
    k => (serviceId || '').toLowerCase().includes(k) || (serviceName || '').toLowerCase().includes(k)
  );
  return key ? SERVICE_ICONS[key] : Package;
}

function timeAgo(dateStr) {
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

export default function ProjectsSection({ token }) {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadProjects(); }, []);

  const loadProjects = async () => {
    try {
      const res = await axios.get(`${API_URL}/projects/my`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setProjects(res.data);
    } catch (err) {
      console.error('Failed to load projects:', err);
    } finally {
      setLoading(false);
    }
  };

  const pendingCount = projects.filter((project) => project.status === 'pending').length;
  const inProgressCount = projects.filter((project) => project.status === 'in_progress').length;
  const completedCount = projects.filter((project) => project.status === 'completed').length;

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
                As soon as SWAVE assigns a website, app, or custom service, you&apos;ll see each stage, progress percentage, and latest update in one place.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-swave-surface border-swave-border">
          <CardContent className="p-8 text-center">
            <Package className="w-12 h-12 text-swave-text-muted mx-auto mb-3" />
            <p className="text-sm font-medium text-swave-text">No active projects yet.</p>
            <p className="text-swave-text-muted text-xs mt-1">Projects will appear automatically when services are assigned or custom work is converted.</p>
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
              <h2 className="font-outfit text-2xl font-bold tracking-tight">Track each service from kickoff through completion.</h2>
              <p className="mt-2 max-w-2xl text-sm text-swave-text-muted leading-relaxed">
                Every non-social service gets its own progress tracker so you can see where the work sits right now.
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

      <div className="grid gap-3 xl:grid-cols-2">
        {projects.map((project, i) => {
          const Icon = getIcon(project.service_id, project.service_name);
          const statusStyle = STATUS_STYLES[project.status] || STATUS_STYLES.pending;
          const stageLabel = STAGE_LABELS[project.stage] || project.stage;
          const stages = project.stages || [];

          return (
            <motion.div
              key={project.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Card className="bg-swave-surface border-swave-border hover:border-swave-primary/20 transition-all" data-testid={`project-card-${project.id}`}>
                <CardContent className="p-4">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-swave-primary/15 flex items-center justify-center flex-shrink-0">
                      <Icon className="w-5 h-5 text-swave-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <h3 className="font-medium text-sm truncate">{project.service_name}</h3>
                        <Badge className={`text-xs ${statusStyle.color}`} data-testid={`project-status-${project.id}`}>
                          {statusStyle.label}
                        </Badge>
                      </div>

                      {/* Stage pills */}
                      {stages.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mb-3">
                          {stages.map(s => {
                            const isCurrent = s === project.stage;
                            const stageIdx = stages.indexOf(s);
                            const currentIdx = stages.indexOf(project.stage);
                            const isPast = stageIdx < currentIdx;
                            return (
                              <span
                                key={s}
                                className={`text-[10px] px-2 py-0.5 rounded-full border ${
                                  isCurrent
                                    ? 'bg-swave-primary/20 border-swave-primary/40 text-swave-primary font-semibold'
                                    : isPast
                                    ? 'bg-green-500/10 border-green-500/20 text-green-400'
                                    : 'bg-swave-bg border-swave-border/50 text-swave-text-muted'
                                }`}
                              >
                                {STAGE_LABELS[s] || s}
                              </span>
                            );
                          })}
                        </div>
                      )}

                      {/* Progress */}
                      <div className="flex items-center gap-3 mb-2">
                        <Progress value={project.progress} className="flex-1 h-2" />
                        <span className="text-xs font-medium text-swave-text-muted w-10 text-right">
                          {project.progress}%
                        </span>
                      </div>

                      {/* Footer: notes + last update */}
                      <div className="flex items-center justify-between gap-3 border-t border-swave-border/50 pt-2.5">
                        {project.notes ? (
                          <p className="text-xs text-swave-text-muted truncate max-w-[70%]">{project.notes}</p>
                        ) : (
                          <span className="text-[10px] uppercase tracking-[0.16em] text-swave-text-muted">{stageLabel}</span>
                        )}
                        <span className="text-[10px] text-swave-text-muted flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {timeAgo(project.updated_at)}
                        </span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
