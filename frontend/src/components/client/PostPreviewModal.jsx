// Post Preview Modal Component
import { motion, AnimatePresence } from 'framer-motion';
import { X, Image, ThumbsUp, MessageSquare, Send } from 'lucide-react';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Textarea } from '../ui/textarea';
import { platformConfig } from './constants';

const statusConfig = {
  pending_review: { color: 'text-yellow-500', bg: 'bg-yellow-500/10', label: 'Pending Review' },
  approved: { color: 'text-green-500', bg: 'bg-green-500/10', label: 'Approved' },
  published: { color: 'text-emerald-500', bg: 'bg-emerald-500/10', label: 'Published' },
  scheduled: { color: 'text-blue-500', bg: 'bg-blue-500/10', label: 'Scheduled' },
  revision_requested: { color: 'text-orange-500', bg: 'bg-orange-500/10', label: 'Revisions Requested' },
  draft: { color: 'text-gray-400', bg: 'bg-gray-500/10', label: 'Draft' }
};

export function PostPreviewModal({
  post,
  user,
  showFeedbackForm,
  setShowFeedbackForm,
  feedbackText,
  setFeedbackText,
  onClose,
  onApprove,
  onRequestChanges
}) {
  if (!post) return null;
  
  const platform = platformConfig[post.platform] || platformConfig.instagram;
  const PlatformIcon = platform.icon;
  const mediaUrl = post.media_urls?.[0];
  const isVideo = mediaUrl && (typeof mediaUrl === 'object' ? mediaUrl.is_video : mediaUrl?.match(/\.(mp4|mov|webm)$/i));
  const imageUrl = typeof mediaUrl === 'string' ? mediaUrl : mediaUrl?.url;
  const status = statusConfig[post.status] || statusConfig.draft;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={onClose}
        data-testid="post-preview-modal"
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-swave-surface rounded-2xl border border-swave-border max-w-2xl w-full max-h-[90vh] overflow-hidden shadow-2xl"
        >
          {/* Modal Header */}
          <div className="flex items-center justify-between p-4 border-b border-swave-border">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-full ${platform.bg} flex items-center justify-center`}>
                <PlatformIcon className={`w-5 h-5 ${platform.color}`} />
              </div>
              <div>
                <p className="font-semibold">{user?.business_name || 'Your Business'}</p>
                <p className="text-xs text-swave-text-muted capitalize">{post.platform}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Badge className={`${status.bg} ${status.color}`}>{status.label}</Badge>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={onClose}
                className="h-8 w-8 p-0"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
          
          {/* Scrollable Content */}
          <div className="overflow-y-auto max-h-[calc(90vh-180px)]">
            {/* Media Preview */}
            {imageUrl && (
              <div className="relative bg-swave-bg">
                {isVideo ? (
                  <video 
                    src={imageUrl}
                    controls
                    className="w-full max-h-[400px] object-contain"
                    data-testid="preview-video"
                  />
                ) : (
                  <img 
                    src={imageUrl}
                    alt="Post preview"
                    className="w-full max-h-[400px] object-contain"
                    data-testid="preview-image"
                  />
                )}
                {post.media_urls?.length > 1 && (
                  <div className="absolute top-3 right-3 px-3 py-1 bg-black/70 rounded-full text-sm text-white flex items-center gap-1">
                    <Image className="w-4 h-4" />
                    {post.media_urls.length} media files
                  </div>
                )}
              </div>
            )}
            
            {/* Post Details */}
            <div className="p-5">
              {/* Caption */}
              <div className="mb-4">
                <h4 className="text-sm font-semibold text-swave-text-muted mb-2">Caption</h4>
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{post.content || post.caption || 'No caption'}</p>
              </div>
              
              {/* Hashtags */}
              {post.hashtags && (
                <div className="mb-4">
                  <h4 className="text-sm font-semibold text-swave-text-muted mb-2">Hashtags</h4>
                  <p className="text-sm text-swave-secondary">{post.hashtags}</p>
                </div>
              )}
              
              {/* Post Details Grid */}
              <div className="grid grid-cols-2 gap-4 p-4 bg-swave-bg rounded-xl mb-4">
                <div>
                  <p className="text-xs text-swave-text-muted">Post Type</p>
                  <p className="text-sm font-medium capitalize">{post.post_type || 'Standard'}</p>
                </div>
                <div>
                  <p className="text-xs text-swave-text-muted">Platform</p>
                  <p className="text-sm font-medium capitalize">{post.platform}</p>
                </div>
                <div>
                  <p className="text-xs text-swave-text-muted">Created</p>
                  <p className="text-sm font-medium">{new Date(post.created_at).toLocaleDateString()}</p>
                </div>
                {post.scheduled_date && (
                  <div>
                    <p className="text-xs text-swave-text-muted">Scheduled For</p>
                    <p className="text-sm font-medium">{new Date(post.scheduled_date).toLocaleDateString()}</p>
                  </div>
                )}
              </div>
              
              {/* Feedback Form (toggleable) */}
              {showFeedbackForm && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mb-4"
                >
                  <h4 className="text-sm font-semibold text-swave-text-muted mb-2">Your Feedback</h4>
                  <Textarea
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    placeholder="E.g., Please change the caption to be more casual, adjust the image filter..."
                    className="bg-swave-bg border-swave-border"
                    rows={3}
                    data-testid="feedback-textarea"
                  />
                </motion.div>
              )}
            </div>
          </div>
          
          {/* Action Buttons - Fixed at bottom */}
          <div className="p-4 border-t border-swave-border bg-swave-surface/95">
            {post.status === 'pending_review' ? (
              showFeedbackForm ? (
                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    className="flex-1 border-swave-border"
                    onClick={() => { setShowFeedbackForm(false); setFeedbackText(''); }}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={() => {
                      onRequestChanges(post.id);
                      setShowFeedbackForm(false);
                    }}
                    className="flex-1 bg-orange-500 hover:bg-orange-600"
                    disabled={!feedbackText.trim()}
                    data-testid="send-feedback-btn"
                  >
                    <Send className="w-4 h-4 mr-2" />
                    Send Feedback
                  </Button>
                </div>
              ) : (
                <div className="flex gap-3">
                  <Button
                    onClick={() => onApprove(post.id)}
                    className="flex-1 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white"
                    data-testid="modal-approve-btn"
                  >
                    <ThumbsUp className="w-4 h-4 mr-2" />
                    Approve & Schedule
                  </Button>
                  <Button
                    onClick={() => setShowFeedbackForm(true)}
                    variant="outline"
                    className="flex-1 border-orange-500/30 text-orange-400 hover:bg-orange-500/10"
                    data-testid="modal-request-changes-btn"
                  >
                    <MessageSquare className="w-4 h-4 mr-2" />
                    Request Changes
                  </Button>
                </div>
              )
            ) : (
              <div className="flex items-center justify-between">
                <p className="text-sm text-swave-text-muted">
                  This post has been {post.status === 'published' ? 'published' : post.status === 'approved' ? 'approved' : 'processed'}.
                </p>
                <Button
                  variant="outline"
                  onClick={onClose}
                  className="border-swave-border"
                >
                  Close
                </Button>
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

export default PostPreviewModal;
