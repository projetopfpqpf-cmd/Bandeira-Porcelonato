import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Eye, Plus, Search, SlidersHorizontal } from 'lucide-react';
import { Category, Product } from '../types';
import { formatCurrencyBRL } from '../utils/whatsapp';

interface CatalogSectionProps {
  categories: Category[];
  products: Product[];
  activeCategory: string;
  searchQuery: string;
  onSelectCategory: (categoryId: string) => void;
  onSearchChange: (q: string) => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

export const CatalogSection: React.FC<CatalogSectionProps> = ({
  categories,
  products,
  activeCategory,
  searchQuery,
  onSelectCategory,
  onSearchChange,
  onSelectProduct,
  onQuickAdd,
}) => {
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('all');

  const activeCategories = categories.filter((c) => c.active);
  const categoryNameMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories]
  );

  const availableProducts = useMemo(
    () => products.filter((p) => p.available),
    [products]
  );

  const subcategories = useMemo(() => {
    const base =
      activeCategory === 'all'
        ? availableProducts
        : availableProducts.filter((p) => p.categoryId === activeCategory);
    const unique = Array.from(new Set(base.map((p) => p.subcategory).filter(Boolean)));
    return unique;
  }, [availableProducts, activeCategory]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return availableProducts.filter((p) => {
      if (activeCategory !== 'all' && p.categoryId !== activeCategory) return false;
      if (selectedSubcategory !== 'all' && p.subcategory !== selectedSubcategory) return false;
      if (q) {
        const haystack = [
          p.name,
          p.dimensions,
          p.subcategory,
          p.description,
          ...p.availableDimensions,
          categoryNameMap.get(p.categoryId) || '',
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      }
      return true;
    });
  }, [availableProducts, activeCategory, selectedSubcategory, searchQuery, categoryNameMap]);

  const handleCategoryChange = (catId: string) => {
    onSelectCategory(catId);
    setSelectedSubcategory('all');
  };

  return (
    <section id="catalogo" aria-labelledby="catalogo-heading" className="pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#94621D] uppercase mb-1">
              Catálogo digital completo
            </p>
            <h2
              id="catalogo-heading"
              className="font-serif text-3xl sm:text-4xl font-semibold text-[#38291F]"
            >
              Modelos e dimensões disponíveis
            </h2>
          </div>

          {/* Search Input inside Catalog */}
          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-[#94621D] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Filtrar modelo ou tamanho..."
              className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#FFFCF7] border border-[#38291F]/15 text-sm text-[#29231E] placeholder:text-[#29231E]/50 focus:outline-none focus:border-[#B88632]"
            />
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex flex-wrap items-center gap-2 mb-5">
          <button
            type="button"
            onClick={() => handleCategoryChange('all')}
            className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeCategory === 'all'
                ? 'bg-[#38291F] text-[#FFFCF7]'
                : 'bg-[#FFFCF7] text-[#38291F] border border-[#38291F]/12 hover:bg-[#EFE2D0]'
            }`}
          >
            Todos ({availableProducts.length})
          </button>

          {activeCategories.map((cat) => {
            const count = availableProducts.filter((p) => p.categoryId === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategoryChange(cat.id)}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeCategory === cat.id
                    ? 'bg-[#38291F] text-[#FFFCF7]'
                    : 'bg-[#FFFCF7] text-[#38291F] border border-[#38291F]/12 hover:bg-[#EFE2D0]'
                }`}
              >
                {cat.name} ({count})
              </button>
            );
          })}
        </div>

        {/* Subcategory Filter Strip */}
        {subcategories.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-5">
            <span className="inline-flex items-center gap-1.5 text-xs text-[#29231E]/65 shrink-0 mr-1">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#94621D]" />
              <span>Modelo:</span>
            </span>
            <button
              type="button"
              onClick={() => setSelectedSubcategory('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                selectedSubcategory === 'all'
                  ? 'bg-[#EFE2D0] text-[#38291F] font-semibold'
                  : 'text-[#29231E]/70 hover:bg-[#EFE2D0]/50'
              }`}
            >
              Todos os modelos
            </button>
            {subcategories.map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => setSelectedSubcategory(sub)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedSubcategory === sub
                    ? 'bg-[#EFE2D0] text-[#38291F] font-semibold'
                    : 'text-[#29231E]/70 hover:bg-[#EFE2D0]/50'
                }`}
              >
                {sub}
              </button>
            ))}
          </div>
        )}

        {/* Contextual Official Guidance Notice per Category */}
        {activeCategory === 'fotos-em-porcelana' && (
          <div className="mb-7 p-4 sm:p-5 rounded-2xl bg-[#FFFCF7] border border-[#B88632]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-sm text-[#29231E]/85 leading-relaxed">
              <strong className="font-semibold text-[#38291F]">Observação importante:</strong> Peças com filete ouro têm acréscimo no valor. Modelos especiais e com moldura dourada a partir de 8x10 cm são orçados sob medida.
            </div>
            <span className="text-xs text-[#94621D] font-medium shrink-0">
              Valores sujeitos a alteração
            </span>
          </div>
        )}

        {activeCategory === 'placas-em-granito' && (
          <div className="mb-7 p-4 sm:p-5 rounded-2xl bg-[#FFFCF7] border border-[#B88632]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-sm text-[#29231E]/85 leading-relaxed">
              <strong className="font-semibold text-[#38291F]">Gravação personalizada em granito:</strong> Cada modelo possui limite específico de caracteres para garantir leitura nítida na pedra. O sistema exibe o contador em tempo real ao personalizar.
            </div>
            <span className="text-xs text-[#94621D] font-medium shrink-0">
              Orçamento personalizado
            </span>
          </div>
        )}

        {activeCategory === 'placas-em-aco-inox' && (
          <div className="mb-7 p-4 sm:p-5 rounded-2xl bg-[#FFFCF7] border border-[#B88632]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-sm text-[#29231E]/85 leading-relaxed">
              <strong className="font-semibold text-[#38291F]">Placas em aço inoxidável:</strong> Tamanhos de 27x7 cm a 40x35 cm, com opções sem foto ou com até 3 fotos em porcelana integradas.
            </div>
            <span className="text-xs text-[#94621D] font-medium shrink-0">
              Valores sujeitos a alteração
            </span>
          </div>
        )}

        {/* Empty State */}
        {filteredProducts.length === 0 ? (
          <div className="bg-[#FFFCF7] rounded-2xl border border-[#38291F]/10 p-12 text-center">
            <p className="font-serif text-2xl text-[#38291F] mb-2">
              Nenhum modelo encontrado
            </p>
            <p className="text-sm text-[#29231E]/70 mb-5">
              Tente limpar o filtro ou buscar por outra dimensão ou material.
            </p>
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                handleCategoryChange('all');
              }}
              className="px-5 py-2.5 rounded-full bg-[#94621D] text-[#FFFCF7] text-xs font-semibold hover:bg-[#38291F] transition-colors cursor-pointer"
            >
              Ver todos os produtos
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((product) => (
              <motion.article
                key={product.id}
                layout="position"
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-30px' }}
                transition={{ duration: 0.3 }}
                className="group bg-[#FFFCF7] rounded-2xl border border-[#38291F]/10 overflow-hidden shadow-sm hover:-translate-y-0.5 hover:shadow-md transition-all duration-200 flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => onSelectProduct(product)}
                  className="aspect-[4/3] w-full bg-[#EFE2D0]/45 overflow-hidden relative cursor-pointer"
                >
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain p-2.5 group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </button>

                <div className="p-5 flex flex-col flex-1 justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#94621D] font-medium mb-1.5">
                      <span>{categoryNameMap.get(product.categoryId) || product.categoryId}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{product.dimensions}</span>
                      {product.maxCharacters !== null && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">até {product.maxCharacters} caracteres</span>
                        </>
                      )}
                    </div>

                    <h3 className="font-serif text-xl font-semibold text-[#38291F] leading-snug mb-1.5">
                      {product.name}
                    </h3>

                    <p className="text-xs text-[#29231E]/70 line-clamp-2 leading-relaxed mb-3">
                      {product.description}
                    </p>

                    <div className="flex items-baseline justify-between gap-2 mb-4">
                      <span className="text-base font-semibold text-[#38291F] tabular-nums">
                        {product.price !== null && !product.requiresQuote
                          ? formatCurrencyBRL(product.price)
                          : 'Consultar orçamento'}
                      </span>
                      {product.photoSlots > 0 && (
                        <span className="text-xs text-[#29231E]/60 tabular-nums">
                          {product.photoSlots === 1
                            ? '1 foto'
                            : `${product.photoSlots} fotos`}
                        </span>
                      )}
                    </div>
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
        )}
      </div>
    </section>
  );
};
