import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Globe, Smartphone, Package, Clock, CheckCircle2, Loader2, AlertCircle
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

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-8 h-8 animate-spin text-swave-primary" />
      </div>
    );
  }

  if (projects.length === 0) {
    return (
      <div className="space-y-4" data-testid="projects-section">
        <h2 className="font-outfit text-xl font-bold">My Services</h2>
        <Card className="bg-swave-surface border-swave-border">
          <CardContent className="p-8 text-center">
            <Package className="w-12 h-12 text-swave-text-muted mx-auto mb-3" />
            <p className="text-swave-text-muted text-sm">No active projects yet.</p>
            <p className="text-swave-text-muted text-xs mt-1">Projects will appear here when services are assigned.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4" data-testid="projects-section">
      <h2 className="font-outfit text-xl font-bold">My Services</h2>
      <div className="grid gap-4">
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
                <CardContent className="p-5">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-lg bg-swave-primary/15 flex items-center justify-center flex-shrink-0">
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
                      <div className="flex items-center justify-between">
                        {project.notes ? (
                          <p className="text-xs text-swave-text-muted truncate max-w-[70%]">{project.notes}</p>
                        ) : (
                          <span />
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
