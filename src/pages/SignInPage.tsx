import React, { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { SupabaseEnvBanner } from '../components/SupabaseEnvBanner';
import { isSupabaseEnvMissing, supabase } from '../lib/supabase';

function getSafeRedirectPath(raw: unknown): string {
  if (typeof raw !== 'string') return '/';
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return '/';
  return trimmed;
}

export function SignInPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const locationState = (location.state as { notice?: string; from?: string } | null) || null;
  const notice = locationState?.notice || '';
  const redirectTarget = getSafeRedirectPath(searchParams.get('redirect') || locationState?.from);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
    form?: string;
  }>({});
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: typeof fieldErrors = {};
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      errors.email = 'Please enter a valid email address.';
    }
    if (!password) {
      errors.password = 'Password is required.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    if (isSupabaseEnvMissing || !supabase) {
      setFieldErrors({ form: 'Supabase env missing' });
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error) {
        const msg = error.message.toLowerCase();
        if (error.code === 'email_not_confirmed' || msg.includes('email not confirmed')) {
          await supabase.auth.resend({
            type: 'signup',
            email: cleanEmail,
          });
          const redirectQuery =
            redirectTarget !== '/' ? `&redirect=${encodeURIComponent(redirectTarget)}` : '';
          navigate(`/verify-email?email=${encodeURIComponent(cleanEmail)}${redirectQuery}`, {
            state: { email: cleanEmail, from: redirectTarget },
          });
          return;
        }

        if (
          error.code === 'invalid_credentials' ||
          msg.includes('invalid login credentials')
        ) {
          setFieldErrors({ password: 'Incorrect email or password.' });
          return;
        }

        setFieldErrors({ form: error.message });
        return;
      }

      navigate(redirectTarget, { replace: true });
    } catch {
      setFieldErrors({ form: 'Sign in failed. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (isSupabaseEnvMissing || !supabase) {
      setFieldErrors({ form: 'Supabase env missing' });
      return;
    }

    setFieldErrors({});
    setGoogleLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}${redirectTarget}`,
        },
      });
      if (error) {
        setFieldErrors({ form: error.message });
        setGoogleLoading(false);
      }
    } catch {
      setFieldErrors({ form: 'Could not start Google sign-in. Please try again.' });
      setGoogleLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 sm:px-6 py-14 sm:py-20">
      <div className="mb-8 space-y-4">
        <BrandLogo size="md" showWordmark={false} />
        <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight">
          Sign In
        </h1>
        <p className="text-sm text-zinc-600">
          Access your ZYARO account, saved addresses, and order history.
        </p>
      </div>

      <div className="mb-6 space-y-3">
        <SupabaseEnvBanner />
        {notice && (
          <div
            role="status"
            className="px-4 py-3 border border-[#000000] bg-[#F5F5F5] text-xs font-semibold text-[#000000]"
          >
            {notice}
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label
            htmlFor="signin-email"
            className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 mb-1.5"
          >
            Email Address
          </label>
          <input
            id="signin-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="athlete@example.com"
            className="w-full px-3.5 py-3 border border-zinc-300 text-sm text-[#0A0A0A] focus:outline-none focus:border-[#000000] focus:ring-1 focus:ring-[#000000]"
          />
          {fieldErrors.email && (
            <p className="mt-1.5 text-xs font-medium text-[#DC2626]">{fieldErrors.email}</p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="signin-password"
              className="block text-xs font-semibold uppercase tracking-wider text-zinc-700"
            >
              Password
            </label>
            <Link
              to="/forgot-password"
              className="text-xs font-semibold uppercase tracking-wider text-[#000000] hover:opacity-75 underline underline-offset-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#000000]"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="signin-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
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
          {fieldErrors.password && (
            <p className="mt-1.5 text-xs font-medium text-[#DC2626]">{fieldErrors.password}</p>
          )}
        </div>

        {fieldErrors.form && (
          <div
            role="alert"
            className="px-4 py-3 border border-[#DC2626] bg-red-50 text-xs font-medium text-[#DC2626]"
          >
            {fieldErrors.form}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting || googleLoading}
          className="w-full py-3.5 bg-[#000000] text-white text-xs font-extrabold uppercase tracking-[0.16em] hover:bg-[#222222] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#000000] focus-visible:ring-offset-2 transition-colors cursor-pointer disabled:opacity-50"
        >
          {submitting ? 'Signing In...' : 'Sign In'}
        </button>
      </form>

      <div className="my-6 flex items-center gap-3 text-xs text-zinc-400 uppercase tracking-widest">
        <span className="flex-1 h-px bg-zinc-200" />
        <span>OR</span>
        <span className="flex-1 h-px bg-zinc-200" />
      </div>

      <button
        type="button"
        onClick={handleGoogleSignIn}
        disabled={submitting || googleLoading}
        className="w-full py-3.5 border border-[#000000] bg-white hover:bg-zinc-50 text-[#000000] text-xs font-bold uppercase tracking-[0.14em] flex items-center justify-center gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#000000] focus-visible:ring-offset-2 cursor-pointer transition-colors disabled:opacity-50"
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.37 24 12 24Z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.37 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
          />
        </svg>
        {googleLoading ? 'Redirecting...' : 'Continue with Google'}
      </button>

      <p className="mt-8 text-center text-xs text-zinc-600">
        New to ZYARO?{' '}
        <Link
          to={
            redirectTarget !== '/'
              ? `/signup?redirect=${encodeURIComponent(redirectTarget)}`
              : '/signup'
          }
          className="font-bold uppercase tracking-[0.12em] text-[#000000] underline underline-offset-4 hover:opacity-75 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#000000]"
        >
          Create Account
        </Link>
      </p>
    </div>
  );
}
