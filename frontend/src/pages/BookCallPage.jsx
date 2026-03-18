import { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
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

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

const timeSlots = [
  '09:00 AM', '10:00 AM', '11:00 AM',
  '02:00 PM', '03:00 PM', '04:00 PM'
];

export default function BookCallPage() {
  const navigate = useNavigate();
  const location = useLocation();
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
      <div className="min-h-screen bg-swave-bg flex items-center justify-center px-6">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center max-w-lg"
        >
          <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-swave-success/10 flex items-center justify-center">
            <CheckCircle2 className="w-10 h-10 text-swave-success" />
          </div>
          <h1 className="font-outfit text-3xl font-bold mb-4">You're All Set!</h1>
          <p className="text-swave-text-muted mb-6">
            Your strategy call is scheduled for{' '}
            <span className="text-white font-semibold">
              {format(selectedDate, 'MMMM d, yyyy')} at {selectedTime}
            </span>
            . We'll send you a confirmation email with all the details.
          </p>
          <Button 
            onClick={() => navigate('/')}
            className="bg-swave-secondary hover:bg-swave-secondary-glow rounded-full px-8"
            data-testid="back-home-btn"
          >
            Back to Home
          </Button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-swave-bg">
      {/* Header */}
      <header className="border-b border-swave-border">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3" data-testid="book-call-logo-link">
            <AppLogo className="h-8 w-8 object-contain" />
            <span className="font-outfit font-bold text-xl text-white">SWAVE</span>
          </Link>
          <Button 
            variant="ghost" 
            onClick={() => navigate(-1)}
            className="text-swave-text-muted"
            data-testid="back-btn"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-12">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <h1 className="font-outfit text-3xl md:text-4xl font-bold mb-4" data-testid="book-call-title">
            Book Your Free Strategy Call
          </h1>
          <p className="text-xl text-swave-text-muted">
            Let's discuss how SWAVE can transform your business
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Calendar Section */}
          <Card className="bg-swave-surface border-swave-border">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 font-outfit">
                <Calendar className="w-5 h-5 text-swave-primary" />
                Select a Date
              </CardTitle>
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

          {/* Time & Details Section */}
          <div className="space-y-6">
            {selectedDate && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 font-outfit">
                      <Clock className="w-5 h-5 text-swave-primary" />
                      Select a Time
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-3">
                      {timeSlots.map((time) => (
                        <Button
                          key={time}
                          variant={selectedTime === time ? 'default' : 'outline'}
                          onClick={() => setSelectedTime(time)}
                          className={`${
                            selectedTime === time 
                              ? 'bg-swave-primary hover:bg-swave-primary-glow' 
                              : 'border-swave-border hover:border-swave-primary'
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
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <Card className="bg-swave-surface border-swave-border">
                  <CardHeader>
                    <CardTitle className="font-outfit">Your Details</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label htmlFor="name">Name *</Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                        className="input-swave mt-1"
                        placeholder="Your name"
                        data-testid="name-input"
                      />
                    </div>
                    <div>
                      <Label htmlFor="email">Email *</Label>
                      <Input
                        id="email"
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                        className="input-swave mt-1"
                        placeholder="you@example.com"
                        data-testid="email-input"
                      />
                    </div>
                    <div>
                      <Label htmlFor="business_name">Business Name</Label>
                      <Input
                        id="business_name"
                        value={formData.business_name}
                        onChange={(e) => setFormData(prev => ({ ...prev, business_name: e.target.value }))}
                        className="input-swave mt-1"
                        placeholder="Your Business"
                        data-testid="business-name-input"
                      />
                    </div>
                    <div>
                      <Label htmlFor="phone">Phone</Label>
                      <Input
                        id="phone"
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                        className="input-swave mt-1"
                        placeholder="+1 (555) 000-0000"
                        data-testid="phone-input"
                      />
                    </div>
                    <div>
                      <Label htmlFor="notes">Anything you'd like us to know?</Label>
                      <Textarea
                        id="notes"
                        value={formData.notes}
                        onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                        className="input-swave mt-1 min-h-[100px]"
                        placeholder="Tell us about your goals..."
                        data-testid="notes-input"
                      />
                    </div>
                    <Button
                      onClick={handleSubmit}
                      disabled={isSubmitting || !formData.email}
                      className="w-full bg-swave-secondary hover:bg-swave-secondary-glow rounded-full py-6 shadow-glow-orange"
                      data-testid="submit-booking-btn"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                          Scheduling...
                        </>
                      ) : (
                        'Confirm Booking'
                      )}
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
