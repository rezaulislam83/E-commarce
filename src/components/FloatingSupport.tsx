import React from 'react';
import { MessageCircle } from 'lucide-react';
import { isSafeUrl } from '../../shared/commerce';
import { useApp } from '../context/AppContext';

export function FloatingSupport() {
  const { settings, route } = useApp();
  if (!settings || route.startsWith('/admin')) return null;

  const waDigits = settings.whatsappNumber.replace(/[^\d]/g, '');
  const waHref = waDigits ? `https://wa.me/${waDigits}` : '';
  const messengerHref = isSafeUrl(settings.messengerUrl) ? settings.messengerUrl : '';

  if (!waHref && !messengerHref) return null;

  return (
    <div className="fixed bottom-3 right-3 sm:bottom-5 sm:right-5 z-30 flex flex-col gap-2 no-print">
      {waHref && (
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="WhatsApp Support"
          className="inline-flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#0F4C3A] hover:bg-[#0B3B2D] text-white shadow-md transition-transform hover:scale-105"
        >
          <MessageCircle className="w-5 h-5" />
        </a>
      )}
      {messengerHref && (
        <a
          href={messengerHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Messenger Support"
          className="inline-flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#141619] hover:bg-neutral-800 text-white shadow-md transition-transform hover:scale-105 text-xs font-semibold"
        >
          Msg
        </a>
      )}
    </div>
  );
}
