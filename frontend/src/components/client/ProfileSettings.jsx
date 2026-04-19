// ProfileSettings.jsx - Client profile and avatar management
import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User, Camera, Upload, Link2, Instagram, Facebook, Twitter, Music,
  Loader2, Check, X, ExternalLink, Globe, Mail, Phone, MapPin, FileText
} from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Badge } from '../ui/badge';
import { toast } from 'sonner';
import axios from 'axios';
import { ConnectedAccounts } from './ConnectedAccounts';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

const socialPlatforms = [
  { id: 'instagram', name: 'Instagram', icon: Instagram, color: 'text-pink-500', baseUrl: 'https://instagram.com/' },
  { id: 'facebook', name: 'Facebook', icon: Facebook, color: 'text-blue-500', baseUrl: 'https://facebook.com/' },
  { id: 'twitter', name: 'Twitter/X', icon: Twitter, color: 'text-sky-500', baseUrl: 'https://twitter.com/' },
  { id: 'tiktok', name: 'TikTok', icon: Music, color: 'text-white', baseUrl: 'https://tiktok.com/@' },
];

export default function ProfileSettings({ user, profile, onClose, onProfileUpdate }) {
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [avatarMethod, setAvatarMethod] = useState('upload'); // 'upload' or 'link'
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url || user?.avatar_url || '');
  const [socialLinkUrl, setSocialLinkUrl] = useState('');
  const fileInputRef = useRef(null);
  
  const [formData, setFormData] = useState({
    business_name: profile?.business_name || user?.business_name || '',
    phone: profile?.phone || user?.phone || '',
    website: profile?.website || '',
    address: profile?.address || '',
    bio: profile?.bio || '',
    social_links: profile?.social_links || {}
  });

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('Please select a valid image (JPEG, PNG, GIF, or WebP)');
      return;
    }

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image is too large. Maximum size is 5MB');
      return;
    }

    setUploading(true);
    const formDataUpload = new FormData();
    formDataUpload.append('file', file);

    try {
      const response = await axios.post(`${API_URL}/profile/avatar`, formDataUpload, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      setAvatarUrl(response.data.avatar_url);
      toast.success('Avatar uploaded successfully!');
      onProfileUpdate?.();
    } catch (error) {
      console.error('Upload error:', error);
      toast.error(error.response?.data?.detail || 'Failed to upload avatar');
    } finally {
      setUploading(false);
    }
  };

  const handleLinkAvatar = async () => {
    if (!socialLinkUrl.trim()) {
      toast.error('Please enter a social media profile URL');
      return;
    }

    setLoading(true);
    try {
      // Update profile with the avatar URL
      await axios.put(`${API_URL}/profile`, {
        avatar_url: socialLinkUrl
      });
      
      setAvatarUrl(socialLinkUrl);
      toast.success('Avatar linked successfully!');
      onProfileUpdate?.();
    } catch (error) {
      console.error('Link error:', error);
      toast.error(error.response?.data?.detail || 'Failed to link avatar');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    setLoading(true);
    try {
      await axios.put(`${API_URL}/profile`, formData);
      toast.success('Profile updated successfully!');
      onProfileUpdate?.();
      onClose?.();
    } catch (error) {
      console.error('Save error:', error);
      toast.error(error.response?.data?.detail || 'Failed to save profile');
    } finally {
      setLoading(false);
    }
  };

  const currentAvatar = avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.business_name || 'User')}&background=7B61FF&color=fff&size=200`;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
      onClick={(e) => e.target === e.currentTarget && onClose?.()}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-swave-surface border border-swave-border rounded-xl sm:rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden"
        data-testid="profile-settings-modal"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-3 sm:p-4 border-b border-swave-border">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-swave-primary/20 flex items-center justify-center">
              <User className="w-4 h-4 sm:w-5 sm:h-5 text-swave-primary" />
            </div>
            <div>
              <h2 className="font-outfit font-bold text-base sm:text-lg">Profile Settings</h2>
              <p className="text-xs sm:text-sm text-swave-text-muted">Manage your profile and avatar</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 sm:p-2 hover:bg-swave-bg rounded-lg transition-colors"
            data-testid="close-profile-settings"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-3 sm:p-6 overflow-y-auto max-h-[calc(90vh-140px)] space-y-4 sm:space-y-6">
          {/* Avatar Section */}
          <Card className="bg-swave-bg border-swave-border">
            <CardHeader className="pb-2 sm:pb-4">
              <CardTitle className="text-sm sm:text-base flex items-center gap-2">
                <Camera className="w-4 h-4 text-swave-primary" />
                Profile Avatar
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm">
                Upload an image or link from your social media
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 sm:space-y-4">
              {/* Current Avatar Preview */}
              <div className="flex items-center gap-3 sm:gap-4">
                <div className="relative">
                  <img
                    src={currentAvatar}
                    alt="Profile avatar"
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover border-2 border-swave-primary/30"
                    onError={(e) => {
                      e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.business_name || 'User')}&background=7B61FF&color=fff&size=200`;
                    }}
                  />
                  {uploading && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full">
                      <Loader2 className="w-5 h-5 sm:w-6 sm:h-6 animate-spin text-white" />
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <p className="font-medium text-sm sm:text-base">{user?.business_name}</p>
                  <p className="text-xs sm:text-sm text-swave-text-muted">{user?.email}</p>
                  {avatarUrl && (
                    <Badge className="mt-1 bg-green-500/20 text-green-400 text-xs">
                      <Check className="w-3 h-3 mr-1" />
                      Avatar set
                    </Badge>
                  )}
                </div>
              </div>

              {/* Method Toggle */}
              <div className="flex gap-2">
                <Button
                  variant={avatarMethod === 'upload' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setAvatarMethod('upload')}
                  className={`flex-1 text-xs sm:text-sm ${avatarMethod === 'upload' ? 'bg-swave-primary' : 'border-swave-border'}`}
                  data-testid="avatar-method-upload"
                >
                  <Upload className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                  Upload Image
                </Button>
                <Button
                  variant={avatarMethod === 'link' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setAvatarMethod('link')}
                  className={`flex-1 text-xs sm:text-sm ${avatarMethod === 'link' ? 'bg-swave-primary' : 'border-swave-border'}`}
                  data-testid="avatar-method-link"
                >
                  <Link2 className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                  Link from Social
                </Button>
              </div>

              {/* Upload Option */}
              {avatarMethod === 'upload' && (
                <div className="space-y-2 sm:space-y-3">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/gif,image/webp"
                    onChange={handleFileUpload}
                    className="hidden"
                    data-testid="avatar-file-input"
                  />
                  <Button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    variant="outline"
                    className="w-full border-dashed border-swave-border hover:border-swave-primary h-auto py-4 sm:py-6"
                    data-testid="avatar-upload-btn"
                  >
                    {uploading ? (
                      <Loader2 className="w-5 h-5 sm:w-6 sm:h-6 animate-spin" />
                    ) : (
                      <div className="text-center">
                        <Camera className="w-6 h-6 sm:w-8 sm:h-8 mx-auto mb-1 sm:mb-2 text-swave-text-muted" />
                        <p className="text-xs sm:text-sm font-medium">Click to upload</p>
                        <p className="text-[10px] sm:text-xs text-swave-text-muted mt-1">JPEG, PNG, GIF, WebP (max 5MB)</p>
                      </div>
                    )}
                  </Button>
                </div>
              )}

              {/* Link Option */}
              {avatarMethod === 'link' && (
                <div className="space-y-2 sm:space-y-3">
                  <p className="text-xs sm:text-sm text-swave-text-muted">
                    Enter a direct URL to your profile picture or paste your social media profile URL:
                  </p>
                  <div className="flex gap-2">
                    <Input
                      placeholder="https://instagram.com/yourprofile or direct image URL"
                      value={socialLinkUrl}
                      onChange={(e) => setSocialLinkUrl(e.target.value)}
                      className="bg-swave-surface border-swave-border text-sm"
                      data-testid="avatar-link-input"
                    />
                    <Button
                      onClick={handleLinkAvatar}
                      disabled={loading || !socialLinkUrl.trim()}
                      className="bg-swave-primary hover:bg-swave-primary/80 text-xs sm:text-sm"
                      data-testid="avatar-link-btn"
                    >
                      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Link'}
                    </Button>
                  </div>
                  
                  {/* Quick social links */}
                  <div className="flex flex-wrap gap-2 pt-1 sm:pt-2">
                    {socialPlatforms.map((platform) => (
                      <button
                        key={platform.id}
                        onClick={() => setSocialLinkUrl(platform.baseUrl)}
                        className={`flex items-center gap-1 px-2 py-1 rounded-lg bg-swave-surface border border-swave-border hover:border-swave-primary/50 text-xs transition-colors`}
                      >
                        <platform.icon className={`w-3 h-3 ${platform.color}`} />
                        <span>{platform.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Business Info */}
          <Card className="bg-swave-bg border-swave-border">
            <CardHeader className="pb-2 sm:pb-4">
              <CardTitle className="text-sm sm:text-base flex items-center gap-2">
                <FileText className="w-4 h-4 text-swave-secondary" />
                Business Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 sm:space-y-4">
              <div className="grid sm:grid-cols-2 gap-3 sm:gap-4">
                <div>
                  <label className="text-xs sm:text-sm text-swave-text-muted mb-1 block">Business Name</label>
                  <Input
                    value={formData.business_name}
                    onChange={(e) => setFormData({ ...formData, business_name: e.target.value })}
                    className="bg-swave-surface border-swave-border text-sm"
                    placeholder="Your business name"
                    data-testid="profile-business-name"
                  />
                </div>
                <div>
                  <label className="text-xs sm:text-sm text-swave-text-muted mb-1 block">Phone</label>
                  <Input
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="bg-swave-surface border-swave-border text-sm"
                    placeholder="+1 (555) 000-0000"
                    data-testid="profile-phone"
                  />
                </div>
              </div>
              
              <div>
                <label className="text-xs sm:text-sm text-swave-text-muted mb-1 block">Website</label>
                <Input
                  value={formData.website}
                  onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                  className="bg-swave-surface border-swave-border text-sm"
                  placeholder="https://yourbusiness.com"
                  data-testid="profile-website"
                />
              </div>
              
              <div>
                <label className="text-xs sm:text-sm text-swave-text-muted mb-1 block">Address</label>
                <Input
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="bg-swave-surface border-swave-border text-sm"
                  placeholder="123 Business St, City, State"
                  data-testid="profile-address"
                />
              </div>
              
              <div>
                <label className="text-xs sm:text-sm text-swave-text-muted mb-1 block">Bio</label>
                <Textarea
                  value={formData.bio}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                  className="bg-swave-surface border-swave-border text-sm min-h-[80px]"
                  placeholder="Tell us about your business..."
                  data-testid="profile-bio"
                />
              </div>
            </CardContent>
          </Card>

          {/* Connected Accounts */}
          <ConnectedAccounts />
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 sm:gap-3 p-3 sm:p-4 border-t border-swave-border bg-swave-bg/50">
          <Button
            variant="outline"
            onClick={onClose}
            className="border-swave-border text-xs sm:text-sm"
            data-testid="cancel-profile-btn"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSaveProfile}
            disabled={loading}
            className="bg-swave-primary hover:bg-swave-primary/80 text-xs sm:text-sm"
            data-testid="save-profile-btn"
          >
            {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Check className="w-4 h-4 mr-2" />}
            Save Changes
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}
