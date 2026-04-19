import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, FileText, Zap, Hash, Clock, Grid, List, Edit, Trash2, X,
  Instagram, Facebook, Twitter, Linkedin, Music, Loader2, Image, Upload, Play, Video,
  Youtube, Calendar as CalendarIcon, Sparkles, Smile, ExternalLink, RefreshCw
} from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { DatePicker } from '../ui/date-picker';
import { EmojiPicker } from '../ui/emoji-picker';
import { ContentCalendar } from './ContentCalendar';
import { PublishStatusBadge } from '../shared/PublishStatusBadge';
import axios from 'axios';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

const resolveMediaUrl = (value) => {
  const url = typeof value === 'string' ? value : value?.url;
  if (!url) return '';
  if (!url.startsWith('http')) {
    return `${process.env.REACT_APP_BACKEND_URL}${url}`;
  }

  try {
    const parsed = new URL(url);
    if (parsed.pathname.startsWith('/api/uploads/')) {
      return `${process.env.REACT_APP_BACKEND_URL}${parsed.pathname}${parsed.search}`;
    }
  } catch (error) {
    console.warn('Failed to normalize media URL', error);
  }

  return url;
};

const resolveClientName = (post, clients) => post.client_name || clients.find((client) => client.id === post.client_id)?.business_name || 'Unknown Client';

// Format date as local datetime string (YYYY-MM-DDTHH:MM) to avoid UTC timezone shift
const formatLocalDateTime = (date) => {
  if (!date) return '';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const h = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d}T${h}:${min}`;
};

// Video Preview Modal Component
const VideoPreviewModal = ({ src, isOpen, onClose }) => {
  if (!isOpen || !src) return null;
  
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[200] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="relative max-w-4xl w-full max-h-[80vh]"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={onClose}
            className="absolute -top-10 right-0 text-white hover:text-gray-300 transition-colors"
          >
            <X className="w-8 h-8" />
          </button>
          <video
            src={src}
            controls
            autoPlay
            className="w-full h-full max-h-[70vh] rounded-xl"
            style={{ objectFit: 'contain' }}
          >
            Your browser does not support video playback.
          </video>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

// Video Thumbnail Component with Preview
const VideoThumbnail = ({ src, onClick, onRemove, showRemove = true, onPreview }) => {
  const [thumbnail, setThumbnail] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!src) return;
    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.preload = 'metadata';
    
    const timeout = setTimeout(() => {
      setLoading(false);
    }, 3000);

    video.onloadeddata = () => {
      video.currentTime = 1;
    };

    video.onseeked = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth || 160;
        canvas.height = video.videoHeight || 160;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        setThumbnail(canvas.toDataURL('image/jpeg', 0.7));
      } catch (e) {
        console.error('Thumbnail error:', e);
      }
      setLoading(false);
      clearTimeout(timeout);
    };

    video.onerror = () => {
      setLoading(false);
      clearTimeout(timeout);
    };

    video.src = src;

    return () => {
      clearTimeout(timeout);
      video.src = '';
    };
  }, [src]);

  const handleClick = () => {
    if (onPreview) {
      onPreview(src);
    } else if (onClick) {
      onClick();
    }
  };

  return (
    <div className="relative group">
      <div 
        className="w-20 h-20 rounded-lg overflow-hidden bg-swave-bg border border-swave-border hover:border-swave-primary transition-colors cursor-pointer flex items-center justify-center"
        onClick={handleClick}
        title="Click to preview video"
      >
        {loading ? (
          <Loader2 className="w-5 h-5 animate-spin text-swave-text-muted" />
        ) : thumbnail ? (
          <img src={thumbnail} alt="Video thumbnail" className="w-full h-full object-cover" />
        ) : (
          <Play className="w-6 h-6 text-swave-text-muted" />
        )}
        <div className="absolute inset-0 flex items-center justify-center bg-black/30 hover:bg-black/50 transition-colors">
          <Play className="w-8 h-8 text-white opacity-80" />
        </div>
      </div>
      {showRemove && (
        <button
          onClick={(e) => { e.stopPropagation(); onRemove?.(); }}
          className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10"
        >
          <X className="w-3 h-3" />
        </button>
      )}
    </div>
  );
};

// Platform icons configuration
const platformIcons = {
  instagram: { icon: Instagram, color: 'text-pink-500', bg: 'bg-pink-500/10', label: 'Instagram' },
  facebook: { icon: Facebook, color: 'text-blue-500', bg: 'bg-blue-500/10', label: 'Facebook' },
  tiktok: { icon: Music, color: 'text-white', bg: 'bg-black', label: 'TikTok' },
  twitter: { icon: Twitter, color: 'text-sky-500', bg: 'bg-sky-500/10', label: 'Twitter/X' },
  linkedin: { icon: Linkedin, color: 'text-blue-600', bg: 'bg-blue-600/10', label: 'LinkedIn' },
  youtube: { icon: Youtube, color: 'text-red-500', bg: 'bg-red-500/10', label: 'YouTube' },
};

// Status configuration
const statusConfig = {
  draft: { bg: 'bg-gray-500/10', text: 'text-gray-400', label: 'Draft', border: 'border-l-4 border-l-gray-400' },
  pending_review: { bg: 'bg-yellow-500/10', text: 'text-yellow-500', label: 'Pending Review', border: 'border-l-4 border-l-yellow-500' },
  approved: { bg: 'bg-green-500/10', text: 'text-green-500', label: 'Approved', border: 'border-l-4 border-l-green-500' },
  scheduled: { bg: 'bg-blue-500/10', text: 'text-blue-500', label: 'Scheduled', border: 'border-l-4 border-l-blue-500' },
  publishing: { bg: 'bg-purple-500/10', text: 'text-purple-400', label: 'Publishing...', border: 'border-l-4 border-l-purple-400' },
  published: { bg: 'bg-emerald-500/10', text: 'text-emerald-500', label: 'Published', border: 'border-l-4 border-l-emerald-500' },
  publish_failed: { bg: 'bg-red-500/10', text: 'text-red-500', label: 'Publish Failed', border: 'border-l-4 border-l-red-500' },
  failed: { bg: 'bg-red-500/10', text: 'text-red-500', label: 'Failed', border: 'border-l-4 border-l-red-500' },
};

// Create Post Modal Component
const CreatePostModal = ({ 
  isOpen, 
  onClose, 
  clients, 
  campaigns,
  newPost, 
  setNewPost, 
  postValidation, 
  setPostValidation,
  createPost,
  aiOptimizeFor,
  setAiOptimizeFor,
  aiTone,
  setAiTone,
  aiTopic,
  setAiTopic,
  aiGenerating,
  generateAIContent,
  generateHashtags,
  suggestBestTime,
  handleMediaUpload,
  uploadingMedia
}) => {
  const [videoPreviewUrl, setVideoPreviewUrl] = useState(null);
  
  if (!isOpen) return null;
  
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 20 }}
          className="bg-swave-surface border border-swave-border rounded-2xl w-full max-w-lg sm:max-w-2xl lg:max-w-4xl my-4 sm:my-8 shadow-2xl max-h-[95vh] sm:max-h-[90vh] overflow-y-auto mx-2 sm:mx-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="sticky top-0 z-10 bg-swave-surface border-b border-swave-border px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-swave-primary to-swave-secondary flex items-center justify-center">
                <Plus className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="font-outfit text-xl font-bold">Create Content Post</h2>
                <p className="text-sm text-swave-text-muted">Create content for your clients</p>
              </div>
            </div>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="w-5 h-5" />
            </Button>
          </div>
          
          {/* Content */}
          <div className="p-6 space-y-3">
            {/* Client & Platforms */}
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <Label className={`text-xs ${postValidation.client_id ? 'text-red-400' : ''}`}>Client *</Label>
                <Select onValueChange={(value) => { setNewPost({...newPost, client_id: value}); setPostValidation(v => ({...v, client_id: false})); }}>
                  <SelectTrigger className={`bg-swave-bg mt-1 ${postValidation.client_id ? 'border-red-500' : 'border-swave-border'}`}>
                    <SelectValue placeholder="Select client" />
                  </SelectTrigger>
                  <SelectContent>
                    {clients.map(c => (
                      <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Content Type</Label>
                <Select value={newPost.content_type || 'image'} onValueChange={(value) => setNewPost({...newPost, content_type: value})}>
                  <SelectTrigger className="bg-swave-bg border-swave-border mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="image">Image Post</SelectItem>
                    <SelectItem value="video">Video/Reel</SelectItem>
                    <SelectItem value="carousel">Carousel</SelectItem>
                    <SelectItem value="story">Story</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Campaign</Label>
                <Select value={newPost.campaign_id || 'none'} onValueChange={(value) => setNewPost({...newPost, campaign_id: value === 'none' ? null : value})}>
                  <SelectTrigger className="bg-swave-bg border-swave-border mt-1">
                    <SelectValue placeholder="Assign campaign" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No campaign</SelectItem>
                    {campaigns.map((campaign) => (
                      <SelectItem key={campaign.id} value={campaign.id}>{campaign.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            {/* Platforms */}
            <div>
              <Label className={`text-xs mb-2 block ${postValidation.platforms ? 'text-red-400' : ''}`}>Platforms * (select multiple)</Label>
              <div className="flex flex-wrap gap-2">
                {Object.entries(platformIcons).map(([key, platform]) => {
                  const Icon = platform.icon;
                  const isSelected = newPost.platforms?.includes(key);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        const platforms = newPost.platforms || [];
                        if (isSelected) {
                          setNewPost({...newPost, platforms: platforms.filter(p => p !== key)});
                        } else {
                          setNewPost({...newPost, platforms: [...platforms, key]});
                          setPostValidation(v => ({...v, platforms: false}));
                        }
                      }}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-all ${
                        isSelected 
                          ? `${platform.bg} border-current ${platform.color}` 
                          : 'border-swave-border bg-swave-bg text-swave-text-muted hover:border-swave-text-muted'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span className="text-xs font-medium">{platform.label}</span>
                    </button>
                  );
                })}
              </div>
              {newPost.platforms?.length > 1 && (
                <p className="text-xs text-swave-primary mt-2">Will create {newPost.platforms.length} posts</p>
              )}
            </div>
            
            {/* AI Assistant */}
            <div className="p-4 bg-gradient-to-r from-purple-500/10 to-blue-500/10 rounded-xl border border-purple-500/20">
              <div className="flex items-center gap-2 mb-3">
                <Zap className="w-5 h-5 text-purple-400" />
                <h4 className="font-semibold text-sm">AI Content Assistant</h4>
                <Badge className="bg-purple-500/20 text-purple-300 border-none text-[10px]">GPT-5.2</Badge>
              </div>
              <div className="grid sm:grid-cols-3 gap-3 mb-3">
                <div>
                  <Label className="text-[10px] text-swave-text-muted">Optimize For</Label>
                  <Select value={aiOptimizeFor} onValueChange={setAiOptimizeFor}>
                    <SelectTrigger className="bg-swave-bg/50 border-swave-border h-8 text-xs mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="engagement">Engagement</SelectItem>
                      <SelectItem value="reach">Reach</SelectItem>
                      <SelectItem value="conversions">Conversions</SelectItem>
                      <SelectItem value="awareness">Brand Awareness</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-[10px] text-swave-text-muted">Tone</Label>
                  <Select value={aiTone} onValueChange={setAiTone}>
                    <SelectTrigger className="bg-swave-bg/50 border-swave-border h-8 text-xs mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="professional">Professional</SelectItem>
                      <SelectItem value="casual">Casual</SelectItem>
                      <SelectItem value="friendly">Friendly</SelectItem>
                      <SelectItem value="humorous">Humorous</SelectItem>
                      <SelectItem value="inspirational">Inspirational</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-[10px] text-swave-text-muted">Topic (optional)</Label>
                  <Input
                    value={aiTopic}
                    onChange={(e) => setAiTopic(e.target.value)}
                    placeholder="e.g. Summer sale"
                    className="bg-swave-bg/50 border-swave-border h-8 text-xs mt-1"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={generateAIContent} disabled={aiGenerating || !newPost.client_id} className="border-purple-500/30 text-purple-300 hover:bg-purple-500/10">
                  {aiGenerating ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Zap className="w-3 h-3 mr-1" />}
                  Generate Caption
                </Button>
                <Button size="sm" variant="outline" onClick={generateHashtags} disabled={aiGenerating || !newPost.content} className="border-purple-500/30 text-purple-300 hover:bg-purple-500/10">
                  <Hash className="w-3 h-3 mr-1" />
                  Generate Hashtags
                </Button>
                <Button size="sm" variant="outline" onClick={suggestBestTime} disabled={!newPost.client_id} className="border-purple-500/30 text-purple-300 hover:bg-purple-500/10">
                  <Clock className="w-3 h-3 mr-1" />
                  Best Time
                </Button>
              </div>
            </div>
            
            {/* Title & Content */}
            <div className="grid gap-4">
              <div>
                <Label className={`text-xs ${postValidation.title ? 'text-red-400' : ''}`}>Title *</Label>
                <Input
                  value={newPost.title}
                  onChange={(e) => { setNewPost({...newPost, title: e.target.value}); setPostValidation(v => ({...v, title: false})); }}
                  placeholder="Post title..."
                  className={`bg-swave-bg mt-1 ${postValidation.title ? 'border-red-500' : 'border-swave-border'}`}
                />
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <Label className={`text-xs ${postValidation.content ? 'text-red-400' : ''}`}>Caption *</Label>
                  <EmojiPicker 
                    onEmojiSelect={(emoji) => setNewPost({...newPost, content: newPost.content + emoji})}
                  />
                </div>
                <Textarea
                  value={newPost.content}
                  onChange={(e) => { setNewPost({...newPost, content: e.target.value}); setPostValidation(v => ({...v, content: false})); }}
                  placeholder="Write your caption..."
                  className={`bg-swave-bg min-h-[120px] mt-1 ${postValidation.content ? 'border-red-500' : 'border-swave-border'}`}
                />
              </div>
            </div>
            
            {/* Hashtags, CTA, Schedule */}
            <div className="grid sm:grid-cols-4 gap-4">
              <div>
                <Label className="text-xs">Hashtags</Label>
                <Input
                  value={newPost.hashtags}
                  onChange={(e) => setNewPost({...newPost, hashtags: e.target.value})}
                  placeholder="#hashtag1 #hashtag2"
                  className="bg-swave-bg border-swave-border mt-1"
                />
              </div>
              <div>
                <Label className="text-xs">CTA</Label>
                <Input
                  value={newPost.cta}
                  onChange={(e) => setNewPost({...newPost, cta: e.target.value})}
                  placeholder="Call to action..."
                  className="bg-swave-bg border-swave-border mt-1"
                />
              </div>
              <div>
                <Label className="text-xs">Schedule</Label>
                <div className="mt-1">
                  <DatePicker
                    date={newPost.scheduled_date ? new Date(newPost.scheduled_date) : undefined}
                    onDateChange={(date) => setNewPost({...newPost, scheduled_date: date ? formatLocalDateTime(date) : '', status: date ? 'scheduled' : 'draft'})}
                    placeholder="Schedule post"
                    minDate={new Date()}
                    showTime={true}
                  />
                </div>
              </div>
              <div>
                <Label className="text-xs">Canva Preview Link</Label>
                <Input
                  value={newPost.canva_preview_link || ''}
                  onChange={(e) => setNewPost({...newPost, canva_preview_link: e.target.value})}
                  placeholder="https://www.canva.com/design/.../view"
                  className="bg-swave-bg border-swave-border mt-1"
                  data-testid="content-canva-link-input"
                />
              </div>
            </div>
            
            {/* Media Upload */}
            <div>
              <Label className="text-xs mb-2 block">Media</Label>
              <div className="flex items-center gap-4">
                <input type="file" accept="image/*,video/*" multiple id="modal-media-upload" className="hidden" onChange={handleMediaUpload} />
                <label htmlFor="modal-media-upload" className="flex items-center gap-2 px-4 py-3 rounded-lg border-2 border-dashed border-swave-border hover:border-swave-primary hover:bg-swave-primary/5 cursor-pointer transition-all">
                  {uploadingMedia ? <Loader2 className="w-5 h-5 animate-spin text-swave-text-muted" /> : <Upload className="w-5 h-5 text-swave-text-muted" />}
                  <span className="text-sm text-swave-text-muted">{uploadingMedia ? 'Uploading...' : 'Upload Media'}</span>
                </label>
                {newPost.media_urls?.length > 0 && (
                  <div className="flex gap-2 flex-wrap">
                    {newPost.media_urls.map((item, index) => {
                      const mediaUrl = resolveMediaUrl(item);
                      const isVideo = typeof item === 'object' ? item.is_video : /\.(mp4|mov|webm)$/i.test(mediaUrl);
                      return (
                        <div key={index} className="relative group">
                          {isVideo ? (
                            <VideoThumbnail 
                              src={mediaUrl} 
                              onRemove={() => setNewPost({...newPost, media_urls: newPost.media_urls.filter((_, i) => i !== index)})} 
                              onPreview={(url) => setVideoPreviewUrl(url)}
                            />
                          ) : (
                            <div className="relative">
                              <img src={mediaUrl} alt="" className="w-16 h-16 object-cover rounded-lg border border-swave-border" />
                              <button
                                onClick={() => setNewPost({...newPost, media_urls: newPost.media_urls.filter((_, i) => i !== index)})}
                                className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center opacity-0 group-hover:opacity-100"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
          
          {/* Video Preview Modal */}
          <VideoPreviewModal 
            src={videoPreviewUrl} 
            isOpen={!!videoPreviewUrl} 
            onClose={() => setVideoPreviewUrl(null)} 
          />
          
          {/* Footer */}
          <div className="sticky bottom-0 bg-swave-surface border-t border-swave-border px-6 py-4 flex justify-end gap-3">
            <Button variant="outline" onClick={onClose} className="border-swave-border">Cancel</Button>
            <Button 
              onClick={async () => { 
                const success = await createPost(); 
                if (success) onClose(); 
              }} 
              className="bg-gradient-to-r from-swave-primary to-swave-secondary hover:opacity-90"
              data-testid="create-post-submit"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create Post
            </Button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

// Main Content Section Component
export const ContentSection = ({
  clients,
  content,
  newPost,
  setNewPost,
  postValidation,
  setPostValidation,
  createPost,
  updatePostStatus,
  deletePost,
  editingPost,
  setEditingPost,
  contentView,
  setContentView,
  contentFilter,
  setContentFilter,
  contentSort,
  setContentSort,
  clientFilter,
  setClientFilter,
  filteredContent,
  loadAllData,
  aiOptimizeFor,
  setAiOptimizeFor,
  aiTone,
  setAiTone,
  aiTopic,
  setAiTopic,
  aiGenerating,
  generateAIContent,
  generateHashtags,
  suggestBestTime,
  handleMediaUpload,
  uploadingMedia,
  campaigns = [],
}) => {
  const [previewMedia, setPreviewMedia] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedPost, setSelectedPost] = useState(null); // For preview panel
  const [workspaceTab, setWorkspaceTab] = useState('workspace');
  const [selectedPostIds, setSelectedPostIds] = useState([]);
  const [bulkAction, setBulkAction] = useState('set_status');
  const [bulkStatus, setBulkStatus] = useState('approved');
  const [bulkScheduledDate, setBulkScheduledDate] = useState('');
  const [bulkClientId, setBulkClientId] = useState('none');
  const [bulkCampaignId, setBulkCampaignId] = useState('none');
  const [bulkApplying, setBulkApplying] = useState(false);
  const [showCanvaPreview, setShowCanvaPreview] = useState(false);
  const [availableCampaigns, setAvailableCampaigns] = useState(campaigns);

  useEffect(() => {
    if (!filteredContent.length) {
      setSelectedPost(null);
      return;
    }
    if (!selectedPost) {
      setSelectedPost(filteredContent[0]);
      return;
    }
    const refreshed = filteredContent.find((post) => post.id === selectedPost.id);
    setSelectedPost(refreshed || filteredContent[0]);
  }, [filteredContent, selectedPost?.id]);

  useEffect(() => {
    setSelectedPostIds((prev) => prev.filter((id) => filteredContent.some((post) => post.id === id)));
  }, [filteredContent]);

  useEffect(() => {
    const loadCampaignOptions = async () => {
      if (campaigns.length > 0) {
        setAvailableCampaigns(campaigns);
        return;
      }
      try {
        const token = localStorage.getItem('swave_token');
        const res = await axios.get(`${process.env.REACT_APP_BACKEND_URL}/api/campaigns`, { headers: { Authorization: `Bearer ${token}` } });
        setAvailableCampaigns(res.data.campaigns || []);
      } catch (error) {
        console.error('Failed to load campaign options for content:', error);
      }
    };
    loadCampaignOptions();
  }, [campaigns]);

  const auditEntries = content
    .flatMap((post) => (post.audit_history || []).map((entry) => ({
      ...entry,
      post_id: post.id,
      post_title: post.title,
      client_name: resolveClientName(post, clients),
    })))
    .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));

  const togglePostSelection = (postId) => {
    setSelectedPostIds((prev) => prev.includes(postId) ? prev.filter((id) => id !== postId) : [...prev, postId]);
  };

  const toggleSelectAllFiltered = () => {
    if (selectedPostIds.length === filteredContent.length) {
      setSelectedPostIds([]);
    } else {
      setSelectedPostIds(filteredContent.map((post) => post.id));
    }
  };

  const applyBulkAction = async () => {
    if (!selectedPostIds.length) {
      toast.error('Select at least one post');
      return;
    }

    // Handle delete separately
    if (bulkAction === 'delete') {
      if (!window.confirm(`Permanently delete ${selectedPostIds.length} post(s)?`)) return;
      setBulkApplying(true);
      try {
        const token = localStorage.getItem('swave_token');
        let deleted = 0;
        for (const id of selectedPostIds) {
          await axios.delete(`${API_URL}/admin/content/${id}`, { headers: { Authorization: `Bearer ${token}` } });
          deleted++;
        }
        toast.success(`${deleted} post(s) deleted`);
        setSelectedPostIds([]);
        await loadAllData();
      } catch (error) {
        toast.error('Failed to delete some posts');
      } finally {
        setBulkApplying(false);
      }
      return;
    }

    // Map friendly action names to backend actions
    let action = bulkAction;
    const payload = { post_ids: selectedPostIds, action };

    if (bulkAction === 'send_review') {
      payload.action = 'set_status';
      payload.status = 'pending_review';
    } else if (bulkAction === 'publish') {
      payload.action = 'set_status';
      payload.status = 'published';
    } else if (bulkAction === 'set_status') {
      payload.status = bulkStatus;
    } else if (bulkAction === 'schedule') {
      payload.scheduled_date = bulkScheduledDate;
    } else if (bulkAction === 'assign_client') {
      payload.client_id = bulkClientId === 'none' ? null : bulkClientId;
    } else if (bulkAction === 'assign_campaign') {
      payload.campaign_id = bulkCampaignId === 'none' ? null : bulkCampaignId;
    }

    if (bulkAction === 'schedule' && !bulkScheduledDate) {
      toast.error('Choose a schedule date first');
      return;
    }
    if (bulkAction === 'assign_client' && bulkClientId === 'none') {
      toast.error('Choose a client first');
      return;
    }
    if (bulkAction === 'assign_campaign' && bulkCampaignId === 'none') {
      toast.error('Choose a campaign first');
      return;
    }

    setBulkApplying(true);
    try {
      const token = localStorage.getItem('swave_token');
      const res = await axios.post(`${API_URL}/admin/content/bulk`, payload, { headers: { Authorization: `Bearer ${token}` } });
      toast.success(`${res.data.updated_count} content item(s) updated`);
      setSelectedPostIds([]);
      await loadAllData();
    } catch (error) {
      console.error('Bulk content action failed:', error);
      toast.error(error.response?.data?.detail || 'Bulk action failed');
    } finally {
      setBulkApplying(false);
    }
  };
  
  return (
    <div className="space-y-4">
      {/* Create Post Modal */}
      <CreatePostModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        clients={clients}
        campaigns={campaigns}
        newPost={newPost}
        setNewPost={setNewPost}
        postValidation={postValidation}
        setPostValidation={setPostValidation}
        createPost={createPost}
        aiOptimizeFor={aiOptimizeFor}
        setAiOptimizeFor={setAiOptimizeFor}
        aiTone={aiTone}
        setAiTone={setAiTone}
        aiTopic={aiTopic}
        setAiTopic={setAiTopic}
        aiGenerating={aiGenerating}
        generateAIContent={generateAIContent}
        generateHashtags={generateHashtags}
        suggestBestTime={suggestBestTime}
        handleMediaUpload={handleMediaUpload}
        uploadingMedia={uploadingMedia}
      />

      <Tabs value={workspaceTab} onValueChange={setWorkspaceTab}>
        <TabsList className="bg-swave-surface border border-swave-border">
          <TabsTrigger value="workspace" data-testid="content-workspace-tab">Workspace</TabsTrigger>
          <TabsTrigger value="history" data-testid="content-history-tab">Audit History</TabsTrigger>
        </TabsList>

        <TabsContent value="workspace" className="space-y-4 mt-4">
      
      {/* Header with Create Button + Sync */}
      <div className="flex items-center justify-between gap-4 bg-gradient-to-r from-swave-primary/10 to-swave-secondary/10 rounded-xl p-3 border border-swave-primary/20">
        <p className="text-sm text-swave-text-muted">{content.length} total posts &bull; {filteredContent.length} showing</p>
        <div className="flex items-center gap-2">
          <Button 
            variant="outline"
            size="sm"
            onClick={async () => {
              try {
                const token = localStorage.getItem('swave_token');
                toast.info('Syncing from Google Sheets...');
                const res = await axios.post(`${API_URL}/sheets-sync/sync-now`, {}, { headers: { Authorization: `Bearer ${token}` } });
                const d = res.data;
                if (d.status === 'ok') {
                  toast.success(`Sync complete: ${d.created} new, ${d.updated} updated`);
                  loadAllData?.();
                } else {
                  toast.error(d.detail || 'Sync returned no data');
                }
              } catch (err) {
                const detail = err.response?.data?.detail || 'Sync failed';
                toast.error(detail);
              }
            }}
            className="border-swave-border"
            data-testid="sheets-sync-btn"
          >
            <RefreshCw className="w-4 h-4 mr-1" />
            Sync Sheets
          </Button>
          <Button 
            onClick={() => setShowCreateModal(true)} 
            className="bg-gradient-to-r from-swave-primary to-swave-secondary hover:opacity-90"
            data-testid="create-post-btn"
          >
            <Plus className="w-4 h-4 mr-2" />
            Create Post
          </Button>
        </div>
      </div>

      {contentView === 'list' && filteredContent.length > 0 && (
        <Card className="bg-swave-surface border-swave-border">
          <CardContent className="p-4 space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <p className="text-sm font-medium text-swave-text">Bulk actions</p>
                <p className="text-xs text-swave-text-muted">Status changes, bulk approve, bulk scheduling, and assignment updates for selected content.</p>
              </div>
              <Button variant="outline" className="border-swave-border" onClick={toggleSelectAllFiltered} data-testid="content-select-all-btn">
                {selectedPostIds.length === filteredContent.length ? 'Clear selection' : 'Select all visible'}
              </Button>
            </div>
            <div className="grid gap-3 xl:grid-cols-[1.2fr_1fr_1fr_1fr_auto] items-end">
              <div>
                <Label className="text-xs text-swave-text-muted">Bulk action</Label>
                <Select value={bulkAction} onValueChange={setBulkAction}>
                  <SelectTrigger className="mt-1 bg-swave-bg border-swave-border" data-testid="content-bulk-action-select"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="set_status">Change status</SelectItem>
                    <SelectItem value="approve">Bulk approve</SelectItem>
                    <SelectItem value="schedule">Bulk schedule</SelectItem>
                    <SelectItem value="send_review">Send for review</SelectItem>
                    <SelectItem value="publish">Mark as published</SelectItem>
                    <SelectItem value="assign_client">Assign client</SelectItem>
                    <SelectItem value="assign_campaign">Assign campaign</SelectItem>
                    <SelectItem value="delete">Delete selected</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {bulkAction === 'set_status' && (
                <div>
                  <Label className="text-xs text-swave-text-muted">Status</Label>
                  <Select value={bulkStatus} onValueChange={setBulkStatus}>
                    <SelectTrigger className="mt-1 bg-swave-bg border-swave-border" data-testid="content-bulk-status-select"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="pending_review">Pending Review</SelectItem>
                      <SelectItem value="approved">Approved</SelectItem>
                      <SelectItem value="scheduled">Scheduled</SelectItem>
                      <SelectItem value="published">Published</SelectItem>
                      <SelectItem value="revision_requested">Revision Requested</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              {bulkAction === 'schedule' && (
                <div>
                  <Label className="text-xs text-swave-text-muted">Schedule date</Label>
                  <Input type="datetime-local" value={bulkScheduledDate} onChange={(e) => setBulkScheduledDate(e.target.value)} className="mt-1 bg-swave-bg border-swave-border" data-testid="content-bulk-schedule-input" />
                </div>
              )}

              {bulkAction === 'assign_client' && (
                <div>
                  <Label className="text-xs text-swave-text-muted">Client</Label>
                  <Select value={bulkClientId} onValueChange={setBulkClientId}>
                    <SelectTrigger className="mt-1 bg-swave-bg border-swave-border" data-testid="content-bulk-client-select"><SelectValue placeholder="Choose client" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Choose client</SelectItem>
                      {clients.map((client) => <SelectItem key={client.id} value={client.id}>{client.business_name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {bulkAction === 'assign_campaign' && (
                <div>
                  <Label className="text-xs text-swave-text-muted">Campaign</Label>
                  <Select value={bulkCampaignId} onValueChange={setBulkCampaignId}>
                    <SelectTrigger className="mt-1 bg-swave-bg border-swave-border" data-testid="content-bulk-campaign-select"><SelectValue placeholder="Choose campaign" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Choose campaign</SelectItem>
                      {availableCampaigns.map((campaign) => <SelectItem key={campaign.id} value={campaign.id}>{campaign.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <Button onClick={applyBulkAction} disabled={bulkApplying || selectedPostIds.length === 0} data-testid="content-apply-bulk-btn">
                {bulkApplying ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                Apply to {selectedPostIds.length || 0} post(s)
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* View Toggle & Filters */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <Button
            variant={contentView === 'calendar' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setContentView('calendar')}
            className={contentView === 'calendar' ? 'bg-swave-primary' : 'border-swave-border'}
          >
            <CalendarIcon className="w-4 h-4 mr-1" />
            Calendar
          </Button>
          <Button
            variant={contentView === 'list' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setContentView('list')}
            className={contentView === 'list' ? 'bg-swave-primary' : 'border-swave-border'}
          >
            <List className="w-4 h-4 mr-1" />
            List
          </Button>
        </div>
        <div className="flex items-center gap-2">
          {/* Client Filter */}
          <Select value={clientFilter || 'all'} onValueChange={setClientFilter}>
            <SelectTrigger className="w-48 bg-swave-bg border-swave-border">
              <SelectValue placeholder="All Clients" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Clients</SelectItem>
              {clients.map(c => (
                <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {/* Status Filter */}
          <Select value={contentFilter} onValueChange={setContentFilter}>
            <SelectTrigger className="w-40 bg-swave-bg border-swave-border">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Posts</SelectItem>
              <SelectItem value="draft">Drafts</SelectItem>
              <SelectItem value="pending_review">Pending Review</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="scheduled">Scheduled</SelectItem>
              <SelectItem value="published">Published</SelectItem>
            </SelectContent>
          </Select>
          {/* Sort Order */}
          <Select value={contentSort || 'newest'} onValueChange={setContentSort}>
            <SelectTrigger className="w-36 bg-swave-bg border-swave-border">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest First</SelectItem>
              <SelectItem value="oldest">Oldest First</SelectItem>
              <SelectItem value="scheduled">By Schedule</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Status Legend */}
      <div className="flex flex-wrap gap-3 text-xs">
        <span className="text-swave-text-muted">Status:</span>
        {Object.entries(statusConfig).map(([key, config]) => (
          <div key={key} className="flex items-center gap-1.5">
            <div className={`w-3 h-3 rounded-sm ${config.border.replace('border-l-4 border-l-', 'bg-')}`}></div>
            <span className={config.text}>{config.label}</span>
          </div>
        ))}
      </div>

      {/* Calendar View */}
      {contentView === 'calendar' && (
        <ContentCalendar 
          content={content} 
          clients={clients}
          onDateClick={(date) => {
            setNewPost({...newPost, scheduled_date: formatLocalDateTime(date)});
            setShowCreateModal(true);
          }}
          onPostClick={(post) => setEditingPost(post)}
        />
      )}

      {/* List View with Preview Panel */}
      {contentView === 'list' && filteredContent.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
          {/* Post List - Left Side */}
          <div className="lg:col-span-2 space-y-2 max-h-[70vh] overflow-y-auto pr-2">
            {filteredContent.map((post) => {
              const clientName = resolveClientName(post, clients);
              const status = statusConfig[post.status] || statusConfig.draft;
              const primaryPlatform = (post.platforms && post.platforms[0]) || post.platform;
              const platform = platformIcons[primaryPlatform];
              const isSelected = selectedPost?.id === post.id;
              const isArchived = post.status === 'published' && new Date(post.scheduled_date || post.created_at) < new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
              
              return (
                <Card 
                  key={post.id} 
                  id={`post-${post.id}`}
                  className={`bg-swave-surface border-swave-border cursor-pointer transition-all ${status.border} ${
                    isSelected ? 'ring-2 ring-swave-primary' : 'hover:bg-swave-surface-highlight'
                  } ${isArchived ? 'opacity-60' : ''}`}
                  onClick={() => setSelectedPost(post)}
                  data-testid={`content-post-${post.id}`}
                >
                  <CardContent className="p-3">
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={selectedPostIds.includes(post.id)}
                        onChange={(e) => { e.stopPropagation(); togglePostSelection(post.id); }}
                        onClick={(e) => e.stopPropagation()}
                        className="mt-1 h-4 w-4 rounded border-swave-border bg-swave-bg"
                        data-testid={`content-select-${post.id}`}
                      />
                      {platform && (
                        <div className={`w-8 h-8 rounded-lg ${platform.bg} flex items-center justify-center flex-shrink-0`}>
                          {(() => { const Icon = platform.icon; return <Icon className={`w-4 h-4 ${platform.color}`} />; })()}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <h4 className="font-semibold text-sm truncate">{post.title}</h4>
                          <span className={`text-xs px-1.5 py-0.5 rounded-full ${status.bg} ${status.text} font-medium`}>
                            {status.label}
                          </span>
                        </div>
                        <p className="text-xs text-swave-text-muted mb-1" data-testid={`content-post-client-${post.id}`}>{clientName}</p>
                        <p className="text-xs text-swave-text-muted line-clamp-1">{post.content}</p>
                        <div className="mt-2 flex items-center gap-2 flex-wrap">
                          {post.campaign_name && <Badge className="bg-swave-bg text-xs">{post.campaign_name}</Badge>}
                          {post.media_count > 0 && <Badge className="bg-swave-bg text-xs">{post.media_count} media</Badge>}
                          {post.content_type && <Badge className="bg-swave-bg text-xs capitalize">{post.content_type}</Badge>}
                          {post.platform_publish_status && post.platform_publish_status !== 'not_connected' && (
                            <PublishStatusBadge status={post.platform_publish_status} compact />
                          )}
                        </div>
                        {post.scheduled_date && (
                          <p className="text-xs text-swave-text-muted mt-1 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {new Date(post.scheduled_date).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
          
          {/* Preview Panel - Right Side */}
          <div className="lg:col-span-3 sticky top-0">
            {selectedPost ? (
              <Card className="bg-swave-surface border-swave-border h-full">
                <CardHeader className="border-b border-swave-border pb-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">{selectedPost.title}</CardTitle>
                      <p className="text-sm text-swave-text-muted mt-1">
                        {resolveClientName(selectedPost, clients)}
                      </p>
                      <div className="mt-2 flex items-center gap-2 flex-wrap text-xs text-swave-text-muted">
                        {selectedPost.client_email && <span>{selectedPost.client_email}</span>}
                        {selectedPost.campaign_name && <Badge className="bg-swave-bg">Campaign: {selectedPost.campaign_name}</Badge>}
                        {selectedPost.content_type && <Badge className="bg-swave-bg capitalize">{selectedPost.content_type}</Badge>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Select onValueChange={(value) => { updatePostStatus(selectedPost.id, value); setSelectedPost({...selectedPost, status: value}); }}>
                        <SelectTrigger className="w-32 h-8 bg-swave-bg border-swave-border text-xs">
                          <SelectValue placeholder={statusConfig[selectedPost.status]?.label || 'Update'} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="draft">Draft</SelectItem>
                          <SelectItem value="pending_review">Send for Review</SelectItem>
                          <SelectItem value="approved">Approved</SelectItem>
                          <SelectItem value="scheduled">Schedule</SelectItem>
                          <SelectItem value="published">Published</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button variant="outline" size="sm" onClick={() => setEditingPost(selectedPost)}>
                        <Edit className="w-4 h-4 mr-1" />
                        Edit
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-4 space-y-4">
                  {/* Status & Schedule */}
                  <div className="flex items-center gap-4 flex-wrap">
                    <Badge className={`${statusConfig[selectedPost.status]?.bg} ${statusConfig[selectedPost.status]?.text}`}>
                      {statusConfig[selectedPost.status]?.label}
                    </Badge>
                    {selectedPost.platforms && selectedPost.platforms.length > 0 && (
                      <div className="flex items-center gap-1">
                        {(selectedPost.platforms || [selectedPost.platform]).map(p => {
                          const plat = platformIcons[p];
                          if (!plat) return null;
                          const Icon = plat.icon;
                          return <Icon key={p} className={`w-4 h-4 ${plat.color}`} />;
                        })}
                      </div>
                    )}
                    {selectedPost.media_count > 0 && <Badge className="bg-swave-bg">{selectedPost.media_count} media assets</Badge>}
                    {selectedPost.canva_preview_link && (
                      <Button variant="outline" size="sm" className="border-swave-border" onClick={() => setShowCanvaPreview(true)} data-testid="content-canva-preview-btn">
                        Canva Preview
                      </Button>
                    )}
                    {selectedPost.scheduled_date && (
                      <span className="text-sm text-swave-text-muted flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {new Date(selectedPost.scheduled_date).toLocaleString()}
                      </span>
                    )}
                  </div>
                  
                  {/* Media Preview */}
                  {selectedPost.media_urls && selectedPost.media_urls.length > 0 && (
                    <div className="grid grid-cols-2 gap-2">
                      {selectedPost.media_urls.slice(0, 4).map((mediaItem, idx) => {
                        const mediaUrl = resolveMediaUrl(mediaItem);
                        const isVideo = typeof mediaItem === 'object' 
                          ? mediaItem?.is_video 
                          : /\.(mp4|mov|webm)$/i.test(mediaUrl || '');
                        
                        if (!mediaUrl) return null;
                        
                        return (
                          <div 
                            key={idx} 
                            className="aspect-square rounded-lg overflow-hidden bg-swave-bg cursor-pointer hover:ring-2 hover:ring-swave-primary transition-all"
                            onClick={() => setPreviewMedia({ url: mediaUrl, isVideo })}
                          >
                            {isVideo ? (
                              <div className="w-full h-full relative flex items-center justify-center bg-black">
                                <video 
                                  src={mediaUrl} 
                                  className="w-full h-full object-cover" 
                                  muted
                                  preload="metadata"
                                />
                                <div className="absolute inset-0 flex items-center justify-center bg-black/40 hover:bg-black/20 transition-colors">
                                  <Play className="w-10 h-10 text-white" />
                                </div>
                              </div>
                            ) : (
                              <img src={mediaUrl} alt="" className="w-full h-full object-cover" />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                  
                  {/* Content */}
                  <div className="p-4 bg-swave-bg rounded-lg">
                    <p className="whitespace-pre-wrap">{selectedPost.content}</p>
                    {selectedPost.hashtags && (
                      <p className="text-swave-primary text-sm mt-2">{selectedPost.hashtags}</p>
                    )}
                    {selectedPost.cta && (
                      <div className="mt-3 rounded-lg border border-swave-border bg-swave-surface px-3 py-2 text-sm text-swave-text">
                        <span className="text-swave-text-muted mr-2">CTA:</span>
                        {selectedPost.cta}
                      </div>
                    )}
                  </div>

                  <div className="grid gap-3 md:grid-cols-3 text-sm">
                    <div className="rounded-lg border border-swave-border bg-swave-bg px-3 py-2">
                      <p className="text-xs text-swave-text-muted">Created</p>
                      <p>{selectedPost.created_at ? new Date(selectedPost.created_at).toLocaleString() : '—'}</p>
                    </div>
                    <div className="rounded-lg border border-swave-border bg-swave-bg px-3 py-2">
                      <p className="text-xs text-swave-text-muted">Last updated</p>
                      <p>{selectedPost.updated_at ? new Date(selectedPost.updated_at).toLocaleString() : 'Not updated yet'}</p>
                    </div>
                    <div className="rounded-lg border border-swave-border bg-swave-bg px-3 py-2">
                      <p className="text-xs text-swave-text-muted">Platforms</p>
                      <p>{(selectedPost.platforms || [selectedPost.platform]).filter(Boolean).join(', ') || '—'}</p>
                    </div>
                  </div>

                  {selectedPost.audit_history?.length > 0 && (
                    <div className="rounded-lg border border-swave-border bg-swave-bg p-3">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-sm font-medium text-swave-text">Recent audit history</p>
                        <Button variant="ghost" size="sm" onClick={() => setWorkspaceTab('history')} data-testid="content-open-history-btn">Open full history</Button>
                      </div>
                      <div className="space-y-2">
                        {selectedPost.audit_history.slice(-3).reverse().map((entry) => (
                          <div key={entry.id} className="text-xs text-swave-text-muted border-t border-swave-border/60 pt-2 first:border-t-0 first:pt-0">
                            <span className="font-medium text-swave-text capitalize">{entry.action.replace(/_/g, ' ')}</span>
                            <span className="mx-2">•</span>
                            <span>{entry.actor_email || 'system'}</span>
                            <span className="mx-2">•</span>
                            <span>{entry.created_at ? new Date(entry.created_at).toLocaleString() : '—'}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedPost.canva_preview_link && (
                    <div className="rounded-lg border border-swave-border bg-swave-bg p-3 text-sm text-swave-text-muted">
                      Canva preview link is attached to this post for client-safe previewing.
                    </div>
                  )}
                  
                  {/* Client Feedback */}
                  {selectedPost.client_feedback && (
                    <div className="p-3 bg-yellow-500/10 rounded-lg border border-yellow-500/20">
                      <p className="text-sm font-medium text-yellow-500 mb-1">Client Feedback</p>
                      <p className="text-sm">{selectedPost.client_feedback}</p>
                    </div>
                  )}
                  
                  {/* Actions */}
                  <div className="flex flex-wrap gap-2 pt-4 border-t border-swave-border">
                    {/* Publish Status & Actions */}
                    {selectedPost.platform_publish_status && selectedPost.platform_publish_status !== 'not_connected' && (
                      <PublishStatusBadge 
                        status={selectedPost.platform_publish_status} 
                        error={selectedPost.platform_error}
                        showRetry={true}
                        onRetry={async () => {
                          try {
                            const token = localStorage.getItem('swave_token');
                            const res = await axios.post(`${API_URL}/integrations/meta/retry-publish`, { post_id: selectedPost.id }, { headers: { Authorization: `Bearer ${token}` } });
                            toast.success(res.data.message || 'Retry initiated');
                            loadAllData?.();
                          } catch (err) {
                            toast.error(err.response?.data?.detail || 'Retry failed');
                          }
                        }}
                      />
                    )}
                    {selectedPost.status === 'approved' && !selectedPost.platform_publish_status && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-pink-500/30 text-pink-400 hover:bg-pink-500/10"
                        data-testid="publish-to-ig-btn"
                        onClick={async () => {
                          try {
                            const token = localStorage.getItem('swave_token');
                            const res = await axios.post(`${API_URL}/integrations/meta/publish`, { post_id: selectedPost.id }, { headers: { Authorization: `Bearer ${token}` } });
                            if (res.data.status === 'published') {
                              toast.success('Published to Instagram!');
                            } else {
                              toast.error(res.data.message || 'Publish failed');
                            }
                            loadAllData?.();
                          } catch (err) {
                            toast.error(err.response?.data?.detail || 'Publish failed');
                          }
                        }}
                      >
                        <Instagram className="w-4 h-4 mr-1" />
                        Publish to IG
                      </Button>
                    )}
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="border-red-500/50 text-red-500 hover:bg-red-500/10 ml-auto"
                      onClick={() => { deletePost(selectedPost.id); setSelectedPost(null); }}
                    >
                      <Trash2 className="w-4 h-4 mr-1" />
                      Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="bg-swave-surface border-swave-border h-full flex items-center justify-center min-h-[400px]">
                <CardContent className="text-center py-12">
                  <FileText className="w-12 h-12 text-swave-text-muted mx-auto mb-4 opacity-50" />
                  <p className="text-swave-text-muted">Select a post to preview</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}

      {/* Empty State */}
      {contentView === 'list' && filteredContent.length === 0 && (
        <Card className="bg-swave-surface border-swave-border">
          <CardContent className="py-12 text-center">
            <FileText className="w-12 h-12 text-swave-text-muted mx-auto mb-4" />
            <p className="text-swave-text-muted mb-4">No content posts yet</p>
            <Button onClick={() => setShowCreateModal(true)} className="bg-swave-primary hover:bg-swave-primary-glow">
              <Plus className="w-4 h-4 mr-2" />
              Create Your First Post
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Edit Post Modal */}
      {editingPost && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100] p-2 sm:p-4" onClick={() => setEditingPost(null)}>
          <div className="bg-swave-surface border border-swave-border rounded-xl p-3 sm:p-4 w-full max-w-lg sm:max-w-2xl max-h-[95vh] sm:max-h-[90vh] overflow-y-auto mx-1 sm:mx-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-outfit font-semibold text-lg">Edit Post</h3>
              <Button variant="ghost" size="sm" onClick={() => setEditingPost(null)}>
                <X className="w-5 h-5" />
              </Button>
            </div>
            <div className="space-y-4">
              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <Label className="text-xs">Client</Label>
                  <Select value={editingPost.client_id} onValueChange={(v) => setEditingPost({...editingPost, client_id: v})}>
                    <SelectTrigger className="bg-swave-bg border-swave-border mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {clients.map(c => (
                        <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">Platforms (select multiple)</Label>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {Object.entries(platformIcons).map(([key, p]) => {
                      const Icon = p.icon;
                      const isSelected = (editingPost.platforms || [editingPost.platform]).includes(key);
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => {
                            const currentPlatforms = editingPost.platforms || [editingPost.platform].filter(Boolean);
                            const newPlatforms = isSelected
                              ? currentPlatforms.filter(pl => pl !== key)
                              : [...currentPlatforms, key];
                            setEditingPost({...editingPost, platforms: newPlatforms, platform: newPlatforms[0] || key});
                          }}
                          className={`flex items-center gap-1 px-2 py-1 rounded-lg border transition-all ${
                            isSelected 
                              ? `${p.bg} border-current ${p.color}` 
                              : 'border-swave-border text-swave-text-muted hover:border-swave-border/80'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                          <span className="text-xs">{p.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <Label className="text-xs">Campaign</Label>
                  <Select value={editingPost.campaign_id || 'none'} onValueChange={(v) => setEditingPost({...editingPost, campaign_id: v === 'none' ? null : v})}>
                    <SelectTrigger className="bg-swave-bg border-swave-border mt-1">
                      <SelectValue placeholder="Assign campaign" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No campaign</SelectItem>
                      {availableCampaigns.map((campaign) => (
                        <SelectItem key={campaign.id} value={campaign.id}>{campaign.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label className="text-xs">Title</Label>
                <Input value={editingPost.title} onChange={(e) => setEditingPost({...editingPost, title: e.target.value})} className="bg-swave-bg border-swave-border mt-1" />
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <Label className="text-xs">Caption</Label>
                  <EmojiPicker 
                    onEmojiSelect={(emoji) => setEditingPost({...editingPost, content: (editingPost.content || '') + emoji})}
                  />
                </div>
                <Textarea value={editingPost.content} onChange={(e) => setEditingPost({...editingPost, content: e.target.value})} className="bg-swave-bg border-swave-border mt-1 min-h-[100px]" />
              </div>
              
              {/* AI Functions for Edit */}
              <div className="p-3 bg-purple-500/5 border border-purple-500/20 rounded-lg">
                <p className="text-xs text-purple-400 font-medium mb-2 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> AI Assistant
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button 
                    size="sm" 
                    variant="outline" 
                    onClick={() => {
                      if (generateAIContent) {
                        // Temporarily set editing post as the active post for AI generation
                        const originalPost = {...newPost};
                        setNewPost(editingPost);
                        generateAIContent().then(() => {
                          // After AI generates, copy content back to editingPost
                          setEditingPost(prev => ({...prev, content: newPost.content}));
                          setNewPost(originalPost);
                        });
                      }
                    }}
                    disabled={aiGenerating || !editingPost.client_id} 
                    className="border-purple-500/30 text-purple-300 hover:bg-purple-500/10 text-xs"
                  >
                    {aiGenerating ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : <Zap className="w-3 h-3 mr-1" />}
                    Generate Caption
                  </Button>
                  <Button 
                    size="sm" 
                    variant="outline" 
                    onClick={async () => {
                      if (!editingPost.content) {
                        toast.error('Please enter caption first');
                        return;
                      }
                      try {
                        const res = await axios.post(`${API_URL}/ai/hashtags`, {
                          content: editingPost.content,
                          platform: editingPost.platform,
                          count: 10
                        }, { headers: { Authorization: `Bearer ${localStorage.getItem('swave_token')}` }});
                        if (res.data?.hashtags) {
                          setEditingPost({...editingPost, hashtags: res.data.hashtags});
                          toast.success('Hashtags generated!');
                        }
                      } catch (error) {
                        toast.error('Failed to generate hashtags');
                      }
                    }}
                    disabled={aiGenerating || !editingPost.content} 
                    className="border-purple-500/30 text-purple-300 hover:bg-purple-500/10 text-xs"
                  >
                    <Hash className="w-3 h-3 mr-1" />
                    Generate Hashtags
                  </Button>
                </div>
              </div>
              
              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <Label className="text-xs">Status</Label>
                  <Select value={editingPost.status} onValueChange={(v) => setEditingPost({...editingPost, status: v})}>
                    <SelectTrigger className="bg-swave-bg border-swave-border mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="pending_review">Pending Review</SelectItem>
                      <SelectItem value="approved">Approved</SelectItem>
                      <SelectItem value="scheduled">Scheduled</SelectItem>
                      <SelectItem value="published">Published</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">Scheduled Date</Label>
                  <div className="mt-1">
                    <DatePicker
                      date={editingPost.scheduled_date ? new Date(editingPost.scheduled_date) : undefined}
                      onDateChange={(date) => setEditingPost({...editingPost, scheduled_date: date ? formatLocalDateTime(date) : ''})}
                      placeholder="Select date"
                      minDate={new Date()}
                      showTime={true}
                    />
                  </div>
                </div>
                <div>
                  <Label className="text-xs">Canva Preview Link</Label>
                  <Input value={editingPost.canva_preview_link || ''} onChange={(e) => setEditingPost({...editingPost, canva_preview_link: e.target.value})} className="bg-swave-bg border-swave-border mt-1" placeholder="https://www.canva.com/design/.../view" data-testid="edit-content-canva-link-input" />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <Label className="text-xs">Hashtags</Label>
                </div>
                <Input value={editingPost.hashtags || ''} onChange={(e) => setEditingPost({...editingPost, hashtags: e.target.value})} className="bg-swave-bg border-swave-border mt-1" placeholder="#hashtag1 #hashtag2" />
              </div>
              
              {editingPost.client_feedback && (
                <div className="p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
                  <p className="text-xs text-yellow-500 font-medium mb-1">Client Feedback:</p>
                  <p className="text-sm">{editingPost.client_feedback}</p>
                </div>
              )}
              
              {/* Media Upload */}
              <div>
                <Label className="text-xs mb-2 block">Media</Label>
                {editingPost.media_urls?.length > 0 && (
                  <div className="flex gap-2 flex-wrap mb-3">
                    {editingPost.media_urls.filter(item => item).map((item, idx) => {
                      const mediaUrl = resolveMediaUrl(item);
                      const isVideo = typeof item === 'object' ? item.is_video : /\.(mp4|mov|webm)$/i.test(mediaUrl);
                      return (
                        <div key={idx} className="relative group">
                          {isVideo ? (
                            <VideoThumbnail src={mediaUrl} onClick={() => setPreviewMedia({ url: mediaUrl, isVideo: true })} showRemove={false} />
                          ) : (
                            <div className="w-20 h-20 rounded-lg overflow-hidden bg-swave-bg border border-swave-border cursor-pointer" onClick={() => setPreviewMedia({ url: mediaUrl, isVideo: false })}>
                              <img src={mediaUrl} alt="" className="w-full h-full object-cover" />
                            </div>
                          )}
                          <button
                            onClick={(e) => { e.stopPropagation(); setEditingPost({...editingPost, media_urls: editingPost.media_urls.filter((_, i) => i !== idx)}); }}
                            className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 hover:bg-red-600 rounded-full flex items-center justify-center text-white text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
                <div className="flex gap-2">
                  <input type="file" accept="image/*,video/*" multiple id="edit-media-upload" className="hidden"
                    onChange={async (e) => {
                      const files = e.target.files;
                      if (!files || files.length === 0) return;
                      const currentMedia = [...(editingPost.media_urls || [])];
                      for (const file of files) {
                        try {
                          const formData = new FormData();
                          formData.append('file', file);
                          const res = await axios.post(`${API_URL}/upload/media`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
                          currentMedia.push(res.data.url);
                          toast.success(`Uploaded: ${file.name}`);
                        } catch (error) {
                          toast.error(`Failed to upload: ${file.name}`);
                        }
                      }
                      setEditingPost({...editingPost, media_urls: currentMedia});
                      e.target.value = '';
                    }}
                  />
                  <label htmlFor="edit-media-upload" className="flex items-center gap-2 px-4 py-2 rounded-lg border border-dashed border-swave-border hover:border-swave-primary cursor-pointer">
                    <Upload className="w-4 h-4 text-swave-text-muted" />
                    <span className="text-sm text-swave-text-muted">Add Media</span>
                  </label>
                  {editingPost.media_urls?.length > 0 && (
                    <Button variant="ghost" size="sm" onClick={() => setEditingPost({...editingPost, media_urls: []})} className="text-red-500 hover:text-red-400">
                      <Trash2 className="w-4 h-4 mr-1" />
                      Clear All
                    </Button>
                  )}
                </div>
              </div>
              
              <div className="flex gap-2 pt-4">
                <Button 
                  onClick={async () => {
                    try {
                      const mediaUrls = (editingPost.media_urls || []).map(m => typeof m === 'string' ? m : m.url).filter(Boolean);
                      const platforms = editingPost.platforms || [editingPost.platform].filter(Boolean);
                      const primaryPlatform = platforms[0] || editingPost.platform;
                      
                      // Update the existing post only — no duplicate creation
                      const updateRes = await axios.put(`${API_URL}/admin/content/${editingPost.id}`, { 
                        ...editingPost, 
                        platform: primaryPlatform,
                        platforms: platforms,
                        media_urls: mediaUrls 
                      });
                      
                      toast.success('Post updated!');
                      
                      await loadAllData();
                      setSelectedPost(updateRes.data.post || null);
                      setEditingPost(null);
                    } catch (err) {
                      console.error('Update error:', err);
                      toast.error('Failed to update post');
                    }
                  }} 
                  className="flex-1 bg-swave-primary hover:bg-swave-primary-glow"
                >
                  Save Changes
                </Button>
                <Button variant="outline" onClick={() => setEditingPost(null)} className="border-swave-border">Cancel</Button>
              </div>
            </div>
          </div>
        </div>
      )}

        </TabsContent>

        <TabsContent value="history" className="mt-4">
          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle>Content audit history</CardTitle>
              <CardDescription>Track approvals, edits, scheduling changes, and bulk actions across all content.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {auditEntries.length > 0 ? auditEntries.map((entry) => (
                <div key={`${entry.id}-${entry.post_id}`} className="rounded-xl border border-swave-border bg-swave-bg p-3" data-testid={`content-audit-entry-${entry.id}-${entry.post_id}`}>
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div>
                      <p className="text-sm font-medium text-swave-text">{entry.post_title}</p>
                      <p className="text-xs text-swave-text-muted">{entry.client_name}</p>
                    </div>
                    <div className="text-right">
                      <Badge className="bg-swave-surface capitalize">{entry.action.replace(/_/g, ' ')}</Badge>
                      <p className="mt-1 text-xs text-swave-text-muted">{entry.created_at ? new Date(entry.created_at).toLocaleString() : '—'}</p>
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-swave-text-muted">By {entry.actor_email || 'system'}</p>
                </div>
              )) : (
                <p className="text-sm text-swave-text-muted">No audit history available yet.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {showCanvaPreview && selectedPost?.canva_preview_link && (
        <div className="fixed inset-0 bg-black/80 z-[100] flex items-center justify-center p-2 sm:p-4" onClick={() => setShowCanvaPreview(false)}>
          <div className="bg-swave-surface border border-swave-border rounded-xl w-full max-w-sm sm:max-w-md overflow-hidden mx-2 sm:mx-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-4 border-b border-swave-border">
              <div>
                <h3 className="font-outfit font-semibold">Canva Link</h3>
                <p className="text-sm text-swave-text-muted">Canva blocks iframe embeds. Open the design in a new tab.</p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setShowCanvaPreview(false)} data-testid="close-canva-preview-btn">
                <X className="w-5 h-5" />
              </Button>
            </div>
            <div className="p-6 text-center space-y-4">
              <p className="text-xs text-swave-text-muted break-all">{selectedPost.canva_preview_link}</p>
              <a
                href={selectedPost.canva_preview_link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-swave-primary text-white font-medium hover:bg-swave-primary-glow transition-all"
                data-testid="open-canva-link-btn"
              >
                <ExternalLink className="w-4 h-4" />
                Open in Canva
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Media Preview Modal */}
      {previewMedia && (
        <div className="fixed inset-0 bg-black/90 z-[110] flex items-center justify-center p-4" onClick={() => setPreviewMedia(null)}>
          <Button variant="ghost" className="absolute top-4 right-4 text-white" onClick={() => setPreviewMedia(null)}>
            <X className="w-6 h-6" />
          </Button>
          {previewMedia.isVideo ? (
            <video src={resolveMediaUrl(previewMedia.url)} controls autoPlay className="max-w-full max-h-[80vh] rounded-lg" />
          ) : (
            <img src={resolveMediaUrl(previewMedia.url)} alt="Preview" className="max-w-full max-h-[80vh] rounded-lg object-contain" />
          )}
        </div>
      )}
    </div>
  );
};
