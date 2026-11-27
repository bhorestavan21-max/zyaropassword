import React, { useState } from 'react';
import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function ContactPage() {
  const { showToast } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Could not send inquiry', 'error');
      } else {
        setSent(true);
        setName('');
        setEmail('');
        setPhone('');
        setSubject('');
        setMessage('');
        showToast('Inquiry submitted');
      }
    } catch {
      showToast('Could not send inquiry', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-12 sm:py-16">
      <div className="border-b border-zinc-200 pb-6 mb-12">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500 mb-1">
          ATHLETE SUPPORT
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight">
          Contact Us
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5 space-y-6">
          <p className="text-sm text-zinc-600 leading-relaxed">
            Questions about sizing, bulk club orders, or an existing shipment? Reach our Bengaluru athlete support desk directly or send an inquiry.
          </p>

          <div className="space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <Mail className="h-4 w-4 mt-1 shrink-0" />
              <div>
                <div className="font-bold">Email</div>
                <div className="text-zinc-600">support@zyaro.com</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="h-4 w-4 mt-1 shrink-0" />
              <div>
                <div className="font-bold">Phone (Mon–Sat, 9 AM – 7 PM IST)</div>
                <div className="text-zinc-600 tabular-nums">+91 80 4120 8890</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="h-4 w-4 mt-1 shrink-0" />
              <div>
                <div className="font-bold">Studio & HQ</div>
                <div className="text-zinc-600">142 Residency Road, Ashok Nagar, Bengaluru 560025</div>
              </div>
            </div>
          </div>

          <a
            href="https://wa.me/919800000000?text=Hi%20ZYARO%20Support%2C%20I%20need%20help%20with..."
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#0A0A0A] text-white text-xs font-bold uppercase tracking-[0.14em] hover:bg-zinc-800 transition-colors"
          >
            <MessageCircle className="h-4 w-4" />
            Chat on WhatsApp
          </a>
        </div>

        <div className="lg:col-span-7 bg-[#F5F5F5] border border-zinc-200 p-6 sm:p-8">
          <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight mb-5">
            Send an Inquiry
          </h2>
          {sent && (
            <div className="mb-5 p-4 bg-white border border-[#0A0A0A] text-xs font-semibold">
              Thank you. Your inquiry has been logged and our team will respond within 24 hours.
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="text"
                required
                placeholder="Your Name *"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="px-3.5 py-3 bg-white border border-zinc-300 text-sm focus:outline-none focus:border-[#0A0A0A]"
              />
              <input
                type="email"
                required
                placeholder="Email Address *"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="px-3.5 py-3 bg-white border border-zinc-300 text-sm focus:outline-none focus:border-[#0A0A0A]"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="tel"
                placeholder="Phone (Optional)"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="px-3.5 py-3 bg-white border border-zinc-300 text-sm focus:outline-none focus:border-[#0A0A0A]"
              />
              <input
                type="text"
                required
                placeholder="Subject *"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="px-3.5 py-3 bg-white border border-zinc-300 text-sm focus:outline-none focus:border-[#0A0A0A]"
              />
            </div>
            <textarea
              required
              rows={4}
              placeholder="How can we help? *"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-3.5 py-3 bg-white border border-zinc-300 text-sm focus:outline-none focus:border-[#0A0A0A]"
            />
            <button
              type="submit"
              disabled={submitting}
              className="px-7 py-3.5 bg-[#0A0A0A] text-white text-xs font-bold uppercase tracking-[0.16em] hover:bg-zinc-800 cursor-pointer disabled:opacity-50"
            >
              {submitting ? 'Sending...' : 'Submit Inquiry'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
