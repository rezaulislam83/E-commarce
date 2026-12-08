import React, { useState } from 'react';
import { pickLocalized } from '../../shared/commerce';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';

export function AboutPage() {
  const { dict } = useApp();
  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-14 space-y-6">
      <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#141619]">
        {dict.static.aboutTitle}
      </h1>
      <p className="text-lg text-[#141619] leading-relaxed">{dict.static.aboutLead}</p>
      <p className="text-base text-[#525866] leading-relaxed">{dict.static.aboutP1}</p>
      <p className="text-base text-[#525866] leading-relaxed">{dict.static.aboutP2}</p>
    </main>
  );
}

export function ContactPage() {
  const { lang, dict, settings } = useApp();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);
    try {
      const res = await apiRequest<{ message: string }>('/api/contact', {
        method: 'POST',
        body: JSON.stringify({ name, phone, message }),
      });
      setStatus({ type: 'ok', text: res.message });
      setName('');
      setPhone('');
      setMessage('');
    } catch (err) {
      setStatus({ type: 'err', text: (err as Error).message });
    }
  };

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
      <div className="md:col-span-5 space-y-4">
        <h1 className="font-editorial text-3xl font-semibold text-[#141619]">
          {dict.static.contactTitle}
        </h1>
        <p className="text-sm text-[#525866] leading-relaxed">{dict.static.contactSubtitle}</p>
        {settings && (
          <div className="pt-4 space-y-3 text-sm border-t border-[#E4E6EB]">
            <div>
              <p className="text-xs font-semibold text-[#141619]">{dict.static.storeAddress}</p>
              <p className="text-[#525866] mt-0.5">{pickLocalized(settings.address, lang)}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-[#141619]">{dict.static.hotline}</p>
              <p className="text-[#525866] mt-0.5 tabular-nums">{settings.phone}</p>
            </div>
          </div>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="md:col-span-7 bg-[#F7F7F5] border border-[#E4E6EB] rounded-lg p-6 space-y-4"
      >
        <div>
          <label htmlFor="cnt-name" className="block text-xs font-medium text-[#141619] mb-1">
            {dict.static.contactName}
          </label>
          <input
            id="cnt-name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E4E6EB] rounded-md"
          />
        </div>
        <div>
          <label htmlFor="cnt-phone" className="block text-xs font-medium text-[#141619] mb-1">
            {dict.static.contactPhone}
          </label>
          <input
            id="cnt-phone"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="01XXXXXXXXX"
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E4E6EB] rounded-md"
          />
        </div>
        <div>
          <label htmlFor="cnt-msg" className="block text-xs font-medium text-[#141619] mb-1">
            {dict.static.contactMessage}
          </label>
          <textarea
            id="cnt-msg"
            required
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E4E6EB] rounded-md"
          />
        </div>
        {status && (
          <p className={`text-xs font-medium ${status.type === 'ok' ? 'text-[#15803D]' : 'text-[#B91C1C]'}`}>
            {status.text}
          </p>
        )}
        <button
          type="submit"
          className="px-6 py-2.5 bg-[#0F4C3A] hover:bg-[#0B3B2D] text-white text-sm font-semibold rounded-md cursor-pointer"
        >
          {dict.static.contactSend}
        </button>
      </form>
    </main>
  );
}

export function PolicyPage({ kind }: { kind: 'returns' | 'privacy' }) {
  const { dict } = useApp();
  const title = kind === 'returns' ? dict.static.returnsTitle : dict.static.privacyTitle;
  const items = kind === 'returns' ? dict.static.returnsItems : dict.static.privacyItems;

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-14 space-y-6">
      <h1 className="font-editorial text-3xl font-semibold text-[#141619]">{title}</h1>
      <ol className="space-y-4 text-sm sm:text-base text-[#525866] leading-relaxed list-decimal pl-5">
        {items.map((line, i) => (
          <li key={i}>{line}</li>
        ))}
      </ol>
    </main>
  );
}

export function FaqPage() {
  const { dict } = useApp();
  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-14 space-y-6">
      <h1 className="font-editorial text-3xl font-semibold text-[#141619]">{dict.static.faqTitle}</h1>
      <div className="divide-y divide-[#E4E6EB] border-y border-[#E4E6EB]">
        {dict.static.faqs.map((item, idx) => (
          <details key={idx} className="py-4 group" open={idx === 0}>
            <summary className="text-base font-semibold text-[#141619] cursor-pointer list-none flex items-center justify-between">
              <span>{item.q}</span>
              <span className="text-[#525866] text-lg">+</span>
            </summary>
            <p className="mt-2.5 text-sm text-[#525866] leading-relaxed">{item.a}</p>
          </details>
        ))}
      </div>
    </main>
  );
}

export function NotFoundPage() {
  const { dict, navigate } = useApp();
  return (
    <main className="max-w-2xl mx-auto px-4 py-24 text-center space-y-4">
      <p className="font-mono-num text-sm font-semibold text-[#0F4C3A]">404</p>
      <h1 className="font-editorial text-3xl font-semibold text-[#141619]">
        {dict.errors.notFoundTitle}
      </h1>
      <p className="text-sm text-[#525866]">{dict.errors.notFoundBody}</p>
      <button
        type="button"
        onClick={() => navigate('/')}
        className="mt-4 px-6 py-2.5 bg-[#0F4C3A] text-white text-sm font-semibold rounded-md cursor-pointer"
      >
        {dict.errors.backHome}
      </button>
    </main>
  );
}
