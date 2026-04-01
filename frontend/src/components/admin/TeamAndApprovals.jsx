import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, CheckCircle2, Plus, Send, Mail, Trash2, Copy, X, ExternalLink, FileText, Play } from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { toast } from 'sonner';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

// Platform icons configuration
const platformIcons = {
  instagram: { icon: () => <span className="text-pink-500">IG</span>, color: 'text-pink-500', bg: 'bg-pink-500/10' },
  facebook: { icon: () => <span className="text-blue-500">FB</span>, color: 'text-blue-500', bg: 'bg-blue-500/10' },
  tiktok: { icon: () => <span className="text-white">TT</span>, color: 'text-white', bg: 'bg-black' },
  twitter: { icon: () => <span className="text-sky-500">X</span>, color: 'text-sky-500', bg: 'bg-sky-500/10' },
  linkedin: { icon: () => <span className="text-blue-600">LI</span>, color: 'text-blue-600', bg: 'bg-blue-600/10' },
};

const statusConfig = {
  pending_review: { label: 'Pending Review', className: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20' },
  approved: { label: 'Approved', className: 'bg-green-500/10 text-green-400 border-green-500/20' },
  scheduled: { label: 'Scheduled', className: 'bg-blue-500/10 text-blue-400 border-blue-500/20' },
  published: { label: 'Published', className: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' },
  revision_requested: { label: 'Revision Requested', className: 'bg-orange-500/10 text-orange-400 border-orange-500/20' },
  draft: { label: 'Draft', className: 'bg-gray-500/10 text-gray-300 border-gray-500/20' },
};

const resolveMediaUrl = (value) => {
  const url = typeof value === 'string' ? value : value?.url;
  if (!url) return '';
  if (!url.startsWith('http')) return `${process.env.REACT_APP_BACKEND_URL}${url}`;

  try {
    const parsed = new URL(url);
    if (parsed.pathname.startsWith('/api/uploads/')) {
      return `${process.env.REACT_APP_BACKEND_URL}${parsed.pathname}${parsed.search}`;
    }
  } catch (error) {
    console.warn('Failed to normalize approval preview media URL', error);
  }

  return url;
};

const ApprovalPreviewModal = ({ post, client, onClose, onApprove }) => {
  const [mediaFailed, setMediaFailed] = useState(false);

  useEffect(() => {
    setMediaFailed(false);
  }, [post?.id]);

  if (!post) return null;

  const primaryMedia = post.media_urls?.[0];
  const mediaUrl = resolveMediaUrl(primaryMedia);
  const isVideo = typeof primaryMedia === 'object'
    ? primaryMedia?.is_video
    : /\.(mp4|mov|webm)$/i.test(mediaUrl || '');
  const status = statusConfig[post.status] || statusConfig.draft;
  const platform = platformIcons[post.platform] || platformIcons.instagram;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[120] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
        onClick={onClose}
        data-testid="approval-preview-modal"
      >
        <motion.div
          initial={{ scale: 0.96, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.96, opacity: 0, y: 20 }}
          className="w-full max-w-4xl max-h-[90vh] overflow-hidden rounded-2xl border border-swave-border bg-swave-surface shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-4 border-b border-swave-border p-4 md:p-5">
            <div className="flex items-center gap-3 min-w-0">
              <div className={`w-11 h-11 rounded-xl ${platform.bg} flex items-center justify-center font-bold flex-shrink-0`}>
                {platform.icon()}
              </div>
              <div className="min-w-0">
                <h3 className="font-outfit text-lg font-semibold truncate" data-testid="approval-preview-title">{post.title || 'Untitled post'}</h3>
                <p className="text-sm text-swave-text-muted truncate" data-testid="approval-preview-client">
                  {post.client_name || client?.business_name || 'Unknown Client'} • {post.platform || 'platform'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <Badge className={status.className} data-testid="approval-preview-status">{status.label}</Badge>
              <Button variant="ghost" size="sm" onClick={onClose} data-testid="approval-preview-close-button">
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <div className="grid gap-0 lg:grid-cols-[1.1fr_0.9fr] max-h-[calc(90vh-84px)] overflow-y-auto">
            <div className="bg-swave-bg/60 border-b lg:border-b-0 lg:border-r border-swave-border min-h-[280px] flex items-center justify-center p-4">
              {mediaUrl && !mediaFailed ? (
                isVideo ? (
                  <video
                    src={mediaUrl}
                    controls
                    className="w-full max-h-[60vh] rounded-xl bg-black object-contain"
                    onError={() => setMediaFailed(true)}
                    data-testid="approval-preview-video"
                  >
                    Your browser does not support video playback.
                  </video>
                ) : (
                  <img
                    src={mediaUrl}
                    alt={post.title || 'Approval preview'}
                    className="w-full max-h-[60vh] rounded-xl object-contain"
                    onError={() => setMediaFailed(true)}
                    data-testid="approval-preview-image"
                  />
                )
              ) : (
                <div className="w-full rounded-2xl border border-dashed border-swave-border bg-swave-surface/70 p-8 text-center" data-testid="approval-preview-empty-state">
                  <FileText className="w-10 h-10 mx-auto mb-3 text-swave-text-muted" />
                  <p className="font-medium">{mediaUrl ? 'Media preview unavailable' : 'No media attached'}</p>
                  <p className="text-sm text-swave-text-muted mt-1">
                    {mediaUrl ? 'The post details are still available below, and you can use any Canva preview link if one is attached.' : 'Previewing the post copy and metadata only.'}
                  </p>
                </div>
              )}
            </div>

            <div className="p-4 md:p-5 space-y-4">
              <div className="rounded-xl border border-swave-border bg-swave-bg/70 p-4">
                <p className="text-xs uppercase tracking-[0.18em] text-swave-text-muted mb-2">Caption</p>
                <p className="text-sm whitespace-pre-wrap" data-testid="approval-preview-caption">{post.content || 'No caption provided.'}</p>
              </div>

              {post.hashtags && (
                <div className="rounded-xl border border-swave-border bg-swave-bg/70 p-4">
                  <p className="text-xs uppercase tracking-[0.18em] text-swave-text-muted mb-2">Hashtags</p>
                  <p className="text-sm text-swave-primary break-words" data-testid="approval-preview-hashtags">{post.hashtags}</p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-swave-border bg-swave-bg/70 p-3">
                  <p className="text-xs text-swave-text-muted">Scheduled</p>
                  <p className="text-sm font-medium" data-testid="approval-preview-scheduled-date">
                    {post.scheduled_date ? new Date(post.scheduled_date).toLocaleString() : 'Not scheduled'}
                  </p>
                </div>
                <div className="rounded-xl border border-swave-border bg-swave-bg/70 p-3">
                  <p className="text-xs text-swave-text-muted">Media files</p>
                  <p className="text-sm font-medium" data-testid="approval-preview-media-count">{post.media_urls?.length || 0}</p>
                </div>
              </div>

              {post.canva_preview_link && (
                <Button
                  type="button"
                  variant="outline"
                  className="w-full border-swave-border justify-center"
                  onClick={() => window.open(post.canva_preview_link, '_blank', 'noopener,noreferrer')}
                  data-testid="approval-preview-canva-link-button"
                >
                  <ExternalLink className="w-4 h-4 mr-2" />
                  Open Canva Preview
                </Button>
              )}

              <div className="flex flex-col sm:flex-row gap-2 pt-2">
                <Button variant="outline" className="border-swave-border flex-1" onClick={onClose} data-testid="approval-preview-close-footer-button">
                  Close
                </Button>
                <Button className="bg-green-600 hover:bg-green-700 flex-1" onClick={() => onApprove(post.id)} data-testid="approval-preview-approve-button">
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  Approve Post
                </Button>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export const ApprovalsSection = ({
  pendingApprovals,
  clients,
  updatePostStatus,
}) => {
  const [previewPost, setPreviewPost] = useState(null);

  const handleApprove = async (postId) => {
    await updatePostStatus(postId, 'approved');
    setPreviewPost((current) => (current?.id === postId ? null : current));
  };

  return (
    <div className="space-y-4" data-testid="approvals-section">
      <p className="text-swave-text-muted text-sm">
        Posts waiting for client approval. Clients can approve directly from their dashboard.
      </p>
      
      {pendingApprovals.length > 0 ? (
        <div className="grid gap-4">
          {pendingApprovals.map((post) => {
            const client = clients.find(c => c.id === post.client_id);
            const platform = platformIcons[post.platform];
            return (
              <Card key={post.id} className="bg-swave-surface border-yellow-500/20" data-testid={`approval-${post.id}`}>
                <CardContent className="p-4">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      {platform && (
                        <div className={`w-10 h-10 rounded-lg ${platform.bg} flex items-center justify-center font-bold`}>
                          {platform.icon()}
                        </div>
                      )}
                      <div>
                        <h4 className="font-semibold">{post.title}</h4>
                        <p className="text-sm text-swave-text-muted">
                          {client?.business_name} • {post.scheduled_date ? `Due: ${new Date(post.scheduled_date).toLocaleDateString()}` : 'Not scheduled'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-swave-border"
                        onClick={() => setPreviewPost(post)}
                        data-testid={`approval-preview-button-${post.id}`}
                      >
                        <Eye className="w-4 h-4 mr-1" />
                        Preview
                      </Button>
                      <Button
                        size="sm"
                        className="bg-green-600 hover:bg-green-700"
                        onClick={() => handleApprove(post.id)}
                        data-testid={`approval-approve-button-${post.id}`}
                      >
                        <CheckCircle2 className="w-4 h-4 mr-1" />
                        Approve
                      </Button>
                    </div>
                  </div>
                  <div className="mt-3 p-3 bg-swave-bg rounded-lg">
                    <p className="text-sm">{post.content}</p>
                  </div>
                  {post.client_feedback && (
                    <div className="mt-2 p-2 bg-yellow-500/10 rounded border border-yellow-500/20">
                      <p className="text-xs text-yellow-500 font-medium mb-1">Client Requested Changes:</p>
                      <p className="text-sm">{post.client_feedback}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card className="bg-swave-surface border-swave-border">
          <CardContent className="p-8 text-center">
            <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-4" />
            <p className="text-swave-text-muted">All caught up! No pending approvals.</p>
          </CardContent>
        </Card>
      )}

      <ApprovalPreviewModal
        post={previewPost}
        client={clients.find((client) => client.id === previewPost?.client_id)}
        onClose={() => setPreviewPost(null)}
        onApprove={handleApprove}
      />
    </div>
  );
};

export const TeamSection = ({
  user,
  team,
  pendingInvites,
  newTeamInvite,
  setNewTeamInvite,
  inviteTeamMember,
  removeTeamMember,
  cancelInvite,
  loadAllData,
}) => {
  return (
    <div className="space-y-3">
      {/* Invite Team Member */}
      <Card className="bg-swave-surface border-swave-border">
        <CardHeader>
          <CardTitle className="font-outfit text-base flex items-center gap-2">
            <Plus className="w-5 h-5 text-indigo-500" />
            Invite Team Member
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <Label className="text-xs">Email *</Label>
              <Input 
                type="email"
                value={newTeamInvite.email}
                onChange={(e) => setNewTeamInvite({...newTeamInvite, email: e.target.value})}
                className="bg-swave-bg border-swave-border mt-1"
                placeholder="teammate@example.com"
              />
            </div>
            <div>
              <Label className="text-xs">Name</Label>
              <Input 
                value={newTeamInvite.name}
                onChange={(e) => setNewTeamInvite({...newTeamInvite, name: e.target.value})}
                className="bg-swave-bg border-swave-border mt-1"
                placeholder="John Doe"
              />
            </div>
            <div>
              <Label className="text-xs">Role</Label>
              <Select onValueChange={(value) => setNewTeamInvite({...newTeamInvite, role: value})} defaultValue="content_manager">
                <SelectTrigger className="bg-swave-bg border-swave-border mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="content_manager">Content Manager</SelectItem>
                  <SelectItem value="designer">Designer</SelectItem>
                  <SelectItem value="analyst">Analyst</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button onClick={inviteTeamMember} className="bg-indigo-600 hover:bg-indigo-700">
            <Send className="w-4 h-4 mr-2" />
            Send Invitation
          </Button>
        </CardContent>
      </Card>

      {/* Current Team */}
      <Card className="bg-swave-surface border-swave-border">
        <CardHeader>
          <CardTitle className="font-outfit text-base">Current Team</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* Current admin (you) */}
          <div className="p-4 bg-swave-bg rounded-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-swave-secondary/20 flex items-center justify-center">
                  <span className="font-bold text-swave-secondary">{user?.email?.charAt(0).toUpperCase()}</span>
                </div>
                <div>
                  <p className="font-medium">{user?.email}</p>
                  <p className="text-xs text-swave-secondary">Admin (Owner)</p>
                </div>
              </div>
              <Badge className="bg-swave-secondary/10 text-swave-secondary">You</Badge>
            </div>
          </div>
          
          {/* Other team members */}
          {team.filter(m => m.id !== user?.id).map((member) => (
            <div key={member.id} className="p-4 bg-swave-bg rounded-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-indigo-500/20 flex items-center justify-center">
                    <span className="font-bold text-indigo-500">{member.email?.charAt(0).toUpperCase()}</span>
                  </div>
                  <div>
                    <p className="font-medium">{member.business_name || member.email}</p>
                    <p className="text-xs text-swave-text-muted capitalize">{member.role?.replace('_', ' ')}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Select onValueChange={(role) => axios.put(`${API_URL}/admin/team/${member.id}/role?role=${role}`).then(() => { toast.success('Role updated'); loadAllData(); })}>
                    <SelectTrigger className="w-32 h-8 bg-swave-surface border-swave-border text-xs">
                      <SelectValue placeholder="Change role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="content_manager">Content Manager</SelectItem>
                      <SelectItem value="designer">Designer</SelectItem>
                      <SelectItem value="analyst">Analyst</SelectItem>
                      <SelectItem value="admin">Admin</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button 
                    size="sm" 
                    variant="ghost" 
                    className="text-red-500 hover:bg-red-500/10"
                    onClick={() => removeTeamMember(member.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
          
          {team.filter(m => m.id !== user?.id).length === 0 && (
            <p className="text-swave-text-muted text-center py-4 text-sm">
              No other team members yet. Invite your first team member above!
            </p>
          )}
        </CardContent>
      </Card>

      {/* Pending Invitations */}
      {pendingInvites.length > 0 && (
        <Card className="bg-swave-surface border-swave-border">
          <CardHeader>
            <CardTitle className="font-outfit text-base">Pending Invitations</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {pendingInvites.map((invite) => (
              <div key={invite.id} className="p-4 bg-yellow-500/5 border border-yellow-500/20 rounded-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-yellow-500/20 flex items-center justify-center">
                      <Mail className="w-4 h-4 text-yellow-500" />
                    </div>
                    <div>
                      <p className="font-medium">{invite.email}</p>
                      <p className="text-xs text-swave-text-muted">
                        {invite.role?.replace('_', ' ')} • Expires: {new Date(invite.expires_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button 
                      size="sm" 
                      variant="outline" 
                      className="border-swave-border"
                      onClick={() => {
                        const inviteUrl = `${window.location.origin}/join-team?token=${invite.token}`;
                        
                        // Helper function to copy text
                        const copyToClipboard = async (text) => {
                          // Try modern API first
                          if (navigator.clipboard && window.isSecureContext) {
                            try {
                              await navigator.clipboard.writeText(text);
                              return true;
                            } catch (e) {
                              // Fall through to legacy method
                            }
                          }
                          
                          // Legacy fallback
                          const textArea = document.createElement('textarea');
                          textArea.value = text;
                          textArea.style.cssText = 'position:fixed;left:-9999px;top:-9999px;opacity:0;';
                          document.body.appendChild(textArea);
                          textArea.focus();
                          textArea.select();
                          
                          let success = false;
                          try {
                            success = document.execCommand('copy');
                          } catch (e) {
                            // Ignore
                          }
                          document.body.removeChild(textArea);
                          return success;
                        };
                        
                        // Execute copy and show appropriate toast
                        copyToClipboard(inviteUrl).then((success) => {
                          if (success) {
                            toast.success('Invite link copied!');
                          } else {
                            // Show the link in a toast for manual copy
                            toast.info('Copy this link manually:', {
                              description: inviteUrl,
                              duration: 15000
                            });
                          }
                        });
                      }}
                    >
                      <Copy className="w-3 h-3 mr-1" />
                      Copy Link
                    </Button>
                    <Button 
                      size="sm" 
                      variant="ghost" 
                      className="text-red-500 hover:bg-red-500/10"
                      onClick={() => cancelInvite(invite.id)}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
};
