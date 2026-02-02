// ClientOnboardingForm.jsx - Secure multi-step onboarding form
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Shield, Lock, CheckCircle2, ChevronRight, ChevronLeft, Loader2,
  Building2, Palette, Target, Users, Instagram, Facebook, Youtube,
  Twitter, Linkedin, Music2, Eye, EyeOff, Upload, X, AlertTriangle,
  FileText, Sparkles, Send, Info, Globe, Hash, Clock, Image as ImageIcon
} from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';
import { Progress } from '../ui/progress';
import { toast } from 'sonner';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

// Platform configurations
const PLATFORMS = [
  { id: 'instagram', name: 'Instagram', icon: Instagram, color: 'from-pink-500 to-purple-500' },
  { id: 'facebook', name: 'Facebook', icon: Facebook, color: 'from-blue-600 to-blue-500' },
  { id: 'tiktok', name: 'TikTok', icon: Music2, color: 'from-black to-gray-800' },
  { id: 'youtube', name: 'YouTube', icon: Youtube, color: 'from-red-600 to-red-500' },
  { id: 'linkedin', name: 'LinkedIn', icon: Linkedin, color: 'from-blue-700 to-blue-600' },
  { id: 'twitter', name: 'X (Twitter)', icon: Twitter, color: 'from-gray-900 to-black' }
];

const INDUSTRIES = [
  'Beauty & Wellness', 'Fashion & Apparel', 'Food & Beverage', 'Health & Fitness',
  'Real Estate', 'E-commerce', 'Professional Services', 'Entertainment',
  'Education', 'Technology', 'Travel & Hospitality', 'Other'
];

const BRAND_VOICES = [
  { id: 'professional', label: 'Professional', desc: 'Formal, authoritative, trustworthy' },
  { id: 'casual', label: 'Casual & Friendly', desc: 'Approachable, conversational, warm' },
  { id: 'playful', label: 'Playful & Fun', desc: 'Energetic, humorous, engaging' },
  { id: 'luxury', label: 'Luxury & Premium', desc: 'Sophisticated, exclusive, elegant' },
  { id: 'inspirational', label: 'Inspirational', desc: 'Motivating, empowering, uplifting' }
];

const POSTING_FREQUENCIES = [
  '1-2 times per week',
  '3-5 times per week',
  'Daily',
  'Multiple times daily'
];

const CONTENT_PILLARS = [
  'Educational/Tips', 'Behind the Scenes', 'Product Showcases', 'Customer Stories',
  'Industry News', 'Motivational/Quotes', 'Promotions/Offers', 'Team Highlights',
  'User Generated Content', 'Tutorials/How-To'
];

// Step components
const steps = [
  { id: 'brand', title: 'Brand Profile', icon: Building2, description: 'Tell us about your brand' },
  { id: 'accounts', title: 'Social Accounts', icon: Globe, description: 'Connect your platforms' },
  { id: 'content', title: 'Content Strategy', icon: FileText, description: 'Your content preferences' },
  { id: 'review', title: 'Review & Submit', icon: Send, description: 'Confirm your information' }
];

export default function ClientOnboardingForm({ onComplete, onSkip }) {
  const [currentStep, setCurrentStep] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showPassword, setShowPassword] = useState({});
  
  // Form data
  const [brandProfile, setBrandProfile] = useState({
    brand_name: '',
    tagline: '',
    primary_color: '#FF6B6B',
    secondary_color: '#4ECDC4',
    brand_voice: '',
    target_audience: '',
    industry: '',
    unique_selling_point: ''
  });
  
  const [socialAccounts, setSocialAccounts] = useState([]);
  const [newAccount, setNewAccount] = useState({
    platform: '',
    username: '',
    profile_url: '',
    account_type: 'business',
    email: '',
    password: '',
    phone: '',
    two_factor_backup: '',
    notes: ''
  });
  
  const [contentPrefs, setContentPrefs] = useState({
    posting_frequency: '3-5 times per week',
    best_posting_times: [],
    content_pillars: [],
    hashtag_strategy: '',
    competitor_accounts: [],
    content_dos: [],
    content_donts: [],
    approval_preference: 'review_all'
  });
  
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [competitorInput, setCompetitorInput] = useState('');
  
  const token = localStorage.getItem('swave_token');

  // Load existing onboarding data
  useEffect(() => {
    const loadOnboardingData = async () => {
      try {
        const res = await axios.get(`${API_URL}/onboarding/status`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        if (res.data.data) {
          if (res.data.data.brand_profile) {
            setBrandProfile(prev => ({ ...prev, ...res.data.data.brand_profile }));
          }
          if (res.data.data.social_accounts) {
            setSocialAccounts(res.data.data.social_accounts);
          }
          if (res.data.data.content_preferences) {
            setContentPrefs(prev => ({ ...prev, ...res.data.data.content_preferences }));
          }
          if (res.data.data.additional_notes) {
            setAdditionalNotes(res.data.data.additional_notes);
          }
        }
      } catch (error) {
        console.error('Failed to load onboarding data:', error);
      } finally {
        setLoading(false);
      }
    };
    
    loadOnboardingData();
  }, [token]);

  // Save brand profile
  const saveBrandProfile = async () => {
    setSaving(true);
    try {
      await axios.post(`${API_URL}/onboarding/brand-profile`, brandProfile, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Brand profile saved');
      return true;
    } catch (error) {
      toast.error('Failed to save brand profile');
      return false;
    } finally {
      setSaving(false);
    }
  };

  // Add social account
  const addSocialAccount = async () => {
    if (!newAccount.platform || !newAccount.username) {
      toast.error('Please select a platform and enter your username');
      return;
    }
    
    setSaving(true);
    try {
      const res = await axios.post(`${API_URL}/onboarding/social-account`, newAccount, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      // Add to local state
      setSocialAccounts(prev => {
        const filtered = prev.filter(a => a.platform !== newAccount.platform);
        return [...filtered, {
          ...newAccount,
          has_credentials: !!newAccount.password,
          credentials_status: res.data.credentials_stored ? 'stored_securely' : null
        }];
      });
      
      // Reset form
      setNewAccount({
        platform: '',
        username: '',
        profile_url: '',
        account_type: 'business',
        email: '',
        password: '',
        phone: '',
        two_factor_backup: '',
        notes: ''
      });
      
      toast.success(`${res.data.platform} account added securely`);
    } catch (error) {
      toast.error('Failed to add account');
    } finally {
      setSaving(false);
    }
  };

  // Remove social account
  const removeSocialAccount = async (platform) => {
    try {
      await axios.delete(`${API_URL}/onboarding/social-account/${platform}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSocialAccounts(prev => prev.filter(a => a.platform !== platform));
      toast.success('Account removed');
    } catch (error) {
      toast.error('Failed to remove account');
    }
  };

  // Save content preferences
  const saveContentPreferences = async () => {
    setSaving(true);
    try {
      await axios.post(`${API_URL}/onboarding/content-preferences`, contentPrefs, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Content preferences saved');
      return true;
    } catch (error) {
      toast.error('Failed to save content preferences');
      return false;
    } finally {
      setSaving(false);
    }
  };

  // Submit onboarding
  const submitOnboarding = async () => {
    setSaving(true);
    try {
      await axios.post(`${API_URL}/onboarding/submit`, null, {
        headers: { Authorization: `Bearer ${token}` },
        params: { additional_notes: additionalNotes }
      });
      toast.success('Onboarding submitted successfully!');
      onComplete?.();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to submit onboarding');
    } finally {
      setSaving(false);
    }
  };

  // Handle next step
  const handleNext = async () => {
    let success = true;
    
    if (currentStep === 0) {
      success = await saveBrandProfile();
    } else if (currentStep === 2) {
      success = await saveContentPreferences();
    }
    
    if (success && currentStep < steps.length - 1) {
      setCurrentStep(prev => prev + 1);
    }
  };

  // Add competitor
  const addCompetitor = () => {
    if (competitorInput.trim()) {
      setContentPrefs(prev => ({
        ...prev,
        competitor_accounts: [...prev.competitor_accounts, competitorInput.trim()]
      }));
      setCompetitorInput('');
    }
  };

  // Toggle content pillar
  const togglePillar = (pillar) => {
    setContentPrefs(prev => ({
      ...prev,
      content_pillars: prev.content_pillars.includes(pillar)
        ? prev.content_pillars.filter(p => p !== pillar)
        : [...prev.content_pillars, pillar]
    }));
  };

  if (loading) {
    return (
      <div className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-swave-primary" />
      </div>
    );
  }

  const progress = ((currentStep + 1) / steps.length) * 100;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] bg-black/95 overflow-y-auto"
    >
      <div className="min-h-screen py-8 px-4">
        <div className="max-w-4xl mx-auto">
          {/* Security Banner */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-4 bg-gradient-to-r from-green-500/10 to-emerald-500/10 border border-green-500/30 rounded-xl flex items-center gap-3"
          >
            <Shield className="w-6 h-6 text-green-400 flex-shrink-0" />
            <div>
              <p className="text-green-400 font-medium text-sm">Your data is secure</p>
              <p className="text-green-400/70 text-xs">All credentials are encrypted with AES-256 encryption and never stored in plain text.</p>
            </div>
            <Lock className="w-5 h-5 text-green-400/50 ml-auto" />
          </motion.div>

          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="font-outfit text-3xl font-bold mb-2">Complete Your Onboarding</h1>
            <p className="text-swave-text-muted">Help us set up your accounts for success</p>
          </div>

          {/* Progress Steps */}
          <div className="mb-8">
            <div className="flex justify-between items-center mb-4">
              {steps.map((step, index) => (
                <div key={step.id} className="flex items-center">
                  <div 
                    className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                      index <= currentStep 
                        ? 'bg-swave-primary text-white' 
                        : 'bg-swave-surface border border-swave-border text-swave-text-muted'
                    }`}
                  >
                    {index < currentStep ? (
                      <CheckCircle2 className="w-5 h-5" />
                    ) : (
                      <step.icon className="w-5 h-5" />
                    )}
                  </div>
                  {index < steps.length - 1 && (
                    <div className={`w-16 sm:w-24 h-1 mx-2 rounded ${
                      index < currentStep ? 'bg-swave-primary' : 'bg-swave-border'
                    }`} />
                  )}
                </div>
              ))}
            </div>
            <div className="text-center">
              <p className="font-medium">{steps[currentStep].title}</p>
              <p className="text-sm text-swave-text-muted">{steps[currentStep].description}</p>
            </div>
          </div>

          {/* Step Content */}
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
            >
              {/* Step 1: Brand Profile */}
              {currentStep === 0 && (
                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Building2 className="w-5 h-5 text-swave-primary" />
                      Brand Profile
                    </CardTitle>
                    <CardDescription>Tell us about your brand identity</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {/* Brand Name & Tagline */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Brand Name *</Label>
                        <Input
                          value={brandProfile.brand_name}
                          onChange={(e) => setBrandProfile(prev => ({ ...prev, brand_name: e.target.value }))}
                          placeholder="Your business name"
                          className="bg-swave-bg border-swave-border"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Tagline</Label>
                        <Input
                          value={brandProfile.tagline}
                          onChange={(e) => setBrandProfile(prev => ({ ...prev, tagline: e.target.value }))}
                          placeholder="Your brand tagline"
                          className="bg-swave-bg border-swave-border"
                        />
                      </div>
                    </div>

                    {/* Brand Colors */}
                    <div className="space-y-2">
                      <Label>Brand Colors</Label>
                      <div className="flex gap-4">
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={brandProfile.primary_color}
                            onChange={(e) => setBrandProfile(prev => ({ ...prev, primary_color: e.target.value }))}
                            className="w-10 h-10 rounded cursor-pointer"
                          />
                          <span className="text-sm text-swave-text-muted">Primary</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={brandProfile.secondary_color}
                            onChange={(e) => setBrandProfile(prev => ({ ...prev, secondary_color: e.target.value }))}
                            className="w-10 h-10 rounded cursor-pointer"
                          />
                          <span className="text-sm text-swave-text-muted">Secondary</span>
                        </div>
                      </div>
                    </div>

                    {/* Industry */}
                    <div className="space-y-2">
                      <Label>Industry *</Label>
                      <div className="flex flex-wrap gap-2">
                        {INDUSTRIES.map(industry => (
                          <button
                            key={industry}
                            onClick={() => setBrandProfile(prev => ({ ...prev, industry }))}
                            className={`px-3 py-1.5 rounded-full text-sm transition-colors ${
                              brandProfile.industry === industry
                                ? 'bg-swave-primary text-white'
                                : 'bg-swave-bg border border-swave-border hover:border-swave-primary'
                            }`}
                          >
                            {industry}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Brand Voice */}
                    <div className="space-y-2">
                      <Label>Brand Voice *</Label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {BRAND_VOICES.map(voice => (
                          <button
                            key={voice.id}
                            onClick={() => setBrandProfile(prev => ({ ...prev, brand_voice: voice.id }))}
                            className={`p-3 rounded-lg text-left transition-colors ${
                              brandProfile.brand_voice === voice.id
                                ? 'bg-swave-primary/20 border-2 border-swave-primary'
                                : 'bg-swave-bg border border-swave-border hover:border-swave-primary/50'
                            }`}
                          >
                            <p className="font-medium text-sm">{voice.label}</p>
                            <p className="text-xs text-swave-text-muted">{voice.desc}</p>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Target Audience */}
                    <div className="space-y-2">
                      <Label>Target Audience *</Label>
                      <Textarea
                        value={brandProfile.target_audience}
                        onChange={(e) => setBrandProfile(prev => ({ ...prev, target_audience: e.target.value }))}
                        placeholder="Describe your ideal customer (age, interests, location, etc.)"
                        className="bg-swave-bg border-swave-border min-h-[100px]"
                      />
                    </div>

                    {/* USP */}
                    <div className="space-y-2">
                      <Label>What makes you unique?</Label>
                      <Textarea
                        value={brandProfile.unique_selling_point}
                        onChange={(e) => setBrandProfile(prev => ({ ...prev, unique_selling_point: e.target.value }))}
                        placeholder="What sets your business apart from competitors?"
                        className="bg-swave-bg border-swave-border"
                      />
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Step 2: Social Accounts */}
              {currentStep === 1 && (
                <div className="space-y-6">
                  {/* Security Notice */}
                  <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-xl">
                    <div className="flex items-start gap-3">
                      <Info className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-blue-400 font-medium text-sm">Why do we need your credentials?</p>
                        <p className="text-blue-400/70 text-xs mt-1">
                          To post content on your behalf, we need access to your accounts. Your passwords are encrypted 
                          using industry-standard AES-256 encryption and can only be accessed by authorized team members 
                          when setting up your accounts.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Connected Accounts */}
                  {socialAccounts.length > 0 && (
                    <Card className="bg-swave-surface border-swave-border">
                      <CardHeader>
                        <CardTitle className="text-lg">Connected Accounts</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        {socialAccounts.map(account => {
                          const platform = PLATFORMS.find(p => p.id === account.platform);
                          const Icon = platform?.icon || Globe;
                          return (
                            <div key={account.platform} className="flex items-center justify-between p-3 bg-swave-bg rounded-lg">
                              <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${platform?.color || 'from-gray-500 to-gray-600'} flex items-center justify-center`}>
                                  <Icon className="w-5 h-5 text-white" />
                                </div>
                                <div>
                                  <p className="font-medium">{platform?.name || account.platform}</p>
                                  <p className="text-sm text-swave-text-muted">@{account.username}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                {account.has_credentials && (
                                  <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
                                    <Lock className="w-3 h-3 mr-1" />
                                    Secured
                                  </Badge>
                                )}
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => removeSocialAccount(account.platform)}
                                  className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                                >
                                  <X className="w-4 h-4" />
                                </Button>
                              </div>
                            </div>
                          );
                        })}
                      </CardContent>
                    </Card>
                  )}

                  {/* Add New Account */}
                  <Card className="bg-swave-surface border-swave-border">
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Globe className="w-5 h-5 text-swave-primary" />
                        Add Social Account
                      </CardTitle>
                      <CardDescription>Select a platform and enter your account details</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      {/* Platform Selection */}
                      <div className="space-y-2">
                        <Label>Select Platform *</Label>
                        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
                          {PLATFORMS.map(platform => {
                            const isAdded = socialAccounts.some(a => a.platform === platform.id);
                            return (
                              <button
                                key={platform.id}
                                onClick={() => setNewAccount(prev => ({ ...prev, platform: platform.id }))}
                                disabled={isAdded}
                                className={`p-3 rounded-lg flex flex-col items-center gap-2 transition-all ${
                                  isAdded
                                    ? 'opacity-50 cursor-not-allowed bg-swave-bg'
                                    : newAccount.platform === platform.id
                                    ? 'bg-gradient-to-br ' + platform.color + ' text-white scale-105'
                                    : 'bg-swave-bg border border-swave-border hover:border-swave-primary'
                                }`}
                              >
                                <platform.icon className="w-6 h-6" />
                                <span className="text-xs">{platform.name}</span>
                                {isAdded && <CheckCircle2 className="w-3 h-3 text-green-400" />}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {newAccount.platform && (
                        <>
                          {/* Basic Info */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label>Username/Handle *</Label>
                              <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-swave-text-muted">@</span>
                                <Input
                                  value={newAccount.username}
                                  onChange={(e) => setNewAccount(prev => ({ ...prev, username: e.target.value }))}
                                  placeholder="yourusername"
                                  className="bg-swave-bg border-swave-border pl-8"
                                />
                              </div>
                            </div>
                            <div className="space-y-2">
                              <Label>Profile URL</Label>
                              <Input
                                value={newAccount.profile_url}
                                onChange={(e) => setNewAccount(prev => ({ ...prev, profile_url: e.target.value }))}
                                placeholder="https://..."
                                className="bg-swave-bg border-swave-border"
                              />
                            </div>
                          </div>

                          {/* Account Type */}
                          <div className="space-y-2">
                            <Label>Account Type</Label>
                            <div className="flex gap-3">
                              {['personal', 'business', 'creator'].map(type => (
                                <button
                                  key={type}
                                  onClick={() => setNewAccount(prev => ({ ...prev, account_type: type }))}
                                  className={`px-4 py-2 rounded-lg capitalize ${
                                    newAccount.account_type === type
                                      ? 'bg-swave-primary text-white'
                                      : 'bg-swave-bg border border-swave-border'
                                  }`}
                                >
                                  {type}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Credentials Section */}
                          <div className="p-4 bg-yellow-500/5 border border-yellow-500/20 rounded-xl">
                            <div className="flex items-center gap-2 mb-4">
                              <Lock className="w-5 h-5 text-yellow-500" />
                              <span className="font-medium text-yellow-400">Secure Credentials (Optional)</span>
                            </div>
                            <p className="text-xs text-swave-text-muted mb-4">
                              Providing credentials allows us to set up your account faster. All data is encrypted.
                            </p>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div className="space-y-2">
                                <Label>Account Email</Label>
                                <Input
                                  type="email"
                                  value={newAccount.email}
                                  onChange={(e) => setNewAccount(prev => ({ ...prev, email: e.target.value }))}
                                  placeholder="email@example.com"
                                  className="bg-swave-bg border-swave-border"
                                  autoComplete="off"
                                  data-lpignore="true"
                                  data-form-type="other"
                                />
                              </div>
                              <div className="space-y-2">
                                <Label>Password</Label>
                                <div className="relative">
                                  <Input
                                    type={showPassword[newAccount.platform] ? 'text' : 'password'}
                                    value={newAccount.password}
                                    onChange={(e) => setNewAccount(prev => ({ ...prev, password: e.target.value }))}
                                    placeholder="••••••••"
                                    className="bg-swave-bg border-swave-border pr-10"
                                    autoComplete="new-password"
                                    data-lpignore="true"
                                    data-form-type="other"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => setShowPassword(prev => ({ ...prev, [newAccount.platform]: !prev[newAccount.platform] }))}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-swave-text-muted hover:text-white"
                                  >
                                    {showPassword[newAccount.platform] ? <EyeOff className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                                  </button>
                                </div>
                              </div>
                              <div className="space-y-2">
                                <Label>Phone Number</Label>
                                <Input
                                  value={newAccount.phone}
                                  onChange={(e) => setNewAccount(prev => ({ ...prev, phone: e.target.value }))}
                                  placeholder="+1 234 567 8900"
                                  className="bg-swave-bg border-swave-border"
                                  autoComplete="off"
                                />
                              </div>
                              <div className="space-y-2">
                                <Label>2FA Backup Codes</Label>
                                <Input
                                  type={showPassword[`${newAccount.platform}_2fa`] ? 'text' : 'password'}
                                  value={newAccount.two_factor_backup}
                                  onChange={(e) => setNewAccount(prev => ({ ...prev, two_factor_backup: e.target.value }))}
                                  placeholder="Backup codes (if enabled)"
                                  className="bg-swave-bg border-swave-border"
                                  autoComplete="off"
                                  data-lpignore="true"
                                />
                              </div>
                            </div>
                            
                            <div className="mt-4 space-y-2">
                              <Label>Additional Notes</Label>
                              <Textarea
                                value={newAccount.notes}
                                onChange={(e) => setNewAccount(prev => ({ ...prev, notes: e.target.value }))}
                                placeholder="Any special instructions or notes about this account..."
                                className="bg-swave-bg border-swave-border"
                              />
                            </div>
                          </div>

                          {/* Add Button */}
                          <Button
                            onClick={addSocialAccount}
                            disabled={saving || !newAccount.username}
                            className="w-full bg-swave-primary hover:bg-swave-primary-glow"
                          >
                            {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                            Add {PLATFORMS.find(p => p.id === newAccount.platform)?.name} Account
                          </Button>
                        </>
                      )}
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* Step 3: Content Preferences */}
              {currentStep === 2 && (
                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <FileText className="w-5 h-5 text-swave-primary" />
                      Content Strategy
                    </CardTitle>
                    <CardDescription>Help us understand your content preferences</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {/* Posting Frequency */}
                    <div className="space-y-2">
                      <Label>Preferred Posting Frequency</Label>
                      <div className="flex flex-wrap gap-2">
                        {POSTING_FREQUENCIES.map(freq => (
                          <button
                            key={freq}
                            onClick={() => setContentPrefs(prev => ({ ...prev, posting_frequency: freq }))}
                            className={`px-4 py-2 rounded-full text-sm ${
                              contentPrefs.posting_frequency === freq
                                ? 'bg-swave-primary text-white'
                                : 'bg-swave-bg border border-swave-border hover:border-swave-primary'
                            }`}
                          >
                            {freq}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Content Pillars */}
                    <div className="space-y-2">
                      <Label>Content Pillars (Select all that apply)</Label>
                      <div className="flex flex-wrap gap-2">
                        {CONTENT_PILLARS.map(pillar => (
                          <button
                            key={pillar}
                            onClick={() => togglePillar(pillar)}
                            className={`px-3 py-1.5 rounded-full text-sm transition-colors ${
                              contentPrefs.content_pillars.includes(pillar)
                                ? 'bg-swave-secondary text-white'
                                : 'bg-swave-bg border border-swave-border hover:border-swave-secondary'
                            }`}
                          >
                            {pillar}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Hashtag Strategy */}
                    <div className="space-y-2">
                      <Label className="flex items-center gap-2">
                        <Hash className="w-4 h-4" />
                        Hashtag Strategy
                      </Label>
                      <Textarea
                        value={contentPrefs.hashtag_strategy}
                        onChange={(e) => setContentPrefs(prev => ({ ...prev, hashtag_strategy: e.target.value }))}
                        placeholder="Any specific hashtags you want us to use? Or hashtag preferences..."
                        className="bg-swave-bg border-swave-border"
                      />
                    </div>

                    {/* Competitors */}
                    <div className="space-y-2">
                      <Label>Competitor Accounts to Monitor</Label>
                      <div className="flex gap-2">
                        <Input
                          value={competitorInput}
                          onChange={(e) => setCompetitorInput(e.target.value)}
                          placeholder="@competitor"
                          className="bg-swave-bg border-swave-border"
                          onKeyPress={(e) => e.key === 'Enter' && addCompetitor()}
                        />
                        <Button onClick={addCompetitor} variant="outline">Add</Button>
                      </div>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {contentPrefs.competitor_accounts.map((comp, i) => (
                          <Badge key={i} className="bg-swave-bg border border-swave-border">
                            {comp}
                            <button
                              onClick={() => setContentPrefs(prev => ({
                                ...prev,
                                competitor_accounts: prev.competitor_accounts.filter((_, idx) => idx !== i)
                              }))}
                              className="ml-2 text-swave-text-muted hover:text-red-400"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </Badge>
                        ))}
                      </div>
                    </div>

                    {/* Approval Preference */}
                    <div className="space-y-2">
                      <Label>Content Approval Preference</Label>
                      <div className="space-y-2">
                        {[
                          { id: 'review_all', label: 'Review all content before posting', desc: 'You approve every post' },
                          { id: 'trust_team', label: 'Trust the team', desc: 'We post without approval' },
                          { id: 'review_promos_only', label: 'Review promotions only', desc: 'Approve only promotional content' }
                        ].map(option => (
                          <button
                            key={option.id}
                            onClick={() => setContentPrefs(prev => ({ ...prev, approval_preference: option.id }))}
                            className={`w-full p-3 rounded-lg text-left ${
                              contentPrefs.approval_preference === option.id
                                ? 'bg-swave-primary/20 border-2 border-swave-primary'
                                : 'bg-swave-bg border border-swave-border hover:border-swave-primary/50'
                            }`}
                          >
                            <p className="font-medium text-sm">{option.label}</p>
                            <p className="text-xs text-swave-text-muted">{option.desc}</p>
                          </button>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Step 4: Review & Submit */}
              {currentStep === 3 && (
                <div className="space-y-6">
                  <Card className="bg-swave-surface border-swave-border">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-swave-primary" />
                        Review Your Information
                      </CardTitle>
                      <CardDescription>Please review and confirm your details before submitting</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      {/* Brand Summary */}
                      <div className="p-4 bg-swave-bg rounded-lg">
                        <h3 className="font-medium mb-3 flex items-center gap-2">
                          <Building2 className="w-4 h-4 text-swave-primary" />
                          Brand Profile
                        </h3>
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <span className="text-swave-text-muted">Brand Name:</span>
                            <p className="font-medium">{brandProfile.brand_name || 'Not set'}</p>
                          </div>
                          <div>
                            <span className="text-swave-text-muted">Industry:</span>
                            <p className="font-medium">{brandProfile.industry || 'Not set'}</p>
                          </div>
                          <div>
                            <span className="text-swave-text-muted">Brand Voice:</span>
                            <p className="font-medium capitalize">{brandProfile.brand_voice || 'Not set'}</p>
                          </div>
                          <div>
                            <span className="text-swave-text-muted">Colors:</span>
                            <div className="flex gap-2 mt-1">
                              <div className="w-6 h-6 rounded" style={{ backgroundColor: brandProfile.primary_color }} />
                              <div className="w-6 h-6 rounded" style={{ backgroundColor: brandProfile.secondary_color }} />
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Accounts Summary */}
                      <div className="p-4 bg-swave-bg rounded-lg">
                        <h3 className="font-medium mb-3 flex items-center gap-2">
                          <Globe className="w-4 h-4 text-swave-primary" />
                          Social Accounts ({socialAccounts.length})
                        </h3>
                        <div className="flex flex-wrap gap-2">
                          {socialAccounts.map(account => {
                            const platform = PLATFORMS.find(p => p.id === account.platform);
                            return (
                              <Badge key={account.platform} className={`bg-gradient-to-r ${platform?.color} text-white`}>
                                {platform?.name}: @{account.username}
                                {account.has_credentials && <Lock className="w-3 h-3 ml-1" />}
                              </Badge>
                            );
                          })}
                        </div>
                      </div>

                      {/* Content Summary */}
                      <div className="p-4 bg-swave-bg rounded-lg">
                        <h3 className="font-medium mb-3 flex items-center gap-2">
                          <FileText className="w-4 h-4 text-swave-primary" />
                          Content Strategy
                        </h3>
                        <div className="text-sm space-y-2">
                          <p><span className="text-swave-text-muted">Frequency:</span> {contentPrefs.posting_frequency}</p>
                          <p><span className="text-swave-text-muted">Content Pillars:</span> {contentPrefs.content_pillars.join(', ') || 'Not set'}</p>
                          <p><span className="text-swave-text-muted">Approval:</span> {contentPrefs.approval_preference.replace(/_/g, ' ')}</p>
                        </div>
                      </div>

                      {/* Additional Notes */}
                      <div className="space-y-2">
                        <Label>Additional Notes for Our Team</Label>
                        <Textarea
                          value={additionalNotes}
                          onChange={(e) => setAdditionalNotes(e.target.value)}
                          placeholder="Anything else you'd like us to know?"
                          className="bg-swave-bg border-swave-border"
                        />
                      </div>
                    </CardContent>
                  </Card>

                  {/* Submit Warning */}
                  {socialAccounts.length === 0 && (
                    <div className="p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-xl flex items-start gap-3">
                      <AlertTriangle className="w-5 h-5 text-yellow-500 flex-shrink-0" />
                      <div>
                        <p className="text-yellow-400 font-medium">No social accounts added</p>
                        <p className="text-yellow-400/70 text-sm">Please go back and add at least one social media account.</p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Navigation */}
          <div className="mt-8 flex items-center justify-between">
            <div className="flex gap-2">
              {currentStep > 0 && (
                <Button
                  variant="outline"
                  onClick={() => setCurrentStep(prev => prev - 1)}
                  className="border-swave-border"
                >
                  <ChevronLeft className="w-4 h-4 mr-2" />
                  Back
                </Button>
              )}
              <Button
                variant="ghost"
                onClick={onSkip}
                className="text-swave-text-muted hover:text-white"
              >
                Skip for now
              </Button>
            </div>
            
            {currentStep < steps.length - 1 ? (
              <Button
                onClick={handleNext}
                disabled={saving}
                className="bg-swave-primary hover:bg-swave-primary-glow"
              >
                {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                Save & Continue
                <ChevronRight className="w-4 h-4 ml-2" />
              </Button>
            ) : (
              <Button
                onClick={submitOnboarding}
                disabled={saving || socialAccounts.length === 0}
                className="bg-gradient-to-r from-swave-primary to-swave-secondary hover:opacity-90"
              >
                {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Send className="w-4 h-4 mr-2" />}
                Submit Onboarding
              </Button>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
