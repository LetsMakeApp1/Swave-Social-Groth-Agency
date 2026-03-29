import { useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Globe, ImagePlus, Loader2, RefreshCcw, Rocket, Save, Upload, Eye, Link as LinkIcon, Type, PanelTop, ShieldCheck } from 'lucide-react';

import { Button } from '../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Switch } from '../ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { DEFAULT_HOMEPAGE_CONTENT, DEFAULT_SERVICES_PAGE_CONTENT, normalizeHomepageContent, normalizeServicesPageContent } from '../../lib/publicSiteDefaults';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';
const APP_ORIGIN = process.env.REACT_APP_BACKEND_URL;

const TAB_OPTIONS = [
  { id: 'homepage', label: 'Homepage', icon: Globe },
  { id: 'services', label: 'Services Pages', icon: PanelTop },
  { id: 'global', label: 'Global Public Content', icon: Type },
  { id: 'seo', label: 'SEO / Meta', icon: LinkIcon },
];

const CTA_VARIANTS = ['primary', 'outline', 'ghost'];
const ICON_OPTIONS = ['share2', 'camera', 'globe', 'smartphone', 'target', 'sparkles', 'message_square', 'rocket', 'eye', 'users', 'dollar_sign'];
const SERVICES_OVERRIDE_IDS = ['social_management', 'content_creation', 'website_development', 'app_development', 'paid_advertising', 'brand_strategy', 'video_production', 'analytics_reporting'];

const clone = (value) => JSON.parse(JSON.stringify(value));
const getIn = (obj, path) => path.split('.').reduce((acc, key) => (acc ? acc[key] : undefined), obj);

const setIn = (obj, path, value) => {
  const next = clone(obj);
  const keys = path.split('.');
  let cursor = next;
  keys.slice(0, -1).forEach((key) => {
    if (cursor[key] === undefined) cursor[key] = {};
    cursor = cursor[key];
  });
  cursor[keys[keys.length - 1]] = value;
  return next;
};

const resolveMediaUrl = (asset) => {
  if (!asset) return '';
  const url = typeof asset === 'string' ? asset : asset.url;
  if (!url) return '';
  return url.startsWith('http') ? url : `${APP_ORIGIN}${url}`;
};

const StructuredListEditor = ({ title, description, items, onAdd, onRemove, renderItem, addLabel, testIdPrefix }) => (
  <div className="space-y-3 rounded-2xl border border-swave-border bg-swave-bg/40 p-4">
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-sm font-medium text-swave-text">{title}</p>
        {description && <p className="text-xs text-swave-text-muted">{description}</p>}
      </div>
      <Button type="button" size="sm" variant="outline" onClick={onAdd} className="border-swave-border" data-testid={`${testIdPrefix}-add`}>
        {addLabel}
      </Button>
    </div>
    <div className="space-y-3">
      {(items || []).map((item, index) => (
        <div key={item.id || `${testIdPrefix}-${index}`} className="rounded-2xl border border-swave-border bg-swave-surface p-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-xs uppercase tracking-[0.18em] text-swave-text-muted">Item {index + 1}</p>
            <Button type="button" size="sm" variant="ghost" onClick={() => onRemove(index)} data-testid={`${testIdPrefix}-remove-${index}`}>
              Remove
            </Button>
          </div>
          {renderItem(item, index)}
        </div>
      ))}
    </div>
  </div>
);

export const PublicSiteEditor = () => {
  const [activeTab, setActiveTab] = useState('homepage');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [rollingBack, setRollingBack] = useState(false);
  const [contentDoc, setContentDoc] = useState(null);
  const [servicesDoc, setServicesDoc] = useState(null);
  const [draft, setDraft] = useState(DEFAULT_HOMEPAGE_CONTENT);
  const [servicesDraft, setServicesDraft] = useState(DEFAULT_SERVICES_PAGE_CONTENT);
  const [mediaItems, setMediaItems] = useState([]);
  const fileInputRefs = useRef({});

  const homepage = useMemo(() => normalizeHomepageContent(draft), [draft]);
  const servicesContent = useMemo(() => normalizeServicesPageContent(servicesDraft), [servicesDraft]);
  const currentPageKey = activeTab === 'services' ? 'services' : 'homepage';
  const currentDoc = currentPageKey === 'services' ? servicesDoc : contentDoc;

  useEffect(() => {
    loadEditor();
  }, []);

  const loadEditor = async () => {
    setLoading(true);
    try {
      const [pageRes, servicesRes, mediaRes] = await Promise.all([
        axios.get(`${API_URL}/admin/public-site/homepage`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('swave_token')}` },
        }),
        axios.get(`${API_URL}/admin/public-site/services`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('swave_token')}` },
        }),
        axios.get(`${API_URL}/admin/public-site/media?page=homepage`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('swave_token')}` },
        }),
      ]);

      setContentDoc(pageRes.data);
      setDraft(normalizeHomepageContent(pageRes.data.draft));
      setServicesDoc(servicesRes.data);
      setServicesDraft(normalizeServicesPageContent(servicesRes.data.draft));
      setMediaItems(mediaRes.data.items || []);
    } catch (error) {
      console.error('Failed to load public site editor:', error);
      toast.error('Failed to load Public Site editor');
    } finally {
      setLoading(false);
    }
  };

  const saveDraft = async () => {
    if (currentPageKey === 'homepage' && (!homepage.hero.headline || !homepage.hero.primary_cta?.label || !homepage.hero.primary_cta?.destination)) {
      toast.error('Hero headline and primary CTA are required before saving.');
      return;
    }

    if (currentPageKey === 'services' && (!servicesContent.list_page.heading || !servicesContent.list_page.primary_cta?.label || !servicesContent.list_page.primary_cta?.destination)) {
      toast.error('Services page heading and primary CTA are required before saving.');
      return;
    }

    setSaving(true);
    try {
      const content = currentPageKey === 'services' ? servicesContent : homepage;
      const res = await axios.put(`${API_URL}/admin/public-site/${currentPageKey}/draft`, { content }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('swave_token')}` },
      });
      if (currentPageKey === 'services') {
        setServicesDoc(res.data);
        setServicesDraft(normalizeServicesPageContent(res.data.draft));
      } else {
        setContentDoc(res.data);
        setDraft(normalizeHomepageContent(res.data.draft));
      }
      toast.success(`${currentPageKey === 'services' ? 'Services page' : 'Homepage'} draft saved`);
    } catch (error) {
      console.error('Failed to save public page draft:', error);
      toast.error(error.response?.data?.detail || 'Failed to save draft');
    } finally {
      setSaving(false);
    }
  };

  const publishHomepage = async () => {
    if (!window.confirm('Publish the current homepage draft live?')) return;
    setPublishing(true);
    try {
      const res = await axios.post(`${API_URL}/admin/public-site/${currentPageKey}/publish`, {}, {
        headers: { Authorization: `Bearer ${localStorage.getItem('swave_token')}` },
      });
      if (currentPageKey === 'services') {
        setServicesDoc(res.data);
        setServicesDraft(normalizeServicesPageContent(res.data.draft));
      } else {
        setContentDoc(res.data);
        setDraft(normalizeHomepageContent(res.data.draft));
      }
      toast.success(`${currentPageKey === 'services' ? 'Services page' : 'Homepage'} published`);
    } catch (error) {
      console.error('Failed to publish homepage:', error);
      toast.error(error.response?.data?.detail || 'Failed to publish homepage');
    } finally {
      setPublishing(false);
    }
  };

  const rollbackHomepage = async () => {
    if (!window.confirm('Roll back the homepage to the previous published snapshot?')) return;
    setRollingBack(true);
    try {
      const res = await axios.post(`${API_URL}/admin/public-site/${currentPageKey}/rollback`, {}, {
        headers: { Authorization: `Bearer ${localStorage.getItem('swave_token')}` },
      });
      if (currentPageKey === 'services') {
        setServicesDoc(res.data);
        setServicesDraft(normalizeServicesPageContent(res.data.draft));
      } else {
        setContentDoc(res.data);
        setDraft(normalizeHomepageContent(res.data.draft));
      }
      toast.success(`${currentPageKey === 'services' ? 'Services page' : 'Homepage'} rolled back to the previous published version`);
    } catch (error) {
      console.error('Failed to rollback homepage:', error);
      toast.error(error.response?.data?.detail || 'Failed to rollback homepage');
    } finally {
      setRollingBack(false);
    }
  };

  const updateField = (path, value) => setDraft((prev) => setIn(prev, path, value));
  const updateServicesField = (path, value) => setServicesDraft((prev) => setIn(prev, path, value));

  const updateArrayItem = (path, index, field, value) => {
    const nextItems = clone(getIn(homepage, path) || []);
    nextItems[index] = { ...nextItems[index], [field]: value };
    updateField(path, nextItems);
  };

  const addArrayItem = (path, newItem) => {
    updateField(path, [...(getIn(homepage, path) || []), newItem]);
  };

  const addServicesArrayItem = (path, newItem) => {
    updateServicesField(path, [...(getIn(servicesContent, path) || []), newItem]);
  };

  const removeArrayItem = (path, index) => {
    updateField(path, (getIn(homepage, path) || []).filter((_, itemIndex) => itemIndex !== index));
  };

  const removeServicesArrayItem = (path, index) => {
    updateServicesField(path, (getIn(servicesContent, path) || []).filter((_, itemIndex) => itemIndex !== index));
  };

  const uploadAsset = async (path, section, file, pageKey = currentPageKey) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('page', pageKey);
    formData.append('section', section);
    formData.append('label', file.name);
    formData.append('alt_text', file.name.replace(/\.[^.]+$/, ''));

    try {
      const res = await axios.post(`${API_URL}/admin/public-site/media`, formData, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('swave_token')}`,
          'Content-Type': 'multipart/form-data',
        },
      });
      const uploaded = res.data;
      setMediaItems((prev) => [uploaded, ...prev.filter((item) => item.id !== uploaded.id)]);
      const updater = pageKey === 'services' ? updateServicesField : updateField;
      updater(path, {
        url: uploaded.url,
        alt: uploaded.alt_text || file.name,
        label: uploaded.label || file.name,
        media_id: uploaded.id,
      });
      toast.success('Image uploaded');
    } catch (error) {
      console.error('Failed to upload public site asset:', error);
      toast.error(error.response?.data?.detail || 'Failed to upload image');
    }
  };

  const removeAsset = async (path, pageKey = currentPageKey) => {
    const source = pageKey === 'services' ? servicesContent : homepage;
    const asset = getIn(source, path);
    if (asset?.media_id) {
      try {
        await axios.delete(`${API_URL}/admin/public-site/media/${asset.media_id}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('swave_token')}` },
        });
        setMediaItems((prev) => prev.filter((item) => item.id !== asset.media_id));
      } catch (error) {
        console.error('Failed to delete public site image:', error);
        toast.error(error.response?.data?.detail || 'Failed to remove image');
        return;
      }
    }
    const updater = pageKey === 'services' ? updateServicesField : updateField;
    updater(path, { url: '', alt: '', label: '', media_id: null });
  };

  const renderTextField = (label, path, testId, placeholder = '') => (
    <div>
      <Label className="text-xs text-swave-text-muted">{label}</Label>
      <Input value={getIn(homepage, path) || ''} onChange={(e) => updateField(path, e.target.value)} className="mt-1 bg-swave-bg border-swave-border" placeholder={placeholder} data-testid={testId} />
    </div>
  );

  const renderTextareaField = (label, path, testId, rows = 4) => (
    <div>
      <Label className="text-xs text-swave-text-muted">{label}</Label>
      <Textarea value={getIn(homepage, path) || ''} onChange={(e) => updateField(path, e.target.value)} rows={rows} className="mt-1 bg-swave-bg border-swave-border" data-testid={testId} />
    </div>
  );

  const renderServicesTextField = (label, path, testId, placeholder = '') => (
    <div>
      <Label className="text-xs text-swave-text-muted">{label}</Label>
      <Input value={getIn(servicesContent, path) || ''} onChange={(e) => updateServicesField(path, e.target.value)} className="mt-1 bg-swave-bg border-swave-border" placeholder={placeholder} data-testid={testId} />
    </div>
  );

  const renderServicesTextareaField = (label, path, testId, rows = 4) => (
    <div>
      <Label className="text-xs text-swave-text-muted">{label}</Label>
      <Textarea value={getIn(servicesContent, path) || ''} onChange={(e) => updateServicesField(path, e.target.value)} rows={rows} className="mt-1 bg-swave-bg border-swave-border" data-testid={testId} />
    </div>
  );

  const renderServicesCtaFields = (title, prefix, testPrefix) => (
    <div className="grid gap-4 md:grid-cols-3 rounded-2xl border border-swave-border bg-swave-bg/40 p-4">
      <div className="md:col-span-3"><p className="text-sm font-medium text-swave-text">{title}</p></div>
      {renderServicesTextField('Label', `${prefix}.label`, `${testPrefix}-label`, 'Button label')}
      {renderServicesTextField('Destination', `${prefix}.destination`, `${testPrefix}-destination`, '/services or proposal_modal')}
      <div>
        <Label className="text-xs text-swave-text-muted">Style variant</Label>
        <Select value={getIn(servicesContent, `${prefix}.variant`) || 'primary'} onValueChange={(value) => updateServicesField(`${prefix}.variant`, value)}>
          <SelectTrigger className="mt-1 bg-swave-bg border-swave-border" data-testid={`${testPrefix}-variant`}><SelectValue /></SelectTrigger>
          <SelectContent>{CTA_VARIANTS.map((variant) => <SelectItem key={variant} value={variant}>{variant}</SelectItem>)}</SelectContent>
        </Select>
      </div>
    </div>
  );

  const renderServicesMediaField = (title, path, section, testPrefix) => {
    const asset = getIn(servicesContent, path);
    const previewUrl = resolveMediaUrl(asset);
    return (
      <div className="rounded-2xl border border-swave-border bg-swave-bg/40 p-4 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-swave-text">{title}</p>
            <p className="text-xs text-swave-text-muted">Optional managed image for this services-page section.</p>
          </div>
          <div className="flex gap-2">
            <input ref={(node) => { fileInputRefs.current[testPrefix] = node; }} type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && uploadAsset(path, section, e.target.files[0], 'services')} />
            <Button type="button" size="sm" variant="outline" className="border-swave-border" onClick={() => fileInputRefs.current[testPrefix]?.click()} data-testid={`${testPrefix}-upload`}><Upload className="w-4 h-4 mr-2" /> Upload</Button>
            {(asset?.url || asset?.media_id) && <Button type="button" size="sm" variant="ghost" onClick={() => removeAsset(path, 'services')} data-testid={`${testPrefix}-remove`}>Remove</Button>}
          </div>
        </div>
        {previewUrl ? <img src={previewUrl} alt={asset?.alt || title} className="h-32 w-full rounded-2xl border border-swave-border object-cover" data-testid={`${testPrefix}-preview`} /> : <div className="flex h-28 items-center justify-center rounded-2xl border border-dashed border-swave-border bg-swave-surface text-sm text-swave-text-muted"><ImagePlus className="mr-2 h-4 w-4" /> No image selected</div>}
        <div className="grid gap-4 md:grid-cols-2">
          {renderServicesTextField('Image label', `${path}.label`, `${testPrefix}-label`, 'Internal label')}
          {renderServicesTextField('Alt text', `${path}.alt`, `${testPrefix}-alt`, 'Accessible image description')}
        </div>
      </div>
    );
  };

  const renderCtaFields = (title, prefix, testPrefix) => (
    <div className="grid gap-4 md:grid-cols-3 rounded-2xl border border-swave-border bg-swave-bg/40 p-4">
      <div className="md:col-span-3">
        <p className="text-sm font-medium text-swave-text">{title}</p>
      </div>
      {renderTextField('Label', `${prefix}.label`, `${testPrefix}-label`, 'Button label')}
      {renderTextField('Destination', `${prefix}.destination`, `${testPrefix}-destination`, '/start or #services')}
      <div>
        <Label className="text-xs text-swave-text-muted">Style variant</Label>
        <Select value={getIn(homepage, `${prefix}.variant`) || 'primary'} onValueChange={(value) => updateField(`${prefix}.variant`, value)}>
          <SelectTrigger className="mt-1 bg-swave-bg border-swave-border" data-testid={`${testPrefix}-variant`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CTA_VARIANTS.map((variant) => (
              <SelectItem key={variant} value={variant}>{variant}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );

  const renderMediaField = (title, path, section, testPrefix) => {
    const asset = getIn(homepage, path);
    const previewUrl = resolveMediaUrl(asset);
    return (
      <div className="rounded-2xl border border-swave-border bg-swave-bg/40 p-4 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-swave-text">{title}</p>
            <p className="text-xs text-swave-text-muted">Upload, replace, or remove the image for this homepage section.</p>
          </div>
          <div className="flex gap-2">
            <input
              ref={(node) => { fileInputRefs.current[testPrefix] = node; }}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && uploadAsset(path, section, e.target.files[0])}
            />
            <Button type="button" size="sm" variant="outline" className="border-swave-border" onClick={() => fileInputRefs.current[testPrefix]?.click()} data-testid={`${testPrefix}-upload`}>
              <Upload className="w-4 h-4 mr-2" /> Upload
            </Button>
            {(asset?.url || asset?.media_id) && (
              <Button type="button" size="sm" variant="ghost" onClick={() => removeAsset(path)} data-testid={`${testPrefix}-remove`}>
                Remove
              </Button>
            )}
          </div>
        </div>
        {previewUrl ? (
          <div className="overflow-hidden rounded-2xl border border-swave-border bg-black/20" data-testid={`${testPrefix}-preview`}>
            <img src={previewUrl} alt={asset?.alt || title} className="h-40 w-full object-cover" />
          </div>
        ) : (
          <div className="flex h-32 items-center justify-center rounded-2xl border border-dashed border-swave-border bg-swave-surface text-sm text-swave-text-muted" data-testid={`${testPrefix}-empty`}>
            <ImagePlus className="mr-2 h-4 w-4" /> No image selected
          </div>
        )}
        <div className="grid gap-4 md:grid-cols-2">
          {renderTextField('Image label', `${path}.label`, `${testPrefix}-label`, 'Internal label')}
          {renderTextField('Alt text', `${path}.alt`, `${testPrefix}-alt`, 'Accessible image description')}
        </div>
      </div>
    );
  };

  if (loading) {
    return <div className="flex items-center justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-swave-primary" /></div>;
  }

  return (
    <div className="space-y-6" data-testid="public-site-editor">
      <Card className="bg-swave-surface border-swave-border overflow-hidden">
        <CardHeader className="border-b border-swave-border/70 bg-gradient-to-r from-swave-primary/10 via-transparent to-swave-cta/10">
          <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
            <div className="space-y-2">
              <CardTitle className="font-outfit text-lg flex items-center gap-2"><Rocket className="w-5 h-5 text-swave-primary" /> Public Site Editor</CardTitle>
              <CardDescription className="max-w-3xl">
                Homepage-first publishing controls for SWAVE. Draft safely, publish intentionally, and keep a rollback snapshot before public changes go live.
              </CardDescription>
            </div>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <div className="rounded-2xl border border-swave-border bg-swave-bg/80 px-4 py-3" data-testid="public-site-last-updated">
                <p className="text-xs uppercase tracking-[0.18em] text-swave-text-muted">Last updated</p>
                <p className="mt-2 text-sm font-medium text-swave-text">{currentDoc?.updated_at ? new Date(currentDoc.updated_at).toLocaleString() : '—'}</p>
              </div>
              <div className="rounded-2xl border border-swave-border bg-swave-bg/80 px-4 py-3" data-testid="public-site-published-at">
                <p className="text-xs uppercase tracking-[0.18em] text-swave-text-muted">Published</p>
                <p className="mt-2 text-sm font-medium text-swave-text">{currentDoc?.published_at ? new Date(currentDoc.published_at).toLocaleString() : 'Not yet'}</p>
              </div>
              <div className="rounded-2xl border border-swave-border bg-swave-bg/80 px-4 py-3" data-testid="public-site-updated-by">
                <p className="text-xs uppercase tracking-[0.18em] text-swave-text-muted">Updated by</p>
                <p className="mt-2 text-sm font-medium text-swave-text">{currentDoc?.updated_by || 'system'}</p>
              </div>
              <div className="rounded-2xl border border-swave-border bg-swave-bg/80 px-4 py-3" data-testid="public-site-published-by">
                <p className="text-xs uppercase tracking-[0.18em] text-swave-text-muted">Published by</p>
                <p className="mt-2 text-sm font-medium text-swave-text">{currentDoc?.published_by || 'system'}</p>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 pt-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {TAB_OPTIONS.map((tab) => (
              <Button key={tab.id} type="button" variant={activeTab === tab.id ? 'default' : 'outline'} size="sm" onClick={() => setActiveTab(tab.id)} className={activeTab === tab.id ? 'bg-swave-primary hover:bg-swave-primary-glow' : 'border-swave-border'} data-testid={`public-site-tab-${tab.id}`}>
                <tab.icon className="mr-2 h-4 w-4" /> {tab.label}
              </Button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" className="border-swave-border" onClick={rollbackHomepage} disabled={rollingBack} data-testid="public-site-rollback-btn">
              {rollingBack ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCcw className="mr-2 h-4 w-4" />} Roll back {currentPageKey === 'services' ? 'services' : 'homepage'}
            </Button>
            <Button type="button" variant="outline" className="border-swave-border" onClick={saveDraft} disabled={saving} data-testid="public-site-save-draft-btn">
              {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />} Save {currentPageKey === 'services' ? 'services' : 'homepage'} draft
            </Button>
            <Button type="button" onClick={publishHomepage} disabled={publishing} data-testid="public-site-publish-btn">
              {publishing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ShieldCheck className="mr-2 h-4 w-4" />} Publish {currentPageKey === 'services' ? 'services page' : 'homepage'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {activeTab === 'homepage' && (
        <div className="space-y-6">
          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle>Header</CardTitle>
              <CardDescription>Manage public navigation labels, visibility, and header CTAs while keeping auth-aware behavior intact.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <StructuredListEditor
                title="Navigation items"
                description="These power both desktop and mobile homepage navigation."
                items={homepage.header.nav_items}
                addLabel="Add nav item"
                testIdPrefix="homepage-nav-item"
                onAdd={() => addArrayItem('header.nav_items', { id: `nav_${Date.now()}`, label: 'New Item', target: '#proof', visible: true })}
                onRemove={(index) => removeArrayItem('header.nav_items', index)}
                renderItem={(item, index) => (
                  <div className="grid gap-4 md:grid-cols-3">
                    {renderTextField('Label', `header.nav_items.${index}.label`, `homepage-nav-label-${index}`)}
                    {renderTextField('Destination', `header.nav_items.${index}.target`, `homepage-nav-target-${index}`, '#section or /route')}
                    <div className="flex items-center justify-between rounded-2xl border border-swave-border bg-swave-bg px-4 py-3">
                      <div>
                        <p className="text-sm font-medium text-swave-text">Visible</p>
                        <p className="text-xs text-swave-text-muted">Hide without deleting the nav item.</p>
                      </div>
                      <Switch checked={Boolean(item.visible)} onCheckedChange={(value) => updateArrayItem('header.nav_items', index, 'visible', value)} data-testid={`homepage-nav-visible-${index}`} />
                    </div>
                  </div>
                )}
              />
              {renderCtaFields('Login CTA', 'header.login_cta', 'homepage-header-login-cta')}
              {renderCtaFields('Primary CTA', 'header.primary_cta', 'homepage-header-primary-cta')}
            </CardContent>
          </Card>

          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle>Hero</CardTitle>
              <CardDescription>Edit hero copy, CTAs, helper messaging, and the managed background/brand imagery.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 lg:grid-cols-2">
                {renderTextField('Badge text', 'hero.badge_text', 'homepage-hero-badge')}
                {renderTextField('Headline highlight', 'hero.headline_highlight', 'homepage-hero-highlight')}
              </div>
              {renderTextField('Headline', 'hero.headline', 'homepage-hero-headline')}
              {renderTextareaField('Subheadline', 'hero.subheadline', 'homepage-hero-subheadline')}
              {renderTextareaField('Helper text', 'hero.helper_text', 'homepage-hero-helper-text', 3)}
              <div>
                <Label className="text-xs text-swave-text-muted">Helper pills</Label>
                <Textarea value={(homepage.hero.helper_pills || []).join('\n')} onChange={(e) => updateField('hero.helper_pills', e.target.value.split('\n').map((item) => item.trim()).filter(Boolean))} rows={3} className="mt-1 bg-swave-bg border-swave-border" data-testid="homepage-hero-helper-pills" />
              </div>
              {renderCtaFields('Hero primary CTA', 'hero.primary_cta', 'homepage-hero-primary-cta')}
              {renderCtaFields('Hero secondary CTA', 'hero.secondary_cta', 'homepage-hero-secondary-cta')}
              <div className="grid gap-4 xl:grid-cols-2">
                {renderMediaField('Hero background image', 'hero.background_image', 'hero-background', 'homepage-hero-background')}
                {renderMediaField('Hero brand image', 'hero.brand_image', 'hero-brand', 'homepage-hero-brand')}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-swave-surface border-swave-border">
            <CardHeader><CardTitle>Hero diagnostic panel</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                {renderTextField('Eyebrow', 'hero_panel.eyebrow', 'homepage-hero-panel-eyebrow')}
                {renderTextField('Title', 'hero_panel.title', 'homepage-hero-panel-title')}
                {renderTextField('Outcome label', 'hero_panel.outcome_label', 'homepage-hero-panel-outcome-label')}
                {renderTextField('Outcome value', 'hero_panel.outcome_value', 'homepage-hero-panel-outcome-value')}
              </div>
              <StructuredListEditor
                title="Signals"
                items={homepage.hero_panel.signals}
                addLabel="Add signal"
                testIdPrefix="homepage-hero-signal"
                onAdd={() => addArrayItem('hero_panel.signals', { title: 'New signal', description: 'Describe the insight.' })}
                onRemove={(index) => removeArrayItem('hero_panel.signals', index)}
                renderItem={(_, index) => (
                  <div className="grid gap-4 md:grid-cols-2">
                    {renderTextField('Title', `hero_panel.signals.${index}.title`, `homepage-hero-signal-title-${index}`)}
                    {renderTextareaField('Description', `hero_panel.signals.${index}.description`, `homepage-hero-signal-description-${index}`, 3)}
                  </div>
                )}
              />
              <StructuredListEditor
                title="Metrics"
                items={homepage.hero_panel.metrics}
                addLabel="Add metric"
                testIdPrefix="homepage-hero-metric"
                onAdd={() => addArrayItem('hero_panel.metrics', { label: 'Metric label', value: 'Metric value' })}
                onRemove={(index) => removeArrayItem('hero_panel.metrics', index)}
                renderItem={(_, index) => (
                  <div className="grid gap-4 md:grid-cols-2">
                    {renderTextField('Label', `hero_panel.metrics.${index}.label`, `homepage-hero-metric-label-${index}`)}
                    {renderTextField('Value', `hero_panel.metrics.${index}.value`, `homepage-hero-metric-value-${index}`)}
                  </div>
                )}
              />
            </CardContent>
          </Card>

          <Card className="bg-swave-surface border-swave-border">
            <CardHeader><CardTitle>Proof section</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                {renderTextField('Badge text', 'proof.badge_text', 'homepage-proof-badge')}
                {renderTextField('Chart badge', 'proof.chart_badge', 'homepage-proof-chart-badge')}
              </div>
              {renderTextField('Heading', 'proof.heading', 'homepage-proof-heading')}
              {renderTextareaField('Subheading', 'proof.subheading', 'homepage-proof-subheading')}
              <div className="grid gap-4 md:grid-cols-3">
                {renderTextField('Chart eyebrow', 'proof.chart_eyebrow', 'homepage-proof-chart-eyebrow')}
                {renderTextField('Chart title', 'proof.chart_title', 'homepage-proof-chart-title')}
                {renderTextField('Chart caption', 'proof.chart_caption', 'homepage-proof-chart-caption')}
              </div>
              <StructuredListEditor
                title="Stat cards"
                items={homepage.proof.stats}
                addLabel="Add stat"
                testIdPrefix="homepage-proof-stat"
                onAdd={() => addArrayItem('proof.stats', { label: 'Stat label', before: 'Before', value: 'After', change: '+0%', icon: 'eye' })}
                onRemove={(index) => removeArrayItem('proof.stats', index)}
                renderItem={(_, index) => (
                  <div className="grid gap-4 lg:grid-cols-5">
                    {renderTextField('Label', `proof.stats.${index}.label`, `homepage-proof-stat-label-${index}`)}
                    {renderTextField('Before', `proof.stats.${index}.before`, `homepage-proof-stat-before-${index}`)}
                    {renderTextField('Value', `proof.stats.${index}.value`, `homepage-proof-stat-value-${index}`)}
                    {renderTextField('Change', `proof.stats.${index}.change`, `homepage-proof-stat-change-${index}`)}
                    <div>
                      <Label className="text-xs text-swave-text-muted">Icon</Label>
                      <Select value={homepage.proof.stats[index].icon || 'eye'} onValueChange={(value) => updateArrayItem('proof.stats', index, 'icon', value)}>
                        <SelectTrigger className="mt-1 bg-swave-bg border-swave-border" data-testid={`homepage-proof-stat-icon-${index}`}><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {ICON_OPTIONS.map((icon) => <SelectItem key={icon} value={icon}>{icon}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                )}
              />
            </CardContent>
          </Card>

          <Card className="bg-swave-surface border-swave-border">
            <CardHeader><CardTitle>Testimonials</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                {renderTextField('Badge text', 'testimonials.badge_text', 'homepage-testimonials-badge')}
                {renderTextField('Heading', 'testimonials.heading', 'homepage-testimonials-heading')}
              </div>
              {renderTextareaField('Subheading', 'testimonials.subheading', 'homepage-testimonials-subheading')}
              <StructuredListEditor
                title="Fallback testimonials"
                description="These appear only when the live reviews API has nothing to show."
                items={homepage.testimonials.fallback_items}
                addLabel="Add testimonial"
                testIdPrefix="homepage-testimonial"
                onAdd={() => addArrayItem('testimonials.fallback_items', { content: '', reviewer_name: '', business_type: '', result: '', rating: 5 })}
                onRemove={(index) => removeArrayItem('testimonials.fallback_items', index)}
                renderItem={(_, index) => (
                  <div className="grid gap-4 lg:grid-cols-2">
                    {renderTextareaField('Quote', `testimonials.fallback_items.${index}.content`, `homepage-testimonial-content-${index}`, 4)}
                    <div className="space-y-4">
                      {renderTextField('Reviewer name', `testimonials.fallback_items.${index}.reviewer_name`, `homepage-testimonial-name-${index}`)}
                      {renderTextField('Business / role', `testimonials.fallback_items.${index}.business_type`, `homepage-testimonial-business-${index}`)}
                      {renderTextField('Result badge', `testimonials.fallback_items.${index}.result`, `homepage-testimonial-result-${index}`)}
                      {renderTextField('Rating', `testimonials.fallback_items.${index}.rating`, `homepage-testimonial-rating-${index}`)}
                    </div>
                  </div>
                )}
              />
            </CardContent>
          </Card>

          <Card className="bg-swave-surface border-swave-border">
            <CardHeader><CardTitle>How it works</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                {renderTextField('Badge text', 'how_it_works.badge_text', 'homepage-how-badge')}
                {renderTextField('Heading', 'how_it_works.heading', 'homepage-how-heading')}
              </div>
              {renderTextareaField('Subheading', 'how_it_works.subheading', 'homepage-how-subheading')}
              <StructuredListEditor
                title="Steps"
                items={homepage.how_it_works.steps}
                addLabel="Add step"
                testIdPrefix="homepage-how-step"
                onAdd={() => addArrayItem('how_it_works.steps', { step: (homepage.how_it_works.steps?.length || 0) + 1, title: '', description: '', detail: '', icon: 'target' })}
                onRemove={(index) => removeArrayItem('how_it_works.steps', index)}
                renderItem={(_, index) => (
                  <div className="grid gap-4 lg:grid-cols-4">
                    {renderTextField('Title', `how_it_works.steps.${index}.title`, `homepage-how-step-title-${index}`)}
                    {renderTextareaField('Description', `how_it_works.steps.${index}.description`, `homepage-how-step-description-${index}`, 3)}
                    {renderTextField('Detail', `how_it_works.steps.${index}.detail`, `homepage-how-step-detail-${index}`)}
                    <div>
                      <Label className="text-xs text-swave-text-muted">Icon</Label>
                      <Select value={homepage.how_it_works.steps[index].icon || 'target'} onValueChange={(value) => updateArrayItem('how_it_works.steps', index, 'icon', value)}>
                        <SelectTrigger className="mt-1 bg-swave-bg border-swave-border" data-testid={`homepage-how-step-icon-${index}`}><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {ICON_OPTIONS.map((icon) => <SelectItem key={icon} value={icon}>{icon}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                )}
              />
              {renderCtaFields('How it works CTA', 'how_it_works.cta', 'homepage-how-cta')}
            </CardContent>
          </Card>

          <Card className="bg-swave-surface border-swave-border">
            <CardHeader><CardTitle>Services overview</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                {renderTextField('Badge text', 'services_overview.badge_text', 'homepage-services-badge')}
                {renderTextField('Heading', 'services_overview.heading', 'homepage-services-heading')}
              </div>
              {renderTextareaField('Subheading', 'services_overview.subheading', 'homepage-services-subheading')}
              <StructuredListEditor
                title="Service cards"
                items={homepage.services_overview.cards}
                addLabel="Add card"
                testIdPrefix="homepage-service-card"
                onAdd={() => addArrayItem('services_overview.cards', { id: `service_${Date.now()}`, title: '', description: '', icon: 'globe', image: null, destination: '/start', service_id: '' })}
                onRemove={(index) => removeArrayItem('services_overview.cards', index)}
                renderItem={(_, index) => (
                  <div className="space-y-4">
                    <div className="grid gap-4 lg:grid-cols-2">
                      {renderTextField('Title', `services_overview.cards.${index}.title`, `homepage-service-card-title-${index}`)}
                      {renderTextField('Destination', `services_overview.cards.${index}.destination`, `homepage-service-card-destination-${index}`, '/start or /services')}
                      {renderTextField('Service ID (optional)', `services_overview.cards.${index}.service_id`, `homepage-service-card-service-id-${index}`, 'social_management')}
                      <div>
                        <Label className="text-xs text-swave-text-muted">Icon</Label>
                        <Select value={homepage.services_overview.cards[index].icon || 'globe'} onValueChange={(value) => updateArrayItem('services_overview.cards', index, 'icon', value)}>
                          <SelectTrigger className="mt-1 bg-swave-bg border-swave-border" data-testid={`homepage-service-card-icon-${index}`}><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {ICON_OPTIONS.map((icon) => <SelectItem key={icon} value={icon}>{icon}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    {renderTextareaField('Description', `services_overview.cards.${index}.description`, `homepage-service-card-description-${index}`, 3)}
                  </div>
                )}
              />
            </CardContent>
          </Card>

          <Card className="bg-swave-surface border-swave-border">
            <CardHeader><CardTitle>Final CTA + Footer</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                {renderTextField('Final CTA badge', 'final_cta.badge_text', 'homepage-final-badge')}
                {renderTextField('Final CTA headline', 'final_cta.headline', 'homepage-final-headline')}
              </div>
              {renderTextareaField('Final CTA subheadline', 'final_cta.subheadline', 'homepage-final-subheadline')}
              {renderCtaFields('Final CTA primary', 'final_cta.primary_cta', 'homepage-final-primary-cta')}
              {renderCtaFields('Final CTA secondary', 'final_cta.secondary_cta', 'homepage-final-secondary-cta')}
              {renderMediaField('Final CTA background image', 'final_cta.background_image', 'final-cta', 'homepage-final-background')}
              {renderTextareaField('Footer description', 'footer.description', 'homepage-footer-description')}
              <div className="grid gap-4 md:grid-cols-3">
                {renderTextField('Footer email', 'footer.contact.email', 'homepage-footer-email')}
                {renderTextField('Footer phone', 'footer.contact.phone', 'homepage-footer-phone')}
                {renderTextField('Footer location', 'footer.contact.location', 'homepage-footer-location')}
              </div>
              <StructuredListEditor
                title="Footer social links"
                items={homepage.footer.social_links}
                addLabel="Add social link"
                testIdPrefix="homepage-footer-social"
                onAdd={() => addArrayItem('footer.social_links', { id: `social_${Date.now()}`, label: '', url: '' })}
                onRemove={(index) => removeArrayItem('footer.social_links', index)}
                renderItem={(_, index) => (
                  <div className="grid gap-4 md:grid-cols-2">
                    {renderTextField('Label', `footer.social_links.${index}.label`, `homepage-footer-social-label-${index}`)}
                    {renderTextField('URL', `footer.social_links.${index}.url`, `homepage-footer-social-url-${index}`, 'https://')}
                  </div>
                )}
              />
              <StructuredListEditor
                title="Footer navigation"
                items={homepage.footer.footer_nav}
                addLabel="Add nav link"
                testIdPrefix="homepage-footer-nav"
                onAdd={() => addArrayItem('footer.footer_nav', { id: `footer_nav_${Date.now()}`, label: '', target: '#proof' })}
                onRemove={(index) => removeArrayItem('footer.footer_nav', index)}
                renderItem={(_, index) => (
                  <div className="grid gap-4 md:grid-cols-2">
                    {renderTextField('Label', `footer.footer_nav.${index}.label`, `homepage-footer-nav-label-${index}`)}
                    {renderTextField('Target', `footer.footer_nav.${index}.target`, `homepage-footer-nav-target-${index}`)}
                  </div>
                )}
              />
              <StructuredListEditor
                title="Footer service links"
                items={homepage.footer.footer_services}
                addLabel="Add footer service link"
                testIdPrefix="homepage-footer-service"
                onAdd={() => addArrayItem('footer.footer_services', { label: '', target: '/start' })}
                onRemove={(index) => removeArrayItem('footer.footer_services', index)}
                renderItem={(_, index) => (
                  <div className="grid gap-4 md:grid-cols-2">
                    {renderTextField('Label', `footer.footer_services.${index}.label`, `homepage-footer-service-label-${index}`)}
                    {renderTextField('Target', `footer.footer_services.${index}.target`, `homepage-footer-service-target-${index}`)}
                  </div>
                )}
              />
              <StructuredListEditor
                title="Legal links"
                items={homepage.footer.legal_links}
                addLabel="Add legal link"
                testIdPrefix="homepage-footer-legal"
                onAdd={() => addArrayItem('footer.legal_links', { label: '', target: '/privacy' })}
                onRemove={(index) => removeArrayItem('footer.legal_links', index)}
                renderItem={(_, index) => (
                  <div className="grid gap-4 md:grid-cols-2">
                    {renderTextField('Label', `footer.legal_links.${index}.label`, `homepage-footer-legal-label-${index}`)}
                    {renderTextField('Target', `footer.legal_links.${index}.target`, `homepage-footer-legal-target-${index}`)}
                  </div>
                )}
              />
              {renderTextField('Copyright', 'footer.copyright', 'homepage-footer-copyright')}
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'seo' && (
        <div className="space-y-6">
          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle>Homepage SEO / Meta</CardTitle>
              <CardDescription>Manage the homepage title, description, and OG image while keeping the current route structure intact.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                {renderTextField('Page title', 'seo.page_title', 'homepage-seo-title')}
                {renderTextField('OG title', 'seo.og_title', 'homepage-seo-og-title')}
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {renderTextareaField('Meta description', 'seo.meta_description', 'homepage-seo-description', 4)}
                {renderTextareaField('OG description', 'seo.og_description', 'homepage-seo-og-description', 4)}
              </div>
              {renderMediaField('OG image', 'seo.og_image', 'seo-og', 'homepage-seo-og-image')}
            </CardContent>
          </Card>

          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle>Services SEO / Meta</CardTitle>
              <CardDescription>Control list-page and detail-page SEO defaults for the managed services pages.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                {renderServicesTextField('Services page title', 'seo.page_title', 'services-seo-title')}
                {renderServicesTextField('OG title', 'seo.og_title', 'services-seo-og-title')}
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {renderServicesTextareaField('Meta description', 'seo.meta_description', 'services-seo-description', 4)}
                {renderServicesTextareaField('OG description', 'seo.og_description', 'services-seo-og-description', 4)}
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {renderServicesTextField('Detail page title template', 'seo.detail_title_template', 'services-seo-detail-title', '{service_name} | SWAVE')}
                {renderServicesTextareaField('Detail page description template', 'seo.detail_description_template', 'services-seo-detail-description', 3)}
              </div>
              {renderServicesMediaField('Services OG image', 'seo.og_image', 'services-seo', 'services-seo-og-image')}
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'services' && (
        <div className="space-y-6">
          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle>Services page shell</CardTitle>
              <CardDescription>Manage the public services list-page hero and its top-level CTA framing without touching service logic.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <StructuredListEditor
                title="Header navigation"
                items={servicesContent.header.nav_items}
                addLabel="Add nav item"
                testIdPrefix="services-nav-item"
                onAdd={() => addServicesArrayItem('header.nav_items', { id: `nav_${Date.now()}`, label: 'New Item', target: '/services', visible: true })}
                onRemove={(index) => removeServicesArrayItem('header.nav_items', index)}
                renderItem={(item, index) => (
                  <div className="grid gap-4 md:grid-cols-3">
                    {renderServicesTextField('Label', `header.nav_items.${index}.label`, `services-nav-label-${index}`)}
                    {renderServicesTextField('Destination', `header.nav_items.${index}.target`, `services-nav-target-${index}`, '/services or /#proof')}
                    <div className="flex items-center justify-between rounded-2xl border border-swave-border bg-swave-bg px-4 py-3">
                      <div><p className="text-sm font-medium text-swave-text">Visible</p></div>
                      <Switch checked={Boolean(item.visible)} onCheckedChange={(value) => {
                        const next = clone(servicesContent.header.nav_items);
                        next[index] = { ...next[index], visible: value };
                        updateServicesField('header.nav_items', next);
                      }} data-testid={`services-nav-visible-${index}`} />
                    </div>
                  </div>
                )}
              />
              {renderServicesCtaFields('Header login CTA', 'header.login_cta', 'services-header-login-cta')}
              {renderServicesCtaFields('Header primary CTA', 'header.primary_cta', 'services-header-primary-cta')}
              <div className="grid gap-4 md:grid-cols-2">
                {renderServicesTextField('Badge text', 'list_page.badge_text', 'services-list-badge')}
                {renderServicesTextField('Heading', 'list_page.heading', 'services-list-heading')}
              </div>
              {renderServicesTextareaField('Subheading', 'list_page.subheading', 'services-list-subheading')}
              {renderServicesCtaFields('List page primary CTA', 'list_page.primary_cta', 'services-list-primary-cta')}
              {renderServicesCtaFields('List page secondary CTA', 'list_page.secondary_cta', 'services-list-secondary-cta')}
              <div className="grid gap-4 md:grid-cols-2">
                {renderServicesTextField('Explore heading', 'list_page.explore_heading', 'services-list-explore-heading')}
                {renderServicesTextField('Pricing note', 'list_page.pricing_note', 'services-list-pricing-note')}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle>Service detail defaults</CardTitle>
              <CardDescription>Set the shared labels and CTAs used by all service detail pages unless a service override says otherwise.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-3">
                {renderServicesTextField('Home breadcrumb label', 'detail_defaults.breadcrumb_home_label', 'services-detail-breadcrumb-home')}
                {renderServicesTextField('Services breadcrumb label', 'detail_defaults.breadcrumb_services_label', 'services-detail-breadcrumb-services')}
                {renderServicesTextField('Features heading', 'detail_defaults.features_heading', 'services-detail-features-heading')}
                {renderServicesTextField('Platforms label', 'detail_defaults.platforms_label', 'services-detail-platforms-label')}
                {renderServicesTextField('Pricing heading', 'detail_defaults.pricing_heading', 'services-detail-pricing-heading')}
                {renderServicesTextField('Final CTA headline template', 'detail_defaults.final_cta_headline', 'services-detail-final-headline')}
              </div>
              {renderServicesTextareaField('Final CTA subheadline', 'detail_defaults.final_cta_subheadline', 'services-detail-final-subheadline')}
              {renderServicesCtaFields('Detail page primary CTA', 'detail_defaults.primary_cta', 'services-detail-primary-cta')}
              {renderServicesCtaFields('Detail page secondary CTA', 'detail_defaults.secondary_cta', 'services-detail-secondary-cta')}
            </CardContent>
          </Card>

          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle>Service overrides</CardTitle>
              <CardDescription>Edit service-specific copy and optional managed media while keeping pricing, package, and rate-card logic dynamic.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {(servicesContent.service_overrides || []).map((service, index) => (
                <div key={service.id || index} className="rounded-2xl border border-swave-border bg-swave-bg/40 p-5 space-y-4" data-testid={`services-override-${service.id}`}>
                  <div className="grid gap-4 md:grid-cols-2">
                    {renderServicesTextField('Service title', `service_overrides.${index}.title`, `services-override-title-${index}`)}
                    {renderServicesTextField('CTA label override', `service_overrides.${index}.cta_label`, `services-override-cta-label-${index}`)}
                  </div>
                  {renderServicesTextField('Tagline', `service_overrides.${index}.tagline`, `services-override-tagline-${index}`)}
                  {renderServicesTextareaField('Description', `service_overrides.${index}.description`, `services-override-description-${index}`)}
                  {renderServicesMediaField('Optional hero image', `service_overrides.${index}.hero_image`, `service-${service.id}`, `services-override-image-${index}`)}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'global' && (
        <Card className="bg-swave-surface border-swave-border">
          <CardHeader>
            <CardTitle>Global Public Content</CardTitle>
            <CardDescription>This tab is staged for the following pass. Homepage and Services Pages now share the same CMS architecture and publish safety model.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-2xl border border-swave-border bg-swave-bg/40 p-5">
              <p className="text-sm text-swave-text">Homepage and Services Pages are now managed from the Public Site CMS.</p>
              <p className="mt-2 text-sm text-swave-text-muted">Next, we can centralize shared CTA/contact/footer content across `/book-call`, `/start`, and public assessment surfaces without changing the schema or publishing workflow.</p>
            </div>
            <div className="rounded-2xl border border-dashed border-swave-border bg-swave-bg/20 p-5" data-testid="public-site-phase-two-note">
              <p className="text-xs uppercase tracking-[0.18em] text-swave-text-muted">Phase 2 placeholder</p>
              <p className="mt-2 text-sm text-swave-text">Schema, media library, publish controls, and rollback safety are already in place for the next public pages.</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
