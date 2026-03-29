import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useLocation, Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calendar, Clock, Loader2, CheckCircle2, ArrowLeft } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Calendar as CalendarComponent } from '../components/ui/calendar';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import axios from 'axios';
import { toast } from 'sonner';
import { format, addDays, isWeekend } from 'date-fns';
import AppLogo from '../components/AppLogo';
import { DEFAULT_BOOK_CALL_PAGE_CONTENT, normalizeBookCallPageContent, setPageMeta } from '../lib/publicSiteDefaults';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

const resolveManagedAsset = (asset) => {
  const url = typeof asset === 'string' ? asset : asset?.url;
  if (!url) return '';
  return url.startsWith('http') ? url : `${process.env.REACT_APP_BACKEND_URL}${url}`;
};

const timeSlots = [
  '09:00 AM', '10:00 AM', '11:00 AM',
  '02:00 PM', '03:00 PM', '04:00 PM'
];

export default function BookCallPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  // Support both assessment and legacy quiz references
  const { assessmentId, resultId, tier, email: passedEmail, business_name: passedBusiness, contact_name: passedName, phone: passedPhone } = location.state || {};
  const effectiveResultId = assessmentId || resultId;
  
  const [step, setStep] = useState(1);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedTime, setSelectedTime] = useState('');
  const [formData, setFormData] = useState({
    name: passedName || '',
    email: passedEmail || '',
    business_name: passedBusiness || '',
    phone: passedPhone || '',
    notes: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isBooked, setIsBooked] = useState(false);
  const [pageContent, setPageContent] = useState(DEFAULT_BOOK_CALL_PAGE_CONTENT);

  useEffect(() => {
    const loadManagedContent = async () => {
      const previewMode = searchParams.get('preview') === 'draft';
      const token = localStorage.getItem('swave_token');
      try {
        const res = previewMode && token
          ? await axios.get(`${API_URL}/admin/public-site/book-call`, { headers: { Authorization: `Bearer ${token}` } })
          : await axios.get(`${API_URL}/public-site/book-call`);
        const normalized = normalizeBookCallPageContent(previewMode && token ? res.data.draft : res.data.content);
        setPageContent(normalized);
        setPageMeta(normalized.seo);
      } catch (error) {
        console.error('Failed to load managed book-call content:', error);
        try {
          const fallbackRes = await axios.get(`${API_URL}/public-site/book-call`);
          const normalized = normalizeBookCallPageContent(fallbackRes.data.content);
          setPageContent(normalized);
          setPageMeta(normalized.seo);
        } catch (fallbackError) {
          console.error('Failed to load fallback book-call content:', fallbackError);
          setPageContent(DEFAULT_BOOK_CALL_PAGE_CONTENT);
          setPageMeta(DEFAULT_BOOK_CALL_PAGE_CONTENT.seo);
        }
      }
    };

    loadManagedContent();
  }, [searchParams]);

  const bookCallContent = useMemo(() => normalizeBookCallPageContent(pageContent), [pageContent]);
  const backgroundUrl = resolveManagedAsset(bookCallContent.hero.background_image) || DEFAULT_BOOK_CALL_PAGE_CONTENT.hero.background_image.url;

  const handleDateSelect = (date) => {
    setSelectedDate(date);
  };

  const isDateDisabled = (date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const checkDate = new Date(date);
    checkDate.setHours(0, 0, 0, 0);
    // Disable past dates and weekends
    return checkDate <= today || isWeekend(checkDate);
  };

  const handleSubmit = async () => {
    if (!selectedDate || !selectedTime || !formData.email) {
      toast.error('Please fill in all required fields');
      return;
    }

    setIsSubmitting(true);
    try {
      // Use assessment endpoint if we have an assessment ID
      const endpoint = assessmentId 
        ? `${API_URL}/assessment/result/${assessmentId}/schedule-call`
        : `${API_URL}/schedule-call`;
      
      await axios.post(endpoint, {
        date: format(selectedDate, 'yyyy-MM-dd'),
        time_slot: selectedTime,
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        notes: formData.notes,
        quiz_result_id: resultId
      });

      setIsBooked(true);
      toast.success('Your consultation has been scheduled! Check your email for confirmation.');
    } catch (error) {
      console.error('Booking error:', error);
      toast.error('Something went wrong. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isBooked) {
    return (
      <div className="min-h-screen bg-[#06040d] flex items-center justify-center px-6 text-white">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center max-w-lg rounded-[32px] border border-white/10 bg-[linear-gradient(180deg,rgba(18,15,29,0.9),rgba(8,7,14,0.96))] p-8 shadow-[0_30px_80px_rgba(0,0,0,0.36)]"
        >
          <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-swave-success/10 flex items-center justify-center">
            <CheckCircle2 className="w-10 h-10 text-swave-success" />
          </div>
          <h1 className="font-outfit text-3xl font-bold mb-4" data-testid="book-call-success-title">{bookCallContent.success.title}</h1>
          <p className="text-swave-text-muted mb-6">
            {bookCallContent.success.description_prefix}{' '}
            <span className="text-white font-semibold">
              {format(selectedDate, 'MMMM d, yyyy')} at {selectedTime}
            </span>
            {bookCallContent.success.description_suffix}
          </p>
          <Button 
            onClick={() => navigate(bookCallContent.success.primary_cta.destination || '/')}
            className="btn-cta px-8"
            data-testid="back-home-btn"
          >
            {bookCallContent.success.primary_cta.label}
          </Button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen overflow-hidden bg-[#06040d] text-white" data-testid="book-call-page-root">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute inset-0 opacity-[0.12]" style={{ backgroundImage: `url(${backgroundUrl})`, backgroundSize: 'cover', backgroundPosition: 'center top' }} />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(123,97,255,0.22),transparent_30%),radial-gradient(circle_at_bottom_right,rgba(255,122,24,0.14),transparent_24%),linear-gradient(180deg,rgba(6,4,13,0.16),rgba(6,4,13,0.96))]" />
      </div>

      <header className="relative border-b border-white/10 bg-black/45 backdrop-blur-2xl">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3" data-testid="book-call-logo-link">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-white/5">
              <AppLogo className="h-6 w-6 object-contain" />
            </div>
            <div>
              <p className="font-outfit font-semibold tracking-[0.2em] text-white">SWAVE</p>
              <p className="text-[10px] uppercase tracking-[0.24em] text-swave-text-muted" data-testid="book-call-header-eyebrow">{bookCallContent.header.brand_eyebrow}</p>
            </div>
          </Link>
          <Button 
            variant="ghost" 
            onClick={() => navigate(-1)}
            className="rounded-full border border-white/10 bg-white/5 text-swave-text-muted hover:bg-white/10 hover:text-white"
            data-testid="back-btn"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            {bookCallContent.header.back_label}
          </Button>
        </div>
      </header>

      <main className="relative max-w-6xl mx-auto px-6 py-10 lg:py-12">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(420px,1.1fr)] lg:items-start"
        >
          <section className="space-y-6" data-testid="book-call-info-panel">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs uppercase tracking-[0.24em] text-swave-text-body" data-testid="book-call-kicker">
                {bookCallContent.hero.badge_text}
              </div>
              <h1 className="mt-6 font-outfit text-4xl font-semibold tracking-[-0.04em] text-white sm:text-5xl" data-testid="book-call-title">
                {bookCallContent.hero.headline}
              </h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-swave-text-body sm:text-lg" data-testid="book-call-subtitle">
                {bookCallContent.hero.subheadline}
              </p>
            </div>

            <div className="rounded-[30px] border border-white/10 bg-[linear-gradient(180deg,rgba(18,15,29,0.88),rgba(8,7,14,0.96))] p-6 shadow-[0_30px_80px_rgba(0,0,0,0.36)]" data-testid="book-call-summary-card">
              <p className="text-[11px] uppercase tracking-[0.24em] text-swave-text-muted" data-testid="book-call-expectations-eyebrow">{bookCallContent.expectations.eyebrow}</p>
              <div className="mt-4 space-y-4">
                {(bookCallContent.expectations.items || []).map((item, index) => (
                  <div key={`${item.title}-${index}`} className="rounded-[22px] border border-white/10 bg-white/[0.04] p-4" data-testid={`book-call-expectation-${index}`}>
                    <p className="font-medium text-white">{item.title}</p>
                    <p className="mt-2 text-sm leading-6 text-swave-text-body">{item.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <div className="space-y-6" data-testid="book-call-scheduler-panel">
            <Card className="border-white/10 bg-[linear-gradient(180deg,rgba(18,15,29,0.9),rgba(8,7,14,0.96))] shadow-[0_30px_80px_rgba(0,0,0,0.36)]">
              <CardHeader>
                <CardTitle className="font-outfit text-2xl text-white" data-testid="book-call-calendar-title">{bookCallContent.scheduler.calendar_title}</CardTitle>
              </CardHeader>
              <CardContent>
                <CalendarComponent
                  mode="single"
                  selected={selectedDate}
                  onSelect={handleDateSelect}
                  disabled={isDateDisabled}
                  className="rounded-md"
                  data-testid="calendar"
                />
              </CardContent>
            </Card>

            {selectedDate && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                <Card className="border-white/10 bg-[linear-gradient(180deg,rgba(18,15,29,0.9),rgba(8,7,14,0.96))] shadow-[0_20px_60px_rgba(0,0,0,0.28)]">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 font-outfit text-white">
                      <Clock className="w-5 h-5 text-swave-primary" />
                      {bookCallContent.scheduler.time_title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-3">
                      {timeSlots.map((time) => (
                        <Button
                          key={time}
                          variant={selectedTime === time ? 'default' : 'outline'}
                          onClick={() => setSelectedTime(time)}
                          className={`rounded-2xl ${
                            selectedTime === time 
                              ? 'bg-swave-primary hover:bg-swave-primary-glow text-white' 
                              : 'border-white/10 bg-white/[0.04] text-swave-text-body hover:border-swave-primary hover:bg-white/[0.08]'
                          }`}
                          data-testid={`time-slot-${time.replace(/\s/g, '-')}`}
                        >
                          {time}
                        </Button>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {selectedTime && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                <Card className="border-white/10 bg-[linear-gradient(180deg,rgba(18,15,29,0.9),rgba(8,7,14,0.96))] shadow-[0_20px_60px_rgba(0,0,0,0.28)]">
                  <CardHeader>
                    <CardTitle className="font-outfit text-2xl text-white" data-testid="book-call-details-title">{bookCallContent.scheduler.details_title}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label htmlFor="name">{bookCallContent.form.name_label}</Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                        className="input-swave mt-1"
                        placeholder={bookCallContent.form.name_placeholder}
                        data-testid="name-input"
                      />
                    </div>
                    <div>
                      <Label htmlFor="email">{bookCallContent.form.email_label}</Label>
                      <Input
                        id="email"
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                        className="input-swave mt-1"
                        placeholder={bookCallContent.form.email_placeholder}
                        data-testid="email-input"
                      />
                    </div>
                    <div>
                      <Label htmlFor="business_name">{bookCallContent.form.business_name_label}</Label>
                      <Input
                        id="business_name"
                        value={formData.business_name}
                        onChange={(e) => setFormData(prev => ({ ...prev, business_name: e.target.value }))}
                        className="input-swave mt-1"
                        placeholder={bookCallContent.form.business_name_placeholder}
                        data-testid="business-name-input"
                      />
                    </div>
                    <div>
                      <Label htmlFor="phone">{bookCallContent.form.phone_label}</Label>
                      <Input
                        id="phone"
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                        className="input-swave mt-1"
                        placeholder={bookCallContent.form.phone_placeholder}
                        data-testid="phone-input"
                      />
                    </div>
                    <div>
                      <Label htmlFor="notes">{bookCallContent.form.notes_label}</Label>
                      <Textarea
                        id="notes"
                        value={formData.notes}
                        onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                        className="input-swave mt-1 min-h-[100px]"
                        placeholder={bookCallContent.form.notes_placeholder}
                        data-testid="notes-input"
                      />
                    </div>
                    <Button
                      onClick={handleSubmit}
                      disabled={isSubmitting || !formData.email}
                      className="btn-cta w-full py-6 text-base"
                      data-testid="submit-booking-btn"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                          {bookCallContent.scheduler.submitting_label}
                        </>
                      ) : (
                        bookCallContent.scheduler.submit_label
                      )}
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </div>
        </motion.div>
      </main>
    </div>
  );
}
