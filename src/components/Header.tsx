import React, { useState } from 'react';
import { Menu, Search, ShoppingBag, X } from 'lucide-react';
import { Category } from '../types';

interface HeaderProps {
  categories: Category[];
  activeCategory: string;
  cartCount: number;
  searchQuery: string;
  onSelectCategory: (categoryId: string) => void;
  onSearchChange: (q: string) => void;
  onOpenCart: () => void;
  onNavigateHome: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  categories,
  activeCategory,
  cartCount,
  searchQuery,
  onSelectCategory,
  onSearchChange,
  onOpenCart,
  onNavigateHome,
}) => {
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (targetCategory: string, sectionId: string) => {
    setMobileMenuOpen(false);
    if (targetCategory !== 'home') {
      onSelectCategory(targetCategory);
    }
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (sectionId === 'inicio') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      onNavigateHome();
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FFFCF7]/95 backdrop-blur-md border-b border-[#38291F]/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-16 flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Brand Logo & Wordmark */}
          <a
            href="#inicio"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('home', 'inicio');
            }}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B88632] rounded-lg"
          >
            <img
              src="/assets/products/logo-bandeira.png"
              alt="Bandeira Porcelanas"
              referrerPolicy="no-referrer"
              className="h-9 w-auto object-contain"
            />
            <span className="font-serif text-lg sm:text-xl font-semibold tracking-tight text-[#38291F]">
              Bandeira Porcelanas
            </span>
          </a>

          {/* Zone 2: Concise single-line navigation links */}
          <nav
            aria-label="Navegação principal"
            className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#29231E]/80"
          >
            <button
              type="button"
              onClick={() => handleNavClick('home', 'inicio')}
              className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:border-[#B88632] hover:text-[#38291F] transition-colors cursor-pointer"
            >
              Início
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('all', 'catalogo')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                activeCategory === 'all'
                  ? 'border-[#B88632] text-[#38291F] font-semibold'
                  : 'border-transparent hover:border-[#B88632]/60 hover:text-[#38291F]'
              }`}
            >
              Catálogo
            </button>
            {categories
              .filter((c) => c.active)
              .slice(0, 3)
              .map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleNavClick(cat.id, 'catalogo')}
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                    activeCategory === cat.id
                      ? 'border-[#B88632] text-[#38291F] font-semibold'
                      : 'border-transparent hover:border-[#B88632]/60 hover:text-[#38291F]'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
          </nav>

          {/* Zone 3: Search & Cart actions */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setSearchOpen((prev) => !prev);
                setMobileMenuOpen(false);
              }}
              aria-label="Pesquisar no catálogo"
              aria-expanded={searchOpen}
              className="w-10 h-10 rounded-full flex items-center justify-center text-[#38291F] hover:bg-[#EFE2D0]/70 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B88632]"
            >
              {searchOpen ? <X className="w-5 h-5" /> : <Search className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`Abrir carrinho com ${cartCount} ${cartCount === 1 ? 'item' : 'itens'}`}
              className="relative h-10 px-3.5 rounded-full bg-[#EFE2D0] hover:bg-[#B88632] text-[#38291F] hover:text-[#FFFCF7] flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B88632]"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="text-xs font-semibold tabular-nums">{cartCount}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Abrir menu"
              aria-expanded={mobileMenuOpen}
              className="lg:hidden w-10 h-10 rounded-full flex items-center justify-center text-[#38291F] hover:bg-[#EFE2D0]/70 transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Expandable Search Bar */}
        {searchOpen && (
          <div className="pb-4 pt-1 border-t border-[#38291F]/10">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const el = document.getElementById('catalogo');
                if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="relative flex items-center"
            >
              <Search className="w-4 h-4 text-[#94621D] absolute left-4 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  onSearchChange(e.target.value);
                  if (e.target.value.trim().length > 0) {
                    onSelectCategory('all');
                  }
                }}
                placeholder="Buscar por tamanho, modelo (ex: 8x10, Bíblia, alto relevo, aço inox)..."
                autoFocus
                className="w-full pl-11 pr-24 py-2.5 rounded-full bg-[#F8F1E6] border border-[#38291F]/15 text-sm text-[#29231E] placeholder:text-[#29231E]/50 focus:outline-none focus:border-[#B88632]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="absolute right-3 text-xs font-medium text-[#94621D] hover:text-[#38291F] px-2 py-1 cursor-pointer"
                >
                  Limpar
                </button>
              )}
            </form>
          </div>
        )}
      </div>

      {/* Mobile Compact Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-[#FFFCF7] border-t border-[#38291F]/10 px-4 py-4 space-y-1 shadow-lg">
          <button
            type="button"
            onClick={() => handleNavClick('home', 'inicio')}
            className="w-full text-left px-4 py-3 rounded-xl text-sm font-medium text-[#29231E] hover:bg-[#EFE2D0]/60 transition-colors"
          >
            Início
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('all', 'catalogo')}
            className="w-full text-left px-4 py-3 rounded-xl text-sm font-medium text-[#29231E] hover:bg-[#EFE2D0]/60 transition-colors"
          >
            Catálogo Completo
          </button>
          {categories
            .filter((c) => c.active)
            .map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleNavClick(cat.id, 'catalogo')}
                className="w-full text-left px-4 py-3 rounded-xl text-sm font-medium text-[#29231E] hover:bg-[#EFE2D0]/60 transition-colors"
              >
                {cat.name}
              </button>
            ))}
        </div>
      )}
    </header>
  );
};
