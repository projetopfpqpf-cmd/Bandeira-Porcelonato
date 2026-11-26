import React from 'react';
import { Clock, Instagram, MapPin, MessageCircle, ShieldCheck } from 'lucide-react';
import { CompanySettings } from '../types';
import { buildDirectWhatsAppUrl } from '../utils/whatsapp';

interface FooterProps {
  settings: CompanySettings;
  onNavigateAdmin: () => void;
  onScrollToCatalog: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  settings,
  onNavigateAdmin,
  onScrollToCatalog,
}) => {
  const igHandle = settings.instagram.replace(/^@/, '');
  const fbHandle = settings.facebook.replace(/^@/, '');

  return (
    <footer className="bg-[#38291F] text-[#F8F1E6] pt-14 pb-10 border-t border-[#B88632]/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-10 border-b border-[#F8F1E6]/12">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-3">
              <div className="bg-[#FFFCF7] rounded-xl px-2.5 py-1.5 inline-flex items-center">
                <img
                  src="/assets/products/logo-bandeira.png"
                  alt={settings.name}
                  referrerPolicy="no-referrer"
                  className="h-8 w-auto object-contain"
                />
              </div>
              <span className="font-serif text-2xl font-semibold text-[#FFFCF7]">
                {settings.name}
              </span>
            </div>
            <p className="text-sm text-[#F8F1E6]/80 leading-relaxed max-w-sm">
              {settings.tagline} {settings.segment}.
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-3">
              <a
                href={buildDirectWhatsAppUrl(settings)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#B88632] hover:bg-[#94621D] text-[#FFFCF7] text-xs font-semibold transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>{settings.whatsapp}</span>
              </a>
              <button
                type="button"
                onClick={onScrollToCatalog}
                className="px-4 py-2 rounded-full border border-[#F8F1E6]/25 hover:bg-[#F8F1E6]/10 text-xs font-medium text-[#FFFCF7] transition-colors cursor-pointer"
              >
                Ver catálogo
              </button>
            </div>
          </div>

          {/* Address & Socials */}
          <div className="lg:col-span-4 space-y-4">
            <h3 className="font-serif text-lg font-semibold text-[#FFFCF7]">
              Localização e Redes
            </h3>
            <div className="flex items-start gap-2.5 text-sm text-[#F8F1E6]/80 leading-relaxed">
              <MapPin className="w-4 h-4 text-[#B88632] shrink-0 mt-1" />
              <span>{settings.address}</span>
            </div>
            <div className="flex flex-col gap-2 text-sm text-[#F8F1E6]/80">
              <a
                href={`https://instagram.com/${igHandle}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 hover:text-[#B88632] transition-colors w-fit"
              >
                <Instagram className="w-4 h-4 text-[#B88632]" />
                <span>Instagram: {settings.instagram}</span>
              </a>
              <a
                href={`https://facebook.com/${fbHandle}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 hover:text-[#B88632] transition-colors w-fit"
              >
                <span className="w-4 h-4 rounded-sm border border-[#B88632] text-[#B88632] flex items-center justify-center text-[10px] font-bold">
                  f
                </span>
                <span>Facebook: {settings.facebook}</span>
              </a>
            </div>
          </div>

          {/* Hours */}
          <div className="lg:col-span-4 space-y-4">
            <h3 className="font-serif text-lg font-semibold text-[#FFFCF7]">
              Horários de Atendimento
            </h3>
            <div className="space-y-3 text-sm text-[#F8F1E6]/80">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#B88632] mb-1 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Atendimento Online</span>
                </p>
                {settings.onlineHours.map((line, i) => (
                  <p key={i} className="leading-relaxed">
                    {line}
                  </p>
                ))}
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#B88632] mb-1">
                  Atendimento Presencial
                </p>
                {settings.inPersonHours.map((line, i) => (
                  <p key={i} className="leading-relaxed">
                    {line}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#F8F1E6]/60">
          <p>
            © {new Date().getFullYear()} {settings.name}. Todos os direitos reservados.
          </p>
          <button
            type="button"
            onClick={onNavigateAdmin}
            className="inline-flex items-center gap-1.5 text-[#F8F1E6]/70 hover:text-[#FFFCF7] transition-colors cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#B88632]" />
            <span>Área Administrativa</span>
          </button>
        </div>
      </div>
    </footer>
  );
};
