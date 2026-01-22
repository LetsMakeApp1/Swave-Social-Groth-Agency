import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, FileText, Zap, Hash, Clock, Grid, List, Edit, Trash2, X,
  Instagram, Facebook, Twitter, Linkedin, Music, Loader2, Image, Upload, Play, Video,
  Youtube, Calendar as CalendarIcon
} from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { DatePicker } from '../ui/date-picker';
import { ContentCalendar } from './ContentCalendar';
import axios from 'axios';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

// Video Thumbnail Component - captures actual frame from video
const VideoThumbnail = ({ src, onClick, onRemove, showRemove = true }) => {
  const [thumbnail, setThumbnail] = useState(null);
  const [loading, setLoading] = useState(true);
  const videoRef = useRef(null);

  useEffect(() => {
    if (!src) return;
    
    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;
    
    const handleLoadedData = () => {
      // Seek to 0.5 seconds or 10% of duration for better thumbnail
      video.currentTime = Math.min(0.5, video.duration * 0.1);
    };
    
    const handleSeeked = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth || 160;
        canvas.height = video.videoHeight || 160;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
        setThumbnail(dataUrl);
        setLoading(false);
      } catch (e) {
        console.log('Could not generate thumbnail:', e);
        setLoading(false);
      }
    };
    
    const handleError = () => {
      console.log('Video load error, using placeholder');
      setLoading(false);
    };
    
    video.addEventListener('loadeddata', handleLoadedData);
    video.addEventListener('seeked', handleSeeked);
    video.addEventListener('error', handleError);
    
    // Set source and start loading
    video.src = src;
    video.load();
    
    // Timeout fallback
    const timeout = setTimeout(() => {
      if (loading) setLoading(false);
    }, 5000);
    
    return () => {
      video.removeEventListener('loadeddata', handleLoadedData);
      video.removeEventListener('seeked', handleSeeked);
      video.removeEventListener('error', handleError);
      clearTimeout(timeout);
      video.src = '';
    };
  }, [src]);

  return (
    <div className="relative group">
      <div 
        className="w-20 h-20 rounded-lg overflow-hidden border border-swave-border hover:border-swave-primary transition-colors cursor-pointer relative"
        onClick={onClick}
      >
        {loading ? (
          <div className="w-full h-full bg-gradient-to-br from-swave-primary/20 to-purple-500/20 flex items-center justify-center">
            <Loader2 className="w-5 h-5 text-swave-primary animate-spin" />
          </div>
        ) : thumbnail ? (
          <img src={thumbnail} alt="Video thumbnail" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-swave-primary/20 to-purple-500/20 flex items-center justify-center">
            <Video className="w-6 h-6 text-swave-primary/60" />
          </div>
        )}
        {/* Play button overlay */}
        <div className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/40 transition-colors">
          <div className="w-8 h-8 rounded-full bg-white/90 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
            <Play className="w-4 h-4 text-swave-bg ml-0.5" fill="currentColor" />
          </div>
        </div>
        <span className="absolute bottom-1 left-1 text-[8px] bg-black/70 text-white px-1.5 py-0.5 rounded font-medium">VIDEO</span>
      </div>
      {showRemove && onRemove && (
        <button
          onClick={(e) => { e.stopPropagation(); onRemove(); }}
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
  published: { bg: 'bg-emerald-500/10', text: 'text-emerald-500', label: 'Published', border: 'border-l-4 border-l-emerald-500' },
  failed: { bg: 'bg-red-500/10', text: 'text-red-500', label: 'Failed', border: 'border-l-4 border-l-red-500' },
};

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
  filteredContent,
  loadAllData,
  // AI features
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
  // Media
  handleMediaUpload,
  uploadingMedia,
}) => {
  const [previewMedia, setPreviewMedia] = useState(null);
  
  return (
    <div className="space-y-6">
      {/* Create Post Form */}
      <Card className="bg-swave-surface border-swave-border">
        <CardHeader>
          <CardTitle className="font-outfit text-base flex items-center gap-2">
            <Plus className="w-5 h-5 text-swave-primary" />
            Create Content Post
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <Label className={`text-xs ${postValidation.client_id ? 'text-red-400' : ''}`}>Client *</Label>
              <Select onValueChange={(value) => { setNewPost({...newPost, client_id: value}); setPostValidation(v => ({...v, client_id: false})); }}>
                <SelectTrigger className={`bg-swave-bg mt-1 ${postValidation.client_id ? 'border-red-500 ring-1 ring-red-500/50' : 'border-swave-border'}`}>
                  <SelectValue placeholder="Select client" />
                </SelectTrigger>
                <SelectContent>
                  {clients.map(c => (
                    <SelectItem key={c.id} value={c.id}>{c.business_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {postValidation.client_id && <p className="text-[10px] text-red-400 mt-1">Required</p>}
            </div>
            <div className="sm:col-span-2">
              <Label className={`text-xs mb-2 block ${postValidation.platforms ? 'text-red-400' : ''}`}>Platforms * (select multiple)</Label>
              <div className={`flex flex-wrap gap-2 p-2 rounded-lg ${postValidation.platforms ? 'ring-1 ring-red-500/50 bg-red-500/5' : ''}`}>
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
              {postValidation.platforms && <p className="text-[10px] text-red-400 mt-1">Select at least one platform</p>}
              {newPost.platforms?.length > 1 && (
                <p className="text-xs text-swave-primary mt-2">
                  Will create {newPost.platforms.length} posts (one for each platform)
                </p>
              )}
            </div>
          </div>
          
          {/* AI Content Assistant Panel */}
          <div className="p-4 bg-gradient-to-r from-purple-500/10 to-blue-500/10 rounded-xl border border-purple-500/20">
            <div className="flex items-center gap-2 mb-3">
              <Zap className="w-5 h-5 text-purple-400" />
              <h4 className="font-semibold text-sm">AI Content Assistant</h4>
              <Badge className="bg-purple-500/20 text-purple-300 border-none text-[10px]">GPT-5.2</Badge>
            </div>
            
            <div className="grid sm:grid-cols-3 gap-3 mb-3">
              <div>
                <Label className="text-xs text-swave-text-muted">Optimize for</Label>
                <Select value={aiOptimizeFor} onValueChange={setAiOptimizeFor}>
                  <SelectTrigger className="bg-swave-bg border-swave-border mt-1 h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="engagement">Engagement</SelectItem>
                    <SelectItem value="leads">Leads</SelectItem>
                    <SelectItem value="bookings">Bookings</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs text-swave-text-muted">Tone</Label>
                <Select value={aiTone} onValueChange={setAiTone}>
                  <SelectTrigger className="bg-swave-bg border-swave-border mt-1 h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="professional">Professional</SelectItem>
                    <SelectItem value="casual">Casual</SelectItem>
                    <SelectItem value="playful">Playful</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs text-swave-text-muted">Topic (optional)</Label>
                <Input 
                  value={aiTopic}
                  onChange={(e) => setAiTopic(e.target.value)}
                  placeholder="e.g., Summer sale"
                  className="bg-swave-bg border-swave-border mt-1 h-9"
                />
              </div>
            </div>
            
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={generateAIContent}
                disabled={aiGenerating || !newPost.client_id}
                className="bg-purple-600 hover:bg-purple-700 text-white"
                size="sm"
              >
                {aiGenerating ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Zap className="w-4 h-4 mr-2" />
                )}
                Generate Caption
              </Button>
              <Button
                onClick={generateHashtags}
                disabled={aiGenerating || !newPost.content}
                variant="outline"
                className="border-purple-500/30 text-purple-300 hover:bg-purple-500/10"
                size="sm"
              >
                <Hash className="w-4 h-4 mr-2" />
                Suggest Hashtags
              </Button>
              <Button
                onClick={suggestBestTime}
                disabled={!newPost.platforms?.length}
                variant="outline"
                className="border-purple-500/30 text-purple-300 hover:bg-purple-500/10"
                size="sm"
              >
                <Clock className="w-4 h-4 mr-2" />
                Best Time
              </Button>
            </div>
          </div>
          
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label className="text-xs">Post Type</Label>
              <Select 
                value={newPost.content_type || 'image'} 
                onValueChange={(value) => setNewPost({...newPost, content_type: value})}
              >
                <SelectTrigger className="bg-swave-bg border-swave-border mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="image">Image</SelectItem>
                  <SelectItem value="carousel">Carousel</SelectItem>
                  <SelectItem value="reel">Reel</SelectItem>
                  <SelectItem value="story">Story</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Schedule Date</Label>
              <Input 
                type="datetime-local"
                value={newPost.scheduled_date}
                onChange={(e) => setNewPost({...newPost, scheduled_date: e.target.value})}
                className="bg-swave-bg border-swave-border mt-1"
              />
            </div>
          </div>

          <div>
            <Label className={`text-xs ${postValidation.title ? 'text-red-400' : ''}`}>Title *</Label>
            <Input 
              value={newPost.title}
              onChange={(e) => { setNewPost({...newPost, title: e.target.value}); setPostValidation(v => ({...v, title: false})); }}
              className={`bg-swave-bg mt-1 ${postValidation.title ? 'border-red-500 ring-1 ring-red-500/50' : 'border-swave-border'}`}
              placeholder="Post title or hook"
            />
            {postValidation.title && <p className="text-[10px] text-red-400 mt-1">Required</p>}
          </div>

          <div>
            <Label className={`text-xs ${postValidation.content ? 'text-red-400' : ''}`}>Caption *</Label>
            <Textarea 
              value={newPost.content}
              onChange={(e) => { setNewPost({...newPost, content: e.target.value}); setPostValidation(v => ({...v, content: false})); }}
              className={`bg-swave-bg mt-1 min-h-[100px] ${postValidation.content ? 'border-red-500 ring-1 ring-red-500/50' : 'border-swave-border'}`}
              placeholder="Write the caption..."
            />
            {postValidation.content && <p className="text-[10px] text-red-400 mt-1">Required</p>}
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label className="text-xs">Hashtags</Label>
              <Input 
                value={newPost.hashtags}
                onChange={(e) => setNewPost({...newPost, hashtags: e.target.value})}
                className="bg-swave-bg border-swave-border mt-1"
                placeholder="#hashtag1 #hashtag2 #lucia #growth"
              />
            </div>
            <div>
              <Label className="text-xs">CTA (Call to Action)</Label>
              <Input 
                value={newPost.cta}
                onChange={(e) => setNewPost({...newPost, cta: e.target.value})}
                className="bg-swave-bg border-swave-border mt-1"
                placeholder="e.g., Book now!"
              />
            </div>
          </div>

          {/* Media Upload */}
          <div>
            <Label className="text-xs mb-2 block">Media (Images/Videos)</Label>
            <div className="border-2 border-dashed border-swave-border rounded-lg p-4 text-center hover:border-swave-primary/50 transition-colors">
              <input 
                type="file"
                multiple
                accept="image/*,video/*"
                onChange={handleMediaUpload}
                className="hidden"
                id="media-upload"
              />
              <label htmlFor="media-upload" className="cursor-pointer">
                {uploadingMedia ? (
                  <Loader2 className="w-8 h-8 mx-auto mb-2 text-swave-primary animate-spin" />
                ) : (
                  <Upload className="w-8 h-8 mx-auto mb-2 text-swave-text-muted" />
                )}
                <p className="text-sm text-swave-text-muted">
                  {uploadingMedia ? 'Uploading...' : 'Click to upload or drag and drop'}
                </p>
                <p className="text-xs text-swave-text-muted mt-1">PNG, JPG, MP4 up to 10MB</p>
              </label>
            </div>
            
            {/* Media Preview */}
            {newPost.media_urls?.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {newPost.media_urls.filter(item => item).map((item, index) => {
                  // Handle both object format {url, is_video} and string format
                  const mediaUrl = typeof item === 'object' ? item.url : item;
                  const isVideo = typeof item === 'object' 
                    ? item.is_video 
                    : (typeof mediaUrl === 'string' && /\.(mp4|mov|webm|avi|mpeg)$/i.test(mediaUrl));
                  
                  if (isVideo) {
                    return (
                      <VideoThumbnail
                        key={index}
                        src={mediaUrl}
                        onClick={() => setPreviewMedia({ url: mediaUrl, isVideo: true })}
                        onRemove={() => setNewPost({...newPost, media_urls: newPost.media_urls.filter((_, i) => i !== index)})}
                      />
                    );
                  }
                  
                  return (
                    <div key={index} className="relative group">
                      <div 
                        className="cursor-pointer"
                        onClick={() => setPreviewMedia({ url: mediaUrl, isVideo: false })}
                      >
                        <img 
                          src={mediaUrl} 
                          alt="" 
                          className="w-20 h-20 object-cover rounded-lg border border-swave-border hover:border-swave-primary transition-colors" 
                        />
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setNewPost({...newPost, media_urls: newPost.media_urls.filter((_, i) => i !== index)});
                        }}
                        className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <Button onClick={createPost} className="bg-swave-primary hover:bg-swave-primary-glow">
            <Plus className="w-4 h-4 mr-2" />
            Create Post
          </Button>
        </CardContent>
      </Card>

      {/* View Toggle & Filters */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <Button
            variant={contentView === 'calendar' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setContentView('calendar')}
            className={contentView === 'calendar' ? 'bg-swave-primary' : 'border-swave-border'}
          >
            <Grid className="w-4 h-4 mr-1" />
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
        <Select value={contentFilter} onValueChange={setContentFilter}>
          <SelectTrigger className="w-40 bg-swave-bg border-swave-border">
            <SelectValue placeholder="Filter" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Posts</SelectItem>
            <SelectItem value="draft">Drafts</SelectItem>
            <SelectItem value="pending_review">Pending</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="scheduled">Scheduled</SelectItem>
            <SelectItem value="published">Published</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Status Legend */}
      <div className="flex flex-wrap gap-3 text-xs mb-4">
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
            setNewPost({...newPost, scheduled_date: date.toISOString().slice(0, 16)});
          }}
          onPostClick={(post) => setEditingPost(post)}
        />
      )}

      {/* List View */}
      {contentView === 'list' && filteredContent.length > 0 && (
        <div className="grid gap-3">
          {filteredContent.map((post) => {
            const client = clients.find(c => c.id === post.client_id);
            const status = statusConfig[post.status] || statusConfig.draft;
            const platform = platformIcons[post.platform];
            return (
              <Card 
                key={post.id} 
                id={`post-${post.id}`}
                className={`bg-swave-surface border-swave-border cursor-pointer hover:bg-swave-surface-highlight transition-all ${status.border}`}
                onClick={() => setEditingPost(post)}
                data-testid={`content-post-${post.id}`}
              >
                <CardContent className="p-4">
                  <div className="flex flex-col lg:flex-row lg:items-start gap-4">
                    <div className="flex items-start gap-3 flex-1">
                      {platform && (
                        <div className={`w-10 h-10 rounded-lg ${platform.bg} flex items-center justify-center flex-shrink-0`}>
                          {(() => { const Icon = platform.icon; return <Icon className={`w-5 h-5 ${platform.color}`} />; })()}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <h4 className="font-semibold text-sm">{post.title}</h4>
                          <span className={`text-xs px-2 py-0.5 rounded-full ${status.bg} ${status.text} font-medium`}>
                            {status.label}
                          </span>
                        </div>
                        <p className="text-xs text-swave-text-muted mb-2">
                          Client: {client?.business_name || 'Unknown'}
                          {post.scheduled_date && ` • Scheduled: ${new Date(post.scheduled_date).toLocaleDateString()}`}
                        </p>
                        <p className="text-sm text-swave-text-muted line-clamp-2">{post.content}</p>
                        {post.client_feedback && (
                          <div className="mt-2 p-2 bg-yellow-500/10 rounded text-xs border border-yellow-500/20">
                            <span className="text-yellow-500 font-medium">Client Feedback:</span> {post.client_feedback}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
                      <Select onValueChange={(value) => updatePostStatus(post.id, value)}>
                        <SelectTrigger className="w-32 h-8 bg-swave-bg border-swave-border text-xs">
                          <SelectValue placeholder="Update" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="draft">Draft</SelectItem>
                          <SelectItem value="pending_review">Send for Review</SelectItem>
                          <SelectItem value="approved">Approved</SelectItem>
                          <SelectItem value="scheduled">Schedule</SelectItem>
                          <SelectItem value="published">Published</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button variant="ghost" size="sm" className="h-8" onClick={(e) => { e.stopPropagation(); setEditingPost(post); }}>
                        <Edit className="w-4 h-4 text-blue-500" />
                      </Button>
                      <Button variant="ghost" size="sm" className="h-8" onClick={(e) => { e.stopPropagation(); deletePost(post.id); }}>
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Empty state for list view */}
      {contentView === 'list' && filteredContent.length === 0 && (
        <Card className="bg-swave-surface border-swave-border">
          <CardContent className="p-8 text-center">
            <FileText className="w-12 h-12 text-swave-text-muted mx-auto mb-4" />
            <p className="text-swave-text-muted">No content posts yet. Create your first post above!</p>
          </CardContent>
        </Card>
      )}

      {/* Edit Post Modal */}
      {editingPost && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setEditingPost(null)}>
          <div className="bg-swave-surface border border-swave-border rounded-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()} data-testid="edit-post-modal">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-outfit font-semibold text-lg">Edit Content Post</h3>
              <Button variant="ghost" size="sm" onClick={() => setEditingPost(null)}>
                <X className="w-4 h-4" />
              </Button>
            </div>
            
            <div className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs">Client</Label>
                  <Select 
                    value={editingPost.client_id} 
                    onValueChange={(v) => setEditingPost({...editingPost, client_id: v})}
                  >
                    <SelectTrigger className="bg-swave-bg border-swave-border mt-1">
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
                  <Label className="text-xs">Platform</Label>
                  <Select 
                    value={editingPost.platform} 
                    onValueChange={(v) => setEditingPost({...editingPost, platform: v})}
                  >
                    <SelectTrigger className="bg-swave-bg border-swave-border mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="instagram">Instagram</SelectItem>
                      <SelectItem value="facebook">Facebook</SelectItem>
                      <SelectItem value="tiktok">TikTok</SelectItem>
                      <SelectItem value="twitter">Twitter/X</SelectItem>
                      <SelectItem value="linkedin">LinkedIn</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div>
                <Label className="text-xs">Title</Label>
                <Input 
                  value={editingPost.title || ''}
                  onChange={(e) => setEditingPost({...editingPost, title: e.target.value})}
                  className="bg-swave-bg border-swave-border mt-1"
                  placeholder="Post title"
                />
              </div>
              
              <div>
                <Label className="text-xs">Content</Label>
                <Textarea 
                  value={editingPost.content || ''}
                  onChange={(e) => setEditingPost({...editingPost, content: e.target.value})}
                  className="bg-swave-bg border-swave-border mt-1"
                  rows={5}
                  placeholder="Post content/caption"
                />
              </div>
              
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs">Status</Label>
                  <Select 
                    value={editingPost.status} 
                    onValueChange={(v) => setEditingPost({...editingPost, status: v})}
                  >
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
                      onDateChange={(date) => setEditingPost({...editingPost, scheduled_date: date ? date.toISOString().split('T')[0] : ''})}
                      placeholder="Select date"
                      minDate={new Date()}
                    />
                  </div>
                </div>
              </div>
              
              <div>
                <Label className="text-xs">Hashtags</Label>
                <Input 
                  value={editingPost.hashtags || ''}
                  onChange={(e) => setEditingPost({...editingPost, hashtags: e.target.value})}
                  className="bg-swave-bg border-swave-border mt-1"
                  placeholder="#hashtag1 #hashtag2"
                />
              </div>
              
              {editingPost.client_feedback && (
                <div className="p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
                  <p className="text-xs text-yellow-500 font-medium mb-1">Client Feedback:</p>
                  <p className="text-sm">{editingPost.client_feedback}</p>
                </div>
              )}
              
              {/* Media Upload & Preview */}
              <div>
                <Label className="text-xs mb-2 block">Media</Label>
                
                {/* Current Media */}
                {editingPost.media_urls?.length > 0 && (
                  <div className="flex gap-2 flex-wrap mb-3">
                    {editingPost.media_urls.filter(item => item).map((item, idx) => {
                      // Handle both object format {url, is_video} and string format
                      const mediaUrl = typeof item === 'object' ? item.url : item;
                      const isVideo = typeof item === 'object' 
                        ? item.is_video 
                        : (typeof mediaUrl === 'string' && /\.(mp4|mov|webm|avi|mpeg)$/i.test(mediaUrl));
                      
                      return (
                        <div key={idx} className="relative group">
                          {isVideo ? (
                            <VideoThumbnail
                              src={mediaUrl}
                              onClick={() => setPreviewMedia({ url: mediaUrl, isVideo: true })}
                              showRemove={false}
                            />
                          ) : (
                            <div 
                              className="w-20 h-20 rounded-lg overflow-hidden bg-swave-bg border border-swave-border hover:border-swave-primary transition-colors cursor-pointer"
                              onClick={() => setPreviewMedia({ url: mediaUrl, isVideo: false })}
                            >
                              <img src={mediaUrl} alt="" className="w-full h-full object-cover" />
                            </div>
                          )}
                          {/* Remove button */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              const newMediaUrls = editingPost.media_urls.filter((_, i) => i !== idx);
                              setEditingPost({...editingPost, media_urls: newMediaUrls});
                            }}
                            className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 hover:bg-red-600 rounded-full flex items-center justify-center text-white text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
                
                {/* Add Media Button */}
                <div className="flex gap-2">
                  <input 
                    type="file" 
                    accept="image/*,video/*" 
                    multiple 
                    id="edit-media-upload" 
                    className="hidden"
                    onChange={async (e) => {
                      const files = e.target.files;
                      if (!files || files.length === 0) return;
                      
                      const currentMedia = [...(editingPost.media_urls || [])];
                      
                      for (const file of files) {
                        try {
                          const formData = new FormData();
                          formData.append('file', file);
                          
                          const res = await axios.post(`${API_URL}/upload/media`, formData, {
                            headers: { 'Content-Type': 'multipart/form-data' }
                          });
                          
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
                  <label 
                    htmlFor="edit-media-upload" 
                    className="flex items-center gap-2 px-4 py-2 rounded-lg border border-dashed border-swave-border hover:border-swave-primary hover:bg-swave-primary/5 cursor-pointer transition-all"
                  >
                    <Upload className="w-4 h-4 text-swave-text-muted" />
                    <span className="text-sm text-swave-text-muted">Add Media</span>
                  </label>
                  
                  {editingPost.media_urls?.length > 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setEditingPost({...editingPost, media_urls: []})}
                      className="text-red-500 hover:text-red-400 hover:bg-red-500/10"
                    >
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
                      // Convert media_urls to strings if they're objects
                      const mediaUrls = (editingPost.media_urls || []).map(m => 
                        typeof m === 'string' ? m : m.url
                      ).filter(Boolean);
                      
                      await axios.put(`${API_URL}/admin/content/${editingPost.id}`, {
                        ...editingPost,
                        media_urls: mediaUrls
                      });
                      toast.success('Post updated!');
                      loadAllData();
                      setEditingPost(null);
                    } catch (err) {
                      toast.error('Failed to update post');
                    }
                  }} 
                  className="flex-1 bg-swave-primary hover:bg-swave-primary-glow"
                >
                  Save Changes
                </Button>
                <Button variant="outline" onClick={() => setEditingPost(null)} className="border-swave-border">
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Media Preview Modal */}
      {previewMedia && (
        <div 
          className="fixed inset-0 bg-black/90 backdrop-blur-sm flex items-center justify-center z-[60] p-4" 
          onClick={() => setPreviewMedia(null)}
        >
          <div className="relative max-w-4xl max-h-[90vh] w-full" onClick={(e) => e.stopPropagation()}>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => setPreviewMedia(null)}
              className="absolute -top-12 right-0 text-white hover:bg-white/20 z-10"
            >
              <X className="w-6 h-6" />
              <span className="ml-2">Close</span>
            </Button>
            
            {previewMedia.isVideo ? (
              <div className="bg-black rounded-xl overflow-hidden">
                <video 
                  src={previewMedia.url} 
                  controls 
                  autoPlay
                  playsInline
                  className="w-full max-h-[80vh] object-contain"
                  controlsList="nodownload"
                >
                  Your browser does not support the video tag.
                </video>
                <div className="p-3 bg-swave-surface border-t border-swave-border">
                  <p className="text-xs text-swave-text-muted truncate">
                    <Video className="w-3 h-3 inline mr-1" />
                    {previewMedia.url.split('/').pop()}
                  </p>
                </div>
              </div>
            ) : (
              <div className="bg-swave-surface rounded-xl overflow-hidden">
                <img 
                  src={previewMedia.url} 
                  alt="Preview" 
                  className="w-full max-h-[80vh] object-contain"
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
