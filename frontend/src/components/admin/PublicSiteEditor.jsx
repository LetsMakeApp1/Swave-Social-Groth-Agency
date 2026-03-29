import { useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Globe, ImagePlus, Loader2, RefreshCcw, Rocket, Save, Upload, Link as LinkIcon, PanelTop, ShieldCheck, CalendarDays, ClipboardList } from 'lucide-react';

import { Button } from '../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Switch } from '../ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import {
  DEFAULT_HOMEPAGE_CONTENT,
  DEFAULT_SERVICES_PAGE_CONTENT,
  DEFAULT_BOOK_CALL_PAGE_CONTENT,
  DEFAULT_START_PAGE_CONTENT,
  normalizeHomepageContent,
  normalizeServicesPageContent,
  normalizeBookCallPageContent,
  normalizeStartPageContent,
} from '../../lib/publicSiteDefaults';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';
const APP_ORIGIN = process.env.REACT_APP_BACKEND_URL;

const TAB_OPTIONS = [
  { id: 'homepage', label: 'Homepage', icon: Globe },
  { id: 'services', label: 'Services Pages', icon: PanelTop },
  { id: 'book-call', label: 'Book a Call', icon: CalendarDays },
  { id: 'assessment', label: 'Assessment Funnel', icon: ClipboardList },
  { id: 'seo', label: 'SEO / Meta', icon: LinkIcon },
];

const PAGE_KEYS_BY_TAB = {
  homepage: 'homepage',
  services: 'services',
  'book-call': 'book-call',
  assessment: 'start',
};

const PAGE_LABELS = {
  homepage: 'Homepage',
  services: 'Services page',
  'book-call': 'Book a Call page',
  start: 'Assessment funnel',
};

const PREVIEW_OPTIONS_BY_PAGE = {
  homepage: [{ label: 'Homepage draft', path: '/?preview=draft' }],
  services: [{ label: 'Services draft', path: '/services?preview=draft' }],
  'book-call': [{ label: 'Book a Call draft', path: '/book-call?preview=draft' }],
  start: [
    { label: 'Start page draft', path: '/start?preview=draft' },
    { label: 'Social assessment draft', path: '/assessment?lane=social&goal=expand_online&preview=draft' },
    { label: 'Build assessment draft', path: '/assessment?lane=build&goal=build_brand&preview=draft' },
    { label: 'Operations assessment draft', path: '/assessment?lane=operations&goal=automate_ops&preview=draft' },
  ],
};

const CTA_VARIANTS = ['primary', 'outline', 'ghost'];
const ICON_OPTIONS = ['share2', 'camera', 'globe', 'smartphone', 'target', 'sparkles', 'message_square', 'rocket', 'eye', 'users', 'dollar_sign'];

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
  const [showInlinePreview, setShowInlinePreview] = useState(false);
  const [selectedPreviewPath, setSelectedPreviewPath] = useState(PREVIEW_OPTIONS_BY_PAGE.homepage[0].path);
  const [docs, setDocs] = useState({ homepage: null, services: null, 'book-call': null, start: null });
  const [drafts, setDrafts] = useState({
    homepage: DEFAULT_HOMEPAGE_CONTENT,
    services: DEFAULT_SERVICES_PAGE_CONTENT,
    'book-call': DEFAULT_BOOK_CALL_PAGE_CONTENT,
    start: DEFAULT_START_PAGE_CONTENT,
  });
  const [mediaItems, setMediaItems] = useState([]);
  const fileInputRefs = useRef({});

  const normalizers = {
    homepage: normalizeHomepageContent,
    services: normalizeServicesPageContent,
    'book-call': normalizeBookCallPageContent,
    start: normalizeStartPageContent,
  };

  const homepage = useMemo(() => normalizeHomepageContent(drafts.homepage), [drafts.homepage]);
  const servicesContent = useMemo(() => normalizeServicesPageContent(drafts.services), [drafts.services]);
  const bookCallContent = useMemo(() => normalizeBookCallPageContent(drafts['book-call']), [drafts['book-call']]);
  const startContent = useMemo(() => normalizeStartPageContent(drafts.start), [drafts.start]);

  const currentPageKey = PAGE_KEYS_BY_TAB[activeTab] || 'homepage';
  const currentDoc = docs[currentPageKey];
  const previewOptions = PREVIEW_OPTIONS_BY_PAGE[currentPageKey] || [];
  const selectedPreviewUrl = `${APP_ORIGIN}${selectedPreviewPath}`;
  const contentByPage = {
    homepage,
    services: servicesContent,
    'book-call': bookCallContent,
    start: startContent,
  };

  useEffect(() => {
    loadEditor();
  }, []);

  useEffect(() => {
    if (activeTab === 'seo') return;
    const nextOptions = PREVIEW_OPTIONS_BY_PAGE[currentPageKey] || [];
    if (nextOptions.length) {
      setSelectedPreviewPath(nextOptions[0].path);
    }
    setShowInlinePreview(false);
  }, [activeTab, currentPageKey]);

  const applyPageResponse = (pageKey, response) => {
    setDocs((prev) => ({ ...prev, [pageKey]: response }));
    setDrafts((prev) => ({ ...prev, [pageKey]: normalizers[pageKey](response.draft) }));
  };

  const loadEditor = async () => {
    setLoading(true);
    try {
      const [homepageRes, servicesRes, bookCallRes, startRes, mediaRes] = await Promise.all([
        axios.get(`${API_URL}/admin/public-site/homepage`, { headers: { Authorization: `Bearer ${localStorage.getItem('swave_token')}` } }),
        axios.get(`${API_URL}/admin/public-site/services`, { headers: { Authorization: `Bearer ${localStorage.getItem('swave_token')}` } }),
        axios.get(`${API_URL}/admin/public-site/book-call`, { headers: { Authorization: `Bearer ${localStorage.getItem('swave_token')}` } }),
        axios.get(`${API_URL}/admin/public-site/start`, { headers: { Authorization: `Bearer ${localStorage.getItem('swave_token')}` } }),
        axios.get(`${API_URL}/admin/public-site/media`, { headers: { Authorization: `Bearer ${localStorage.getItem('swave_token')}` } }),
      ]);

      setDocs({
        homepage: homepageRes.data,
        services: servicesRes.data,
        'book-call': bookCallRes.data,
        start: startRes.data,
      });
      setDrafts({
        homepage: normalizeHomepageContent(homepageRes.data.draft),
        services: normalizeServicesPageContent(servicesRes.data.draft),
        'book-call': normalizeBookCallPageContent(bookCallRes.data.draft),
        start: normalizeStartPageContent(startRes.data.draft),
      });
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
    if (currentPageKey === 'book-call' && !bookCallContent.hero.headline) {
      toast.error('Book a Call headline is required before saving.');
      return;
    }
    if (currentPageKey === 'start' && !startContent.start_page.headline) {
      toast.error('Assessment funnel headline is required before saving.');
      return;
    }

    setSaving(true);
    try {
      const res = await axios.put(
        `${API_URL}/admin/public-site/${currentPageKey}/draft`,
        { content: contentByPage[currentPageKey] },
        { headers: { Authorization: `Bearer ${localStorage.getItem('swave_token')}` } }
      );
      applyPageResponse(currentPageKey, res.data);
      toast.success(`${PAGE_LABELS[currentPageKey]} draft saved`);
    } catch (error) {
      console.error('Failed to save public page draft:', error);
      toast.error(error.response?.data?.detail || 'Failed to save draft');
    } finally {
      setSaving(false);
    }
  };

  const publishPage = async () => {
    if (!window.confirm(`Publish the current ${PAGE_LABELS[currentPageKey].toLowerCase()} live?`)) return;
    setPublishing(true);
    try {
      const res = await axios.post(
        `${API_URL}/admin/public-site/${currentPageKey}/publish`,
        {},
        { headers: { Authorization: `Bearer ${localStorage.getItem('swave_token')}` } }
      );
      applyPageResponse(currentPageKey, res.data);
      toast.success(`${PAGE_LABELS[currentPageKey]} published`);
    } catch (error) {
      console.error('Failed to publish page:', error);
      toast.error(error.response?.data?.detail || 'Failed to publish page');
    } finally {
      setPublishing(false);
    }
  };

  const rollbackPage = async () => {
    if (!window.confirm(`Roll back the ${PAGE_LABELS[currentPageKey].toLowerCase()} to the previous published snapshot?`)) return;
    setRollingBack(true);
    try {
      const res = await axios.post(
        `${API_URL}/admin/public-site/${currentPageKey}/rollback`,
        {},
        { headers: { Authorization: `Bearer ${localStorage.getItem('swave_token')}` } }
      );
      applyPageResponse(currentPageKey, res.data);
      toast.success(`${PAGE_LABELS[currentPageKey]} rolled back to the previous published version`);
    } catch (error) {
      console.error('Failed to roll back page:', error);
      toast.error(error.response?.data?.detail || 'Failed to roll back page');
    } finally {
      setRollingBack(false);
    }
  };

  const updatePageField = (pageKey, path, value) => {
    setDrafts((prev) => ({ ...prev, [pageKey]: setIn(prev[pageKey], path, value) }));
  };

  const updateArrayItem = (pageKey, path, index, field, value) => {
    const nextItems = clone(getIn(contentByPage[pageKey], path) || []);
    nextItems[index] = { ...nextItems[index], [field]: value };
    updatePageField(pageKey, path, nextItems);
  };

  const addArrayItem = (pageKey, path, newItem) => {
    updatePageField(pageKey, path, [...(getIn(contentByPage[pageKey], path) || []), newItem]);
  };

  const removeArrayItem = (pageKey, path, index) => {
    updatePageField(pageKey, path, (getIn(contentByPage[pageKey], path) || []).filter((_, itemIndex) => itemIndex !== index));
  };

  const uploadAsset = async (pageKey, path, section, file) => {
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
      updatePageField(pageKey, path, {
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

  const removeAsset = async (pageKey, path) => {
    const asset = getIn(contentByPage[pageKey], path);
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
    updatePageField(pageKey, path, { url: '', alt: '', label: '', media_id: null });
  };

  const renderManagedTextField = (pageKey, label, path, testId, placeholder = '') => (
    <div>
      <Label className="text-xs text-swave-text-muted">{label}</Label>
      <Input
        value={getIn(contentByPage[pageKey], path) || ''}
        onChange={(e) => updatePageField(pageKey, path, e.target.value)}
        className="mt-1 bg-swave-bg border-swave-border"
        placeholder={placeholder}
        data-testid={testId}
      />
    </div>
  );

  const renderManagedTextareaField = (pageKey, label, path, testId, rows = 4) => (
    <div>
      <Label className="text-xs text-swave-text-muted">{label}</Label>
      <Textarea
        value={getIn(contentByPage[pageKey], path) || ''}
        onChange={(e) => updatePageField(pageKey, path, e.target.value)}
        rows={rows}
        className="mt-1 bg-swave-bg border-swave-border"
        data-testid={testId}
      />
    </div>
  );

  const renderManagedCtaFields = (pageKey, title, prefix, testPrefix, destinationPlaceholder) => (
    <div className="grid gap-4 rounded-2xl border border-swave-border bg-swave-bg/40 p-4 md:grid-cols-3">
      <div className="md:col-span-3">
        <p className="text-sm font-medium text-swave-text">{title}</p>
      </div>
      {renderManagedTextField(pageKey, 'Label', `${prefix}.label`, `${testPrefix}-label`, 'Button label')}
      {renderManagedTextField(pageKey, 'Destination', `${prefix}.destination`, `${testPrefix}-destination`, destinationPlaceholder)}
      <div>
        <Label className="text-xs text-swave-text-muted">Style variant</Label>
        <Select value={getIn(contentByPage[pageKey], `${prefix}.variant`) || 'primary'} onValueChange={(value) => updatePageField(pageKey, `${prefix}.variant`, value)}>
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

  const renderManagedMediaField = (pageKey, title, path, section, testPrefix, helperText) => {
    const asset = getIn(contentByPage[pageKey], path);
    const previewUrl = resolveMediaUrl(asset);
    return (
      <div className="rounded-2xl border border-swave-border bg-swave-bg/40 p-4 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-swave-text">{title}</p>
            <p className="text-xs text-swave-text-muted">{helperText}</p>
          </div>
          <div className="flex gap-2">
            <input
              ref={(node) => { fileInputRefs.current[testPrefix] = node; }}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && uploadAsset(pageKey, path, section, e.target.files[0])}
            />
            <Button type="button" size="sm" variant="outline" className="border-swave-border" onClick={() => fileInputRefs.current[testPrefix]?.click()} data-testid={`${testPrefix}-upload`}>
              <Upload className="mr-2 h-4 w-4" /> Upload
            </Button>
            {(asset?.url || asset?.media_id) && (
              <Button type="button" size="sm" variant="ghost" onClick={() => removeAsset(pageKey, path)} data-testid={`${testPrefix}-remove`}>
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
          {renderManagedTextField(pageKey, 'Image label', `${path}.label`, `${testPrefix}-label`, 'Internal label')}
          {renderManagedTextField(pageKey, 'Alt text', `${path}.alt`, `${testPrefix}-alt`, 'Accessible image description')}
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
                Manage SWAVE public pages with the same draft, publish, rollback, and managed-media workflow across the full funnel.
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
            <Button type="button" variant="outline" className="border-swave-border" onClick={rollbackPage} disabled={rollingBack} data-testid="public-site-rollback-btn">
              {rollingBack ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCcw className="mr-2 h-4 w-4" />} Roll back {PAGE_LABELS[currentPageKey].toLowerCase()}
            </Button>
            <Button type="button" variant="outline" className="border-swave-border" onClick={saveDraft} disabled={saving} data-testid="public-site-save-draft-btn">
              {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />} Save {PAGE_LABELS[currentPageKey].toLowerCase()} draft
            </Button>
            <Button type="button" onClick={publishPage} disabled={publishing} data-testid="public-site-publish-btn">
              {publishing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ShieldCheck className="mr-2 h-4 w-4" />} Publish {PAGE_LABELS[currentPageKey].toLowerCase()}
            </Button>
          </div>
        </CardContent>
      </Card>

      {activeTab !== 'seo' && previewOptions.length > 0 && (
        <Card className="bg-swave-surface border-swave-border" data-testid="public-site-preview-card">
          <CardHeader>
            <CardTitle>Draft preview</CardTitle>
            <CardDescription>Review the unpublished draft in a new tab or inline preview before you publish it live.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {previewOptions.map((option) => (
                <Button
                  key={option.path}
                  type="button"
                  variant={selectedPreviewPath === option.path ? 'default' : 'outline'}
                  className={selectedPreviewPath === option.path ? 'bg-swave-primary hover:bg-swave-primary-glow' : 'border-swave-border'}
                  onClick={() => setSelectedPreviewPath(option.path)}
                  data-testid={`draft-preview-option-${option.label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                >
                  {option.label}
                </Button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" onClick={() => window.open(selectedPreviewUrl, '_blank', 'noopener,noreferrer')} data-testid="draft-preview-open-new-tab-btn">
                Open draft preview
              </Button>
              <Button type="button" variant="outline" className="border-swave-border" onClick={() => setShowInlinePreview((prev) => !prev)} data-testid="draft-preview-toggle-inline-btn">
                {showInlinePreview ? 'Hide inline preview' : 'Show inline preview'}
              </Button>
            </div>
            {showInlinePreview && (
              <div className="overflow-hidden rounded-[28px] border border-swave-border bg-black/20" data-testid="draft-preview-iframe-wrap">
                <iframe title="Draft preview" src={selectedPreviewUrl} className="h-[720px] w-full bg-white" data-testid="draft-preview-iframe" />
              </div>
            )}
          </CardContent>
        </Card>
      )}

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
                onAdd={() => addArrayItem('homepage', 'header.nav_items', { id: `nav_${Date.now()}`, label: 'New Item', target: '#proof', visible: true })}
                onRemove={(index) => removeArrayItem('homepage', 'header.nav_items', index)}
                renderItem={(item, index) => (
                  <div className="grid gap-4 md:grid-cols-3">
                    {renderManagedTextField('homepage', 'Label', `header.nav_items.${index}.label`, `homepage-nav-label-${index}`)}
                    {renderManagedTextField('homepage', 'Destination', `header.nav_items.${index}.target`, `homepage-nav-target-${index}`, '#section or /route')}
                    <div className="flex items-center justify-between rounded-2xl border border-swave-border bg-swave-bg px-4 py-3">
                      <div>
                        <p className="text-sm font-medium text-swave-text">Visible</p>
                        <p className="text-xs text-swave-text-muted">Hide without deleting the nav item.</p>
                      </div>
                      <Switch checked={Boolean(item.visible)} onCheckedChange={(value) => updateArrayItem('homepage', 'header.nav_items', index, 'visible', value)} data-testid={`homepage-nav-visible-${index}`} />
                    </div>
                  </div>
                )}
              />
              {renderManagedCtaFields('homepage', 'Login CTA', 'header.login_cta', 'homepage-header-login-cta', '/login')}
              {renderManagedCtaFields('homepage', 'Primary CTA', 'header.primary_cta', 'homepage-header-primary-cta', '/start')}
            </CardContent>
          </Card>

          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle>Hero</CardTitle>
              <CardDescription>Edit hero copy, CTAs, helper messaging, and the managed background/brand imagery.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 lg:grid-cols-2">
                {renderManagedTextField('homepage', 'Badge text', 'hero.badge_text', 'homepage-hero-badge')}
                {renderManagedTextField('homepage', 'Headline highlight', 'hero.headline_highlight', 'homepage-hero-highlight')}
              </div>
              {renderManagedTextField('homepage', 'Headline', 'hero.headline', 'homepage-hero-headline')}
              {renderManagedTextareaField('homepage', 'Subheadline', 'hero.subheadline', 'homepage-hero-subheadline')}
              {renderManagedTextareaField('homepage', 'Helper text', 'hero.helper_text', 'homepage-hero-helper-text', 3)}
              <div>
                <Label className="text-xs text-swave-text-muted">Helper pills</Label>
                <Textarea value={(homepage.hero.helper_pills || []).join('\n')} onChange={(e) => updatePageField('homepage', 'hero.helper_pills', e.target.value.split('\n').map((item) => item.trim()).filter(Boolean))} rows={3} className="mt-1 bg-swave-bg border-swave-border" data-testid="homepage-hero-helper-pills" />
              </div>
              {renderManagedCtaFields('homepage', 'Hero primary CTA', 'hero.primary_cta', 'homepage-hero-primary-cta', '/start')}
              {renderManagedCtaFields('homepage', 'Hero secondary CTA', 'hero.secondary_cta', 'homepage-hero-secondary-cta', '#services')}
              <div className="grid gap-4 xl:grid-cols-2">
                {renderManagedMediaField('homepage', 'Hero background image', 'hero.background_image', 'hero-background', 'homepage-hero-background', 'Upload, replace, or remove the image for this homepage section.')}
                {renderManagedMediaField('homepage', 'Hero brand image', 'hero.brand_image', 'hero-brand', 'homepage-hero-brand', 'Upload, replace, or remove the image for this homepage section.')}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-swave-surface border-swave-border">
            <CardHeader><CardTitle>Hero diagnostic panel</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                {renderManagedTextField('homepage', 'Eyebrow', 'hero_panel.eyebrow', 'homepage-hero-panel-eyebrow')}
                {renderManagedTextField('homepage', 'Title', 'hero_panel.title', 'homepage-hero-panel-title')}
                {renderManagedTextField('homepage', 'Outcome label', 'hero_panel.outcome_label', 'homepage-hero-panel-outcome-label')}
                {renderManagedTextField('homepage', 'Outcome value', 'hero_panel.outcome_value', 'homepage-hero-panel-outcome-value')}
              </div>
              <StructuredListEditor
                title="Signals"
                items={homepage.hero_panel.signals}
                addLabel="Add signal"
                testIdPrefix="homepage-hero-signal"
                onAdd={() => addArrayItem('homepage', 'hero_panel.signals', { title: 'New signal', description: 'Describe the insight.' })}
                onRemove={(index) => removeArrayItem('homepage', 'hero_panel.signals', index)}
                renderItem={(_, index) => (
                  <div className="grid gap-4 md:grid-cols-2">
                    {renderManagedTextField('homepage', 'Title', `hero_panel.signals.${index}.title`, `homepage-hero-signal-title-${index}`)}
                    {renderManagedTextareaField('homepage', 'Description', `hero_panel.signals.${index}.description`, `homepage-hero-signal-description-${index}`, 3)}
                  </div>
                )}
              />
              <StructuredListEditor
                title="Metrics"
                items={homepage.hero_panel.metrics}
                addLabel="Add metric"
                testIdPrefix="homepage-hero-metric"
                onAdd={() => addArrayItem('homepage', 'hero_panel.metrics', { label: 'Metric label', value: 'Metric value' })}
                onRemove={(index) => removeArrayItem('homepage', 'hero_panel.metrics', index)}
                renderItem={(_, index) => (
                  <div className="grid gap-4 md:grid-cols-2">
                    {renderManagedTextField('homepage', 'Label', `hero_panel.metrics.${index}.label`, `homepage-hero-metric-label-${index}`)}
                    {renderManagedTextField('homepage', 'Value', `hero_panel.metrics.${index}.value`, `homepage-hero-metric-value-${index}`)}
                  </div>
                )}
              />
            </CardContent>
          </Card>

          <Card className="bg-swave-surface border-swave-border">
            <CardHeader><CardTitle>Proof section</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                {renderManagedTextField('homepage', 'Badge text', 'proof.badge_text', 'homepage-proof-badge')}
                {renderManagedTextField('homepage', 'Chart badge', 'proof.chart_badge', 'homepage-proof-chart-badge')}
              </div>
              {renderManagedTextField('homepage', 'Heading', 'proof.heading', 'homepage-proof-heading')}
              {renderManagedTextareaField('homepage', 'Subheading', 'proof.subheading', 'homepage-proof-subheading')}
              <div className="grid gap-4 md:grid-cols-3">
                {renderManagedTextField('homepage', 'Chart eyebrow', 'proof.chart_eyebrow', 'homepage-proof-chart-eyebrow')}
                {renderManagedTextField('homepage', 'Chart title', 'proof.chart_title', 'homepage-proof-chart-title')}
                {renderManagedTextField('homepage', 'Chart caption', 'proof.chart_caption', 'homepage-proof-chart-caption')}
              </div>
              <StructuredListEditor
                title="Stat cards"
                items={homepage.proof.stats}
                addLabel="Add stat"
                testIdPrefix="homepage-proof-stat"
                onAdd={() => addArrayItem('homepage', 'proof.stats', { label: 'Stat label', before: 'Before', value: 'After', change: '+0%', icon: 'eye' })}
                onRemove={(index) => removeArrayItem('homepage', 'proof.stats', index)}
                renderItem={(_, index) => (
                  <div className="grid gap-4 lg:grid-cols-5">
                    {renderManagedTextField('homepage', 'Label', `proof.stats.${index}.label`, `homepage-proof-stat-label-${index}`)}
                    {renderManagedTextField('homepage', 'Before', `proof.stats.${index}.before`, `homepage-proof-stat-before-${index}`)}
                    {renderManagedTextField('homepage', 'Value', `proof.stats.${index}.value`, `homepage-proof-stat-value-${index}`)}
                    {renderManagedTextField('homepage', 'Change', `proof.stats.${index}.change`, `homepage-proof-stat-change-${index}`)}
                    <div>
                      <Label className="text-xs text-swave-text-muted">Icon</Label>
                      <Select value={homepage.proof.stats[index].icon || 'eye'} onValueChange={(value) => updateArrayItem('homepage', 'proof.stats', index, 'icon', value)}>
                        <SelectTrigger className="mt-1 bg-swave-bg border-swave-border" data-testid={`homepage-proof-stat-icon-${index}`}><SelectValue /></SelectTrigger>
                        <SelectContent>{ICON_OPTIONS.map((icon) => <SelectItem key={icon} value={icon}>{icon}</SelectItem>)}</SelectContent>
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
                {renderManagedTextField('homepage', 'Badge text', 'testimonials.badge_text', 'homepage-testimonials-badge')}
                {renderManagedTextField('homepage', 'Heading', 'testimonials.heading', 'homepage-testimonials-heading')}
              </div>
              {renderManagedTextareaField('homepage', 'Subheading', 'testimonials.subheading', 'homepage-testimonials-subheading')}
              <StructuredListEditor
                title="Fallback testimonials"
                description="These appear only when the live reviews API has nothing to show."
                items={homepage.testimonials.fallback_items}
                addLabel="Add testimonial"
                testIdPrefix="homepage-testimonial"
                onAdd={() => addArrayItem('homepage', 'testimonials.fallback_items', { content: '', reviewer_name: '', business_type: '', result: '', rating: 5 })}
                onRemove={(index) => removeArrayItem('homepage', 'testimonials.fallback_items', index)}
                renderItem={(_, index) => (
                  <div className="grid gap-4 lg:grid-cols-2">
                    {renderManagedTextareaField('homepage', 'Quote', `testimonials.fallback_items.${index}.content`, `homepage-testimonial-content-${index}`, 4)}
                    <div className="space-y-4">
                      {renderManagedTextField('homepage', 'Reviewer name', `testimonials.fallback_items.${index}.reviewer_name`, `homepage-testimonial-name-${index}`)}
                      {renderManagedTextField('homepage', 'Business / role', `testimonials.fallback_items.${index}.business_type`, `homepage-testimonial-business-${index}`)}
                      {renderManagedTextField('homepage', 'Result badge', `testimonials.fallback_items.${index}.result`, `homepage-testimonial-result-${index}`)}
                      {renderManagedTextField('homepage', 'Rating', `testimonials.fallback_items.${index}.rating`, `homepage-testimonial-rating-${index}`)}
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
                {renderManagedTextField('homepage', 'Badge text', 'how_it_works.badge_text', 'homepage-how-badge')}
                {renderManagedTextField('homepage', 'Heading', 'how_it_works.heading', 'homepage-how-heading')}
              </div>
              {renderManagedTextareaField('homepage', 'Subheading', 'how_it_works.subheading', 'homepage-how-subheading')}
              <StructuredListEditor
                title="Steps"
                items={homepage.how_it_works.steps}
                addLabel="Add step"
                testIdPrefix="homepage-how-step"
                onAdd={() => addArrayItem('homepage', 'how_it_works.steps', { step: (homepage.how_it_works.steps?.length || 0) + 1, title: '', description: '', detail: '', icon: 'target' })}
                onRemove={(index) => removeArrayItem('homepage', 'how_it_works.steps', index)}
                renderItem={(_, index) => (
                  <div className="grid gap-4 lg:grid-cols-4">
                    {renderManagedTextField('homepage', 'Title', `how_it_works.steps.${index}.title`, `homepage-how-step-title-${index}`)}
                    {renderManagedTextareaField('homepage', 'Description', `how_it_works.steps.${index}.description`, `homepage-how-step-description-${index}`, 3)}
                    {renderManagedTextField('homepage', 'Detail', `how_it_works.steps.${index}.detail`, `homepage-how-step-detail-${index}`)}
                    <div>
                      <Label className="text-xs text-swave-text-muted">Icon</Label>
                      <Select value={homepage.how_it_works.steps[index].icon || 'target'} onValueChange={(value) => updateArrayItem('homepage', 'how_it_works.steps', index, 'icon', value)}>
                        <SelectTrigger className="mt-1 bg-swave-bg border-swave-border" data-testid={`homepage-how-step-icon-${index}`}><SelectValue /></SelectTrigger>
                        <SelectContent>{ICON_OPTIONS.map((icon) => <SelectItem key={icon} value={icon}>{icon}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                  </div>
                )}
              />
              {renderManagedCtaFields('homepage', 'How it works CTA', 'how_it_works.cta', 'homepage-how-cta', '/start')}
            </CardContent>
          </Card>

          <Card className="bg-swave-surface border-swave-border">
            <CardHeader><CardTitle>Services overview</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                {renderManagedTextField('homepage', 'Badge text', 'services_overview.badge_text', 'homepage-services-badge')}
                {renderManagedTextField('homepage', 'Heading', 'services_overview.heading', 'homepage-services-heading')}
              </div>
              {renderManagedTextareaField('homepage', 'Subheading', 'services_overview.subheading', 'homepage-services-subheading')}
              <StructuredListEditor
                title="Service cards"
                items={homepage.services_overview.cards}
                addLabel="Add card"
                testIdPrefix="homepage-service-card"
                onAdd={() => addArrayItem('homepage', 'services_overview.cards', { id: `service_${Date.now()}`, title: '', description: '', icon: 'globe', image: null, destination: '/start', service_id: '' })}
                onRemove={(index) => removeArrayItem('homepage', 'services_overview.cards', index)}
                renderItem={(_, index) => (
                  <div className="space-y-4">
                    <div className="grid gap-4 lg:grid-cols-2">
                      {renderManagedTextField('homepage', 'Title', `services_overview.cards.${index}.title`, `homepage-service-card-title-${index}`)}
                      {renderManagedTextField('homepage', 'Destination', `services_overview.cards.${index}.destination`, `homepage-service-card-destination-${index}`, '/start or /services')}
                      {renderManagedTextField('homepage', 'Service ID (optional)', `services_overview.cards.${index}.service_id`, `homepage-service-card-service-id-${index}`, 'social_management')}
                      <div>
                        <Label className="text-xs text-swave-text-muted">Icon</Label>
                        <Select value={homepage.services_overview.cards[index].icon || 'globe'} onValueChange={(value) => updateArrayItem('homepage', 'services_overview.cards', index, 'icon', value)}>
                          <SelectTrigger className="mt-1 bg-swave-bg border-swave-border" data-testid={`homepage-service-card-icon-${index}`}><SelectValue /></SelectTrigger>
                          <SelectContent>{ICON_OPTIONS.map((icon) => <SelectItem key={icon} value={icon}>{icon}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                    </div>
                    {renderManagedTextareaField('homepage', 'Description', `services_overview.cards.${index}.description`, `homepage-service-card-description-${index}`, 3)}
                  </div>
                )}
              />
            </CardContent>
          </Card>

          <Card className="bg-swave-surface border-swave-border">
            <CardHeader><CardTitle>Final CTA + Footer</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                {renderManagedTextField('homepage', 'Final CTA badge', 'final_cta.badge_text', 'homepage-final-badge')}
                {renderManagedTextField('homepage', 'Final CTA headline', 'final_cta.headline', 'homepage-final-headline')}
              </div>
              {renderManagedTextareaField('homepage', 'Final CTA subheadline', 'final_cta.subheadline', 'homepage-final-subheadline')}
              {renderManagedCtaFields('homepage', 'Final CTA primary', 'final_cta.primary_cta', 'homepage-final-primary-cta', '/start')}
              {renderManagedCtaFields('homepage', 'Final CTA secondary', 'final_cta.secondary_cta', 'homepage-final-secondary-cta', '/book-call')}
              {renderManagedMediaField('homepage', 'Final CTA background image', 'final_cta.background_image', 'final-cta', 'homepage-final-background', 'Upload, replace, or remove the image for this homepage section.')}
              {renderManagedTextareaField('homepage', 'Footer description', 'footer.description', 'homepage-footer-description')}
              <div className="grid gap-4 md:grid-cols-3">
                {renderManagedTextField('homepage', 'Footer email', 'footer.contact.email', 'homepage-footer-email')}
                {renderManagedTextField('homepage', 'Footer phone', 'footer.contact.phone', 'homepage-footer-phone')}
                {renderManagedTextField('homepage', 'Footer location', 'footer.contact.location', 'homepage-footer-location')}
              </div>
              <StructuredListEditor
                title="Footer social links"
                items={homepage.footer.social_links}
                addLabel="Add social link"
                testIdPrefix="homepage-footer-social"
                onAdd={() => addArrayItem('homepage', 'footer.social_links', { id: `social_${Date.now()}`, label: '', url: '' })}
                onRemove={(index) => removeArrayItem('homepage', 'footer.social_links', index)}
                renderItem={(_, index) => (
                  <div className="grid gap-4 md:grid-cols-2">
                    {renderManagedTextField('homepage', 'Label', `footer.social_links.${index}.label`, `homepage-footer-social-label-${index}`)}
                    {renderManagedTextField('homepage', 'URL', `footer.social_links.${index}.url`, `homepage-footer-social-url-${index}`, 'https://')}
                  </div>
                )}
              />
              <StructuredListEditor
                title="Footer navigation"
                items={homepage.footer.footer_nav}
                addLabel="Add nav link"
                testIdPrefix="homepage-footer-nav"
                onAdd={() => addArrayItem('homepage', 'footer.footer_nav', { id: `footer_nav_${Date.now()}`, label: '', target: '#proof' })}
                onRemove={(index) => removeArrayItem('homepage', 'footer.footer_nav', index)}
                renderItem={(_, index) => (
                  <div className="grid gap-4 md:grid-cols-2">
                    {renderManagedTextField('homepage', 'Label', `footer.footer_nav.${index}.label`, `homepage-footer-nav-label-${index}`)}
                    {renderManagedTextField('homepage', 'Target', `footer.footer_nav.${index}.target`, `homepage-footer-nav-target-${index}`)}
                  </div>
                )}
              />
              <StructuredListEditor
                title="Footer service links"
                items={homepage.footer.footer_services}
                addLabel="Add footer service link"
                testIdPrefix="homepage-footer-service"
                onAdd={() => addArrayItem('homepage', 'footer.footer_services', { label: '', target: '/start' })}
                onRemove={(index) => removeArrayItem('homepage', 'footer.footer_services', index)}
                renderItem={(_, index) => (
                  <div className="grid gap-4 md:grid-cols-2">
                    {renderManagedTextField('homepage', 'Label', `footer.footer_services.${index}.label`, `homepage-footer-service-label-${index}`)}
                    {renderManagedTextField('homepage', 'Target', `footer.footer_services.${index}.target`, `homepage-footer-service-target-${index}`)}
                  </div>
                )}
              />
              <StructuredListEditor
                title="Legal links"
                items={homepage.footer.legal_links}
                addLabel="Add legal link"
                testIdPrefix="homepage-footer-legal"
                onAdd={() => addArrayItem('homepage', 'footer.legal_links', { label: '', target: '/privacy' })}
                onRemove={(index) => removeArrayItem('homepage', 'footer.legal_links', index)}
                renderItem={(_, index) => (
                  <div className="grid gap-4 md:grid-cols-2">
                    {renderManagedTextField('homepage', 'Label', `footer.legal_links.${index}.label`, `homepage-footer-legal-label-${index}`)}
                    {renderManagedTextField('homepage', 'Target', `footer.legal_links.${index}.target`, `homepage-footer-legal-target-${index}`)}
                  </div>
                )}
              />
              {renderManagedTextField('homepage', 'Copyright', 'footer.copyright', 'homepage-footer-copyright')}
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
                onAdd={() => addArrayItem('services', 'header.nav_items', { id: `nav_${Date.now()}`, label: 'New Item', target: '/services', visible: true })}
                onRemove={(index) => removeArrayItem('services', 'header.nav_items', index)}
                renderItem={(item, index) => (
                  <div className="grid gap-4 md:grid-cols-3">
                    {renderManagedTextField('services', 'Label', `header.nav_items.${index}.label`, `services-nav-label-${index}`)}
                    {renderManagedTextField('services', 'Destination', `header.nav_items.${index}.target`, `services-nav-target-${index}`, '/services or /#proof')}
                    <div className="flex items-center justify-between rounded-2xl border border-swave-border bg-swave-bg px-4 py-3">
                      <div><p className="text-sm font-medium text-swave-text">Visible</p></div>
                      <Switch checked={Boolean(item.visible)} onCheckedChange={(value) => updateArrayItem('services', 'header.nav_items', index, 'visible', value)} data-testid={`services-nav-visible-${index}`} />
                    </div>
                  </div>
                )}
              />
              {renderManagedCtaFields('services', 'Header login CTA', 'header.login_cta', 'services-header-login-cta', '/login')}
              {renderManagedCtaFields('services', 'Header primary CTA', 'header.primary_cta', 'services-header-primary-cta', '/start')}
              <div className="grid gap-4 md:grid-cols-2">
                {renderManagedTextField('services', 'Badge text', 'list_page.badge_text', 'services-list-badge')}
                {renderManagedTextField('services', 'Heading', 'list_page.heading', 'services-list-heading')}
              </div>
              {renderManagedTextareaField('services', 'Subheading', 'list_page.subheading', 'services-list-subheading')}
              {renderManagedCtaFields('services', 'List page primary CTA', 'list_page.primary_cta', 'services-list-primary-cta', '/start')}
              {renderManagedCtaFields('services', 'List page secondary CTA', 'list_page.secondary_cta', 'services-list-secondary-cta', '/book-call')}
              <div className="grid gap-4 md:grid-cols-2">
                {renderManagedTextField('services', 'Explore heading', 'list_page.explore_heading', 'services-list-explore-heading')}
                {renderManagedTextField('services', 'Pricing note', 'list_page.pricing_note', 'services-list-pricing-note')}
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
                {renderManagedTextField('services', 'Home breadcrumb label', 'detail_defaults.breadcrumb_home_label', 'services-detail-breadcrumb-home')}
                {renderManagedTextField('services', 'Services breadcrumb label', 'detail_defaults.breadcrumb_services_label', 'services-detail-breadcrumb-services')}
                {renderManagedTextField('services', 'Features heading', 'detail_defaults.features_heading', 'services-detail-features-heading')}
                {renderManagedTextField('services', 'Platforms label', 'detail_defaults.platforms_label', 'services-detail-platforms-label')}
                {renderManagedTextField('services', 'Pricing heading', 'detail_defaults.pricing_heading', 'services-detail-pricing-heading')}
                {renderManagedTextField('services', 'Final CTA headline template', 'detail_defaults.final_cta_headline', 'services-detail-final-headline')}
              </div>
              {renderManagedTextareaField('services', 'Final CTA subheadline', 'detail_defaults.final_cta_subheadline', 'services-detail-final-subheadline')}
              {renderManagedCtaFields('services', 'Detail page primary CTA', 'detail_defaults.primary_cta', 'services-detail-primary-cta', '/start')}
              {renderManagedCtaFields('services', 'Detail page secondary CTA', 'detail_defaults.secondary_cta', 'services-detail-secondary-cta', 'proposal_modal')}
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
                    {renderManagedTextField('services', 'Service title', `service_overrides.${index}.title`, `services-override-title-${index}`)}
                    {renderManagedTextField('services', 'CTA label override', `service_overrides.${index}.cta_label`, `services-override-cta-label-${index}`)}
                  </div>
                  {renderManagedTextField('services', 'Tagline', `service_overrides.${index}.tagline`, `services-override-tagline-${index}`)}
                  {renderManagedTextareaField('services', 'Description', `service_overrides.${index}.description`, `services-override-description-${index}`)}
                  {renderManagedMediaField('services', 'Optional hero image', `service_overrides.${index}.hero_image`, `service-${service.id}`, `services-override-image-${index}`, 'Optional managed image for this services-page section.')}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'book-call' && (
        <div className="space-y-6">
          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle>Book a Call hero</CardTitle>
              <CardDescription>Manage the top-level strategy-call framing, supporting copy, and managed background image.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                {renderManagedTextField('book-call', 'Header eyebrow', 'header.brand_eyebrow', 'book-call-header-eyebrow')}
                {renderManagedTextField('book-call', 'Back button label', 'header.back_label', 'book-call-back-label')}
                {renderManagedTextField('book-call', 'Badge text', 'hero.badge_text', 'book-call-hero-badge')}
                {renderManagedTextField('book-call', 'Headline', 'hero.headline', 'book-call-hero-headline')}
              </div>
              {renderManagedTextareaField('book-call', 'Subheadline', 'hero.subheadline', 'book-call-hero-subheadline')}
              {renderManagedMediaField('book-call', 'Background image', 'hero.background_image', 'book-call-hero', 'book-call-background', 'Upload, replace, or remove the image for the public booking page.')}
            </CardContent>
          </Card>

          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle>Expectations + scheduler</CardTitle>
              <CardDescription>Edit the reassurance copy and booking-step labels without changing scheduling behavior.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {renderManagedTextField('book-call', 'Expectations eyebrow', 'expectations.eyebrow', 'book-call-expectations-eyebrow')}
              <StructuredListEditor
                title="Expectation cards"
                items={bookCallContent.expectations.items}
                addLabel="Add item"
                testIdPrefix="book-call-expectation"
                onAdd={() => addArrayItem('book-call', 'expectations.items', { title: 'New expectation', description: 'Add guidance here.' })}
                onRemove={(index) => removeArrayItem('book-call', 'expectations.items', index)}
                renderItem={(_, index) => (
                  <div className="grid gap-4 md:grid-cols-2">
                    {renderManagedTextField('book-call', 'Title', `expectations.items.${index}.title`, `book-call-expectation-title-${index}`)}
                    {renderManagedTextareaField('book-call', 'Description', `expectations.items.${index}.description`, `book-call-expectation-description-${index}`, 3)}
                  </div>
                )}
              />
              <div className="grid gap-4 md:grid-cols-2">
                {renderManagedTextField('book-call', 'Calendar title', 'scheduler.calendar_title', 'book-call-calendar-title')}
                {renderManagedTextField('book-call', 'Time title', 'scheduler.time_title', 'book-call-time-title')}
                {renderManagedTextField('book-call', 'Details title', 'scheduler.details_title', 'book-call-details-title')}
                {renderManagedTextField('book-call', 'Submit button label', 'scheduler.submit_label', 'book-call-submit-label')}
                {renderManagedTextField('book-call', 'Submitting label', 'scheduler.submitting_label', 'book-call-submitting-label')}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle>Form + success state</CardTitle>
              <CardDescription>Control the lead-capture wording and the booked-success confirmation copy.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                {renderManagedTextField('book-call', 'Name label', 'form.name_label', 'book-call-form-name-label')}
                {renderManagedTextField('book-call', 'Name placeholder', 'form.name_placeholder', 'book-call-form-name-placeholder')}
                {renderManagedTextField('book-call', 'Email label', 'form.email_label', 'book-call-form-email-label')}
                {renderManagedTextField('book-call', 'Email placeholder', 'form.email_placeholder', 'book-call-form-email-placeholder')}
                {renderManagedTextField('book-call', 'Business label', 'form.business_name_label', 'book-call-form-business-label')}
                {renderManagedTextField('book-call', 'Business placeholder', 'form.business_name_placeholder', 'book-call-form-business-placeholder')}
                {renderManagedTextField('book-call', 'Phone label', 'form.phone_label', 'book-call-form-phone-label')}
                {renderManagedTextField('book-call', 'Phone placeholder', 'form.phone_placeholder', 'book-call-form-phone-placeholder')}
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {renderManagedTextField('book-call', 'Notes label', 'form.notes_label', 'book-call-form-notes-label')}
                {renderManagedTextareaField('book-call', 'Notes placeholder', 'form.notes_placeholder', 'book-call-form-notes-placeholder', 3)}
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {renderManagedTextField('book-call', 'Success title', 'success.title', 'book-call-success-title')}
                {renderManagedTextField('book-call', 'Success CTA label', 'success.primary_cta.label', 'book-call-success-cta-label')}
                {renderManagedTextField('book-call', 'Success CTA destination', 'success.primary_cta.destination', 'book-call-success-cta-destination', '/')}
                {renderManagedTextField('book-call', 'Success description prefix', 'success.description_prefix', 'book-call-success-prefix')}
              </div>
              {renderManagedTextareaField('book-call', 'Success description suffix', 'success.description_suffix', 'book-call-success-suffix', 3)}
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'assessment' && (
        <div className="space-y-6">
          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle>Start page shell</CardTitle>
              <CardDescription>Manage the `/start` intro text, lane choices, and continue button while preserving routing behavior.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                {renderManagedTextField('start', 'Headline', 'start_page.headline', 'start-headline')}
                {renderManagedTextField('start', 'Continue button label', 'start_page.continue_label', 'start-continue-label')}
              </div>
              {renderManagedTextareaField('start', 'Subheadline', 'start_page.subheadline', 'start-subheadline')}
              {renderManagedTextField('start', 'Auto-route message', 'start_page.auto_route_message', 'start-auto-route-message')}
              <div className="space-y-4 rounded-2xl border border-swave-border bg-swave-bg/40 p-4">
                <p className="text-sm font-medium text-swave-text">Lane cards</p>
                {(startContent.start_page.lane_options || []).map((lane, index) => (
                  <div key={lane.id || index} className="rounded-2xl border border-swave-border bg-swave-surface p-4" data-testid={`start-lane-editor-${lane.id}`}>
                    <div className="grid gap-4 md:grid-cols-2">
                      {renderManagedTextField('start', 'Lane title', `start_page.lane_options.${index}.title`, `start-lane-title-${lane.id}`)}
                      {renderManagedTextareaField('start', 'Lane description', `start_page.lane_options.${index}.description`, `start-lane-description-${lane.id}`, 3)}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle>Assessment intros + lane help</CardTitle>
              <CardDescription>Edit the welcome/help copy across the assessment flow while keeping all questions and scoring intact.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                {renderManagedTextField('start', 'Header eyebrow', 'assessment_shell.header_eyebrow', 'assessment-shell-header-eyebrow')}
                {renderManagedTextField('start', 'Step label', 'assessment_shell.step_label', 'assessment-shell-step-label')}
                {renderManagedTextField('start', 'Current phase label', 'assessment_shell.current_phase_label', 'assessment-shell-current-phase-label')}
                {renderManagedTextField('start', 'Lane note label', 'assessment_shell.lane_note_label', 'assessment-shell-lane-note-label')}
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {renderManagedTextField('start', 'Default welcome title', 'assessment_intro.welcome_title_default', 'assessment-welcome-title-default')}
                {renderManagedTextareaField('start', 'Default welcome description', 'assessment_intro.welcome_description_default', 'assessment-welcome-description-default', 3)}
              </div>
              {renderManagedTextField('start', 'Welcome helper note', 'assessment_intro.welcome_helper_note', 'assessment-welcome-helper-note')}
              {['social', 'build', 'operations'].map((laneKey) => (
                <div key={laneKey} className="rounded-2xl border border-swave-border bg-swave-bg/40 p-4 space-y-4" data-testid={`assessment-lane-copy-${laneKey}`}>
                  <p className="text-sm font-medium capitalize text-swave-text">{laneKey} lane</p>
                  <div className="grid gap-4 md:grid-cols-2">
                    {renderManagedTextField('start', 'Lane label', `assessment_intro.lane_sections.${laneKey}.lane_label`, `assessment-lane-label-${laneKey}`)}
                    {renderManagedTextareaField('start', 'Lane note', `assessment_intro.lane_sections.${laneKey}.lane_note`, `assessment-lane-note-${laneKey}`, 3)}
                    {renderManagedTextField('start', 'Welcome title', `assessment_intro.lane_sections.${laneKey}.welcome_title`, `assessment-welcome-title-${laneKey}`)}
                    {renderManagedTextareaField('start', 'Welcome description', `assessment_intro.lane_sections.${laneKey}.welcome_description`, `assessment-welcome-description-${laneKey}`, 3)}
                    {renderManagedTextField('start', 'Business title', `assessment_intro.lane_sections.${laneKey}.business_title`, `assessment-business-title-${laneKey}`)}
                    {renderManagedTextareaField('start', 'Business description', `assessment_intro.lane_sections.${laneKey}.business_description`, `assessment-business-description-${laneKey}`, 3)}
                    {renderManagedTextField('start', 'Focus title', `assessment_intro.lane_sections.${laneKey}.focus_title`, `assessment-focus-title-${laneKey}`)}
                    {renderManagedTextareaField('start', 'Focus description', `assessment_intro.lane_sections.${laneKey}.focus_description`, `assessment-focus-description-${laneKey}`, 3)}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle>Later-phase copy</CardTitle>
              <CardDescription>Control growth-step copy, contact-step copy, and footer CTA labels.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                {renderManagedTextField('start', 'Growth section title', 'assessment_intro.growth_section.title', 'assessment-growth-title')}
                {renderManagedTextareaField('start', 'Growth section description', 'assessment_intro.growth_section.description', 'assessment-growth-description', 3)}
                {renderManagedTextField('start', 'Contact section title', 'assessment_intro.contact_section.title', 'assessment-contact-title')}
                {renderManagedTextareaField('start', 'Contact section description', 'assessment_intro.contact_section.description', 'assessment-contact-description', 3)}
                {renderManagedTextField('start', 'Next steps title', 'assessment_intro.contact_section.next_steps_title', 'assessment-next-steps-title')}
                {renderManagedTextareaField('start', 'Next steps description', 'assessment_intro.contact_section.next_steps_description', 'assessment-next-steps-description', 3)}
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {renderManagedTextField('start', 'First next button label', 'assessment_intro.navigation.start_label', 'assessment-nav-start-label')}
                {renderManagedTextField('start', 'Continue button label', 'assessment_intro.navigation.continue_label', 'assessment-nav-continue-label')}
                {renderManagedTextField('start', 'Submit button label', 'assessment_intro.navigation.submit_label', 'assessment-nav-submit-label')}
                {renderManagedTextField('start', 'Submitting label', 'assessment_intro.navigation.submitting_label', 'assessment-nav-submitting-label')}
              </div>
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
                {renderManagedTextField('homepage', 'Page title', 'seo.page_title', 'homepage-seo-title')}
                {renderManagedTextField('homepage', 'OG title', 'seo.og_title', 'homepage-seo-og-title')}
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {renderManagedTextareaField('homepage', 'Meta description', 'seo.meta_description', 'homepage-seo-description', 4)}
                {renderManagedTextareaField('homepage', 'OG description', 'seo.og_description', 'homepage-seo-og-description', 4)}
              </div>
              {renderManagedMediaField('homepage', 'OG image', 'seo.og_image', 'seo-og', 'homepage-seo-og-image', 'Upload, replace, or remove the image for this homepage section.')}
            </CardContent>
          </Card>

          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle>Services SEO / Meta</CardTitle>
              <CardDescription>Control list-page and detail-page SEO defaults for the managed services pages.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                {renderManagedTextField('services', 'Services page title', 'seo.page_title', 'services-seo-title')}
                {renderManagedTextField('services', 'OG title', 'seo.og_title', 'services-seo-og-title')}
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {renderManagedTextareaField('services', 'Meta description', 'seo.meta_description', 'services-seo-description', 4)}
                {renderManagedTextareaField('services', 'OG description', 'seo.og_description', 'services-seo-og-description', 4)}
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {renderManagedTextField('services', 'Detail page title template', 'seo.detail_title_template', 'services-seo-detail-title', '{service_name} | SWAVE')}
                {renderManagedTextareaField('services', 'Detail page description template', 'seo.detail_description_template', 'services-seo-detail-description', 3)}
              </div>
              {renderManagedMediaField('services', 'Services OG image', 'seo.og_image', 'services-seo', 'services-seo-og-image', 'Optional managed image for this services-page section.')}
            </CardContent>
          </Card>

          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle>Book a Call SEO / Meta</CardTitle>
              <CardDescription>Control search and social metadata for the public booking page.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                {renderManagedTextField('book-call', 'Page title', 'seo.page_title', 'book-call-seo-title')}
                {renderManagedTextField('book-call', 'OG title', 'seo.og_title', 'book-call-seo-og-title')}
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {renderManagedTextareaField('book-call', 'Meta description', 'seo.meta_description', 'book-call-seo-description', 4)}
                {renderManagedTextareaField('book-call', 'OG description', 'seo.og_description', 'book-call-seo-og-description', 4)}
              </div>
              {renderManagedMediaField('book-call', 'Book a Call OG image', 'seo.og_image', 'book-call-seo', 'book-call-seo-og-image', 'Upload, replace, or remove the image for the public booking page.')}
            </CardContent>
          </Card>

          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle>Assessment Funnel SEO / Meta</CardTitle>
              <CardDescription>Control metadata for `/start` and the public assessment flow.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                {renderManagedTextField('start', 'Page title', 'seo.page_title', 'start-seo-title')}
                {renderManagedTextField('start', 'OG title', 'seo.og_title', 'start-seo-og-title')}
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {renderManagedTextareaField('start', 'Meta description', 'seo.meta_description', 'start-seo-description', 4)}
                {renderManagedTextareaField('start', 'OG description', 'seo.og_description', 'start-seo-og-description', 4)}
              </div>
              {renderManagedMediaField('start', 'Assessment Funnel OG image', 'seo.og_image', 'start-seo', 'start-seo-og-image', 'Upload, replace, or remove the image for the assessment funnel.')}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};