/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { Check, MessageCircle } from 'lucide-react';
import {
  INITIAL_CATEGORIES,
  INITIAL_PRODUCTS,
  OFFICIAL_COMPANY_SETTINGS,
} from './data/catalogSeed';
import {
  subscribeCategories,
  subscribeCompanySettings,
  subscribeProducts,
} from './services/catalogService';
import {
  CartItem,
  CartItemCustomization,
  Category,
  CompanySettings,
  Product,
} from './types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { CategoriesSection } from './components/CategoriesSection';
import { FeaturedSection } from './components/FeaturedSection';
import { CatalogSection } from './components/CatalogSection';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CartDrawer } from './components/CartDrawer';
import { Footer } from './components/Footer';
import { AdminPanel } from './components/AdminPanel';
import { buildDirectWhatsAppUrl } from './utils/whatsapp';

const CART_STORAGE_KEY = 'bandeira_porcelanas_cart_v1';

export default function App() {
  const [route, setRoute] = useState<string>(() => window.location.pathname);

  const [categories, setCategories] = useState<Category[]>(INITIAL_CATEGORIES);
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [settings, setSettings] = useState<CompanySettings>(
    OFFICIAL_COMPANY_SETTINGS
  );
  const [categoriesFromFirestore, setCategoriesFromFirestore] = useState(false);
  const [productsFromFirestore, setProductsFromFirestore] = useState(false);

  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [editingCartItem, setEditingCartItem] = useState<CartItem | null>(null);

  const [cartOpen, setCartOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota failures
    }
  }, [cart]);

  useEffect(() => {
    const onPopState = () => setRoute(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const unsubCats = subscribeCategories((data, fromDb) => {
      setCategories(data);
      setCategoriesFromFirestore(fromDb);
    });
    const unsubProds = subscribeProducts((data, fromDb) => {
      setProducts(data);
      setProductsFromFirestore(fromDb);
    });
    const unsubSettings = subscribeCompanySettings((data) => {
      setSettings(data);
    });

    return () => {
      unsubCats();
      unsubProds();
      unsubSettings();
    };
  }, []);

  const navigate = (path: string) => {
    window.history.pushState({}, '', path);
    setRoute(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 2800);
  };

  const handleSaveToCart = (
    product: Product,
    quantity: number,
    customization: CartItemCustomization,
    editingCartItemId?: string
  ) => {
    const categoryName =
      categories.find((c) => c.id === product.categoryId)?.name ||
      product.categoryId;

    if (editingCartItemId) {
      setCart((prev) =>
        prev.map((item) =>
          item.cartItemId === editingCartItemId
            ? {
                ...item,
                quantity,
                customization,
              }
            : item
        )
      );
      setEditingCartItem(null);
      setSelectedProduct(null);
      setCartOpen(true);
      triggerToast('Item atualizado no carrinho');
      return;
    }

    const newItem: CartItem = {
      cartItemId: `${product.id}-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 6)}`,
      productId: product.id,
      productName: product.name,
      categoryId: product.categoryId,
      categoryName,
      imageUrl: product.imageUrl,
      unitPrice: product.price,
      requiresQuote: product.requiresQuote,
      goldTrimNote: product.goldTrimNote,
      quantity,
      customization,
    };

    setCart((prev) => [...prev, newItem]);
    setSelectedProduct(null);
    triggerToast(`${product.name} adicionado ao carrinho`);
  };

  const handleQuickAdd = (product: Product) => {
    handleSaveToCart(product, 1, {
      dimension: product.availableDimensions[0] || product.dimensions,
      format: product.formats[0] || undefined,
      photoCount: product.photoSlots > 0 ? product.photoSlots : undefined,
      photoStatus: product.photoSlots > 0 ? 'possui' : 'sem_foto',
    });
  };

  const handleUpdateQuantity = (cartItemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.cartItemId === cartItemId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (cartItemId: string) => {
    setCart((prev) => prev.filter((item) => item.cartItemId !== cartItemId));
  };

  const handleEditCartItem = (cartItem: CartItem) => {
    const product = products.find((p) => p.id === cartItem.productId);
    if (!product) return;
    setCartOpen(false);
    setEditingCartItem(cartItem);
    setSelectedProduct(product);
  };

  const totalCartItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  if (route.startsWith('/admin')) {
    return (
      <ErrorBoundary>
        <AdminPanel
          categories={categories}
          products={products}
          settings={settings}
          categoriesFromFirestore={categoriesFromFirestore}
          productsFromFirestore={productsFromFirestore}
          onExitAdmin={() => navigate('/')}
        />
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#F8F1E6] text-[#29231E]">
        <Header
          categories={categories}
          activeCategory={activeCategory}
          cartCount={totalCartItems}
          searchQuery={searchQuery}
          onSelectCategory={setActiveCategory}
          onSearchChange={setSearchQuery}
          onOpenCart={() => setCartOpen(true)}
          onNavigateHome={() => setActiveCategory('all')}
        />

        <main className="flex-1">
          <HeroSection
            settings={settings}
            featuredProducts={products.filter((p) => p.featured && p.available)}
            onExploreCatalog={() => {
              document
                .getElementById('catalogo')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            onSelectProduct={(prod) => {
              setEditingCartItem(null);
              setSelectedProduct(prod);
            }}
          />

          <CategoriesSection
            categories={categories}
            products={products}
            onSelectCategory={setActiveCategory}
          />

          <FeaturedSection
            products={products}
            categories={categories}
            onSelectProduct={(prod) => {
              setEditingCartItem(null);
              setSelectedProduct(prod);
            }}
            onQuickAdd={handleQuickAdd}
            onExplorePorcelain={() => {
              setActiveCategory('fotos-em-porcelana');
              document
                .getElementById('catalogo')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
          />

          <CatalogSection
            categories={categories}
            products={products}
            activeCategory={activeCategory}
            searchQuery={searchQuery}
            onSelectCategory={setActiveCategory}
            onSearchChange={setSearchQuery}
            onSelectProduct={(prod) => {
              setEditingCartItem(null);
              setSelectedProduct(prod);
            }}
            onQuickAdd={handleQuickAdd}
          />
        </main>

        <Footer
          settings={settings}
          onNavigateAdmin={() => navigate('/admin')}
          onScrollToCatalog={() => {
            document
              .getElementById('catalogo')
              ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
        />

        {/* Product Detail & Customization Modal */}
        <ProductDetailModal
          product={selectedProduct}
          categories={categories}
          editingCartItem={editingCartItem}
          onClose={() => {
            setSelectedProduct(null);
            setEditingCartItem(null);
          }}
          onSaveToCart={handleSaveToCart}
        />

        {/* Cart & Checkout Drawer */}
        <CartDrawer
          open={cartOpen}
          items={cart}
          settings={settings}
          onClose={() => setCartOpen(false)}
          onUpdateQuantity={handleUpdateQuantity}
          onRemoveItem={handleRemoveItem}
          onEditItem={handleEditCartItem}
          onClearCart={() => setCart([])}
        />

        {/* Added-to-Cart Toast */}
        {toastMessage && (
          <div
            role="status"
            className="fixed bottom-20 right-4 sm:bottom-6 sm:right-24 z-40 bg-[#38291F] text-[#FFFCF7] px-4 py-3 rounded-2xl shadow-lg text-xs font-medium flex items-center gap-2.5 border border-[#B88632]/40"
          >
            <Check className="w-4 h-4 text-[#B88632] shrink-0" />
            <span>{toastMessage}</span>
            <button
              type="button"
              onClick={() => {
                setToastMessage('');
                setCartOpen(true);
              }}
              className="underline text-[#EFE2D0] hover:text-white ml-1 cursor-pointer"
            >
              Ver carrinho
            </button>
          </div>
        )}

        {/* Compact Floating WhatsApp Button (respects mobile 15% sticky height cap) */}
        <a
          href={buildDirectWhatsAppUrl(settings)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Falar pelo WhatsApp da Bandeira Porcelanas"
          className="fixed bottom-4 right-4 z-30 h-12 px-4 rounded-full bg-[#25D366] hover:bg-[#1EB956] text-white shadow-lg inline-flex items-center gap-2 text-xs font-semibold transition-transform hover:scale-105"
        >
          <MessageCircle className="w-5 h-5" />
          <span className="hidden sm:inline">WhatsApp</span>
        </a>
      </div>
    </ErrorBoundary>
  );
}
