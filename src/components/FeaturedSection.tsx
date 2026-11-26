import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Eye, Plus } from 'lucide-react';
import { Category, Product } from '../types';
import { formatCurrencyBRL } from '../utils/whatsapp';

interface FeaturedSectionProps {
  products: Product[];
  categories: Category[];
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onExplorePorcelain: () => void;
}

export const FeaturedSection: React.FC<FeaturedSectionProps> = ({
  products,
  categories,
  onSelectProduct,
  onQuickAdd,
  onExplorePorcelain,
}) => {
  const featured = products.filter((p) => p.featured && p.available).slice(0, 6);
  const categoryNameMap = new Map(categories.map((c) => [c.id, c.name]));

  return (
    <section aria-labelledby="destaques-heading" className="pb-16 space-y-12">
      {/* Dark Espresso Editorial Banner (Nestora-inspired contrast band) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-[#38291F] text-[#FFFCF7] overflow-hidden shadow-md">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
            <div className="lg:col-span-5 p-8 sm:p-10 lg:p-12">
              <p className="text-xs font-medium tracking-wider text-[#B88632] uppercase mb-2">
                Acabamento em porcelana e moldura dourada
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold leading-tight text-balance mb-4">
                Modelos clássicos com fidelidade nos detalhes
              </h2>
              <p className="text-sm sm:text-base text-[#F8F1E6]/80 leading-relaxed mb-7">
                Fotografias em porcelana vitrificada a partir do formato 5x6 cm, além de modelos especiais com moldura dourada disponíveis a partir da 8x10 cm.
              </p>
              <button
                type="button"
                onClick={onExplorePorcelain}
                className="inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-[#FFFCF7] hover:bg-[#EFE2D0] text-[#38291F] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Ver fotos em porcelana</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="lg:col-span-7 relative min-h-[260px] sm:min-h-[340px]">
              <img
                src="/assets/aistudio/WhatsApp_Image_2026-11-26_at_13.32.47__5__f168b46e.jpeg"
                alt="Coleção de fotos em porcelana com moldura clássica dourada"
                loading="lazy"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center lg:absolute lg:inset-0"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Featured Products Grid */}
      {featured.length > 0 && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
            <div>
              <p className="text-xs font-semibold tracking-wider text-[#94621D] uppercase mb-1">
                Mais solicitados
              </p>
              <h2
                id="destaques-heading"
                className="font-serif text-3xl sm:text-4xl font-semibold text-[#38291F]"
              >
                Produtos em destaque
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featured.map((product, idx) => (
              <motion.article
                key={product.id}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.4, delay: idx * 0.05 }}
                className="group bg-[#FFFCF7] rounded-2xl border border-[#38291F]/10 overflow-hidden shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all duration-200 flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => onSelectProduct(product)}
                  className="aspect-[4/3] w-full bg-[#EFE2D0]/50 overflow-hidden relative cursor-pointer"
                >
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain p-2 group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </button>

                <div className="p-5 flex flex-col flex-1 justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#94621D] font-medium mb-1.5">
                      <span>{categoryNameMap.get(product.categoryId) || product.categoryId}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{product.dimensions}</span>
                    </div>

                    <h3 className="font-serif text-xl font-semibold text-[#38291F] leading-snug mb-2">
                      {product.name}
                    </h3>

                    <p className="text-sm font-semibold text-[#38291F] tabular-nums mb-4">
                      {product.price !== null && !product.requiresQuote
                        ? formatCurrencyBRL(product.price)
                        : 'Consultar orçamento'}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-[#38291F]/8">
                    <button
                      type="button"
                      onClick={() => onSelectProduct(product)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#F8F1E6] hover:bg-[#EFE2D0] text-[#38291F] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Ver detalhes</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onQuickAdd(product)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#94621D] hover:bg-[#38291F] text-[#FFFCF7] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Adicionar</span>
                    </button>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
