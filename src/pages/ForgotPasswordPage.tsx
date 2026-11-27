import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Clipboard, Eye, EyeOff } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { OtpDigitInput } from '../components/OtpDigitInput';
import { SupabaseEnvBanner } from '../components/SupabaseEnvBanner';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { isSupabaseEnvMissing, supabase } from '../lib/supabase';

type ForgotStep = 'email' | 'otp' | 'password';

export function ForgotPasswordPage() {
  const { signOut } = useAuth();
  const { showToast } = useStore();
  const navigate = useNavigate();

  const [step, setStep] = useState<ForgotStep>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [errorMsg, setErrorMsg] = useState('');
  const [passwordErrors, setPasswordErrors] = useState<{
    password?: string;
    confirm?: string;
    form?: string;
  }>({});
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [countdown, setCountdown] = useState(0);

  const lastSubmittedTokenRef = useRef<string>('');

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = window.setInterval(() => {
      setCountdown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [countdown]);

  // Step 1: Send 6-digit recovery code to email
  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    if (isSupabaseEnvMissing || !supabase) {
      setErrorMsg('Supabase env missing');
      return;
    }

    setErrorMsg('');
    setSubmitting(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail);
      if (error) {
        setErrorMsg(error.message);
        return;
      }

      setEmail(cleanEmail);
      setOtp('');
      lastSubmittedTokenRef.current = '';
      setCountdown(60);
      setStep('otp');
    } catch {
      setErrorMsg('Unable to send reset code right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // Step 2: Verify 6-digit recovery code
  const submitVerifyCode = useCallback(
    async (tokenToVerify: string) => {
      const cleanEmail = email.trim().toLowerCase();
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
          type: 'recovery',
        });

        if (error) {
          setErrorMsg('Invalid or expired code');
          return;
        }

        setStep('password');
      } catch {
        setErrorMsg('Invalid or expired code');
      } finally {
        setSubmitting(false);
      }
    },
    [email]
  );

  // Auto-submit OTP when 6 digits entered on Step 2
  useEffect(() => {
    if (step !== 'otp') return;
    if (otp.length === 6 && !submitting && lastSubmittedTokenRef.current !== otp) {
      lastSubmittedTokenRef.current = otp;
      submitVerifyCode(otp);
    } else if (otp.length < 6) {
      lastSubmittedTokenRef.current = '';
    }
  }, [step, otp, submitting, submitVerifyCode]);

  const handleManualVerifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    lastSubmittedTokenRef.current = otp;
    submitVerifyCode(otp);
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

  const handleResendCode = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || countdown > 0 || resending) return;

    if (isSupabaseEnvMissing || !supabase) {
      setErrorMsg('Supabase env missing');
      return;
    }

    setErrorMsg('');
    setResending(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail);
      if (error) {
        setErrorMsg(error.message);
        return;
      }

      lastSubmittedTokenRef.current = '';
      setOtp('');
      setCountdown(60);
      showToast('Reset code sent.');
    } catch {
      setErrorMsg('Could not resend reset code. Please try again.');
    } finally {
      setResending(false);
    }
  };

  // Step 3: Set new password, sign out, redirect to /signin
  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: typeof passwordErrors = {};

    if (newPassword.length < 8) {
      errors.password = 'Password must be at least 8 characters.';
    }
    if (newPassword !== confirmPassword) {
      errors.confirm = 'Passwords do not match.';
    }

    if (Object.keys(errors).length > 0) {
      setPasswordErrors(errors);
      return;
    }

    if (isSupabaseEnvMissing || !supabase) {
      setPasswordErrors({ form: 'Supabase env missing' });
      return;
    }

    setPasswordErrors({});
    setSubmitting(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        setPasswordErrors({ form: error.message });
        return;
      }

      await signOut();
      showToast('Password updated, please sign in');
      navigate('/signin', {
        replace: true,
        state: { notice: 'Password updated, please sign in' },
      });
    } catch {
      setPasswordErrors({ form: 'Could not update your password. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 sm:px-6 py-14 sm:py-20">
      <div className="mb-8 space-y-4">
        <BrandLogo size="md" showWordmark={false} />
        <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight">
          {step === 'password' ? 'Set New Password' : 'Forgot Password'}
        </h1>

        {step === 'email' && (
          <p className="text-sm text-zinc-600">
            Enter your account email and we will send you a password reset code.
          </p>
        )}

        {step === 'otp' && (
          <p className="text-sm text-zinc-600">
            We sent a 6-digit code to{' '}
            <span className="font-semibold text-[#000000] break-all">{email}</span>
          </p>
        )}

        {step === 'password' && (
          <p className="text-sm text-zinc-600">
            Enter a new password for your ZYARO account.
          </p>
        )}
      </div>

      <div className="mb-6">
        <SupabaseEnvBanner />
      </div>

      {step === 'email' && (
        <form onSubmit={handleSendCode} noValidate className="space-y-4">
          <div>
            <label
              htmlFor="forgot-email"
              className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 mb-1.5"
            >
              Email Address
            </label>
            <input
              id="forgot-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="athlete@example.com"
              className="w-full px-3.5 py-3 border border-zinc-300 text-sm text-[#0A0A0A] focus:outline-none focus:border-[#000000] focus:ring-1 focus:ring-[#000000]"
            />
            {errorMsg && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-[#DC2626]">
                {errorMsg}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 bg-[#000000] text-white text-xs font-extrabold uppercase tracking-[0.16em] hover:bg-[#222222] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#000000] focus-visible:ring-offset-2 transition-colors cursor-pointer disabled:opacity-50"
          >
            {submitting ? 'Sending Code...' : 'Send Reset Code'}
          </button>

          <div className="pt-2 text-center">
            <Link
              to="/signin"
              className="text-xs font-semibold uppercase tracking-[0.12em] text-[#000000] underline underline-offset-4 hover:opacity-75 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#000000]"
            >
              Back to Sign In
            </Link>
          </div>
        </form>
      )}

      {step === 'otp' && (
        <>
          <form onSubmit={handleManualVerifySubmit} className="space-y-5">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-700">
                  Reset Code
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
              {submitting ? 'Verifying...' : 'Verify Code'}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-zinc-200 flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={handleResendCode}
              disabled={countdown > 0 || resending}
              className="font-bold uppercase tracking-[0.14em] text-[#000000] underline underline-offset-4 hover:opacity-75 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#000000] disabled:text-zinc-400 disabled:no-underline cursor-pointer disabled:cursor-not-allowed"
            >
              {resending
                ? 'Sending...'
                : countdown > 0
                ? `Resend code (${countdown}s)`
                : 'Resend code'}
            </button>

            <button
              type="button"
              onClick={() => {
                setErrorMsg('');
                setOtp('');
                setStep('email');
              }}
              className="font-semibold uppercase tracking-[0.12em] text-[#000000] underline underline-offset-4 hover:opacity-75 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#000000] cursor-pointer"
            >
              Change Email
            </button>
          </div>
        </>
      )}

      {step === 'password' && (
        <form onSubmit={handleUpdatePassword} noValidate className="space-y-4">
          <div>
            <label
              htmlFor="forgot-new-password"
              className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 mb-1.5"
            >
              New Password
            </label>
            <div className="relative">
              <input
                id="forgot-new-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full px-3.5 py-3 pr-11 border border-zinc-300 text-sm text-[#0A0A0A] focus:outline-none focus:border-[#000000] focus:ring-1 focus:ring-[#000000]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-0 top-0 h-full px-3 flex items-center justify-center text-zinc-500 hover:text-[#000000] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#000000] cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {passwordErrors.password && (
              <p className="mt-1.5 text-xs font-medium text-[#DC2626]">{passwordErrors.password}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="forgot-confirm-password"
              className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 mb-1.5"
            >
              Confirm Password
            </label>
            <input
              id="forgot-confirm-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="w-full px-3.5 py-3 border border-zinc-300 text-sm text-[#0A0A0A] focus:outline-none focus:border-[#000000] focus:ring-1 focus:ring-[#000000]"
            />
            {passwordErrors.confirm && (
              <p className="mt-1.5 text-xs font-medium text-[#DC2626]">{passwordErrors.confirm}</p>
            )}
          </div>

          {passwordErrors.form && (
            <div
              role="alert"
              className="px-4 py-3 border border-[#DC2626] bg-red-50 text-xs font-medium text-[#DC2626]"
            >
              {passwordErrors.form}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 bg-[#000000] text-white text-xs font-extrabold uppercase tracking-[0.16em] hover:bg-[#222222] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#000000] focus-visible:ring-offset-2 transition-colors cursor-pointer disabled:opacity-50"
          >
            {submitting ? 'Updating Password...' : 'Update Password'}
          </button>

          <div className="pt-2 text-center">
            <Link
              to="/signin"
              className="text-xs font-semibold uppercase tracking-[0.12em] text-[#000000] underline underline-offset-4 hover:opacity-75 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#000000]"
            >
              Back to Sign In
            </Link>
          </div>
        </form>
      )}
    </div>
  );
}
