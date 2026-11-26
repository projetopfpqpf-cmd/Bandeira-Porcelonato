import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { CompanySettings, Product } from '../types';
import { buildDirectWhatsAppUrl } from '../utils/whatsapp';

interface HeroSectionProps {
  settings: CompanySettings;
  featuredProducts: Product[];
  onExploreCatalog: () => void;
  onSelectProduct: (product: Product) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  settings,
  featuredProducts,
  onExploreCatalog,
  onSelectProduct,
}) => {
  const [spotlightIndex, setSpotlightIndex] = useState(0);

  const spotlightList = featuredProducts.length > 0 ? featuredProducts : [];
  const activeSpotlight =
    spotlightList.length > 0 ? spotlightList[spotlightIndex % spotlightList.length] : null;

  const handlePrev = () => {
    if (spotlightList.length === 0) return;
    setSpotlightIndex((prev) => (prev - 1 + spotlightList.length) % spotlightList.length);
  };

  const handleNext = () => {
    if (spotlightList.length === 0) return;
    setSpotlightIndex((prev) => (prev + 1) % spotlightList.length);
  };

  return (
    <section id="inicio" className="pt-6 pb-12 sm:pt-10 sm:pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#FFFCF7] rounded-3xl border border-[#38291F]/8 shadow-sm overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            {/* Left Editorial Column */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-5 p-7 sm:p-10 lg:p-12 flex flex-col justify-between bg-[#FFFCF7]"
            >
              <div>
                <div className="flex items-center gap-3 mb-5">
                  <span className="h-px w-8 bg-[#B88632]" aria-hidden="true" />
                  <span className="text-xs font-medium tracking-wide text-[#94621D]">
                    {settings.segment}
                  </span>
                </div>

                <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold leading-[1.06] tracking-tight text-[#38291F] text-balance mb-5">
                  {settings.name}
                </h1>

                <p className="text-base sm:text-lg text-[#29231E]/80 leading-relaxed max-w-md mb-8">
                  {settings.tagline} Peças produzidas com delicadeza, nitidez e acabamento duradouro para homenagens em porcelana, granito e aço inox.
                </p>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={onExploreCatalog}
                    className="inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-[#94621D] hover:bg-[#38291F] text-[#FFFCF7] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>Ver catálogo</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <a
                    href={buildDirectWhatsAppUrl(settings)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#F8F1E6] hover:bg-[#EFE2D0] text-[#38291F] border border-[#38291F]/15 text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    Solicitar orçamento
                  </a>
                </div>
              </div>

              {/* Clean unboxed editorial note */}
              <div className="mt-10 pt-6 border-t border-[#38291F]/10 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#29231E]/65">
                <span>Fotos em Porcelana</span>
                <span aria-hidden="true">·</span>
                <span>Placas em Granito</span>
                <span aria-hidden="true">·</span>
                <span>Placas em Aço Inox</span>
              </div>
            </motion.div>

            {/* Right Prominent Showcase Photo + Nestora-inspired Floating Spotlight */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="lg:col-span-7 relative min-h-[320px] sm:min-h-[420px] lg:min-h-[520px] bg-[#EFE2D0]"
            >
              <img
                src="/assets/aistudio/WhatsApp_Image_2026-11-26_at_13.32.46__1__6e051ced.jpeg"
                alt="Placa em granito com foto em porcelana e Nossa Senhora Aparecida dourada - Bandeira Porcelanas"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center lg:absolute lg:inset-0"
              />

              {/* Subtle bottom-right Nestora-inspired preview card without hiding main work */}
              {activeSpotlight && (
                <div className="hidden sm:flex flex-col w-56 bg-[#FFFCF7]/95 backdrop-blur-md rounded-2xl p-3.5 shadow-lg border border-[#38291F]/10 absolute top-5 right-5">
                  <button
                    type="button"
                    onClick={() => onSelectProduct(activeSpotlight)}
                    className="text-left group cursor-pointer"
                  >
                    <div className="aspect-[4/3] w-full rounded-xl overflow-hidden bg-[#F8F1E6] mb-2.5">
                      <img
                        src={activeSpotlight.imageUrl}
                        alt={activeSpotlight.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <p className="text-[11px] font-medium text-[#94621D]">
                      Modelo em destaque
                    </p>
                    <p className="text-xs font-semibold text-[#38291F] line-clamp-2 mt-0.5 leading-snug">
                      {activeSpotlight.name}
                    </p>
                    <p className="text-xs text-[#29231E]/70 mt-1 tabular-nums">
                      {activeSpotlight.dimensions}
                    </p>
                  </button>

                  {spotlightList.length > 1 && (
                    <div className="flex items-center justify-end gap-1.5 mt-2.5 pt-2 border-t border-[#38291F]/10">
                      <button
                        type="button"
                        onClick={handlePrev}
                        aria-label="Destaque anterior"
                        className="w-7 h-7 rounded-full bg-[#F8F1E6] hover:bg-[#EFE2D0] flex items-center justify-center text-[#38291F] transition-colors cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleNext}
                        aria-label="Próximo destaque"
                        className="w-7 h-7 rounded-full bg-[#F8F1E6] hover:bg-[#EFE2D0] flex items-center justify-center text-[#38291F] transition-colors cursor-pointer"
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
};
