import { Eye, CheckCircle2, Plus, Send, Mail, Trash2, Copy, X } from 'lucide-react';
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

export const ApprovalsSection = ({
  pendingApprovals,
  clients,
  updatePostStatus,
}) => {
  return (
    <div className="space-y-4">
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
                      <Button size="sm" variant="outline" className="border-swave-border">
                        <Eye className="w-4 h-4 mr-1" />
                        Preview
                      </Button>
                      <Button size="sm" className="bg-green-600 hover:bg-green-700" onClick={() => updatePostStatus(post.id, 'approved')}>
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
