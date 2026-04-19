// ClientOnboardingChecklist.jsx - Mandatory 5-step onboarding before dashboard access
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Building2, Palette, Share2, Settings, CheckCircle2, 
  ChevronRight, ChevronLeft, Loader2, Upload, Check,
  Instagram, Facebook, Linkedin, Twitter, Youtube,
  Image as ImageIcon, FileText, Clock, Sparkles
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { Progress } from '../components/ui/progress';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

// Step definitions
const STEPS = [
  {
    id: 'business_info',
    title: 'Business Information',
    description: 'Confirm your business details',
    icon: Building2,
    color: 'text-blue-400',
    bgColor: 'bg-blue-500/20'
  },
  {
    id: 'brand_assets',
    title: 'Brand Assets',
    description: 'Upload your logo and brand colors',
    icon: Palette,
    color: 'text-purple-400',
    bgColor: 'bg-purple-500/20'
  },
  {
    id: 'social_accounts',
    title: 'Social Accounts',
    description: 'Connect your social media profiles',
    icon: Share2,
    color: 'text-pink-400',
    bgColor: 'bg-pink-500/20'
  },
  {
    id: 'posting_preferences',
    title: 'Posting Preferences',
    description: 'Set your content schedule',
    icon: Settings,
    color: 'text-orange-400',
    bgColor: 'bg-orange-500/20'
  },
  {
    id: 'plan_approved',
    title: 'Approve Plan',
    description: 'Review and approve your first month',
    icon: CheckCircle2,
    color: 'text-green-400',
    bgColor: 'bg-green-500/20'
  }
];

const PLATFORMS = [
  { id: 'instagram', name: 'Instagram', icon: Instagram, color: 'text-pink-400' },
  { id: 'facebook', name: 'Facebook', icon: Facebook, color: 'text-blue-400' },
  { id: 'linkedin', name: 'LinkedIn', icon: Linkedin, color: 'text-blue-500' },
  { id: 'twitter', name: 'Twitter/X', icon: Twitter, color: 'text-gray-400' },
  { id: 'youtube', name: 'YouTube', icon: Youtube, color: 'text-red-400' }
];

const POSTING_FREQUENCIES = [
  { id: 'daily', label: 'Daily', posts: '7 posts/week' },
  { id: '3x_week', label: '3x per Week', posts: '3 posts/week' },
  { id: '2x_week', label: '2x per Week', posts: '2 posts/week' },
  { id: 'weekly', label: 'Weekly', posts: '1 post/week' }
];

const POSTING_TIMES = [
  { id: 'morning', label: 'Morning', time: '8am - 11am' },
  { id: 'midday', label: 'Midday', time: '11am - 2pm' },
  { id: 'afternoon', label: 'Afternoon', time: '2pm - 5pm' },
  { id: 'evening', label: 'Evening', time: '5pm - 9pm' }
];

export default function ClientOnboardingChecklist() {
  const { user, token: authToken } = useAuth();
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [checklist, setChecklist] = useState({
    business_info: false,
    brand_assets: false,
    social_accounts: false,
    posting_preferences: false,
    plan_approved: false
  });
  
  // Form data for each step
  const [businessInfo, setBusinessInfo] = useState({
    business_name: user?.business_name || '',
    industry: '',
    description: '',
    website: '',
    phone: user?.phone || ''
  });
  
  const [brandAssets, setBrandAssets] = useState({
    logo_url: '',
    primary_color: '#00D4AA',
    secondary_color: '#1A1A2E',
    brand_voice: 'professional'
  });
  const [uploadingLogo, setUploadingLogo] = useState(false);

  // Handle logo file upload
  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    // Validate file
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size must be under 5MB');
      return;
    }
    
    setUploadingLogo(true);
    try {
      const token = localStorage.getItem('swave_token');
      const formData = new FormData();
      formData.append('file', file);
      formData.append('asset_type', 'logo');
      
      const response = await axios.post(`${API_URL}/onboarding/upload-asset`, formData, {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });
      
      if (response.data?.url) {
        setBrandAssets(prev => ({ ...prev, logo_url: response.data.url }));
        toast.success('Logo uploaded successfully!');
      }
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Failed to upload logo');
    } finally {
      setUploadingLogo(false);
    }
  };
  
  const [socialAccounts, setSocialAccounts] = useState({
    instagram: { handle: '', connected: false },
    facebook: { handle: '', connected: false },
    linkedin: { handle: '', connected: false },
    twitter: { handle: '', connected: false },
    youtube: { handle: '', connected: false }
  });
  
  const [postingPreferences, setPostingPreferences] = useState({
    frequency: '3x_week',
    preferred_times: ['evening'],
    content_types: ['image', 'carousel'],
    topics: []
  });
  
  // Recommended plan from rate card
  const [recommendedPlan, setRecommendedPlan] = useState(null);
  const [loadingPlan, setLoadingPlan] = useState(false);
  
  // Load existing checklist data on mount
  useEffect(() => {
    loadChecklistData();
  }, []);
  
  const loadChecklistData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('swave_token');
      const response = await axios.get(`${API_URL}/onboarding/checklist`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (response.data) {
        setChecklist(response.data.checklist || {});
        if (response.data.business_info) setBusinessInfo(response.data.business_info);
        if (response.data.brand_assets) setBrandAssets(response.data.brand_assets);
        if (response.data.social_accounts) setSocialAccounts(response.data.social_accounts);
        if (response.data.posting_preferences) setPostingPreferences(response.data.posting_preferences);
        
        // Find first incomplete step
        const firstIncomplete = STEPS.findIndex(step => !response.data.checklist?.[step.id]);
        if (firstIncomplete >= 0) {
          setCurrentStep(firstIncomplete);
          // Pre-fetch plan recommendation if landing on or past the final step
          if (firstIncomplete === STEPS.length - 1) {
            fetchRecommendedPlan();
          }
        }
      }
    } catch (error) {
      console.log('No existing checklist data');
    } finally {
      setLoading(false);
    }
  };
  
  const saveStepData = async (stepId, data) => {
    setSaving(true);
    try {
      const token = localStorage.getItem('swave_token');
      await axios.post(`${API_URL}/onboarding/checklist/step`, {
        step_id: stepId,
        data: data,
        completed: true
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setChecklist(prev => ({ ...prev, [stepId]: true }));
      toast.success('Progress saved!');
      return true;
    } catch (error) {
      console.error('Failed to save step:', error);
      toast.error('Failed to save progress');
      return false;
    } finally {
      setSaving(false);
    }
  };
  
  const handleStepComplete = async () => {
    const step = STEPS[currentStep];
    let data = {};
    
    switch (step.id) {
      case 'business_info':
        if (!businessInfo.business_name) {
          toast.error('Please enter your business name');
          return;
        }
        data = businessInfo;
        break;
      case 'brand_assets':
        data = brandAssets;
        break;
      case 'social_accounts':
        data = socialAccounts;
        break;
      case 'posting_preferences':
        data = postingPreferences;
        break;
      case 'plan_approved':
        data = { approved: true, approved_at: new Date().toISOString(), recommended_tier: recommendedPlan?.recommended_tier || user?.tier || 'starter' };
        break;
    }
    
    const success = await saveStepData(step.id, data);
    if (success) {
      if (currentStep < STEPS.length - 1) {
        const nextStep = currentStep + 1;
        setCurrentStep(nextStep);
        // Pre-fetch plan recommendation when entering the final step
        if (nextStep === STEPS.length - 1) {
          fetchRecommendedPlan();
        }
      } else {
        // All steps complete - mark onboarding as done
        await completeOnboarding();
      }
    }
  };
  
  const fetchRecommendedPlan = async () => {
    setLoadingPlan(true);
    try {
      const token = localStorage.getItem('swave_token');
      const res = await axios.get(`${API_URL}/onboarding/recommended-plan`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRecommendedPlan(res.data);
    } catch (err) {
      console.error('Failed to load plan recommendation:', err);
    } finally {
      setLoadingPlan(false);
    }
  };
  
  const completeOnboarding = async () => {
    try {
      const token = localStorage.getItem('swave_token');
      await axios.post(`${API_URL}/onboarding/complete`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success('Welcome to SWAVE!', {
        description: 'Your dashboard is ready. Redirecting now...'
      });
      
      // Full page reload to refresh the auth context with updated user data
      setTimeout(() => {
        window.location.href = '/app/dashboard';
      }, 1200);
    } catch (error) {
      console.error('Failed to complete onboarding:', error);
      const detail = error.response?.data?.detail || 'Something went wrong. Please try again.';
      toast.error('Unable to finish setup', { description: detail });
    }
  };
  
  const skipOnboarding = async () => {
    try {
      const token = localStorage.getItem('swave_token');
      await axios.post(`${API_URL}/onboarding/skip`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.info('Onboarding skipped', {
        description: 'You can complete it anytime from your dashboard.'
      });
      
      // Force refresh user data and redirect to billing (since subscription_status is still pending)
      setTimeout(() => {
        window.location.href = '/app/billing';
      }, 1000);
    } catch (error) {
      console.error('Failed to skip onboarding:', error);
      toast.error('Failed to skip onboarding');
    }
  };
  
  const progress = (Object.values(checklist).filter(Boolean).length / STEPS.length) * 100;
  
  if (loading) {
    return (
      <div className="min-h-screen bg-swave-bg flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-swave-primary" />
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-swave-bg">
      {/* Header */}
      <header className="bg-swave-surface border-b border-swave-border sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="SWAVE" className="h-8" onError={(e) => e.target.style.display = 'none'} />
            <span className="font-outfit font-bold text-xl text-white">SWAVE</span>
          </div>
          <div className="flex items-center gap-3">
            <Badge className="bg-swave-primary/20 text-swave-primary">
              {Math.round(progress)}% Complete
            </Badge>
            <Button 
              variant="ghost" 
              size="sm"
              onClick={skipOnboarding}
              className="text-swave-text-muted hover:text-white"
              data-testid="skip-onboarding-btn"
            >
              Skip for now
            </Button>
          </div>
        </div>
      </header>
      
      <main className="max-w-5xl mx-auto px-4 py-8">
        {/* Progress Header */}
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold font-outfit text-white mb-2">
            Welcome, {user?.business_name || 'there'}!
          </h1>
          <p className="text-swave-text-muted">
            A few quick steps and your growth engine is live. This takes under 3 minutes.
          </p>
          
          {/* Progress Bar */}
          <div className="mt-4">
            <Progress value={progress} className="h-2" />
          </div>
        </div>
        
        {/* Steps Navigation */}
        <div className="flex flex-wrap gap-2 mb-8">
          {STEPS.map((step, index) => {
            const isComplete = checklist[step.id];
            const isCurrent = index === currentStep;
            const Icon = step.icon;
            
            return (
              <button
                key={step.id}
                onClick={() => setCurrentStep(index)}
                disabled={!isComplete && index > currentStep}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all ${
                  isCurrent 
                    ? 'bg-swave-primary/20 border border-swave-primary text-white' 
                    : isComplete 
                    ? 'bg-green-500/20 border border-green-500/30 text-green-400'
                    : 'bg-swave-surface border border-swave-border text-swave-text-muted opacity-50'
                }`}
              >
                {isComplete ? (
                  <Check className="w-4 h-4 text-green-400" />
                ) : (
                  <Icon className={`w-4 h-4 ${isCurrent ? step.color : ''}`} />
                )}
                <span className="text-sm font-medium hidden sm:inline">{step.title}</span>
                <span className="text-sm font-medium sm:hidden">{index + 1}</span>
              </button>
            );
          })}
        </div>
        
        {/* Current Step Content */}
        <div key={currentStep}>
            <Card className="bg-swave-surface border-swave-border">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-xl ${STEPS[currentStep].bgColor} flex items-center justify-center`}>
                    {(() => {
                      const Icon = STEPS[currentStep].icon;
                      return <Icon className={`w-6 h-6 ${STEPS[currentStep].color}`} />;
                    })()}
                  </div>
                  <div>
                    <CardTitle className="text-xl">{STEPS[currentStep].title}</CardTitle>
                    <CardDescription>{STEPS[currentStep].description}</CardDescription>
                  </div>
                </div>
              </CardHeader>
              
              <CardContent className="space-y-6">
                {/* Step 1: Business Info */}
                {currentStep === 0 && (
                  <div className="space-y-4">
                    <div>
                      <Label>Business Name *</Label>
                      <Input 
                        value={businessInfo.business_name}
                        onChange={(e) => setBusinessInfo({...businessInfo, business_name: e.target.value})}
                        placeholder="Your Business Name"
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label>Industry</Label>
                      <select 
                        value={businessInfo.industry}
                        onChange={(e) => setBusinessInfo({...businessInfo, industry: e.target.value})}
                        className="w-full mt-1 bg-swave-bg border border-swave-border rounded-lg px-3 py-2"
                      >
                        <option value="">Select industry</option>
                        <option value="retail">Retail & E-commerce</option>
                        <option value="food">Food & Beverage</option>
                        <option value="health">Health & Wellness</option>
                        <option value="beauty">Beauty & Fashion</option>
                        <option value="tech">Technology</option>
                        <option value="professional">Professional Services</option>
                        <option value="hospitality">Hospitality & Tourism</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                    <div>
                      <Label>Business Description</Label>
                      <Textarea 
                        value={businessInfo.description}
                        onChange={(e) => setBusinessInfo({...businessInfo, description: e.target.value})}
                        placeholder="Tell us about your business..."
                        className="mt-1"
                        rows={3}
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <Label>Website</Label>
                        <Input 
                          value={businessInfo.website}
                          onChange={(e) => setBusinessInfo({...businessInfo, website: e.target.value})}
                          placeholder="https://..."
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <Label>Phone</Label>
                        <Input 
                          value={businessInfo.phone}
                          onChange={(e) => setBusinessInfo({...businessInfo, phone: e.target.value})}
                          placeholder="+1 (758) 123-4567"
                          className="mt-1"
                        />
                      </div>
                    </div>
                  </div>
                )}
                
                {/* Step 2: Brand Assets */}
                {currentStep === 1 && (
                  <div className="space-y-6">
                    <div>
                      <Label>Logo</Label>
                      <div 
                        className="mt-2 border-2 border-dashed border-swave-border rounded-xl p-8 text-center hover:border-swave-primary/50 transition-colors cursor-pointer relative"
                        onClick={() => document.getElementById('logo-upload').click()}
                      >
                        {uploadingLogo ? (
                          <div className="flex flex-col items-center">
                            <Loader2 className="w-10 h-10 text-swave-primary animate-spin mb-3" />
                            <p className="text-sm text-swave-text-muted">Uploading...</p>
                          </div>
                        ) : brandAssets.logo_url ? (
                          <div className="flex flex-col items-center">
                            <img 
                              src={brandAssets.logo_url} 
                              alt="Logo" 
                              className="max-h-24 max-w-48 object-contain mb-3 rounded"
                            />
                            <p className="text-sm text-swave-primary">Click to change logo</p>
                          </div>
                        ) : (
                          <>
                            <Upload className="w-10 h-10 text-swave-text-muted mx-auto mb-3" />
                            <p className="text-sm text-swave-text-muted mb-2">
                              Drag & drop your logo or click to upload
                            </p>
                            <p className="text-xs text-swave-text-muted">PNG, JPG up to 5MB</p>
                          </>
                        )}
                        <input 
                          id="logo-upload"
                          type="file" 
                          className="hidden" 
                          accept="image/*"
                          onChange={handleLogoUpload}
                          data-testid="logo-upload-input"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Primary Color</Label>
                        <div className="flex items-center gap-2 mt-2">
                          <input 
                            type="color" 
                            value={brandAssets.primary_color}
                            onChange={(e) => setBrandAssets({...brandAssets, primary_color: e.target.value})}
                            className="w-12 h-12 rounded-lg cursor-pointer"
                          />
                          <Input 
                            value={brandAssets.primary_color}
                            onChange={(e) => setBrandAssets({...brandAssets, primary_color: e.target.value})}
                            className="flex-1"
                          />
                        </div>
                      </div>
                      <div>
                        <Label>Secondary Color</Label>
                        <div className="flex items-center gap-2 mt-2">
                          <input 
                            type="color" 
                            value={brandAssets.secondary_color}
                            onChange={(e) => setBrandAssets({...brandAssets, secondary_color: e.target.value})}
                            className="w-12 h-12 rounded-lg cursor-pointer"
                          />
                          <Input 
                            value={brandAssets.secondary_color}
                            onChange={(e) => setBrandAssets({...brandAssets, secondary_color: e.target.value})}
                            className="flex-1"
                          />
                        </div>
                      </div>
                    </div>
                    <div>
                      <Label>Brand Voice</Label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2">
                        {['professional', 'friendly', 'bold', 'playful'].map(voice => (
                          <button
                            key={voice}
                            onClick={() => setBrandAssets({...brandAssets, brand_voice: voice})}
                            className={`px-4 py-2 rounded-lg border transition-all capitalize ${
                              brandAssets.brand_voice === voice 
                                ? 'border-swave-primary bg-swave-primary/20 text-white' 
                                : 'border-swave-border text-swave-text-muted hover:border-swave-primary/50'
                            }`}
                          >
                            {voice}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
                
                {/* Step 3: Social Accounts */}
                {currentStep === 2 && (
                  <div className="space-y-4">
                    <p className="text-sm text-swave-text-muted">
                      Enter your social media handles. We&apos;ll use these to manage your content.
                    </p>
                    
                    {/* Connect Instagram CTA */}
                    <div className="p-3 rounded-lg border border-pink-500/20 bg-pink-500/5">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-pink-500 to-purple-500 flex items-center justify-center flex-shrink-0">
                          <Instagram className="w-5 h-5 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium">Connect Instagram for Direct Publishing</p>
                          <p className="text-xs text-swave-text-muted">Enable SWAVE to publish content directly to your Instagram account</p>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-pink-500/30 text-pink-400 hover:bg-pink-500/10 flex-shrink-0"
                          data-testid="onboarding-connect-ig-btn"
                          onClick={async () => {
                            try {
                              const token = localStorage.getItem('swave_token');
                              const res = await axios.get(`${process.env.REACT_APP_BACKEND_URL}/api/integrations/meta/connect`, {
                                headers: { Authorization: `Bearer ${token}` }
                              });
                              if (res.data.auth_url) {
                                window.location.href = res.data.auth_url;
                              } else {
                                toast?.info?.('Instagram connection will be available once your account is fully set up.') || alert('Instagram connection will be available soon.');
                              }
                            } catch {
                              toast?.info?.('Instagram connection will be available once configured.') || alert('Instagram connection will be available soon.');
                            }
                          }}
                        >
                          Connect
                        </Button>
                      </div>
                    </div>
                    
                    {PLATFORMS.map(platform => {
                      const Icon = platform.icon;
                      return (
                        <div key={platform.id} className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-lg bg-swave-bg flex items-center justify-center ${platform.color}`}>
                            <Icon className="w-5 h-5" />
                          </div>
                          <div className="flex-1">
                            <Input 
                              value={socialAccounts[platform.id]?.handle || ''}
                              onChange={(e) => setSocialAccounts({
                                ...socialAccounts, 
                                [platform.id]: { ...socialAccounts[platform.id], handle: e.target.value }
                              })}
                              placeholder={`@your${platform.name.toLowerCase()}`}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
                
                {/* Step 4: Posting Preferences */}
                {currentStep === 3 && (
                  <div className="space-y-6">
                    <div>
                      <Label>Posting Frequency</Label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2">
                        {POSTING_FREQUENCIES.map(freq => (
                          <button
                            key={freq.id}
                            onClick={() => setPostingPreferences({...postingPreferences, frequency: freq.id})}
                            className={`p-3 rounded-lg border text-center transition-all ${
                              postingPreferences.frequency === freq.id 
                                ? 'border-swave-primary bg-swave-primary/20' 
                                : 'border-swave-border hover:border-swave-primary/50'
                            }`}
                          >
                            <p className="font-medium">{freq.label}</p>
                            <p className="text-xs text-swave-text-muted">{freq.posts}</p>
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <Label>Preferred Posting Times</Label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2">
                        {POSTING_TIMES.map(time => (
                          <button
                            key={time.id}
                            onClick={() => {
                              const times = postingPreferences.preferred_times.includes(time.id)
                                ? postingPreferences.preferred_times.filter(t => t !== time.id)
                                : [...postingPreferences.preferred_times, time.id];
                              setPostingPreferences({...postingPreferences, preferred_times: times});
                            }}
                            className={`p-3 rounded-lg border text-center transition-all ${
                              postingPreferences.preferred_times.includes(time.id) 
                                ? 'border-swave-primary bg-swave-primary/20' 
                                : 'border-swave-border hover:border-swave-primary/50'
                            }`}
                          >
                            <Clock className="w-4 h-4 mx-auto mb-1" />
                            <p className="font-medium text-sm">{time.label}</p>
                            <p className="text-xs text-swave-text-muted">{time.time}</p>
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <Label>Content Types</Label>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {[
                          { id: 'image', label: 'Images', icon: ImageIcon },
                          { id: 'carousel', label: 'Carousels', icon: FileText },
                          { id: 'reel', label: 'Reels/Videos', icon: Sparkles }
                        ].map(type => (
                          <button
                            key={type.id}
                            onClick={() => {
                              const types = postingPreferences.content_types.includes(type.id)
                                ? postingPreferences.content_types.filter(t => t !== type.id)
                                : [...postingPreferences.content_types, type.id];
                              setPostingPreferences({...postingPreferences, content_types: types});
                            }}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-all ${
                              postingPreferences.content_types.includes(type.id)
                                ? 'border-swave-primary bg-swave-primary/20'
                                : 'border-swave-border hover:border-swave-primary/50'
                            }`}
                          >
                            <type.icon className="w-4 h-4" />
                            {type.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
                
                {/* Step 5: Approve Plan — Rate-Card Recommendation */}
                {currentStep === 4 && (
                  <div className="space-y-6">
                    {loadingPlan ? (
                      <div className="flex items-center justify-center py-8">
                        <Loader2 className="w-6 h-6 animate-spin text-swave-primary mr-3" />
                        <span className="text-swave-text-muted">Building your recommended plan...</span>
                      </div>
                    ) : recommendedPlan ? (
                      <>
                        {/* Recommended tier card */}
                        <div className="p-5 bg-gradient-to-br from-swave-primary/10 to-purple-500/10 border border-swave-primary/30 rounded-2xl">
                          <div className="flex items-center gap-2 mb-3">
                            <Sparkles className="w-5 h-5 text-swave-primary" />
                            <span className="font-semibold text-swave-primary text-sm uppercase tracking-wide">Recommended for you</span>
                          </div>
                          <h3 className="text-2xl font-bold mb-1">{recommendedPlan.tier_name} Plan</h3>
                          <p className="text-sm text-swave-text-muted mb-4">{recommendedPlan.tier_description}</p>
                          <p className="text-3xl font-bold text-white">
                            {recommendedPlan.currency === 'XCD' ? 'EC' : ''}${recommendedPlan.monthly_cost}
                            <span className="text-sm font-normal text-swave-text-muted">/mo</span>
                          </p>
                          {recommendedPlan.features?.length > 0 && (
                            <ul className="mt-4 space-y-1.5">
                              {recommendedPlan.features.map((f, i) => (
                                <li key={i} className="flex items-center gap-2 text-sm">
                                  <Check className="w-4 h-4 text-green-400 flex-shrink-0" />
                                  <span>{f}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>

                        {/* Summary of choices */}
                        <div className="p-4 bg-swave-bg rounded-xl">
                          <h4 className="font-semibold text-sm mb-3 text-swave-text-muted uppercase tracking-wide">Based on your choices</h4>
                          <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                              <span className="text-swave-text-muted">Posting Frequency</span>
                              <span className="font-medium">
                                {POSTING_FREQUENCIES.find(f => f.id === postingPreferences.frequency)?.label || '3x/week'}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-swave-text-muted">Content Types</span>
                              <span className="font-medium">
                                {postingPreferences.content_types.length > 0 
                                  ? postingPreferences.content_types.map(t => t.charAt(0).toUpperCase() + t.slice(1)).join(', ')
                                  : 'Images, Carousels'
                                }
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-swave-text-muted">Platforms</span>
                              <span className="font-medium">
                                {Object.entries(socialAccounts)
                                  .filter(([_, v]) => v.handle)
                                  .map(([k]) => k.charAt(0).toUpperCase() + k.slice(1))
                                  .join(', ') || 'Instagram'
                                }
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Other tiers (collapsed) */}
                        {recommendedPlan.all_tiers && Object.keys(recommendedPlan.all_tiers).length > 1 && (
                          <details className="group">
                            <summary className="cursor-pointer text-sm text-swave-text-muted hover:text-white transition-colors select-none">
                              View all plan options
                            </summary>
                            <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
                              {Object.entries(recommendedPlan.all_tiers).map(([tid, t]) => (
                                <div
                                  key={tid}
                                  className={`p-3 rounded-xl border transition-all ${
                                    tid === recommendedPlan.recommended_tier
                                      ? 'border-swave-primary bg-swave-primary/10'
                                      : 'border-swave-border bg-swave-bg/50'
                                  }`}
                                >
                                  <p className="font-semibold text-sm">{t.name}</p>
                                  <p className="text-xs text-swave-text-muted mt-0.5">{t.description}</p>
                                  <p className="text-lg font-bold mt-2">EC${t.monthly_cost}<span className="text-xs font-normal text-swave-text-muted">/mo</span></p>
                                </div>
                              ))}
                            </div>
                          </details>
                        )}
                      </>
                    ) : (
                      /* Fallback: static summary when recommendation fails to load */
                      <div className="p-4 bg-swave-bg rounded-xl">
                        <h3 className="font-semibold mb-3">Your Plan Summary</h3>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-swave-text-muted">Plan</span>
                            <span className="font-medium capitalize">{user?.tier || 'Starter'}</span>
                          </div>
                        </div>
                      </div>
                    )}
                    
                    <div className="p-4 border border-green-500/30 bg-green-500/10 rounded-xl">
                      <div className="flex items-start gap-3">
                        <CheckCircle2 className="w-5 h-5 text-green-400 mt-0.5" />
                        <div>
                          <p className="font-medium text-green-400">Ready to Go!</p>
                          <p className="text-sm text-swave-text-muted mt-1">
                            Click &quot;Complete Setup&quot; to start working with your SWAVE team.
                            Your plan can be adjusted anytime from your dashboard.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                
                {/* Navigation Buttons */}
                <div className="flex items-center justify-between pt-6 border-t border-swave-border">
                  <Button
                    variant="outline"
                    onClick={() => setCurrentStep(Math.max(0, currentStep - 1))}
                    disabled={currentStep === 0 || saving}
                    className="border-swave-border"
                  >
                    <ChevronLeft className="w-4 h-4 mr-1" />
                    Back
                  </Button>
                  
                  <Button
                    onClick={handleStepComplete}
                    disabled={saving}
                    className="bg-swave-primary hover:bg-swave-primary/90 text-white"
                  >
                    {saving ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : null}
                    {currentStep === STEPS.length - 1 ? 'Complete Setup' : 'Continue'}
                    {currentStep < STEPS.length - 1 && <ChevronRight className="w-4 h-4 ml-1" />}
                  </Button>
                </div>
              </CardContent>
            </Card>
        </div>
      </main>
    </div>
  );
}
