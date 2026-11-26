import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { Category, Product } from '../types';

interface CategoriesSectionProps {
  categories: Category[];
  products: Product[];
  onSelectCategory: (categoryId: string) => void;
}

export const CategoriesSection: React.FC<CategoriesSectionProps> = ({
  categories,
  products,
  onSelectCategory,
}) => {
  const activeCategories = categories.filter((c) => c.active);

  const handleCategoryClick = (categoryId: string) => {
    onSelectCategory(categoryId);
    const el = document.getElementById('catalogo');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section aria-labelledby="categorias-heading" className="pb-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#94621D] uppercase mb-1">
              Linhas de produtos
            </p>
            <h2
              id="categorias-heading"
              className="font-serif text-3xl sm:text-4xl font-semibold text-[#38291F]"
            >
              Categorias do catálogo
            </h2>
          </div>
          <p className="text-sm text-[#29231E]/70 max-w-md">
            Escolha a linha desejada para explorar tamanhos, acabamentos e opções de personalização.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {activeCategories.map((category, idx) => {
            const count = products.filter(
              (p) => p.categoryId === category.id && p.available
            ).length;

            return (
              <motion.article
                key={category.id}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.4, delay: idx * 0.08 }}
                className="group bg-[#FFFCF7] rounded-2xl border border-[#38291F]/10 overflow-hidden shadow-sm hover:shadow-md transition-all duration-200 flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => handleCategoryClick(category.id)}
                  className="text-left flex flex-col flex-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B88632]"
                >
                  <div className="aspect-[4/3] w-full bg-[#EFE2D0]/60 overflow-hidden">
                    <img
                      src={category.imageUrl}
                      alt={category.name}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>

                  <div className="p-6 flex flex-col flex-1 justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <h3 className="font-serif text-2xl font-semibold text-[#38291F] group-hover:text-[#94621D] transition-colors">
                          {category.name}
                        </h3>
                        <span className="w-9 h-9 rounded-full bg-[#F8F1E6] group-hover:bg-[#94621D] text-[#38291F] group-hover:text-[#FFFCF7] flex items-center justify-center transition-colors shrink-0">
                          <ArrowRight className="w-4 h-4" />
                        </span>
                      </div>
                      <p className="text-sm text-[#29231E]/75 leading-relaxed mb-4">
                        {category.description}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#38291F]/8 flex items-center justify-between text-xs text-[#94621D] font-medium">
                      <span className="tabular-nums">{count} modelos disponíveis</span>
                      <span>Visualizar produtos</span>
                    </div>
                  </div>
                </button>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
