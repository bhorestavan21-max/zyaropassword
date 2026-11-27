import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Clipboard } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { OtpDigitInput } from '../components/OtpDigitInput';
import { SupabaseEnvBanner } from '../components/SupabaseEnvBanner';
import { useStore } from '../context/StoreContext';
import { isSupabaseEnvMissing, supabase } from '../lib/supabase';

interface VerifyLocationState {
  email?: string;
  from?: string;
}

function getSafeRedirectPath(raw: unknown): string {
  if (typeof raw !== 'string') return '/';
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return '/';
  return trimmed;
}

export function VerifyEmailPage() {
  const { showToast } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const state = (location.state as VerifyLocationState | null) || null;
  const initialEmail = (state?.email || searchParams.get('email') || '').trim().toLowerCase();
  const redirectTarget = getSafeRedirectPath(searchParams.get('redirect') || state?.from);

  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [countdown, setCountdown] = useState(initialEmail ? 60 : 0);

  const lastSubmittedTokenRef = useRef<string>('');

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = window.setInterval(() => {
      setCountdown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [countdown]);

  const submitVerification = useCallback(
    async (tokenToVerify: string) => {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail) {
        setErrorMsg('Please enter your email address.');
        return;
      }
      if (tokenToVerify.length !== 6) {
        setErrorMsg('Please enter all 6 digits.');
        return;
      }
      if (isSupabaseEnvMissing || !supabase) {
        setErrorMsg('Supabase env missing');
        return;
      }

      setErrorMsg('');
      setSubmitting(true);
      try {
        const { error } = await supabase.auth.verifyOtp({
          email: cleanEmail,
          token: tokenToVerify,
          type: 'signup',
        });

        if (error) {
          setErrorMsg('Invalid or expired code');
          return;
        }

        showToast('Email verified. Welcome to ZYARO!');
        navigate(redirectTarget, { replace: true });
      } catch {
        setErrorMsg('Invalid or expired code');
      } finally {
        setSubmitting(false);
      }
    },
    [email, navigate, redirectTarget, showToast]
  );

  // Auto-submit when all 6 digits are entered
  useEffect(() => {
    if (otp.length === 6 && !submitting && lastSubmittedTokenRef.current !== otp) {
      lastSubmittedTokenRef.current = otp;
      submitVerification(otp);
    } else if (otp.length < 6) {
      lastSubmittedTokenRef.current = '';
    }
  }, [otp, submitting, submitVerification]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    lastSubmittedTokenRef.current = otp;
    submitVerification(otp);
  };

  const handlePasteFromClipboard = async () => {
    setErrorMsg('');
    try {
      const text = await navigator.clipboard.readText();
      const digits = text.replace(/\D/g, '').slice(0, 6);
      if (digits.length === 0) {
        setErrorMsg('No digits found in clipboard.');
        return;
      }
      lastSubmittedTokenRef.current = '';
      setOtp(digits);
    } catch {
      setErrorMsg('Unable to read clipboard. Please paste directly into the boxes.');
    }
  };

  const handleResend = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setErrorMsg('Please enter your email address first.');
      return;
    }
    if (countdown > 0 || resending) return;

    if (isSupabaseEnvMissing || !supabase) {
      setErrorMsg('Supabase env missing');
      return;
    }

    setErrorMsg('');
    setResending(true);
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: cleanEmail,
      });

      if (error) {
        setErrorMsg(error.message);
        return;
      }

      lastSubmittedTokenRef.current = '';
      setOtp('');
      setCountdown(60);
      showToast('Verification code sent.');
    } catch {
      setErrorMsg('Could not resend verification code. Please try again.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 sm:px-6 py-14 sm:py-20">
      <div className="mb-8 space-y-4">
        <BrandLogo size="md" showWordmark={false} />
        <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight">
          Verify Email
        </h1>
        {email ? (
          <p className="text-sm text-zinc-600">
            We sent a 6-digit code to{' '}
            <span className="font-semibold text-[#0A0A0A] break-all">{email}</span>
          </p>
        ) : (
          <p className="text-sm text-zinc-600">
            Enter your email address and the 6-digit code from your inbox.
          </p>
        )}
      </div>

      <div className="mb-6">
        <SupabaseEnvBanner />
      </div>

      <form onSubmit={handleManualSubmit} className="space-y-5">
        {!initialEmail && (
          <div>
            <label
              htmlFor="verify-email-input"
              className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 mb-1.5"
            >
              Email Address
            </label>
            <input
              id="verify-email-input"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="athlete@example.com"
              className="w-full px-3.5 py-3 border border-zinc-300 text-sm text-[#0A0A0A] focus:outline-none focus:border-[#000000] focus:ring-1 focus:ring-[#000000]"
            />
          </div>
        )}

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-700">
              Verification Code
            </label>
            <button
              type="button"
              onClick={handlePasteFromClipboard}
              disabled={submitting}
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-[#000000] hover:underline underline-offset-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#000000] cursor-pointer disabled:opacity-50"
            >
              <Clipboard className="h-3.5 w-3.5" />
              Paste code
            </button>
          </div>
          <OtpDigitInput value={otp} onChange={setOtp} disabled={submitting} autoFocus />
          {errorMsg && (
            <p role="alert" className="mt-2.5 text-xs font-medium text-[#DC2626]">
              {errorMsg}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting || otp.length !== 6}
          className="w-full py-3.5 bg-[#000000] text-white text-xs font-extrabold uppercase tracking-[0.16em] hover:bg-[#222222] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#000000] focus-visible:ring-offset-2 transition-colors cursor-pointer disabled:opacity-50"
        >
          {submitting ? 'Verifying...' : 'Verify Email'}
        </button>
      </form>

      <div className="mt-6 pt-6 border-t border-zinc-200 flex items-center justify-between text-xs">
        <button
          type="button"
          onClick={handleResend}
          disabled={countdown > 0 || resending}
          className="font-bold uppercase tracking-[0.14em] text-[#000000] underline underline-offset-4 hover:opacity-75 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#000000] disabled:text-zinc-400 disabled:no-underline cursor-pointer disabled:cursor-not-allowed"
        >
          {resending
            ? 'Sending...'
            : countdown > 0
            ? `Resend code (${countdown}s)`
            : 'Resend code'}
        </button>

        <Link
          to="/signin"
          className="font-semibold uppercase tracking-[0.12em] text-[#000000] underline underline-offset-4 hover:opacity-75 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#000000]"
        >
          Back to Sign In
        </Link>
      </div>
    </div>
  );
}
