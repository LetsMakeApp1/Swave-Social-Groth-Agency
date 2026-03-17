import { useState, useEffect, useRef } from 'react';
import { 
  DollarSign, FileText, Settings, Globe, Bell, CreditCard, Eye, Zap, Mail,
  Check, CheckCircle2, Loader2, AlertTriangle, Smartphone, PauseCircle, PlayCircle,
  Sun, Moon, Palette, Sparkles, Plus, Trash2, Edit, Save, X, Package, Upload, Image
} from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Switch } from '../ui/switch';
import { Textarea } from '../ui/textarea';
import { DripCampaignsPanel } from './DripCampaignsPanel';
import { EmailPreviewModal } from './EmailPreviewModal';
import { useTheme } from '../../context/ThemeContext';
import { useBranding } from '../../context/BrandingContext';
import { toast } from 'sonner';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

// ============== LOGO UPLOAD COMPONENT ==============

const FALLBACK_LOGO = "https://customer-assets.emergentagent.com/job_growth-machine-5/artifacts/0ntbl5nr_IMG_2665.jpeg";

const LogoUploadField = ({ currentLogoUrl, onUploadComplete }) => {
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const { refreshBranding, logoUrl } = useBranding();
  const token = localStorage.getItem('swave_token');

  const resolvedPreview = previewUrl || (
    currentLogoUrl && currentLogoUrl.startsWith('/')
      ? `${process.env.REACT_APP_BACKEND_URL}${currentLogoUrl}`
      : currentLogoUrl
  ) || logoUrl;

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowed = ['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp'];
    if (!allowed.includes(file.type)) {
      toast.error('Invalid file type. Use PNG, JPEG, SVG, or WebP');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('File too large. Maximum 2MB');
      return;
    }

    // Show local preview immediately
    setPreviewUrl(URL.createObjectURL(file));
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await axios.post(`${API_URL}/admin/branding/upload-logo`, formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Logo uploaded successfully');
      onUploadComplete(res.data.logo_url);
      refreshBranding();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to upload logo');
      setPreviewUrl(null);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div data-testid="logo-upload-field">
      <Label className="text-xs">Logo</Label>
      <div className="mt-1 flex items-start gap-4">
        {/* Preview */}
        <div className="w-20 h-20 rounded-lg bg-swave-bg border border-swave-border flex items-center justify-center overflow-hidden flex-shrink-0">
          {resolvedPreview ? (
            <img
              src={resolvedPreview}
              alt="Logo"
              className="w-full h-full object-contain p-1"
              data-testid="logo-preview"
              onError={(e) => { e.target.src = FALLBACK_LOGO; }}
            />
          ) : (
            <Image className="w-8 h-8 text-swave-text-muted" />
          )}
        </div>

        {/* Upload Controls */}
        <div className="flex-1 space-y-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/svg+xml,image/webp"
            className="hidden"
            onChange={handleFileSelect}
            data-testid="logo-file-input"
          />
          <Button
            size="sm"
            variant="outline"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="border-swave-border hover:border-swave-primary/50"
            data-testid="logo-upload-btn"
          >
            {uploading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />
            ) : (
              <Upload className="w-3.5 h-3.5 mr-1.5" />
            )}
            {uploading ? 'Uploading...' : 'Upload Logo'}
          </Button>
          <p className="text-[10px] text-swave-text-muted">
            PNG, JPEG, SVG, or WebP. Max 2MB.
          </p>
        </div>
      </div>
    </div>
  );
};

// ============== RATE CARD EDITOR COMPONENT ==============
// System Authority for Pricing - All pricing reads from this configuration

const RateCardEditor = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [rateCard, setRateCard] = useState(null);
  const [editingService, setEditingService] = useState(null);
  const [editingTier, setEditingTier] = useState(null);
  const [showAddService, setShowAddService] = useState(false);
  const [newService, setNewService] = useState({
    id: '',
    name: '',
    description: '',
    category: 'social_management',
    setup_cost: 0,
    monthly_cost: 0,
    is_one_time: false,
    features: [],
    active: true
  });

  useEffect(() => {
    loadRateCard();
  }, []);

  const loadRateCard = async () => {
    try {
      const res = await axios.get(`${API_URL}/rate-card/`);
      setRateCard(res.data);
    } catch (error) {
      console.error('Failed to load rate card:', error);
      toast.error('Failed to load rate card');
    } finally {
      setLoading(false);
    }
  };

  const saveRateCard = async (updates) => {
    setSaving(true);
    try {
      const token = localStorage.getItem('swave_token');
      await axios.put(`${API_URL}/rate-card/`, updates, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Rate card updated');
      loadRateCard();
    } catch (error) {
      console.error('Failed to save rate card:', error);
      toast.error('Failed to save rate card');
    } finally {
      setSaving(false);
    }
  };

  const updateService = async (serviceId, updates) => {
    try {
      const token = localStorage.getItem('swave_token');
      await axios.put(`${API_URL}/rate-card/services/${serviceId}`, updates, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Service updated');
      setEditingService(null);
      loadRateCard();
    } catch (error) {
      console.error('Failed to update service:', error);
      toast.error('Failed to update service');
    }
  };

  const addService = async () => {
    if (!newService.name) {
      toast.error('Service name is required');
      return;
    }
    
    try {
      const token = localStorage.getItem('swave_token');
      const serviceToAdd = {
        ...newService,
        id: newService.id || newService.name.toLowerCase().replace(/\s+/g, '_')
      };
      await axios.post(`${API_URL}/rate-card/services`, serviceToAdd, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Service added');
      setShowAddService(false);
      setNewService({
        id: '',
        name: '',
        description: '',
        category: 'social_management',
        setup_cost: 0,
        monthly_cost: 0,
        is_one_time: false,
        features: [],
        active: true
      });
      loadRateCard();
    } catch (error) {
      console.error('Failed to add service:', error);
      toast.error(error.response?.data?.detail || 'Failed to add service');
    }
  };

  const deleteService = async (serviceId) => {
    try {
      const token = localStorage.getItem('swave_token');
      await axios.delete(`${API_URL}/rate-card/services/${serviceId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Service deactivated');
      loadRateCard();
    } catch (error) {
      console.error('Failed to delete service:', error);
      toast.error('Failed to delete service');
    }
  };

  const updateTier = async (tierId, updates) => {
    try {
      const token = localStorage.getItem('swave_token');
      await axios.put(`${API_URL}/rate-card/tiers/${tierId}`, updates, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Tier updated');
      setEditingTier(null);
      loadRateCard();
    } catch (error) {
      console.error('Failed to update tier:', error);
      toast.error('Failed to update tier');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-swave-primary" />
      </div>
    );
  }

  const services = rateCard?.services || [];
  const tiers = rateCard?.tiers || {};
  const categories = [...new Set(services.map(s => s.category))];

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="bg-swave-surface border-swave-border">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="font-outfit text-lg flex items-center gap-2">
                <Package className="w-5 h-5 text-swave-primary" />
                Rate Card - System Pricing Authority
              </CardTitle>
              <CardDescription>
                All pricing throughout the app reads from this configuration. Changes apply immediately to assessment results, services page, invoice generation, and billing.
              </CardDescription>
            </div>
            <div className="text-sm text-swave-text-muted">
              Currency: {rateCard?.currency || 'XCD'}
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Tier Bundles */}
      <Card className="bg-swave-surface border-swave-border">
        <CardHeader>
          <CardTitle className="font-outfit text-base flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-swave-secondary" />
            Tier Bundles
          </CardTitle>
          <CardDescription>Monthly subscription packages with included services</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {Object.entries(tiers).map(([tierId, tier]) => (
            <div key={tierId} className={`p-4 rounded-lg border border-swave-border ${
              tierId === 'starter' ? 'bg-blue-500/5' : tierId === 'growth' ? 'bg-purple-500/5' : 'bg-orange-500/5'
            }`}>
              {editingTier === tierId ? (
                // Edit mode
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Input
                      value={tier.name}
                      onChange={(e) => setRateCard({
                        ...rateCard,
                        tiers: { ...tiers, [tierId]: { ...tier, name: e.target.value }}
                      })}
                      className="bg-swave-bg border-swave-border w-48"
                    />
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => updateTier(tierId, tier)}>
                        <Save className="w-4 h-4 mr-1" /> Save
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setEditingTier(null)}>
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-4 gap-3">
                    <div>
                      <Label className="text-xs">Monthly Cost (EC$)</Label>
                      <Input
                        type="number"
                        value={tier.monthly_cost || 0}
                        onChange={(e) => setRateCard({
                          ...rateCard,
                          tiers: { ...tiers, [tierId]: { ...tier, monthly_cost: parseInt(e.target.value) || 0 }}
                        })}
                        className="bg-swave-bg border-swave-border mt-1"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Setup Min (EC$)</Label>
                      <Input
                        type="number"
                        value={tier.setup_cost_min || 0}
                        onChange={(e) => setRateCard({
                          ...rateCard,
                          tiers: { ...tiers, [tierId]: { ...tier, setup_cost_min: parseInt(e.target.value) || 0 }}
                        })}
                        className="bg-swave-bg border-swave-border mt-1"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Setup Max (EC$)</Label>
                      <Input
                        type="number"
                        value={tier.setup_cost_max || 0}
                        onChange={(e) => setRateCard({
                          ...rateCard,
                          tiers: { ...tiers, [tierId]: { ...tier, setup_cost_max: parseInt(e.target.value) || 0 }}
                        })}
                        className="bg-swave-bg border-swave-border mt-1"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Posts/Month (-1 = unlimited)</Label>
                      <Input
                        type="number"
                        value={tier.limits?.posts_per_month ?? 0}
                        onChange={(e) => setRateCard({
                          ...rateCard,
                          tiers: { ...tiers, [tierId]: { ...tier, limits: { ...tier.limits, posts_per_month: parseInt(e.target.value) || 0 }}}
                        })}
                        className="bg-swave-bg border-swave-border mt-1"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                // View mode
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className={`font-semibold text-lg ${
                      tierId === 'starter' ? 'text-blue-400' : tierId === 'growth' ? 'text-purple-400' : 'text-orange-400'
                    }`}>
                      {tier.name}
                    </h3>
                    <p className="text-sm text-swave-text-muted">{tier.description}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-2xl font-bold">EC${tier.monthly_cost}</p>
                      <p className="text-xs text-swave-text-muted">per month</p>
                    </div>
                    <div className="text-right text-sm">
                      <p>Setup: EC${tier.setup_cost_min} - {tier.setup_cost_max}</p>
                      <p className="text-swave-text-muted">{tier.limits?.posts_per_month === -1 ? 'Unlimited' : tier.limits?.posts_per_month} posts/mo</p>
                    </div>
                    <Button size="sm" variant="ghost" onClick={() => setEditingTier(tierId)}>
                      <Edit className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Individual Services */}
      <Card className="bg-swave-surface border-swave-border">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="font-outfit text-base flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-swave-cta" />
                Individual Services
              </CardTitle>
              <CardDescription>One-time and monthly add-on services</CardDescription>
            </div>
            <Button size="sm" onClick={() => setShowAddService(true)}>
              <Plus className="w-4 h-4 mr-1" /> Add Service
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Add Service Form */}
          {showAddService && (
            <div className="p-4 rounded-lg border border-swave-primary/50 bg-swave-primary/5 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-medium">Add New Service</h4>
                <Button size="sm" variant="ghost" onClick={() => setShowAddService(false)}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Service Name *</Label>
                  <Input
                    value={newService.name}
                    onChange={(e) => setNewService({ ...newService, name: e.target.value })}
                    placeholder="e.g., Advanced SEO"
                    className="bg-swave-bg border-swave-border mt-1"
                  />
                </div>
                <div>
                  <Label className="text-xs">Category</Label>
                  <Select 
                    value={newService.category}
                    onValueChange={(v) => setNewService({ ...newService, category: v })}
                  >
                    <SelectTrigger className="mt-1 bg-swave-bg border-swave-border">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="social_management">Social Management</SelectItem>
                      <SelectItem value="content">Content</SelectItem>
                      <SelectItem value="development">Development</SelectItem>
                      <SelectItem value="advertising">Advertising</SelectItem>
                      <SelectItem value="branding">Branding</SelectItem>
                      <SelectItem value="analytics">Analytics</SelectItem>
                      <SelectItem value="consulting">Consulting</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label className="text-xs">Description</Label>
                <Input
                  value={newService.description}
                  onChange={(e) => setNewService({ ...newService, description: e.target.value })}
                  placeholder="Brief description"
                  className="bg-swave-bg border-swave-border mt-1"
                />
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <Label className="text-xs">Setup Cost (EC$)</Label>
                  <Input
                    type="number"
                    value={newService.setup_cost}
                    onChange={(e) => setNewService({ ...newService, setup_cost: parseInt(e.target.value) || 0 })}
                    className="bg-swave-bg border-swave-border mt-1"
                  />
                </div>
                <div>
                  <Label className="text-xs">Monthly Cost (EC$)</Label>
                  <Input
                    type="number"
                    value={newService.monthly_cost}
                    onChange={(e) => setNewService({ ...newService, monthly_cost: parseInt(e.target.value) || 0 })}
                    className="bg-swave-bg border-swave-border mt-1"
                  />
                </div>
                <div className="flex items-end gap-2 pb-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newService.is_one_time}
                      onChange={(e) => setNewService({ ...newService, is_one_time: e.target.checked })}
                      className="rounded"
                    />
                    <span className="text-sm">One-time service</span>
                  </label>
                </div>
              </div>
              <Button onClick={addService} className="bg-swave-primary">
                <Plus className="w-4 h-4 mr-1" /> Add Service
              </Button>
            </div>
          )}

          {/* Services List by Category */}
          {categories.map((category) => {
            const categoryServices = services.filter(s => s.category === category && s.active !== false);
            if (categoryServices.length === 0) return null;
            
            return (
              <div key={category}>
                <h4 className="text-sm font-medium text-swave-text-muted mb-2 capitalize">
                  {category.replace(/_/g, ' ')}
                </h4>
                <div className="space-y-2">
                  {categoryServices.map((service) => (
                    <div key={service.id} className="flex items-center justify-between p-3 rounded-lg bg-swave-bg border border-swave-border">
                      {editingService === service.id ? (
                        <div className="flex-1 grid sm:grid-cols-4 gap-2 items-center">
                          <Input
                            value={service.name}
                            onChange={(e) => {
                              const updated = services.map(s => s.id === service.id ? { ...s, name: e.target.value } : s);
                              setRateCard({ ...rateCard, services: updated });
                            }}
                            className="bg-swave-surface border-swave-border text-sm"
                          />
                          <Input
                            type="number"
                            value={service.setup_cost || 0}
                            onChange={(e) => {
                              const updated = services.map(s => s.id === service.id ? { ...s, setup_cost: parseInt(e.target.value) || 0 } : s);
                              setRateCard({ ...rateCard, services: updated });
                            }}
                            className="bg-swave-surface border-swave-border text-sm"
                            placeholder="Setup"
                          />
                          <Input
                            type="number"
                            value={service.monthly_cost || 0}
                            onChange={(e) => {
                              const updated = services.map(s => s.id === service.id ? { ...s, monthly_cost: parseInt(e.target.value) || 0 } : s);
                              setRateCard({ ...rateCard, services: updated });
                            }}
                            className="bg-swave-surface border-swave-border text-sm"
                            placeholder="Monthly"
                          />
                          <div className="flex gap-1">
                            <Button size="sm" onClick={() => updateService(service.id, service)}>
                              <Save className="w-3 h-3" />
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => setEditingService(null)}>
                              <X className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex-1">
                            <p className="font-medium text-sm">{service.name}</p>
                            <p className="text-xs text-swave-text-muted">{service.description}</p>
                          </div>
                          <div className="flex items-center gap-4">
                            <div className="text-right text-sm">
                              {service.is_one_time ? (
                                <span>EC${service.setup_cost || 0} (one-time)</span>
                              ) : (
                                <>
                                  {service.setup_cost > 0 && <span className="text-swave-text-muted mr-2">Setup: EC${service.setup_cost}</span>}
                                  <span>EC${service.monthly_cost || 0}/mo</span>
                                </>
                              )}
                            </div>
                            <Button size="sm" variant="ghost" onClick={() => setEditingService(service.id)}>
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => deleteService(service.id)} className="text-red-400 hover:text-red-300">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Upgrade Pricing */}
      <Card className="bg-swave-surface border-swave-border">
        <CardHeader>
          <CardTitle className="font-outfit text-base flex items-center gap-2">
            <Zap className="w-5 h-5 text-yellow-500" />
            Upgrade Pricing
          </CardTitle>
          <CardDescription>Pricing for tier upgrades (auto-calculated based on tier differences)</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid sm:grid-cols-3 gap-4">
            {Object.entries(rateCard?.upgrade_pricing || {}).map(([key, upgrade]) => (
              <div key={key} className="p-3 rounded-lg bg-swave-bg border border-swave-border">
                <p className="text-sm font-medium capitalize">{key.replace(/_/g, ' ')}</p>
                <p className="text-xs text-swave-text-muted mb-2">
                  {upgrade.from_tier} → {upgrade.to_tier}
                </p>
                <p className="text-lg font-bold">+EC${upgrade.monthly_difference}/mo</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

// Tier Configuration
const tierConfig = {
  starter: { label: 'Starter', color: 'text-blue-400', bg: 'bg-blue-500/10' },
  growth: { label: 'Growth', color: 'text-purple-400', bg: 'bg-purple-500/10' },
  scale: { label: 'Scale', color: 'text-orange-400', bg: 'bg-orange-500/10' },
};

// Automations Settings Card Component
const AutomationsSettingsCard = () => {
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(null);

  useEffect(() => {
    fetchRules();
  }, []);

  const fetchRules = async () => {
    try {
      const token = localStorage.getItem('swave_token');
      const res = await axios.get(`${API_URL}/automations/rules`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRules(res.data.rules || []);
    } catch (error) {
      console.error('Failed to fetch automation rules:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async (ruleId) => {
    setToggling(ruleId);
    try {
      const token = localStorage.getItem('swave_token');
      const res = await axios.post(`${API_URL}/automations/rules/${ruleId}/toggle`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRules(rules.map(r => r.id === ruleId ? { ...r, is_active: res.data.is_active } : r));
      toast.success(`Automation ${res.data.is_active ? 'enabled' : 'disabled'}`);
    } catch (error) {
      toast.error('Failed to toggle automation');
    } finally {
      setToggling(null);
    }
  };

  const activeCount = rules.filter(r => r.is_active).length;

  return (
    <Card className="bg-swave-surface border-swave-border">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="font-outfit text-base flex items-center gap-2">
              <Zap className="w-5 h-5 text-orange-500" />
              Automations
            </CardTitle>
            <CardDescription>Configure automated workflows and notifications</CardDescription>
          </div>
          <div className="text-sm text-swave-text-muted">
            {activeCount} of {rules.length} active
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-swave-primary" />
          </div>
        ) : rules.length === 0 ? (
          <p className="text-sm text-swave-text-muted text-center py-4">No automation rules configured</p>
        ) : (
          rules.map((rule) => (
            <div key={rule.id} className={`flex items-center justify-between p-4 bg-swave-bg rounded-lg transition-opacity ${!rule.is_active ? 'opacity-60' : ''}`}>
              <div className="flex items-center gap-3">
                <div className={`w-2 h-2 rounded-full ${rule.is_active ? 'bg-green-500' : 'bg-gray-500'}`} />
                <div>
                  <p className="font-medium text-sm">{rule.name}</p>
                  <p className="text-xs text-swave-text-muted">{rule.description || `Trigger: ${rule.trigger_type}`}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {toggling === rule.id ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Switch
                    checked={rule.is_active}
                    onCheckedChange={() => handleToggle(rule.id)}
                    data-testid={`automation-toggle-${rule.id}`}
                  />
                )}
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
};

export const SettingsSection = ({
  settingsTab,
  setSettingsTab,
  adminSettings,
  updateSettings,
  savingSettings,
  resetSettings,
  updatePostingLimits,
  updateSystemRule,
  updateBusinessInfo,
  updateNotificationSettings,
  updatePaymentSettings,
  updateBrandingSettings,
}) => {
  // Email preview modal state
  const [emailPreviewOpen, setEmailPreviewOpen] = useState(false);
  const [emailPreviewType, setEmailPreviewType] = useState('invoice_created');
  
  // Theme context
  const { theme, toggleTheme, isDark } = useTheme();
  
  const openEmailPreview = (type) => {
    setEmailPreviewType(type);
    setEmailPreviewOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Email Preview Modal */}
      <EmailPreviewModal
        isOpen={emailPreviewOpen}
        onClose={() => setEmailPreviewOpen(false)}
        type={emailPreviewType}
        businessInfo={adminSettings?.business_info}
        settings={adminSettings?.notifications}
      />
      
      {/* Settings Navigation */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'appearance', label: 'Appearance', icon: Palette },
          { id: 'rate-card', label: 'Rate Card', icon: DollarSign },
          { id: 'pricing', label: 'Legacy Pricing', icon: DollarSign },
          { id: 'posting', label: 'Posting Limits', icon: FileText },
          { id: 'system', label: 'System Rules', icon: Settings },
          { id: 'business', label: 'Business Info', icon: Globe },
          { id: 'notifications', label: 'Notifications', icon: Bell },
          { id: 'payments', label: 'Payments', icon: CreditCard },
          { id: 'branding', label: 'Branding', icon: Eye },
          { id: 'automations', label: 'Automations', icon: Zap },
          { id: 'drip', label: 'Drip Campaigns', icon: Mail },
        ].map((tab) => (
          <Button
            key={tab.id}
            variant={settingsTab === tab.id ? 'default' : 'outline'}
            size="sm"
            onClick={() => setSettingsTab(tab.id)}
            className={settingsTab === tab.id ? 'bg-swave-primary hover:bg-swave-primary-glow' : 'border-swave-border'}
          >
            <tab.icon className="w-4 h-4 mr-2" />
            {tab.label}
          </Button>
        ))}
      </div>

      {/* Rate Card Section - System Authority for Pricing */}
      {settingsTab === 'rate-card' && (
        <RateCardEditor />
      )}

      {/* Appearance Section */}
      {settingsTab === 'appearance' && (
        <div className="space-y-6">
          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle className="font-outfit text-base flex items-center gap-2">
                <Palette className="w-5 h-5 text-swave-secondary" />
                Theme Settings
              </CardTitle>
              <CardDescription>Customize how the dashboard looks</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Theme Toggle */}
              <div className="space-y-4">
                <Label className="text-sm font-medium">Color Theme</Label>
                <div className="grid grid-cols-2 gap-4">
                  {/* Dark Theme Option */}
                  <button
                    onClick={() => !isDark && toggleTheme()}
                    className={`relative p-4 rounded-xl border-2 transition-all ${
                      isDark 
                        ? 'border-swave-primary bg-swave-primary/10' 
                        : 'border-swave-border hover:border-swave-border/80'
                    }`}
                    data-testid="theme-dark-btn"
                  >
                    <div className="flex flex-col items-center gap-3">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                        isDark ? 'bg-swave-primary/20' : 'bg-gray-800/20'
                      }`}>
                        <Moon className={`w-6 h-6 ${isDark ? 'text-swave-primary' : 'text-gray-500'}`} />
                      </div>
                      <div className="text-center">
                        <p className={`font-medium ${isDark ? 'text-swave-primary' : 'text-swave-text-muted'}`}>Dark</p>
                        <p className="text-xs text-swave-text-muted">Easier on the eyes</p>
                      </div>
                      {isDark && (
                        <div className="absolute top-2 right-2">
                          <CheckCircle2 className="w-5 h-5 text-swave-primary" />
                        </div>
                      )}
                    </div>
                    {/* Theme Preview */}
                    <div className="mt-4 p-3 rounded-lg bg-[#0A0B10] border border-[#2A2B3D]">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-3 h-3 rounded-full bg-[#7B61FF]"></div>
                        <div className="h-2 w-16 rounded bg-[#2A2B3D]"></div>
                      </div>
                      <div className="space-y-1">
                        <div className="h-2 w-full rounded bg-[#14151F]"></div>
                        <div className="h-2 w-3/4 rounded bg-[#14151F]"></div>
                      </div>
                    </div>
                  </button>

                  {/* Light Theme Option */}
                  <button
                    onClick={() => isDark && toggleTheme()}
                    className={`relative p-4 rounded-xl border-2 transition-all ${
                      !isDark 
                        ? 'border-swave-primary bg-swave-primary/10' 
                        : 'border-swave-border hover:border-swave-border/80'
                    }`}
                    data-testid="theme-light-btn"
                  >
                    <div className="flex flex-col items-center gap-3">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                        !isDark ? 'bg-swave-primary/20' : 'bg-yellow-500/10'
                      }`}>
                        <Sun className={`w-6 h-6 ${!isDark ? 'text-swave-primary' : 'text-yellow-500'}`} />
                      </div>
                      <div className="text-center">
                        <p className={`font-medium ${!isDark ? 'text-swave-primary' : 'text-swave-text-muted'}`}>Light</p>
                        <p className="text-xs text-swave-text-muted">White with vibrant accents</p>
                      </div>
                      {!isDark && (
                        <div className="absolute top-2 right-2">
                          <CheckCircle2 className="w-5 h-5 text-swave-primary" />
                        </div>
                      )}
                    </div>
                    {/* Theme Preview - White/Purple/Orange/Pink */}
                    <div className="mt-4 p-3 rounded-lg bg-white border border-[#E5E7EB] shadow-sm">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-3 h-3 rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#EC4899]"></div>
                        <div className="h-2 w-16 rounded bg-[#F3F4F8]"></div>
                      </div>
                      <div className="space-y-1">
                        <div className="h-2 w-full rounded bg-gradient-to-r from-[#8B5CF6]/20 to-[#F97316]/20"></div>
                        <div className="h-2 w-3/4 rounded bg-[#F8F9FC]"></div>
                      </div>
                      <div className="flex gap-1 mt-2">
                        <div className="w-2 h-2 rounded-full bg-[#8B5CF6]"></div>
                        <div className="w-2 h-2 rounded-full bg-[#F97316]"></div>
                        <div className="w-2 h-2 rounded-full bg-[#EC4899]"></div>
                        <div className="w-2 h-2 rounded-full bg-[#06B6D4]"></div>
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Current Theme Info */}
              <div className="p-4 rounded-lg bg-swave-bg border border-swave-border">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {isDark ? (
                      <Moon className="w-5 h-5 text-swave-secondary" />
                    ) : (
                      <Sun className="w-5 h-5 text-yellow-500" />
                    )}
                    <div>
                      <p className="font-medium">Currently using {isDark ? 'Dark' : 'Light'} theme</p>
                      <p className="text-xs text-swave-text-muted">Your preference is saved automatically</p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={toggleTheme}
                    className="border-swave-border"
                    data-testid="theme-toggle-btn"
                  >
                    {isDark ? <Sun className="w-4 h-4 mr-2" /> : <Moon className="w-4 h-4 mr-2" />}
                    Switch to {isDark ? 'Light' : 'Dark'}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Pricing Section */}
      {settingsTab === 'pricing' && (
        <div className="space-y-6">
          {/* Tier Pricing */}
          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle className="font-outfit text-base flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-swave-secondary" />
                Tier Pricing
              </CardTitle>
              <CardDescription>Configure monthly and setup costs for each tier</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {['starter', 'growth', 'scale'].map((tierKey) => {
                const tc = tierConfig[tierKey];
                const tierData = adminSettings?.pricing?.tiers?.[tierKey] || {};
                return (
                  <div key={tierKey} className={`p-4 rounded-lg ${tc.bg} border border-swave-border`}>
                    <div className="flex items-center justify-between mb-4">
                      <span className={`font-semibold text-lg ${tc.color}`}>{tc.label}</span>
                    </div>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div>
                        <Label className="text-xs text-swave-text-muted">Monthly Cost (EC$)</Label>
                        <Input
                          type="number"
                          value={tierData.monthly_cost || 0}
                          onChange={(e) => {
                            const newPricing = { ...adminSettings.pricing };
                            if (!newPricing.tiers) newPricing.tiers = {};
                            if (!newPricing.tiers[tierKey]) newPricing.tiers[tierKey] = {};
                            newPricing.tiers[tierKey].monthly_cost = parseInt(e.target.value) || 0;
                            updateSettings({ pricing: newPricing });
                          }}
                          className="bg-swave-bg border-swave-border mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-xs text-swave-text-muted">Setup Min (EC$)</Label>
                        <Input
                          type="number"
                          value={tierData.setup_min || 0}
                          onChange={(e) => {
                            const newPricing = { ...adminSettings.pricing };
                            if (!newPricing.tiers) newPricing.tiers = {};
                            if (!newPricing.tiers[tierKey]) newPricing.tiers[tierKey] = {};
                            newPricing.tiers[tierKey].setup_min = parseInt(e.target.value) || 0;
                            updateSettings({ pricing: newPricing });
                          }}
                          className="bg-swave-bg border-swave-border mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-xs text-swave-text-muted">Setup Max (EC$)</Label>
                        <Input
                          type="number"
                          value={tierData.setup_max || 0}
                          onChange={(e) => {
                            const newPricing = { ...adminSettings.pricing };
                            if (!newPricing.tiers) newPricing.tiers = {};
                            if (!newPricing.tiers[tierKey]) newPricing.tiers[tierKey] = {};
                            newPricing.tiers[tierKey].setup_max = parseInt(e.target.value) || 0;
                            updateSettings({ pricing: newPricing });
                          }}
                          className="bg-swave-bg border-swave-border mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-xs text-swave-text-muted">Posts/Month</Label>
                        <Input
                          type="number"
                          value={tierData.limits?.posts_per_month || 0}
                          onChange={(e) => {
                            const newPricing = { ...adminSettings.pricing };
                            if (!newPricing.tiers) newPricing.tiers = {};
                            if (!newPricing.tiers[tierKey]) newPricing.tiers[tierKey] = {};
                            if (!newPricing.tiers[tierKey].limits) newPricing.tiers[tierKey].limits = {};
                            newPricing.tiers[tierKey].limits.posts_per_month = parseInt(e.target.value) || 0;
                            updateSettings({ pricing: newPricing });
                          }}
                          className="bg-swave-bg border-swave-border mt-1"
                          placeholder="-1 for unlimited"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {/* Website Packages */}
          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle className="font-outfit text-base flex items-center gap-2">
                <Globe className="w-5 h-5 text-blue-400" />
                Website Packages
              </CardTitle>
              <CardDescription>Configure website build pricing tiers</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {[
                { key: 'rapid_launch', label: 'Rapid Launch', color: 'text-blue-400', bg: 'bg-blue-500/10' },
                { key: 'growth_site', label: 'Growth Site', color: 'text-purple-400', bg: 'bg-purple-500/10' },
                { key: 'premium_platform', label: 'Premium Platform', color: 'text-orange-400', bg: 'bg-orange-500/10' }
              ].map((pkg) => {
                const pkgData = adminSettings?.pricing?.website_packages?.[pkg.key] || {};
                return (
                  <div key={pkg.key} className={`p-4 rounded-lg ${pkg.bg} border border-swave-border`}>
                    <div className="flex items-center justify-between mb-4">
                      <span className={`font-semibold ${pkg.color}`}>{pkg.label}</span>
                    </div>
                    <div className="grid sm:grid-cols-3 gap-4">
                      <div>
                        <Label className="text-xs text-swave-text-muted">Setup Min (EC$)</Label>
                        <Input
                          type="number"
                          value={pkgData.setup_min || 0}
                          onChange={(e) => {
                            const newPricing = { ...adminSettings.pricing };
                            if (!newPricing.website_packages) newPricing.website_packages = {};
                            if (!newPricing.website_packages[pkg.key]) newPricing.website_packages[pkg.key] = {};
                            newPricing.website_packages[pkg.key].setup_min = parseInt(e.target.value) || 0;
                            updateSettings({ pricing: newPricing });
                          }}
                          className="bg-swave-bg border-swave-border mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-xs text-swave-text-muted">Setup Max (EC$)</Label>
                        <Input
                          type="number"
                          value={pkgData.setup_max || 0}
                          onChange={(e) => {
                            const newPricing = { ...adminSettings.pricing };
                            if (!newPricing.website_packages) newPricing.website_packages = {};
                            if (!newPricing.website_packages[pkg.key]) newPricing.website_packages[pkg.key] = {};
                            newPricing.website_packages[pkg.key].setup_max = parseInt(e.target.value) || 0;
                            updateSettings({ pricing: newPricing });
                          }}
                          className="bg-swave-bg border-swave-border mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-xs text-swave-text-muted">Monthly (EC$)</Label>
                        <Input
                          type="number"
                          value={pkgData.monthly || 0}
                          onChange={(e) => {
                            const newPricing = { ...adminSettings.pricing };
                            if (!newPricing.website_packages) newPricing.website_packages = {};
                            if (!newPricing.website_packages[pkg.key]) newPricing.website_packages[pkg.key] = {};
                            newPricing.website_packages[pkg.key].monthly = parseInt(e.target.value) || 0;
                            updateSettings({ pricing: newPricing });
                          }}
                          className="bg-swave-bg border-swave-border mt-1"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {/* App Packages */}
          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle className="font-outfit text-base flex items-center gap-2">
                <Smartphone className="w-5 h-5 text-green-400" />
                App Packages
              </CardTitle>
              <CardDescription>Configure mobile app development pricing</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {[
                { key: 'app_lite', label: 'App Lite', color: 'text-green-400', bg: 'bg-green-500/10' },
                { key: 'app_growth', label: 'App Growth', color: 'text-cyan-400', bg: 'bg-cyan-500/10' },
                { key: 'app_premium', label: 'App Premium', color: 'text-pink-400', bg: 'bg-pink-500/10' }
              ].map((pkg) => {
                const pkgData = adminSettings?.pricing?.app_packages?.[pkg.key] || {};
                return (
                  <div key={pkg.key} className={`p-4 rounded-lg ${pkg.bg} border border-swave-border`}>
                    <div className="flex items-center justify-between mb-4">
                      <span className={`font-semibold ${pkg.color}`}>{pkg.label}</span>
                    </div>
                    <div className="grid sm:grid-cols-3 gap-4">
                      <div>
                        <Label className="text-xs text-swave-text-muted">Setup Min (EC$)</Label>
                        <Input
                          type="number"
                          value={pkgData.setup_min || 0}
                          onChange={(e) => {
                            const newPricing = { ...adminSettings.pricing };
                            if (!newPricing.app_packages) newPricing.app_packages = {};
                            if (!newPricing.app_packages[pkg.key]) newPricing.app_packages[pkg.key] = {};
                            newPricing.app_packages[pkg.key].setup_min = parseInt(e.target.value) || 0;
                            updateSettings({ pricing: newPricing });
                          }}
                          className="bg-swave-bg border-swave-border mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-xs text-swave-text-muted">Setup Max (EC$)</Label>
                        <Input
                          type="number"
                          value={pkgData.setup_max || 0}
                          onChange={(e) => {
                            const newPricing = { ...adminSettings.pricing };
                            if (!newPricing.app_packages) newPricing.app_packages = {};
                            if (!newPricing.app_packages[pkg.key]) newPricing.app_packages[pkg.key] = {};
                            newPricing.app_packages[pkg.key].setup_max = parseInt(e.target.value) || 0;
                            updateSettings({ pricing: newPricing });
                          }}
                          className="bg-swave-bg border-swave-border mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-xs text-swave-text-muted">Monthly (EC$)</Label>
                        <Input
                          type="number"
                          value={pkgData.monthly || 0}
                          onChange={(e) => {
                            const newPricing = { ...adminSettings.pricing };
                            if (!newPricing.app_packages) newPricing.app_packages = {};
                            if (!newPricing.app_packages[pkg.key]) newPricing.app_packages[pkg.key] = {};
                            newPricing.app_packages[pkg.key].monthly = parseInt(e.target.value) || 0;
                            updateSettings({ pricing: newPricing });
                          }}
                          className="bg-swave-bg border-swave-border mt-1"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {/* Add-On Services */}
          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle className="font-outfit text-base flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-yellow-400" />
                Add-On Services
              </CardTitle>
              <CardDescription>Configure pricing for additional services and packages</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {[
                { key: 'logo_brand_kit', label: 'Logo + Brand Kit', color: 'text-yellow-400', bg: 'bg-yellow-500/10', desc: 'Professional logo and complete brand identity', hasMonthly: false },
                { key: 'social_graphics', label: 'Social Media Graphics Pack', color: 'text-pink-400', bg: 'bg-pink-500/10', desc: '10-30 branded templates for marketing', hasMonthly: false },
                { key: 'lead_automation', label: 'Smart Lead & Client Automation', color: 'text-cyan-400', bg: 'bg-cyan-500/10', desc: 'CRM, follow-ups, booking reminders', hasMonthly: true },
                { key: 'sales_funnel', label: 'Sales & Marketing Funnel', color: 'text-purple-400', bg: 'bg-purple-500/10', desc: 'Landing pages, lead magnets, email sequences', hasMonthly: false },
                { key: 'business_ops', label: 'Business Operations Automation', color: 'text-orange-400', bg: 'bg-orange-500/10', desc: 'Invoicing, customer records, dashboards', hasMonthly: false },
                { key: 'content_retainer', label: 'Content Retainer', color: 'text-green-400', bg: 'bg-green-500/10', desc: 'Monthly content creation and management', hasMonthly: true },
                { key: 'ad_management', label: 'Ad Campaign Management', color: 'text-red-400', bg: 'bg-red-500/10', desc: 'Meta & Google Ads setup and optimization', hasMonthly: true },
                { key: 'seo_package', label: 'SEO Package', color: 'text-blue-400', bg: 'bg-blue-500/10', desc: 'Search engine optimization services', hasMonthly: true },
                { key: 'email_marketing', label: 'Email Marketing Setup', color: 'text-indigo-400', bg: 'bg-indigo-500/10', desc: 'Email sequences, newsletters, automation', hasMonthly: true },
                { key: 'consultation', label: 'Strategy Consultation', color: 'text-teal-400', bg: 'bg-teal-500/10', desc: 'Hourly or package-based consulting', hasMonthly: false }
              ].map((addon) => {
                const addonData = adminSettings?.pricing?.addons?.[addon.key] || {};
                return (
                  <div key={addon.key} className={`p-4 rounded-lg ${addon.bg} border border-swave-border`}>
                    <div className="flex items-center justify-between mb-2">
                      <span className={`font-semibold ${addon.color}`}>{addon.label}</span>
                    </div>
                    <p className="text-xs text-swave-text-muted mb-4">{addon.desc}</p>
                    <div className={`grid ${addon.hasMonthly ? 'sm:grid-cols-4' : 'sm:grid-cols-2'} gap-4`}>
                      <div>
                        <Label className="text-xs text-swave-text-muted">Setup Min (EC$)</Label>
                        <Input
                          type="number"
                          value={addonData.setup_min || 0}
                          onChange={(e) => {
                            const newPricing = { ...adminSettings.pricing };
                            if (!newPricing.addons) newPricing.addons = {};
                            if (!newPricing.addons[addon.key]) newPricing.addons[addon.key] = {};
                            newPricing.addons[addon.key].setup_min = parseInt(e.target.value) || 0;
                            updateSettings({ pricing: newPricing });
                          }}
                          className="bg-swave-bg border-swave-border mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-xs text-swave-text-muted">Setup Max (EC$)</Label>
                        <Input
                          type="number"
                          value={addonData.setup_max || 0}
                          onChange={(e) => {
                            const newPricing = { ...adminSettings.pricing };
                            if (!newPricing.addons) newPricing.addons = {};
                            if (!newPricing.addons[addon.key]) newPricing.addons[addon.key] = {};
                            newPricing.addons[addon.key].setup_max = parseInt(e.target.value) || 0;
                            updateSettings({ pricing: newPricing });
                          }}
                          className="bg-swave-bg border-swave-border mt-1"
                        />
                      </div>
                      {addon.hasMonthly && (
                        <>
                          <div>
                            <Label className="text-xs text-swave-text-muted">Monthly Min (EC$)</Label>
                            <Input
                              type="number"
                              value={addonData.monthly_min || 0}
                              onChange={(e) => {
                                const newPricing = { ...adminSettings.pricing };
                                if (!newPricing.addons) newPricing.addons = {};
                                if (!newPricing.addons[addon.key]) newPricing.addons[addon.key] = {};
                                newPricing.addons[addon.key].monthly_min = parseInt(e.target.value) || 0;
                                updateSettings({ pricing: newPricing });
                              }}
                              className="bg-swave-bg border-swave-border mt-1"
                            />
                          </div>
                          <div>
                            <Label className="text-xs text-swave-text-muted">Monthly Max (EC$)</Label>
                            <Input
                              type="number"
                              value={addonData.monthly_max || 0}
                              onChange={(e) => {
                                const newPricing = { ...adminSettings.pricing };
                                if (!newPricing.addons) newPricing.addons = {};
                                if (!newPricing.addons[addon.key]) newPricing.addons[addon.key] = {};
                                newPricing.addons[addon.key].monthly_max = parseInt(e.target.value) || 0;
                                updateSettings({ pricing: newPricing });
                              }}
                              className="bg-swave-bg border-swave-border mt-1"
                            />
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {/* Save Button */}
          <div className="flex justify-end">
            <Button
              onClick={() => updateSettings('pricing', adminSettings?.pricing)}
              className="bg-swave-primary hover:bg-swave-primary-glow"
            >
              <Check className="w-4 h-4 mr-2" />
              Save Pricing Changes
            </Button>
          </div>
        </div>
      )}

      {/* Posting Limits Section */}
      {settingsTab === 'posting' && adminSettings?.posting_limits && (
        <Card className="bg-swave-surface border-swave-border">
          <CardHeader>
            <CardTitle className="font-outfit text-base">Posting Limits by Tier</CardTitle>
            <CardDescription>Configure content limits and rules for each client tier</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {['starter', 'growth', 'scale'].map((tier) => {
              const tc = tierConfig[tier];
              const limits = adminSettings.posting_limits[tier] || {};
              return (
                <div key={tier} className={`p-4 rounded-lg ${tc.bg} border border-swave-border`}>
                  <div className="flex items-center justify-between mb-4">
                    <span className={`font-semibold text-lg ${tc.color}`}>{tc.label}</span>
                  </div>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <Label className="text-xs text-swave-text-muted">Min Posts/Month</Label>
                      <Input
                        type="number"
                        value={limits.min_posts || 0}
                        onChange={(e) => updatePostingLimits(tier, 'min_posts', parseInt(e.target.value))}
                        className="bg-swave-bg border-swave-border mt-1"
                      />
                    </div>
                    <div>
                      <Label className="text-xs text-swave-text-muted">Max Posts/Month</Label>
                      <Input
                        type="number"
                        value={limits.max_posts || 0}
                        onChange={(e) => updatePostingLimits(tier, 'max_posts', parseInt(e.target.value))}
                        className="bg-swave-bg border-swave-border mt-1"
                      />
                    </div>
                    <div>
                      <Label className="text-xs text-swave-text-muted">Content Types</Label>
                      <Select 
                        value={limits.approval_mode || 'manual'}
                        onValueChange={(v) => updatePostingLimits(tier, 'approval_mode', v)}
                      >
                        <SelectTrigger className="bg-swave-bg border-swave-border mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="manual">Manual Approval</SelectItem>
                          <SelectItem value="auto_fallback">Auto-Approve Fallback</SelectItem>
                          <SelectItem value="priority">Priority Scheduling</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-xs text-swave-text-muted">Allowed Types</Label>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {['static', 'reels', 'stories', 'carousels'].map((type) => (
                          <button
                            key={type}
                            onClick={() => {
                              const types = limits.content_types || [];
                              const newTypes = types.includes(type) 
                                ? types.filter(t => t !== type)
                                : [...types, type];
                              updatePostingLimits(tier, 'content_types', newTypes);
                            }}
                            className={`px-2 py-1 text-xs rounded ${
                              (limits.content_types || []).includes(type)
                                ? 'bg-swave-primary text-white'
                                : 'bg-swave-bg text-swave-text-muted'
                            }`}
                          >
                            {type}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
            <Button 
              onClick={() => updateSettings('posting_limits', adminSettings.posting_limits)}
              disabled={savingSettings}
              className="bg-swave-primary hover:bg-swave-primary-glow"
            >
              {savingSettings ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
              Save Posting Limits
            </Button>
          </CardContent>
        </Card>
      )}

      {/* System Rules Section */}
      {settingsTab === 'system' && adminSettings?.system_rules && (
        <Card className="bg-swave-surface border-swave-border">
          <CardHeader>
            <CardTitle className="font-outfit text-base">System Rules</CardTitle>
            <CardDescription>Configure automation and workflow rules</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-swave-bg rounded-lg">
              <div>
                <p className="font-medium text-sm">Auto-approve after deadline</p>
                <p className="text-xs text-swave-text-muted">Automatically approve posts if client doesn&apos;t review</p>
              </div>
              <button
                onClick={() => updateSystemRule('auto_approve_enabled', !adminSettings.system_rules.auto_approve_enabled)}
                className={`w-12 h-6 rounded-full transition-colors ${
                  adminSettings.system_rules.auto_approve_enabled ? 'bg-swave-primary' : 'bg-swave-border'
                }`}
              >
                <div className={`w-5 h-5 rounded-full bg-white transition-transform transform ${
                  adminSettings.system_rules.auto_approve_enabled ? 'translate-x-6' : 'translate-x-0.5'
                }`} />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="p-4 bg-swave-bg rounded-lg">
                <Label className="text-sm font-medium">Max Revision Rounds</Label>
                <p className="text-xs text-swave-text-muted mb-2">Per post before additional charge</p>
                <Input
                  type="number"
                  value={adminSettings.system_rules.max_revision_rounds || 2}
                  onChange={(e) => updateSystemRule('max_revision_rounds', parseInt(e.target.value))}
                  className="bg-swave-surface border-swave-border"
                />
              </div>
              <div className="p-4 bg-swave-bg rounded-lg">
                <Label className="text-sm font-medium">Approval Window (Hours)</Label>
                <p className="text-xs text-swave-text-muted mb-2">Hours before scheduled post</p>
                <Input
                  type="number"
                  value={adminSettings.system_rules.approval_window_hours || 24}
                  onChange={(e) => updateSystemRule('approval_window_hours', parseInt(e.target.value))}
                  className="bg-swave-surface border-swave-border"
                />
              </div>
              <div className="p-4 bg-swave-bg rounded-lg">
                <Label className="text-sm font-medium">Inactive Alert (Days)</Label>
                <p className="text-xs text-swave-text-muted mb-2">Days before flagging inactive clients</p>
                <Input
                  type="number"
                  value={adminSettings.system_rules.inactive_alert_days || 14}
                  onChange={(e) => updateSystemRule('inactive_alert_days', parseInt(e.target.value))}
                  className="bg-swave-surface border-swave-border"
                />
              </div>
              <div className="p-4 bg-swave-bg rounded-lg">
                <Label className="text-sm font-medium">Media Retention (Days)</Label>
                <p className="text-xs text-swave-text-muted mb-2">Days before auto-deleting old media</p>
                <Input
                  type="number"
                  value={adminSettings.system_rules.media_retention_days || 90}
                  onChange={(e) => updateSystemRule('media_retention_days', parseInt(e.target.value))}
                  className="bg-swave-surface border-swave-border"
                />
              </div>
            </div>

            <div className="p-4 bg-swave-bg rounded-lg">
              <Label className="text-sm font-medium mb-2 block">Auto-Approve Tiers</Label>
              <div className="flex gap-2">
                {['starter', 'growth', 'scale'].map((tier) => (
                  <button
                    key={tier}
                    onClick={() => {
                      const tiers = adminSettings.system_rules.auto_approve_tiers || [];
                      const newTiers = tiers.includes(tier)
                        ? tiers.filter(t => t !== tier)
                        : [...tiers, tier];
                      updateSystemRule('auto_approve_tiers', newTiers);
                    }}
                    className={`px-3 py-1.5 text-sm rounded ${
                      (adminSettings.system_rules.auto_approve_tiers || []).includes(tier)
                        ? `${tierConfig[tier].bg} ${tierConfig[tier].color} border-2 border-current`
                        : 'bg-swave-surface text-swave-text-muted border border-swave-border'
                    }`}
                  >
                    {tierConfig[tier].label}
                  </button>
                ))}
              </div>
            </div>

            <Button 
              onClick={() => updateSettings('system_rules', adminSettings.system_rules)}
              disabled={savingSettings}
              className="bg-swave-primary hover:bg-swave-primary-glow"
            >
              {savingSettings ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
              Save System Rules
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Business Info Section */}
      {settingsTab === 'business' && adminSettings?.business_info && (
        <Card className="bg-swave-surface border-swave-border">
          <CardHeader>
            <CardTitle className="font-outfit text-base">Business Information</CardTitle>
            <CardDescription>Configure your company details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs">Company Name</Label>
                <Input
                  value={adminSettings.business_info.company_name || ''}
                  onChange={(e) => updateBusinessInfo('company_name', e.target.value)}
                  className="bg-swave-bg border-swave-border mt-1"
                />
              </div>
              <div>
                <Label className="text-xs">Tagline</Label>
                <Input
                  value={adminSettings.business_info.tagline || ''}
                  onChange={(e) => updateBusinessInfo('tagline', e.target.value)}
                  className="bg-swave-bg border-swave-border mt-1"
                />
              </div>
              <div>
                <Label className="text-xs">Contact Email</Label>
                <Input
                  type="email"
                  value={adminSettings.business_info.contact_email || ''}
                  onChange={(e) => updateBusinessInfo('contact_email', e.target.value)}
                  className="bg-swave-bg border-swave-border mt-1"
                />
              </div>
              <div>
                <Label className="text-xs">Contact Phone</Label>
                <Input
                  value={adminSettings.business_info.contact_phone || ''}
                  onChange={(e) => updateBusinessInfo('contact_phone', e.target.value)}
                  className="bg-swave-bg border-swave-border mt-1"
                />
              </div>
              <div className="sm:col-span-2">
                <Label className="text-xs">Address</Label>
                <Input
                  value={adminSettings.business_info.address || ''}
                  onChange={(e) => updateBusinessInfo('address', e.target.value)}
                  className="bg-swave-bg border-swave-border mt-1"
                />
              </div>
              <div>
                <Label className="text-xs">Timezone</Label>
                <Select
                  value={adminSettings.business_info.timezone || 'America/St_Lucia'}
                  onValueChange={(v) => updateBusinessInfo('timezone', v)}
                >
                  <SelectTrigger className="bg-swave-bg border-swave-border mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="America/St_Lucia">St. Lucia (AST)</SelectItem>
                    <SelectItem value="America/New_York">New York (EST)</SelectItem>
                    <SelectItem value="America/Los_Angeles">Los Angeles (PST)</SelectItem>
                    <SelectItem value="Europe/London">London (GMT)</SelectItem>
                    <SelectItem value="UTC">UTC</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Button 
              onClick={() => updateSettings('business_info', adminSettings.business_info)}
              disabled={savingSettings}
              className="bg-swave-primary hover:bg-swave-primary-glow"
            >
              {savingSettings ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
              Save Business Info
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Notification Settings Section */}
      {settingsTab === 'notifications' && adminSettings?.notifications && (
        <Card className="bg-swave-surface border-swave-border">
          <CardHeader>
            <CardTitle className="font-outfit text-base">Notification Settings</CardTitle>
            <CardDescription>Configure email and alert preferences</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              {[
                { key: 'email_on_new_lead', label: 'New Lead Alert', desc: 'Email when a new lead is captured' },
                { key: 'email_on_quiz_complete', label: 'Quiz Completion', desc: 'Email when someone completes the quiz' },
                { key: 'email_on_booking', label: 'New Booking', desc: 'Email when a call is booked' },
                { key: 'email_on_payment', label: 'Payment Received', desc: 'Email when a payment is made' },
                { key: 'email_on_approval_request', label: 'Approval Request', desc: 'Email when client requests changes' },
              ].map((setting) => (
                <div key={setting.key} className="flex items-center justify-between p-3 bg-swave-bg rounded-lg">
                  <div>
                    <p className="font-medium text-sm">{setting.label}</p>
                    <p className="text-xs text-swave-text-muted">{setting.desc}</p>
                  </div>
                  <button
                    onClick={() => updateNotificationSettings(setting.key, !adminSettings.notifications[setting.key])}
                    className={`w-12 h-6 rounded-full transition-colors ${
                      adminSettings.notifications[setting.key] ? 'bg-swave-primary' : 'bg-swave-border'
                    }`}
                  >
                    <div className={`w-5 h-5 rounded-full bg-white transition-transform transform ${
                      adminSettings.notifications[setting.key] ? 'translate-x-6' : 'translate-x-0.5'
                    }`} />
                  </button>
                </div>
              ))}
            </div>
            
            {/* Content Email Preview */}
            <div className="p-4 bg-gradient-to-r from-pink-500/10 to-purple-500/10 rounded-lg border border-pink-500/20 mt-4">
              <div className="flex items-center gap-2 mb-3">
                <Mail className="w-4 h-4 text-pink-500" />
                <p className="font-medium text-sm">Content Email Templates</p>
              </div>
              <p className="text-xs text-swave-text-muted mb-3">Preview how content notifications appear to your clients</p>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openEmailPreview('content_ready')}
                  className="border-pink-500/30 text-pink-400 hover:bg-pink-500/10 text-xs"
                  data-testid="preview-content-ready-email"
                >
                  <Eye className="w-3 h-3 mr-1" />
                  Content Ready
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openEmailPreview('content_approved')}
                  className="border-pink-500/30 text-pink-400 hover:bg-pink-500/10 text-xs"
                  data-testid="preview-content-approved-email"
                >
                  <Eye className="w-3 h-3 mr-1" />
                  Content Approved
                </Button>
              </div>
            </div>

            <div className="p-4 bg-swave-bg rounded-lg mt-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="font-medium text-sm">Slack Integration</p>
                  <p className="text-xs text-swave-text-muted">Send alerts to Slack channel</p>
                </div>
                <button
                  onClick={() => updateNotificationSettings('slack_enabled', !adminSettings.notifications.slack_enabled)}
                  className={`w-12 h-6 rounded-full transition-colors ${
                    adminSettings.notifications.slack_enabled ? 'bg-swave-primary' : 'bg-swave-border'
                  }`}
                >
                  <div className={`w-5 h-5 rounded-full bg-white transition-transform transform ${
                    adminSettings.notifications.slack_enabled ? 'translate-x-6' : 'translate-x-0.5'
                  }`} />
                </button>
              </div>
              {adminSettings.notifications.slack_enabled && (
                <div>
                  <Label className="text-xs">Slack Webhook URL</Label>
                  <Input
                    value={adminSettings.notifications.slack_webhook_url || ''}
                    onChange={(e) => updateNotificationSettings('slack_webhook_url', e.target.value)}
                    placeholder="https://hooks.slack.com/services/..."
                    className="bg-swave-surface border-swave-border mt-1"
                  />
                </div>
              )}
            </div>

            {/* Payment Reminder Settings */}
            <div className="p-4 bg-gradient-to-r from-blue-500/10 to-purple-500/10 rounded-lg border border-blue-500/20 mt-4">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="font-medium text-sm flex items-center gap-2">
                    <Mail className="w-4 h-4 text-blue-500" />
                    Automated Payment Reminders
                  </p>
                  <p className="text-xs text-swave-text-muted">Send email reminders for upcoming and overdue invoices</p>
                </div>
                <button
                  onClick={() => updateNotificationSettings('payment_reminders_enabled', !adminSettings.notifications.payment_reminders_enabled)}
                  className={`w-12 h-6 rounded-full transition-colors ${
                    adminSettings.notifications.payment_reminders_enabled ? 'bg-swave-primary' : 'bg-swave-border'
                  }`}
                >
                  <div className={`w-5 h-5 rounded-full bg-white transition-transform transform ${
                    adminSettings.notifications.payment_reminders_enabled ? 'translate-x-6' : 'translate-x-0.5'
                  }`} />
                </button>
              </div>
              
              {adminSettings.notifications.payment_reminders_enabled && (
                <div className="space-y-3">
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs">First Reminder (days before due)</Label>
                      <Select
                        value={String(adminSettings.notifications.reminder_days_before || 3)}
                        onValueChange={(v) => updateNotificationSettings('reminder_days_before', parseInt(v))}
                      >
                        <SelectTrigger className="bg-swave-surface border-swave-border mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="1">1 day before</SelectItem>
                          <SelectItem value="2">2 days before</SelectItem>
                          <SelectItem value="3">3 days before</SelectItem>
                          <SelectItem value="5">5 days before</SelectItem>
                          <SelectItem value="7">7 days before</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-xs">Overdue Reminder Frequency</Label>
                      <Select
                        value={String(adminSettings.notifications.overdue_reminder_days || 3)}
                        onValueChange={(v) => updateNotificationSettings('overdue_reminder_days', parseInt(v))}
                      >
                        <SelectTrigger className="bg-swave-surface border-swave-border mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="1">Every day</SelectItem>
                          <SelectItem value="3">Every 3 days</SelectItem>
                          <SelectItem value="7">Every week</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between p-2 bg-swave-surface rounded">
                    <div>
                      <p className="text-xs font-medium">Send on due date</p>
                    </div>
                    <button
                      onClick={() => updateNotificationSettings('reminder_on_due_date', !adminSettings.notifications.reminder_on_due_date)}
                      className={`w-10 h-5 rounded-full transition-colors ${
                        adminSettings.notifications.reminder_on_due_date !== false ? 'bg-swave-primary' : 'bg-swave-border'
                      }`}
                    >
                      <div className={`w-4 h-4 rounded-full bg-white transition-transform transform ${
                        adminSettings.notifications.reminder_on_due_date !== false ? 'translate-x-5' : 'translate-x-0.5'
                      }`} />
                    </button>
                  </div>
                  
                  <div className="flex items-center justify-between p-2 bg-swave-surface rounded">
                    <div>
                      <p className="text-xs font-medium">Include direct payment link</p>
                    </div>
                    <button
                      onClick={() => updateNotificationSettings('include_payment_link', !adminSettings.notifications.include_payment_link)}
                      className={`w-10 h-5 rounded-full transition-colors ${
                        adminSettings.notifications.include_payment_link !== false ? 'bg-swave-primary' : 'bg-swave-border'
                      }`}
                    >
                      <div className={`w-4 h-4 rounded-full bg-white transition-transform transform ${
                        adminSettings.notifications.include_payment_link !== false ? 'translate-x-5' : 'translate-x-0.5'
                      }`} />
                    </button>
                  </div>
                  
                  {/* Email Preview Buttons */}
                  <div className="pt-3 mt-3 border-t border-swave-border/50">
                    <p className="text-xs font-medium text-swave-text-muted mb-2">Preview Email Templates</p>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEmailPreview('payment_reminder')}
                        className="border-swave-border text-xs"
                        data-testid="preview-reminder-email"
                      >
                        <Eye className="w-3 h-3 mr-1" />
                        Reminder
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEmailPreview('payment_due_today')}
                        className="border-swave-border text-xs"
                        data-testid="preview-due-today-email"
                      >
                        <Eye className="w-3 h-3 mr-1" />
                        Due Today
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEmailPreview('payment_overdue')}
                        className="border-swave-border text-xs"
                        data-testid="preview-overdue-email"
                      >
                        <Eye className="w-3 h-3 mr-1" />
                        Overdue
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <Button 
              onClick={() => updateSettings('notifications', adminSettings.notifications)}
              disabled={savingSettings}
              className="bg-swave-primary hover:bg-swave-primary-glow"
            >
              {savingSettings ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
              Save Notification Settings
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Payment Settings Section */}
      {settingsTab === 'payments' && adminSettings?.payment_settings && (
        <Card className="bg-swave-surface border-swave-border">
          <CardHeader>
            <CardTitle className="font-outfit text-base">Payment Settings</CardTitle>
            <CardDescription>Configure currencies and payment methods</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs">Default Currency</Label>
                <Select
                  value={adminSettings.payment_settings.default_currency || 'EC$'}
                  onValueChange={(v) => updatePaymentSettings('default_currency', v)}
                >
                  <SelectTrigger className="bg-swave-bg border-swave-border mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="EC$">EC$ (Eastern Caribbean Dollar)</SelectItem>
                    <SelectItem value="USD">USD (US Dollar)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">EC$ to USD Rate</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={adminSettings.payment_settings.ec_to_usd_rate || 2.7}
                  onChange={(e) => updatePaymentSettings('ec_to_usd_rate', parseFloat(e.target.value))}
                  className="bg-swave-bg border-swave-border mt-1"
                />
              </div>
            </div>

            <div className="space-y-3 mt-4">
              <Label className="text-sm font-medium">Payment Methods</Label>
              {[
                { key: 'stripe_enabled', label: 'Stripe (Cards)', desc: 'Accept credit/debit cards via Stripe', status: 'Connected' },
                { key: 'paypal_enabled', label: 'PayPal', desc: 'Accept PayPal payments', status: 'Connected' },
                { key: 'bank_transfer_enabled', label: 'Bank Transfer', desc: 'Accept direct bank transfers', status: 'Coming Soon' },
              ].map((method) => (
                <div key={method.key} className="flex items-center justify-between p-3 bg-swave-bg rounded-lg">
                  <div className="flex items-center gap-3">
                    <div>
                      <p className="font-medium text-sm">{method.label}</p>
                      <p className="text-xs text-swave-text-muted">{method.desc}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs px-2 py-0.5 rounded ${
                      method.status === 'Connected' ? 'bg-green-500/10 text-green-500' : 'bg-yellow-500/10 text-yellow-500'
                    }`}>
                      {method.status}
                    </span>
                    <button
                      onClick={() => updatePaymentSettings(method.key, !adminSettings.payment_settings[method.key])}
                      disabled={method.status === 'Coming Soon'}
                      className={`w-12 h-6 rounded-full transition-colors ${
                        adminSettings.payment_settings[method.key] ? 'bg-swave-primary' : 'bg-swave-border'
                      } ${method.status === 'Coming Soon' ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      <div className={`w-5 h-5 rounded-full bg-white transition-transform transform ${
                        adminSettings.payment_settings[method.key] ? 'translate-x-6' : 'translate-x-0.5'
                      }`} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between p-3 bg-swave-bg rounded-lg mt-4">
              <div>
                <p className="font-medium text-sm">Auto-Invoice on Onboarding</p>
                <p className="text-xs text-swave-text-muted">Automatically create invoice when client completes onboarding</p>
              </div>
              <button
                onClick={() => updatePaymentSettings('auto_invoice_on_onboarding', !adminSettings.payment_settings.auto_invoice_on_onboarding)}
                className={`w-12 h-6 rounded-full transition-colors ${
                  adminSettings.payment_settings.auto_invoice_on_onboarding ? 'bg-swave-primary' : 'bg-swave-border'
                }`}
              >
                <div className={`w-5 h-5 rounded-full bg-white transition-transform transform ${
                  adminSettings.payment_settings.auto_invoice_on_onboarding ? 'translate-x-6' : 'translate-x-0.5'
                }`} />
              </button>
            </div>
            
            {/* Email Preview - Invoices & Payments */}
            <div className="p-4 bg-gradient-to-r from-green-500/10 to-emerald-500/10 rounded-lg border border-green-500/20 mt-4">
              <div className="flex items-center gap-2 mb-3">
                <Mail className="w-4 h-4 text-green-500" />
                <p className="font-medium text-sm">Invoice Email Templates</p>
              </div>
              <p className="text-xs text-swave-text-muted mb-3">Preview how invoice emails appear to your clients</p>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openEmailPreview('invoice_created')}
                  className="border-green-500/30 text-green-400 hover:bg-green-500/10 text-xs"
                  data-testid="preview-invoice-email"
                >
                  <Eye className="w-3 h-3 mr-1" />
                  New Invoice
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openEmailPreview('payment_received')}
                  className="border-green-500/30 text-green-400 hover:bg-green-500/10 text-xs"
                  data-testid="preview-receipt-email"
                >
                  <Eye className="w-3 h-3 mr-1" />
                  Payment Receipt
                </Button>
              </div>
            </div>

            <Button 
              onClick={() => updateSettings('payment_settings', adminSettings.payment_settings)}
              disabled={savingSettings}
              className="bg-swave-primary hover:bg-swave-primary-glow"
            >
              {savingSettings ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
              Save Payment Settings
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Client Portal Branding Section */}
      {settingsTab === 'branding' && adminSettings?.branding && (
        <div className="space-y-6">
          {/* Company Identity */}
          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle className="font-outfit text-base flex items-center gap-2">
                <Globe className="w-5 h-5 text-swave-primary" />
                Company Identity
              </CardTitle>
              <CardDescription>Customize your brand presence in the client portal</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs">Company Name</Label>
                  <Input
                    data-testid="branding-company-name"
                    value={adminSettings.branding.company_name || 'SWAVE'}
                    onChange={(e) => updateBrandingSettings('company_name', e.target.value)}
                    placeholder="Your Company Name"
                    className="bg-swave-bg border-swave-border mt-1"
                  />
                </div>
                <div>
                  <Label className="text-xs">Tagline</Label>
                  <Input
                    data-testid="branding-tagline"
                    value={adminSettings.branding.tagline || 'Growth Operating System'}
                    onChange={(e) => updateBrandingSettings('tagline', e.target.value)}
                    placeholder="Your company tagline"
                    className="bg-swave-bg border-swave-border mt-1"
                  />
                </div>
              </div>
              
              <div className="grid sm:grid-cols-2 gap-4">
                <LogoUploadField
                  currentLogoUrl={adminSettings.branding.logo_url}
                  onUploadComplete={(url) => {
                    updateBrandingSettings('logo_url', url);
                  }}
                />
                <div>
                  <Label className="text-xs">Favicon URL</Label>
                  <Input
                    data-testid="branding-favicon-url"
                    value={adminSettings.branding.favicon_url || ''}
                    onChange={(e) => updateBrandingSettings('favicon_url', e.target.value)}
                    placeholder="https://example.com/favicon.ico"
                    className="bg-swave-bg border-swave-border mt-1"
                  />
                </div>
              </div>
              
              {/* White Label Toggle */}
              <div className="flex items-center justify-between p-4 bg-swave-bg rounded-lg border border-swave-border">
                <div>
                  <Label className="text-sm font-medium">White Label Mode</Label>
                  <p className="text-xs text-swave-text-muted mt-1">
                    Hide &quot;Powered by Swave&quot; branding in client portal
                  </p>
                </div>
                <button
                  data-testid="branding-white-label-toggle"
                  onClick={() => updateBrandingSettings('white_label', !adminSettings.branding.white_label)}
                  className={`relative w-12 h-6 rounded-full transition-colors ${
                    adminSettings.branding.white_label ? 'bg-swave-primary' : 'bg-swave-border'
                  }`}
                >
                  <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                    adminSettings.branding.white_label ? 'translate-x-7' : 'translate-x-1'
                  }`} />
                </button>
              </div>
            </CardContent>
          </Card>
          
          {/* Color Theme */}
          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle className="font-outfit text-base flex items-center gap-2">
                <Eye className="w-5 h-5 text-purple-500" />
                Color Theme
              </CardTitle>
              <CardDescription>Customize the visual appearance of your client portal</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <Label className="text-xs">Primary Color</Label>
                  <div className="flex items-center gap-2 mt-1">
                    <input
                      type="color"
                      data-testid="branding-primary-color"
                      value={adminSettings.branding.primary_color || '#00d4aa'}
                      onChange={(e) => updateBrandingSettings('primary_color', e.target.value)}
                      className="w-10 h-10 rounded cursor-pointer border-0"
                    />
                    <Input
                      value={adminSettings.branding.primary_color || '#00d4aa'}
                      onChange={(e) => updateBrandingSettings('primary_color', e.target.value)}
                      className="bg-swave-bg border-swave-border flex-1"
                    />
                  </div>
                </div>
                <div>
                  <Label className="text-xs">Secondary Color</Label>
                  <div className="flex items-center gap-2 mt-1">
                    <input
                      type="color"
                      data-testid="branding-secondary-color"
                      value={adminSettings.branding.secondary_color || '#9B59B6'}
                      onChange={(e) => updateBrandingSettings('secondary_color', e.target.value)}
                      className="w-10 h-10 rounded cursor-pointer border-0"
                    />
                    <Input
                      value={adminSettings.branding.secondary_color || '#9B59B6'}
                      onChange={(e) => updateBrandingSettings('secondary_color', e.target.value)}
                      className="bg-swave-bg border-swave-border flex-1"
                    />
                  </div>
                </div>
                <div>
                  <Label className="text-xs">Accent Color</Label>
                  <div className="flex items-center gap-2 mt-1">
                    <input
                      type="color"
                      data-testid="branding-accent-color"
                      value={adminSettings.branding.accent_color || '#ff6b6b'}
                      onChange={(e) => updateBrandingSettings('accent_color', e.target.value)}
                      className="w-10 h-10 rounded cursor-pointer border-0"
                    />
                    <Input
                      value={adminSettings.branding.accent_color || '#ff6b6b'}
                      onChange={(e) => updateBrandingSettings('accent_color', e.target.value)}
                      className="bg-swave-bg border-swave-border flex-1"
                    />
                  </div>
                </div>
              </div>
              
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs">Background Color</Label>
                  <div className="flex items-center gap-2 mt-1">
                    <input
                      type="color"
                      data-testid="branding-background-color"
                      value={adminSettings.branding.background_color || '#0a0a0f'}
                      onChange={(e) => updateBrandingSettings('background_color', e.target.value)}
                      className="w-10 h-10 rounded cursor-pointer border-0"
                    />
                    <Input
                      value={adminSettings.branding.background_color || '#0a0a0f'}
                      onChange={(e) => updateBrandingSettings('background_color', e.target.value)}
                      className="bg-swave-bg border-swave-border flex-1"
                    />
                  </div>
                </div>
                <div>
                  <Label className="text-xs">Text Color</Label>
                  <div className="flex items-center gap-2 mt-1">
                    <input
                      type="color"
                      data-testid="branding-text-color"
                      value={adminSettings.branding.text_color || '#ffffff'}
                      onChange={(e) => updateBrandingSettings('text_color', e.target.value)}
                      className="w-10 h-10 rounded cursor-pointer border-0"
                    />
                    <Input
                      value={adminSettings.branding.text_color || '#ffffff'}
                      onChange={(e) => updateBrandingSettings('text_color', e.target.value)}
                      className="bg-swave-bg border-swave-border flex-1"
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
          
          {/* Live Preview */}
          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle className="font-outfit text-base flex items-center gap-2">
                <Smartphone className="w-5 h-5 text-blue-500" />
                Client Portal Preview
              </CardTitle>
              <CardDescription>See how your branding will look to clients</CardDescription>
            </CardHeader>
            <CardContent>
              <div 
                className="rounded-xl overflow-hidden border-2 border-swave-border"
                style={{ backgroundColor: adminSettings.branding.background_color || '#0a0a0f' }}
              >
                {/* Mock Header */}
                <div 
                  className="p-4 border-b flex items-center justify-between"
                  style={{ 
                    borderColor: adminSettings.branding.primary_color + '40',
                    backgroundColor: (adminSettings.branding.background_color || '#0a0a0f') + 'ee'
                  }}
                >
                  <div className="flex items-center gap-3">
                    {adminSettings.branding.logo_url ? (
                      <img 
                        src={adminSettings.branding.logo_url} 
                        alt="Logo" 
                        className="h-8 object-contain"
                        onError={(e) => e.target.style.display = 'none'}
                      />
                    ) : (
                      <div 
                        className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-white"
                        style={{ backgroundColor: adminSettings.branding.primary_color }}
                      >
                        {(adminSettings.branding.company_name || 'S')[0]}
                      </div>
                    )}
                    <div>
                      <div 
                        className="font-bold text-sm"
                        style={{ color: adminSettings.branding.text_color || '#ffffff' }}
                      >
                        {adminSettings.branding.company_name || 'SWAVE'}
                      </div>
                      <div 
                        className="text-xs opacity-60"
                        style={{ color: adminSettings.branding.text_color || '#ffffff' }}
                      >
                        {adminSettings.branding.tagline || 'Growth Operating System'}
                      </div>
                    </div>
                  </div>
                  <div 
                    className="px-3 py-1.5 rounded-full text-xs font-medium"
                    style={{ 
                      backgroundColor: adminSettings.branding.primary_color + '20',
                      color: adminSettings.branding.primary_color
                    }}
                  >
                    Client Portal
                  </div>
                </div>
                
                {/* Mock Content */}
                <div className="p-6 space-y-4">
                  <div 
                    className="text-lg font-bold"
                    style={{ color: adminSettings.branding.text_color || '#ffffff' }}
                  >
                    Welcome back, Client!
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { label: 'Posts', value: '24', color: adminSettings.branding.primary_color },
                      { label: 'Engagement', value: '2.4K', color: adminSettings.branding.secondary_color },
                      { label: 'Growth', value: '+12%', color: adminSettings.branding.accent_color }
                    ].map((stat, i) => (
                      <div 
                        key={i}
                        className="p-3 rounded-lg"
                        style={{ backgroundColor: stat.color + '15' }}
                      >
                        <div 
                          className="text-xl font-bold"
                          style={{ color: stat.color }}
                        >
                          {stat.value}
                        </div>
                        <div 
                          className="text-xs opacity-60"
                          style={{ color: adminSettings.branding.text_color || '#ffffff' }}
                        >
                          {stat.label}
                        </div>
                      </div>
                    ))}
                  </div>
                  <button
                    className="w-full py-2.5 rounded-lg text-sm font-medium text-white"
                    style={{ backgroundColor: adminSettings.branding.primary_color }}
                  >
                    View Dashboard
                  </button>
                </div>
                
                {/* Footer with "Powered by" */}
                {!adminSettings.branding.white_label && (
                  <div 
                    className="p-3 border-t text-center text-xs opacity-50"
                    style={{ 
                      borderColor: adminSettings.branding.primary_color + '20',
                      color: adminSettings.branding.text_color || '#ffffff'
                    }}
                  >
                    Powered by <span style={{ color: adminSettings.branding.primary_color }}>Swave</span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
          
          {/* Save Button */}
          <div className="flex justify-end">
            <Button 
              data-testid="save-branding-btn"
              onClick={() => updateSettings('branding', adminSettings.branding)}
              disabled={savingSettings}
              className="bg-swave-primary hover:bg-swave-primary-glow"
            >
              {savingSettings ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
              Save Branding Settings
            </Button>
          </div>
        </div>
      )}

      {/* Automations Section */}
      {settingsTab === 'automations' && (
        <AutomationsSettingsCard />
      )}

      {/* Drip Campaigns Section */}
      {settingsTab === 'drip' && (
        <DripCampaignsPanel />
      )}

      {/* Danger Zone */}
      <Card className="bg-red-500/5 border-red-500/20">
        <CardHeader>
          <CardTitle className="font-outfit text-base text-red-500">Danger Zone</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-sm">Reset All Settings</p>
              <p className="text-xs text-swave-text-muted">Reset all settings to their default values. This cannot be undone.</p>
            </div>
            <Button 
              variant="outline" 
              onClick={resetSettings}
              disabled={savingSettings}
              className="border-red-500/50 text-red-500 hover:bg-red-500/10"
            >
              {savingSettings ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <AlertTriangle className="w-4 h-4 mr-2" />}
              Reset to Defaults
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
