import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Instagram, MessageCircle, Twitter, Youtube } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

export function Footer() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    setStatus(null);
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus({ type: 'err', msg: data.error || 'Subscription failed.' });
      } else {
        setStatus({ type: 'ok', msg: data.message });
        setEmail('');
      }
    } catch {
      setStatus({ type: 'err', msg: 'Unable to subscribe right now.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-[#0A0A0A] text-white border-t border-zinc-800">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-16 grid grid-cols-1 md:grid-cols-12 gap-12">
        {/* Brand & Newsletter */}
        <div className="md:col-span-5 space-y-6">
          <BrandLogo size="md" showWordmark inverted />
          <p className="text-sm text-zinc-400 max-w-sm leading-relaxed">
            Engineered performance sportswear for men and women. Built for relentless daily training.
          </p>

          <div className="pt-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-300 mb-3">
              Newsletter Signup
            </h3>
            <form onSubmit={handleSubscribe} className="flex max-w-md border border-zinc-700 focus-within:border-white transition-colors">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                aria-label="Newsletter email address"
                className="w-full bg-transparent px-4 py-3 text-sm text-white placeholder:text-zinc-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-3 bg-white text-[#0A0A0A] text-xs font-bold uppercase tracking-[0.14em] hover:bg-zinc-200 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                Join
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </form>
            {status && (
              <p className={`mt-2 text-xs ${status.type === 'ok' ? 'text-zinc-300' : 'text-red-400'}`}>
                {status.msg}
              </p>
            )}
          </div>
        </div>

        {/* Quick Links */}
        <div className="md:col-span-2 space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-400">
            Quick Links
          </h3>
          <ul className="space-y-2.5 text-sm text-zinc-300">
            <li><Link to="/shop" className="hover:text-white transition-colors">Shop</Link></li>
            <li><Link to="/new-drops" className="hover:text-white transition-colors">New Drops</Link></li>
            <li><Link to="/sale" className="text-[#DC2626] hover:underline font-semibold">Sale</Link></li>
            <li><Link to="/about" className="hover:text-white transition-colors">About Us</Link></li>
            <li><Link to="/contact" className="hover:text-white transition-colors">Contact</Link></li>
          </ul>
        </div>

        {/* Policies */}
        <div className="md:col-span-2 space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-400">
            Policies
          </h3>
          <ul className="space-y-2.5 text-sm text-zinc-300">
            <li><Link to="/orders" className="hover:text-white transition-colors">Track Order</Link></li>
            <li><Link to="/returns" className="hover:text-white transition-colors">Returns & Exchange</Link></li>
            <li><Link to="/shipping" className="hover:text-white transition-colors">Shipping Policy</Link></li>
            <li><Link to="/privacy" className="hover:text-white transition-colors">Privacy</Link></li>
            <li><Link to="/terms" className="hover:text-white transition-colors">Terms</Link></li>
          </ul>
        </div>

        {/* Connect & Socials */}
        <div className="md:col-span-3 space-y-4">
          <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-400">
            Support & Social
          </h3>
          <a
            href="https://wa.me/919800000000?text=Hi%20ZYARO%20Team%2C%20I%20have%20a%20question%20about%20an%20order."
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 border border-zinc-700 hover:border-white text-xs font-semibold uppercase tracking-[0.14em] text-white transition-colors"
          >
            <MessageCircle className="h-4 w-4" />
            WhatsApp Support
          </a>
          <div className="flex items-center gap-4 pt-2 text-zinc-400">
            <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" aria-label="ZYARO Instagram" className="hover:text-white transition-colors">
              <Instagram className="h-5 w-5" />
            </a>
            <a href="https://youtube.com" target="_blank" rel="noopener noreferrer" aria-label="ZYARO YouTube" className="hover:text-white transition-colors">
              <Youtube className="h-5 w-5" />
            </a>
            <a href="https://x.com" target="_blank" rel="noopener noreferrer" aria-label="ZYARO X" className="hover:text-white transition-colors">
              <Twitter className="h-5 w-5" />
            </a>
          </div>
          <div className="pt-2 text-xs text-zinc-500 space-y-1">
            <div>support@zyaro.com</div>
            <div>Bengaluru · India</div>
          </div>
        </div>
      </div>

      <div className="border-t border-zinc-900">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <span>© {new Date().getFullYear()} ZYARO Performance Apparel Pvt. Ltd. All rights reserved.</span>
          <span>Free Shipping above ₹999 · COD Available</span>
        </div>
      </div>
    </footer>
  );
}
