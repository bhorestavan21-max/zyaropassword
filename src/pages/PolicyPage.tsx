import { Link } from 'react-router-dom';

type PolicyType = 'returns' | 'privacy' | 'terms' | 'shipping';

const POLICIES: Record<
  PolicyType,
  { title: string; subtitle: string; sections: Array<{ heading: string; body: string }> }
> = {
  returns: {
    title: 'Returns & Exchanges',
    subtitle: '30-Day Hassle-Free Size Exchanges & Refunds',
    sections: [
      {
        heading: 'Eligibility Window',
        body: 'Unworn, unwashed ZYARO apparel with original tags and packaging can be returned or exchanged within 30 days of delivery. Compression wear must have hygiene seals intact.',
      },
      {
        heading: 'Instant Size Exchanges',
        body: 'Need a different size? Request an exchange via support@zyaro.com or WhatsApp with your Order Number. Reverse pickup is scheduled within 48 hours at no extra charge.',
      },
      {
        heading: 'Refund Timeline',
        body: 'Prepaid Razorpay orders are refunded to the original UPI/card source within 5–7 business days of quality inspection. COD orders are refunded via instant UPI or bank transfer.',
      },
    ],
  },
  shipping: {
    title: 'Shipping Policy',
    subtitle: 'Pan-India Express Dispatch',
    sections: [
      {
        heading: 'Dispatch & Delivery Times',
        body: 'Orders placed before 2:00 PM IST ship the same business day from our Bengaluru fulfillment center. Metro cities receive delivery in 2–3 business days; rest of India in 4–6 business days.',
      },
      {
        heading: 'Shipping Charges',
        body: 'Complimentary express shipping on all orders of ₹999 and above. Orders below ₹999 carry a flat ₹149 shipping fee.',
      },
      {
        heading: 'Cash on Delivery (COD)',
        body: 'Available across 18,000+ serviceable Indian pincodes. You can verify pincode eligibility directly on any product page.',
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    subtitle: 'How ZYARO Protects Your Data',
    sections: [
      {
        heading: 'Information We Collect',
        body: 'We collect only the contact, shipping, and order details required to fulfill your purchases, send GST invoices, and maintain your wishlist or saved addresses.',
      },
      {
        heading: 'Payment Security',
        body: 'Online payments are processed through Razorpay’s PCI-DSS compliant checkout. ZYARO never stores raw card numbers or UPI PINs on our servers.',
      },
      {
        heading: 'Data Requests',
        body: 'You may request export or deletion of your account profile anytime by emailing privacy@zyaro.com.',
      },
    ],
  },
  terms: {
    title: 'Terms of Use',
    subtitle: 'ZYARO Storefront Terms & Conditions',
    sections: [
      {
        heading: 'Pricing & GST',
        body: 'All listed prices are in Indian Rupees (INR) and are inclusive of 12% GST. A valid GST Tax Invoice is generated for every confirmed order.',
      },
      {
        heading: 'Intellectual Property',
        body: 'All ZYARO trademarks, logos, product photography, and garment designs belong exclusively to ZYARO Performance Apparel Pvt. Ltd.',
      },
      {
        heading: 'Governing Law',
        body: 'These terms are governed by the laws of India with jurisdiction in Bengaluru, Karnataka.',
      },
    ],
  },
};

export function PolicyPage({ type }: { type: PolicyType }) {
  const policy = POLICIES[type];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 py-14 sm:py-20 space-y-10">
      <div className="border-b border-zinc-200 pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500 mb-2">
          ZYARO POLICY · {policy.subtitle.toUpperCase()}
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight">
          {policy.title}
        </h1>
      </div>

      <div className="space-y-8">
        {policy.sections.map((sec) => (
          <section key={sec.heading} className="space-y-2">
            <h2 className="font-display text-2xl font-bold uppercase tracking-tight">
              {sec.heading}
            </h2>
            <p className="text-sm text-zinc-700 leading-relaxed">{sec.body}</p>
          </section>
        ))}
      </div>

      <div className="pt-6 border-t border-zinc-200 flex items-center gap-6 text-xs font-bold uppercase tracking-[0.14em]">
        <Link to="/contact" className="underline">Contact Support</Link>
        <Link to="/orders" className="underline">Track an Order</Link>
      </div>
    </div>
  );
}
