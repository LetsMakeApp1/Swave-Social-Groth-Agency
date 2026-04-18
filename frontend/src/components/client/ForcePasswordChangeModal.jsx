// ForcePasswordChangeModal.jsx
// Blocking modal shown when user.must_change_password === true (team members on first login).
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Lock, Loader2, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { toast } from 'sonner';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';

export default function ForcePasswordChangeModal({ onComplete }) {
  const [form, setForm] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [show, setShow] = useState({ current: false, next: false });
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (form.new_password.length < 8) {
      toast.error('New password must be at least 8 characters');
      return;
    }
    if (form.new_password !== form.confirm_password) {
      toast.error('Passwords do not match');
      return;
    }
    setSubmitting(true);
    try {
      await axios.post(`${API_URL}/auth/change-password`, {
        current_password: form.current_password,
        new_password: form.new_password,
      });
      toast.success('Password updated. Welcome aboard!');
      onComplete?.();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Could not update password');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
      data-testid="force-password-modal"
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-swave-surface border border-swave-border rounded-2xl max-w-md w-full overflow-hidden"
      >
        <div className="p-6 border-b border-swave-border bg-gradient-to-br from-purple-500/10 to-pink-500/10">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-purple-500/20 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-purple-400" />
            </div>
            <h2 className="font-outfit font-bold text-xl">Set a new password</h2>
          </div>
          <p className="text-sm text-swave-text-muted">
            You&apos;re signed in with a temporary password. Please choose a new one to continue.
          </p>
        </div>

        <form onSubmit={submit} className="p-6 space-y-4">
          <div>
            <label className="text-xs text-swave-text-muted uppercase tracking-wide flex items-center gap-1">
              <Lock className="w-3 h-3" /> Temporary password
            </label>
            <div className="relative mt-1">
              <Input
                type={show.current ? 'text' : 'password'}
                value={form.current_password}
                onChange={(e) => setForm({ ...form, current_password: e.target.value })}
                placeholder="Temporary password from your welcome email"
                required
                className="bg-swave-bg border-swave-border pr-10"
                data-testid="force-pw-current"
              />
              <button
                type="button"
                onClick={() => setShow({ ...show, current: !show.current })}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-swave-text-muted hover:text-white"
              >
                {show.current ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="text-xs text-swave-text-muted uppercase tracking-wide flex items-center gap-1">
              <Lock className="w-3 h-3" /> New password
            </label>
            <div className="relative mt-1">
              <Input
                type={show.next ? 'text' : 'password'}
                value={form.new_password}
                onChange={(e) => setForm({ ...form, new_password: e.target.value })}
                placeholder="At least 8 characters"
                required
                minLength={8}
                className="bg-swave-bg border-swave-border pr-10"
                data-testid="force-pw-new"
              />
              <button
                type="button"
                onClick={() => setShow({ ...show, next: !show.next })}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-swave-text-muted hover:text-white"
              >
                {show.next ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="text-xs text-swave-text-muted uppercase tracking-wide">Confirm new password</label>
            <Input
              type={show.next ? 'text' : 'password'}
              value={form.confirm_password}
              onChange={(e) => setForm({ ...form, confirm_password: e.target.value })}
              placeholder="Re-enter your new password"
              required
              className="bg-swave-bg border-swave-border mt-1"
              data-testid="force-pw-confirm"
            />
          </div>

          <Button
            type="submit"
            disabled={submitting}
            className="w-full bg-gradient-to-r from-purple-500 to-pink-500 text-white hover:opacity-90"
            data-testid="force-pw-submit"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <ShieldCheck className="w-4 h-4 mr-2" />}
            Update password and continue
          </Button>
        </form>
      </motion.div>
    </motion.div>
  );
}
