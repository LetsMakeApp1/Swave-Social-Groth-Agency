import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  User, Mail, Phone, Building2, Globe, MapPin, Camera,
  Loader2, Save, ArrowLeft, CheckCircle2, Instagram, 
  Facebook, Twitter, Linkedin, ExternalLink
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';
const SWAVE_LOGO = "https://customer-assets.emergentagent.com/job_growth-machine-5/artifacts/0ntbl5nr_IMG_2665.jpeg";

const tierConfig = {
  starter: { label: 'Starter', color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/30' },
  growth: { label: 'Growth', color: 'text-purple-400', bg: 'bg-purple-500/10', border: 'border-purple-500/30' },
  scale: { label: 'Scale', color: 'text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/30' },
};

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const fileInputRef = useRef(null);
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [profile, setProfile] = useState({
    business_name: '',
    email: '',
    phone: '',
    website: '',
    address: '',
    bio: '',
    avatar_url: '',
    tier: 'starter',
    social_links: {
      instagram: '',
      facebook: '',
      twitter: '',
      linkedin: ''
    }
  });

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/login');
      return;
    }
    if (isAuthenticated) {
      fetchProfile();
    }
  }, [authLoading, isAuthenticated, navigate]);

  const fetchProfile = async () => {
    try {
      const response = await axios.get(`${API_URL}/profile`);
      setProfile({
        business_name: response.data.business_name || '',
        email: response.data.email || '',
        phone: response.data.phone || '',
        website: response.data.website || '',
        address: response.data.address || '',
        bio: response.data.bio || '',
        avatar_url: response.data.avatar_url || '',
        tier: response.data.tier || 'starter',
        social_links: response.data.social_links || {
          instagram: '',
          facebook: '',
          twitter: '',
          linkedin: ''
        }
      });
    } catch (error) {
      console.error('Failed to fetch profile:', error);
      toast.error('Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await axios.put(`${API_URL}/profile`, {
        business_name: profile.business_name,
        phone: profile.phone,
        website: profile.website,
        address: profile.address,
        bio: profile.bio,
        social_links: profile.social_links
      });
      toast.success('Profile updated successfully!');
    } catch (error) {
      console.error('Failed to save profile:', error);
      toast.error(error.response?.data?.detail || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('Please upload an image file (JPEG, PNG, GIF, or WebP)');
      return;
    }

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be less than 5MB');
      return;
    }

    setUploadingAvatar(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await axios.post(`${API_URL}/profile/avatar`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setProfile(prev => ({ ...prev, avatar_url: response.data.avatar_url }));
      toast.success('Avatar updated!');
    } catch (error) {
      console.error('Failed to upload avatar:', error);
      toast.error(error.response?.data?.detail || 'Failed to upload avatar');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const updateSocialLink = (platform, value) => {
    setProfile(prev => ({
      ...prev,
      social_links: {
        ...prev.social_links,
        [platform]: value
      }
    }));
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-swave-bg flex items-center justify-center">
        <Loader2 className="w-12 h-12 animate-spin text-swave-primary" />
      </div>
    );
  }

  const tier = tierConfig[profile.tier] || tierConfig.starter;

  return (
    <div className="min-h-screen bg-swave-bg">
      {/* Header */}
      <header className="border-b border-swave-border sticky top-0 z-40 bg-swave-bg/80 backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => navigate('/dashboard')}
              className="text-swave-text-muted hover:text-white"
              data-testid="back-to-dashboard"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Dashboard
            </Button>
          </div>
          <Link to="/" className="flex items-center gap-2">
            <img src={SWAVE_LOGO} alt="SWAVE" className="h-8 w-8 object-contain" />
            <span className="font-outfit font-bold text-lg text-white hidden sm:block">SWAVE</span>
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {/* Page Header */}
          <div className="mb-8">
            <h1 className="font-outfit text-2xl md:text-3xl font-bold mb-2" data-testid="profile-title">
              My Profile
            </h1>
            <p className="text-swave-text-muted">
              Manage your business information and account settings
            </p>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            {/* Left Column - Avatar & Quick Info */}
            <div className="lg:col-span-1 space-y-6">
              {/* Avatar Card */}
              <Card className="bg-swave-surface border-swave-border">
                <CardContent className="p-6 text-center">
                  <div 
                    className="relative w-32 h-32 mx-auto mb-4 cursor-pointer group"
                    onClick={handleAvatarClick}
                    data-testid="avatar-upload-trigger"
                  >
                    {profile.avatar_url ? (
                      <img 
                        src={profile.avatar_url} 
                        alt="Avatar" 
                        className="w-full h-full rounded-full object-cover border-4 border-swave-border"
                      />
                    ) : (
                      <div className="w-full h-full rounded-full bg-gradient-to-br from-swave-primary to-swave-secondary flex items-center justify-center">
                        <span className="text-4xl font-bold text-white">
                          {profile.business_name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || 'U'}
                        </span>
                      </div>
                    )}
                    <div className="absolute inset-0 rounded-full bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      {uploadingAvatar ? (
                        <Loader2 className="w-8 h-8 text-white animate-spin" />
                      ) : (
                        <Camera className="w-8 h-8 text-white" />
                      )}
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarUpload}
                      className="hidden"
                      data-testid="avatar-file-input"
                    />
                  </div>
                  <h3 className="font-outfit font-semibold text-lg mb-1">
                    {profile.business_name || 'Your Business'}
                  </h3>
                  <p className="text-sm text-swave-text-muted mb-3">{profile.email}</p>
                  <Badge className={`${tier.bg} ${tier.color} ${tier.border}`}>
                    {tier.label} Plan
                  </Badge>
                </CardContent>
              </Card>

              {/* Quick Stats */}
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader className="pb-2">
                  <CardTitle className="font-outfit text-sm text-swave-text-muted">Account Status</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-swave-success" />
                    <span className="text-sm">Email Verified</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-swave-success" />
                    <span className="text-sm">Account Active</span>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Right Column - Profile Form */}
            <div className="lg:col-span-2 space-y-6">
              {/* Business Information */}
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader>
                  <CardTitle className="font-outfit text-base flex items-center gap-2">
                    <Building2 className="w-5 h-5 text-swave-primary" />
                    Business Information
                  </CardTitle>
                  <CardDescription>Your business details visible to the SWAVE team</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="business_name">Business Name</Label>
                      <Input
                        id="business_name"
                        value={profile.business_name}
                        onChange={(e) => setProfile(prev => ({ ...prev, business_name: e.target.value }))}
                        className="input-swave mt-1"
                        placeholder="Your Business Name"
                        data-testid="business-name-input"
                      />
                    </div>
                    <div>
                      <Label htmlFor="phone">Phone Number</Label>
                      <div className="relative mt-1">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-swave-text-muted" />
                        <Input
                          id="phone"
                          value={profile.phone}
                          onChange={(e) => setProfile(prev => ({ ...prev, phone: e.target.value }))}
                          className="input-swave pl-10"
                          placeholder="+1 (758) 000-0000"
                          data-testid="phone-input"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="email">Email Address</Label>
                    <div className="relative mt-1">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-swave-text-muted" />
                      <Input
                        id="email"
                        value={profile.email}
                        disabled
                        className="input-swave pl-10 opacity-60"
                        data-testid="email-input"
                      />
                    </div>
                    <p className="text-xs text-swave-text-muted mt-1">Contact support to change your email</p>
                  </div>

                  <div>
                    <Label htmlFor="website">Website</Label>
                    <div className="relative mt-1">
                      <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-swave-text-muted" />
                      <Input
                        id="website"
                        value={profile.website}
                        onChange={(e) => setProfile(prev => ({ ...prev, website: e.target.value }))}
                        className="input-swave pl-10"
                        placeholder="https://yourbusiness.com"
                        data-testid="website-input"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="address">Business Address</Label>
                    <div className="relative mt-1">
                      <MapPin className="absolute left-3 top-3 w-4 h-4 text-swave-text-muted" />
                      <Input
                        id="address"
                        value={profile.address}
                        onChange={(e) => setProfile(prev => ({ ...prev, address: e.target.value }))}
                        className="input-swave pl-10"
                        placeholder="123 Main St, Castries, St. Lucia"
                        data-testid="address-input"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="bio">About Your Business</Label>
                    <Textarea
                      id="bio"
                      value={profile.bio}
                      onChange={(e) => setProfile(prev => ({ ...prev, bio: e.target.value }))}
                      className="input-swave mt-1 min-h-[100px]"
                      placeholder="Tell us about your business, services, and what makes you unique..."
                      data-testid="bio-input"
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Social Media Links */}
              <Card className="bg-swave-surface border-swave-border">
                <CardHeader>
                  <CardTitle className="font-outfit text-base flex items-center gap-2">
                    <ExternalLink className="w-5 h-5 text-swave-secondary" />
                    Social Media Links
                  </CardTitle>
                  <CardDescription>Connect your social profiles for better marketing</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <Label className="flex items-center gap-2">
                        <Instagram className="w-4 h-4 text-pink-500" />
                        Instagram
                      </Label>
                      <Input
                        value={profile.social_links?.instagram || ''}
                        onChange={(e) => updateSocialLink('instagram', e.target.value)}
                        className="input-swave mt-1"
                        placeholder="@yourbusiness"
                        data-testid="instagram-input"
                      />
                    </div>
                    <div>
                      <Label className="flex items-center gap-2">
                        <Facebook className="w-4 h-4 text-blue-500" />
                        Facebook
                      </Label>
                      <Input
                        value={profile.social_links?.facebook || ''}
                        onChange={(e) => updateSocialLink('facebook', e.target.value)}
                        className="input-swave mt-1"
                        placeholder="facebook.com/yourbusiness"
                        data-testid="facebook-input"
                      />
                    </div>
                    <div>
                      <Label className="flex items-center gap-2">
                        <Twitter className="w-4 h-4 text-sky-500" />
                        X (Twitter)
                      </Label>
                      <Input
                        value={profile.social_links?.twitter || ''}
                        onChange={(e) => updateSocialLink('twitter', e.target.value)}
                        className="input-swave mt-1"
                        placeholder="@yourbusiness"
                        data-testid="twitter-input"
                      />
                    </div>
                    <div>
                      <Label className="flex items-center gap-2">
                        <Linkedin className="w-4 h-4 text-blue-600" />
                        LinkedIn
                      </Label>
                      <Input
                        value={profile.social_links?.linkedin || ''}
                        onChange={(e) => updateSocialLink('linkedin', e.target.value)}
                        className="input-swave mt-1"
                        placeholder="linkedin.com/company/yourbusiness"
                        data-testid="linkedin-input"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Save Button */}
              <div className="flex justify-end gap-3">
                <Button
                  variant="outline"
                  onClick={() => navigate('/dashboard')}
                  className="border-swave-border"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSave}
                  disabled={saving}
                  className="bg-swave-secondary hover:bg-swave-secondary-glow shadow-glow-orange"
                  data-testid="save-profile-btn"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4 mr-2" />
                      Save Changes
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
