import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FileText, X, Upload, Loader2, CheckCircle2, Mail, Building2, User, 
  Paperclip, AlertCircle
} from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { toast } from 'sonner';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

/**
 * CustomProposalModal - Lightweight proposal request form
 * Used in: Results Page, Services Page, Client Dashboard
 */
export const CustomProposalModal = ({ 
  isOpen, 
  onClose, 
  user = null,  // If logged in, auto-fill
  assessmentId = null,  // Link to assessment if coming from results
  source = 'general'  // 'results', 'services', 'dashboard', 'general'
}) => {
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    name: user?.contact_name || user?.business_name || '',
    email: user?.email || '',
    business_name: user?.business_name || '',
    description: ''
  });
  const [attachments, setAttachments] = useState([]);
  const [errors, setErrors] = useState({});

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    const allowedTypes = [
      'image/', 'application/pdf',
      'application/msword', 'application/vnd.openxmlformats-officedocument',
      'text/plain', 'text/csv'
    ];
    const validFiles = files.filter(file => {
      const isValidType = allowedTypes.some(t => file.type.startsWith(t));
      const isValidSize = file.size <= 10 * 1024 * 1024;
      if (!isValidType) {
        toast.error(`${file.name}: Unsupported file type`);
      }
      if (!isValidSize) {
        toast.error(`${file.name}: File too large (max 10MB)`);
      }
      return isValidType && isValidSize;
    });
    setAttachments(prev => [...prev, ...validFiles].slice(0, 5));
  };

  const removeAttachment = (index) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Name is required';
    if (!formData.email.trim()) newErrors.email = 'Email is required';
    if (!formData.business_name.trim()) newErrors.business_name = 'Business name is required';
    if (!formData.description.trim()) newErrors.description = 'Please describe your needs';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;
    
    setSubmitting(true);
    try {
      const formPayload = new FormData();
      formPayload.append('name', formData.name);
      formPayload.append('email', formData.email);
      formPayload.append('business_name', formData.business_name);
      formPayload.append('description', formData.description);
      
      if (user?.id) {
        formPayload.append('user_id', user.id);
      }
      if (assessmentId) {
        formPayload.append('assessment_id', assessmentId);
      }
      
      // Add attachments
      attachments.forEach(file => {
        formPayload.append('attachments', file);
      });
      
      await axios.post(`${API_URL}/proposals/request`, formPayload, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      setSubmitted(true);
      toast.success('Proposal request submitted!');
    } catch (error) {
      console.error('Failed to submit proposal:', error);
      toast.error(error.response?.data?.detail || 'Failed to submit proposal');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setSubmitted(false);
    setFormData({
      name: user?.contact_name || user?.business_name || '',
      email: user?.email || '',
      business_name: user?.business_name || '',
      description: ''
    });
    setAttachments([]);
    setErrors({});
    onClose();
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
        onClick={handleClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-lg"
        >
          <Card className="bg-swave-surface border-swave-border shadow-2xl">
            <CardHeader className="relative">
              <button 
                onClick={handleClose}
                className="absolute top-4 right-4 p-2 rounded-full hover:bg-swave-bg transition-colors"
              >
                <X className="w-5 h-5 text-swave-text-muted" />
              </button>
              
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-swave-primary to-swave-cta flex items-center justify-center">
                  <FileText className="w-6 h-6 text-white" />
                </div>
                <div>
                  <CardTitle className="font-outfit text-xl">Request Custom Proposal</CardTitle>
                  <CardDescription>Tell us about your specific needs</CardDescription>
                </div>
              </div>
            </CardHeader>
            
            <CardContent>
              {submitted ? (
                // Success State
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-center py-8"
                >
                  <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-4">
                    <CheckCircle2 className="w-8 h-8 text-green-500" />
                  </div>
                  <h3 className="font-outfit text-xl font-bold mb-2">Request Submitted!</h3>
                  <p className="text-swave-text-muted mb-6">
                    We&apos;ve received your proposal request and will get back to you within 24-48 hours.
                  </p>
                  <p className="text-sm text-swave-text-muted mb-4">
                    A confirmation email has been sent to <strong className="text-white">{formData.email}</strong>
                  </p>
                  <Button onClick={handleClose} className="btn-cta">
                    Done
                  </Button>
                </motion.div>
              ) : (
                // Form State
                <div className="space-y-4">
                  {/* Name & Email Row */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-sm">Name *</Label>
                      <div className="relative mt-1">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-swave-text-muted" />
                        <Input
                          value={formData.name}
                          onChange={(e) => {
                            setFormData({ ...formData, name: e.target.value });
                            if (errors.name) setErrors({ ...errors, name: null });
                          }}
                          placeholder="Your name"
                          className={`pl-9 ${errors.name ? 'border-red-500' : ''}`}
                          data-testid="proposal-name"
                        />
                      </div>
                      {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
                    </div>
                    
                    <div>
                      <Label className="text-sm">Email *</Label>
                      <div className="relative mt-1">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-swave-text-muted" />
                        <Input
                          type="email"
                          value={formData.email}
                          onChange={(e) => {
                            setFormData({ ...formData, email: e.target.value });
                            if (errors.email) setErrors({ ...errors, email: null });
                          }}
                          placeholder="your@email.com"
                          className={`pl-9 ${errors.email ? 'border-red-500' : ''}`}
                          data-testid="proposal-email"
                        />
                      </div>
                      {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
                    </div>
                  </div>
                  
                  {/* Business Name */}
                  <div>
                    <Label className="text-sm">Business Name *</Label>
                    <div className="relative mt-1">
                      <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-swave-text-muted" />
                      <Input
                        value={formData.business_name}
                        onChange={(e) => {
                          setFormData({ ...formData, business_name: e.target.value });
                          if (errors.business_name) setErrors({ ...errors, business_name: null });
                        }}
                        placeholder="Your business name"
                        className={`pl-9 ${errors.business_name ? 'border-red-500' : ''}`}
                        data-testid="proposal-business"
                      />
                    </div>
                    {errors.business_name && <p className="text-xs text-red-500 mt-1">{errors.business_name}</p>}
                  </div>
                  
                  {/* Description */}
                  <div>
                    <Label className="text-sm">Describe Your Needs *</Label>
                    <Textarea
                      value={formData.description}
                      onChange={(e) => {
                        setFormData({ ...formData, description: e.target.value });
                        if (errors.description) setErrors({ ...errors, description: null });
                      }}
                      placeholder="Tell us what you're looking for - specific services, goals, budget range, timeline, etc."
                      rows={4}
                      className={`mt-1 ${errors.description ? 'border-red-500' : ''}`}
                      data-testid="proposal-description"
                    />
                    {errors.description && <p className="text-xs text-red-500 mt-1">{errors.description}</p>}
                  </div>
                  
                  {/* File Upload */}
                  <div>
                    <Label className="text-sm">Attachments (Optional)</Label>
                    <p className="text-xs text-swave-text-muted mb-2">Images, PDFs, or documents. Max 10MB each, up to 5 files.</p>
                    
                    <div className="flex flex-wrap gap-2">
                      {attachments.map((file, i) => (
                        <div 
                          key={i}
                          className="flex items-center gap-2 px-3 py-2 rounded-lg bg-swave-bg border border-swave-border text-sm"
                        >
                          <Paperclip className="w-4 h-4 text-swave-primary" />
                          <span className="max-w-[120px] truncate">{file.name}</span>
                          <button 
                            onClick={() => removeAttachment(i)}
                            className="text-red-400 hover:text-red-300"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                      
                      {attachments.length < 5 && (
                        <label className="flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-swave-border hover:border-swave-primary/50 cursor-pointer transition-colors text-sm text-swave-text-muted">
                          <Upload className="w-4 h-4" />
                          <span>Add file</span>
                          <input
                            type="file"
                            multiple
                            accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv"
                            onChange={handleFileChange}
                            className="hidden"
                          />
                        </label>
                      )}
                    </div>
                  </div>
                  
                  {/* Submit Button */}
                  <div className="flex gap-3 pt-2">
                    <Button 
                      variant="outline" 
                      onClick={handleClose}
                      className="flex-1 border-swave-border"
                    >
                      Cancel
                    </Button>
                    <Button 
                      onClick={handleSubmit}
                      disabled={submitting}
                      className="flex-1 btn-cta"
                      data-testid="proposal-submit"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Submitting...
                        </>
                      ) : (
                        'Submit Request'
                      )}
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

/**
 * RequestProposalButton - Button to trigger proposal modal
 * Can be used standalone anywhere in the app
 */
export const RequestProposalButton = ({ 
  user = null, 
  assessmentId = null,
  variant = 'default',  // 'default', 'outline', 'ghost'
  size = 'default',  // 'sm', 'default', 'lg'
  className = '',
  children
}) => {
  const [showModal, setShowModal] = useState(false);
  
  return (
    <>
      <Button 
        variant={variant}
        size={size}
        onClick={() => setShowModal(true)}
        className={`${variant === 'default' ? 'bg-gradient-to-r from-swave-primary to-swave-cta hover:opacity-90' : ''} ${className}`}
        data-testid="request-proposal-btn"
      >
        {children || (
          <>
            <FileText className="w-4 h-4 mr-2" />
            Request Custom Proposal
          </>
        )}
      </Button>
      
      <CustomProposalModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        user={user}
        assessmentId={assessmentId}
      />
    </>
  );
};

export default CustomProposalModal;
