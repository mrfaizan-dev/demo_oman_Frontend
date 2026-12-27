'use client';

import { useState } from 'react';
import { SUPPORT_PROMPTS } from '@/lib/wholesale-data';
import { buildB2BEnquiryPrompt, buildComplaintPrompt } from '@/lib/wholesale-utils';
import { ArrowRight, Building2, MessageSquareWarning } from 'lucide-react';

interface SupportB2BViewProps {
  busy: boolean;
  onDispatchToChat: (prompt: string) => void;
}

export function SupportB2BView({ busy, onDispatchToChat }: SupportB2BViewProps) {
  const [businessName, setBusinessName] = useState('');
  const [businessType, setBusinessType] = useState('Restaurant');
  const [city, setCity] = useState('Muscat');
  const [phone, setPhone] = useState('');
  const [frequency, setFrequency] = useState('2–3 times weekly');
  const [notes, setNotes] = useState('');
  const [b2bError, setB2bError] = useState<string | null>(null);

  const [orderRef, setOrderRef] = useState('');
  const [issueType, setIssueType] = useState('Damaged item');
  const [productName, setProductName] = useState('');
  const [details, setDetails] = useState('');
  const [complaintLang, setComplaintLang] = useState<'en' | 'ar'>('en');
  const [complaintError, setComplaintError] = useState<string | null>(null);

  const handleB2BSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessName.trim() || !city.trim()) {
      setB2bError('Enter your business name and delivery area.');
      return;
    }
    setB2bError(null);
    const prompt = buildB2BEnquiryPrompt({
      businessName,
      businessType,
      city,
      phone,
      frequency,
      notes,
    });
    onDispatchToChat(prompt);
  };

  const handleComplaintSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!productName.trim() && !details.trim()) {
      setComplaintError('Describe the affected product or issue details.');
      return;
    }
    setComplaintError(null);
    const prompt = buildComplaintPrompt({
      orderRef,
      issueType:
        complaintLang === 'ar'
          ? issueType === 'Damaged item'
            ? 'منتج تالف'
            : issueType === 'Wrong item'
              ? 'منتج خاطئ'
              : 'مشكلة في التوصيل'
          : issueType,
      productName,
      details,
      language: complaintLang,
    });
    onDispatchToChat(prompt);
  };

  return (
    <div className="souq-scroll h-full overflow-y-auto bg-canvas px-4 py-7 sm:px-7">
      <div className="mx-auto max-w-4xl space-y-6">
        <div>
          <p className="text-[13.5px] font-semibold text-brass">
            B2B accounts, complaints & store support
          </p>
          <h1 className="font-display mt-1 text-3xl font-semibold text-ink">
            Wholesale enquiries & support
          </h1>
          <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-ink-secondary">
            Submit structured restaurant, hotel, or return requests directly through the Wholesale Souq assistant using your backend’s existing prompts and guardrails.
          </p>
        </div>

        {/* Quick support topics */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SUPPORT_PROMPTS.map((item) => (
            <button
              key={item.id}
              type="button"
              disabled={busy}
              onClick={() => onDispatchToChat(item.prompt)}
              className="vip-card vip-card-hover group flex items-start justify-between gap-3 rounded-xl border border-line bg-surface p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-forest/40 disabled:opacity-50"
            >
              <div>
                <p className="text-[14px] font-bold text-ink group-hover:text-forest">
                  {item.title}
                </p>
                <p className="mt-1 text-[13px] text-ink-secondary">{item.subtitle}</p>
              </div>
              <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-forest" aria-hidden="true" />
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Restaurant / Hotel B2B Enquiry */}
          <form
            onSubmit={handleB2BSubmit}
            className="vip-card flex flex-col overflow-hidden rounded-2xl border border-line bg-surface"
          >
            <div className="flex items-center gap-2.5 border-b border-line bg-forest-soft/60 px-5 py-4">
              <Building2 className="h-4.5 w-4.5 text-forest" aria-hidden="true" />
              <h2 className="text-[15.5px] font-bold text-ink">
                Restaurant / hotel supply enquiry
              </h2>
            </div>

            <div className="space-y-3.5 p-5 text-[14px]">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="b2b-name" className="mb-1.5 block text-[13px] font-semibold text-ink">
                    Business name
                  </label>
                  <input
                    id="b2b-name"
                    type="text"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="e.g. Bait Al Luban"
                    className="w-full rounded-xl border border-line-strong bg-canvas/60 px-3.5 py-2.5 text-ink placeholder:text-ink-muted focus:border-forest focus:bg-surface focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="b2b-type" className="mb-1.5 block text-[13px] font-semibold text-ink">
                    Outlet type
                  </label>
                  <select
                    id="b2b-type"
                    value={businessType}
                    onChange={(e) => setBusinessType(e.target.value)}
                    className="w-full rounded-xl border border-line-strong bg-canvas/60 px-3.5 py-2.5 text-ink focus:border-forest focus:bg-surface focus:outline-none"
                  >
                    <option value="Restaurant">Restaurant</option>
                    <option value="Hotel">Hotel</option>
                    <option value="Catering kitchen">Catering kitchen</option>
                    <option value="Grocery / minimarket">Grocery / minimarket</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="b2b-city" className="mb-1.5 block text-[13px] font-semibold text-ink">
                    Delivery area
                  </label>
                  <input
                    id="b2b-city"
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Muscat, Barka..."
                    className="w-full rounded-xl border border-line-strong bg-canvas/60 px-3.5 py-2.5 text-ink placeholder:text-ink-muted focus:border-forest focus:bg-surface focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="b2b-phone" className="mb-1.5 block text-[13px] font-semibold text-ink">
                    Phone (optional)
                  </label>
                  <input
                    id="b2b-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+968..."
                    className="w-full rounded-xl border border-line-strong bg-canvas/60 px-3.5 py-2.5 text-ink placeholder:text-ink-muted focus:border-forest focus:bg-surface focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="b2b-frequency" className="mb-1.5 block text-[13px] font-semibold text-ink">
                  Delivery frequency
                </label>
                <select
                  id="b2b-frequency"
                  value={frequency}
                  onChange={(e) => setFrequency(e.target.value)}
                  className="w-full rounded-xl border border-line-strong bg-canvas/60 px-3.5 py-2.5 text-ink focus:border-forest focus:bg-surface focus:outline-none"
                >
                  <option value="Daily">Daily</option>
                  <option value="2–3 times weekly">2–3 times weekly</option>
                  <option value="Weekly">Weekly</option>
                  <option value="One-off bulk event">One-off bulk event</option>
                </select>
              </div>

              <div>
                <label htmlFor="b2b-notes" className="mb-1.5 block text-[13px] font-semibold text-ink">
                  Key produce & pack notes
                </label>
                <textarea
                  id="b2b-notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Tomatoes full cartons, lemons, herbs, morning delivery"
                  className="w-full resize-none rounded-xl border border-line-strong bg-canvas/60 px-3.5 py-2.5 text-ink placeholder:text-ink-muted focus:border-forest focus:bg-surface focus:outline-none"
                />
              </div>

              {b2bError && <p className="text-[13px] font-medium text-danger">{b2bError}</p>}

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-forest px-4 py-3 text-[14px] font-semibold text-white transition-colors hover:bg-forest-hover disabled:opacity-50"
              >
                Send B2B enquiry to assistant
              </button>
            </div>
          </form>

          {/* Complaint / Return form */}
          <form
            onSubmit={handleComplaintSubmit}
            className="vip-card flex flex-col overflow-hidden rounded-2xl border border-line bg-surface"
          >
            <div className="flex items-center justify-between gap-2 border-b border-line bg-brass-soft/70 px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <MessageSquareWarning className="h-4.5 w-4.5 text-brass" aria-hidden="true" />
                <h2 className="text-[15.5px] font-bold text-ink">
                  Complaint or return request
                </h2>
              </div>

              <div className="inline-flex rounded-lg bg-surface p-0.5 text-[12.5px] font-semibold shadow-2xs">
                <button
                  type="button"
                  onClick={() => setComplaintLang('en')}
                  className={`rounded-md px-2.5 py-1 ${
                    complaintLang === 'en' ? 'bg-forest text-white' : 'text-ink-secondary'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setComplaintLang('ar')}
                  className={`rounded-md px-2.5 py-1 ${
                    complaintLang === 'ar' ? 'bg-forest text-white' : 'text-ink-secondary'
                  }`}
                >
                  عربي
                </button>
              </div>
            </div>

            <div className="flex flex-1 flex-col space-y-3.5 p-5 text-[14px]">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="complaint-type" className="mb-1.5 block text-[13px] font-semibold text-ink">
                    Issue type
                  </label>
                  <select
                    id="complaint-type"
                    value={issueType}
                    onChange={(e) => setIssueType(e.target.value)}
                    className="w-full rounded-xl border border-line-strong bg-canvas/60 px-3.5 py-2.5 text-ink focus:border-forest focus:bg-surface focus:outline-none"
                  >
                    <option value="Damaged item">Damaged item</option>
                    <option value="Wrong item">Wrong item</option>
                    <option value="Delivery issue">Delivery issue</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="complaint-ref" className="mb-1.5 block text-[13px] font-semibold text-ink">
                    Order ref (optional)
                  </label>
                  <input
                    id="complaint-ref"
                    type="text"
                    value={orderRef}
                    onChange={(e) => setOrderRef(e.target.value)}
                    placeholder="e.g. WS-1042"
                    className="w-full rounded-xl border border-line-strong bg-canvas/60 px-3.5 py-2.5 text-ink placeholder:text-ink-muted focus:border-forest focus:bg-surface focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="complaint-product" className="mb-1.5 block text-[13px] font-semibold text-ink">
                  Affected product
                </label>
                <input
                  id="complaint-product"
                  type="text"
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder="Product name / pack size"
                  className="w-full rounded-xl border border-line-strong bg-canvas/60 px-3.5 py-2.5 text-ink placeholder:text-ink-muted focus:border-forest focus:bg-surface focus:outline-none"
                />
              </div>

              <div className="flex-1">
                <label htmlFor="complaint-details" className="mb-1.5 block text-[13px] font-semibold text-ink">
                  Details
                </label>
                <textarea
                  id="complaint-details"
                  rows={4}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder={
                    complaintLang === 'ar'
                      ? 'اذكر تفاصيل المشكلة أو الكمية المتضررة…'
                      : 'Describe what arrived damaged, missing, or incorrect…'
                  }
                  dir={complaintLang === 'ar' ? 'rtl' : 'ltr'}
                  className="w-full resize-none rounded-xl border border-line-strong bg-canvas/60 px-3.5 py-2.5 text-ink placeholder:text-ink-muted focus:border-forest focus:bg-surface focus:outline-none"
                />
              </div>

              {complaintError && <p className="text-[13px] font-medium text-danger">{complaintError}</p>}

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl border border-forest/30 bg-forest-soft px-4 py-3 text-[14px] font-semibold text-forest transition-colors hover:bg-forest hover:text-white disabled:opacity-50"
              >
                Start support review in chat
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
