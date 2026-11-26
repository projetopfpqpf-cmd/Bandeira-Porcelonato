import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Database,
  Edit3,
  Eye,
  EyeOff,
  FolderPlus,
  ImagePlus,
  Loader2,
  LogIn,
  LogOut,
  Package,
  Plus,
  Save,
  Settings,
  ShoppingBag,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db, googleProvider } from '../lib/firebase';
import {
  deleteCategory,
  deleteProduct,
  saveCategory,
  saveCompanySettings,
  saveProduct,
  seedInitialDatabase,
  subscribeQuoteRequests,
  updateQuoteStatus,
  uploadPhotosToServer,
} from '../services/catalogService';
import {
  Category,
  CompanySettings,
  Product,
  QuoteRequest,
  QuoteStatus,
} from '../types';
import { formatCurrencyBRL } from '../utils/whatsapp';

interface AdminPanelProps {
  categories: Category[];
  products: Product[];
  settings: CompanySettings;
  categoriesFromFirestore: boolean;
  productsFromFirestore: boolean;
  onExitAdmin: () => void;
}

const PRIMARY_ADMIN_EMAIL = 'projetopfpqpf@gmail.com';

export const AdminPanel: React.FC<AdminPanelProps> = ({
  categories,
  products,
  settings,
  categoriesFromFirestore,
  productsFromFirestore,
  onExitAdmin,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isAdminUser, setIsAdminUser] = useState(false);
  const [authError, setAuthError] = useState('');

  const [activeTab, setActiveTab] = useState<
    'produtos' | 'categorias' | 'solicitacoes' | 'empresa'
  >('produtos');
  const [seeding, setSeeding] = useState(false);
  const [feedback, setFeedback] = useState('');

  // Products state
  const [productSearch, setProductSearch] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState('all');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [savingProduct, setSavingProduct] = useState(false);
  const [uploadingProductImage, setUploadingProductImage] = useState(false);

  // Categories state
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [savingCategory, setSavingCategory] = useState(false);

  // Quotes state
  const [quotes, setQuotes] = useState<QuoteRequest[]>([]);
  const [quotesLoading, setQuotesLoading] = useState(false);

  // Company Settings state
  const [companyForm, setCompanyForm] = useState<CompanySettings>(settings);
  const [onlineHoursText, setOnlineHoursText] = useState(
    settings.onlineHours.join('\n')
  );
  const [inPersonHoursText, setInPersonHoursText] = useState(
    settings.inPersonHours.join('\n')
  );
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setCompanyForm(settings);
    setOnlineHoursText(settings.onlineHours.join('\n'));
    setInPersonHoursText(settings.inPersonHours.join('\n'));
  }, [settings]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        setIsAdminUser(false);
        setAuthLoading(false);
        return;
      }

      const matchesPrimary =
        currentUser.email?.toLowerCase() === PRIMARY_ADMIN_EMAIL &&
        currentUser.emailVerified;

      if (matchesPrimary) {
        setIsAdminUser(true);
        setAuthLoading(false);
        return;
      }

      try {
        const adminDoc = await getDoc(doc(db, 'admins', currentUser.uid));
        setIsAdminUser(adminDoc.exists());
      } catch {
        setIsAdminUser(false);
      } finally {
        setAuthLoading(false);
      }
    });

    return () => unsub();
  }, []);

  // Auto-seed Firestore if empty when admin authenticates
  useEffect(() => {
    if (!isAdminUser) return;
    if (!categoriesFromFirestore && !productsFromFirestore && !seeding) {
      setSeeding(true);
      seedInitialDatabase()
        .then(() => {
          setFeedback('Catálogo inicial sincronizado com o banco de dados.');
        })
        .catch((err) => {
          console.error(err);
        })
        .finally(() => setSeeding(false));
    }
  }, [isAdminUser, categoriesFromFirestore, productsFromFirestore, seeding]);

  // Subscribe to quote requests when admin is verified
  useEffect(() => {
    if (!isAdminUser) {
      setQuotes([]);
      return;
    }
    setQuotesLoading(true);
    const unsub = subscribeQuoteRequests((items) => {
      setQuotes(items);
      setQuotesLoading(false);
    });
    return () => unsub();
  }, [isAdminUser]);

  const showNotice = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 4000);
  };

  const handleLogin = async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Não foi possível concluir o login com o Google.'
      );
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
  };

  const handleSeedDatabase = async () => {
    setSeeding(true);
    try {
      await seedInitialDatabase();
      showNotice('Catálogo e informações oficiais sincronizados no Firestore.');
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Erro ao sincronizar catálogo.'
      );
    } finally {
      setSeeding(false);
    }
  };

  const handleNewProduct = () => {
    const defaultCat = categories[0]?.id || 'fotos-em-porcelana';
    setEditingProduct({
      id: `produto-${Date.now()}`,
      name: '',
      categoryId: defaultCat,
      subcategory: 'Geral',
      description: '',
      dimensions: '',
      availableDimensions: [],
      formats: [],
      price: null,
      requiresQuote: true,
      goldTrimNote: defaultCat === 'fotos-em-porcelana',
      maxCharacters: null,
      photoSlots: 1,
      imageUrl: '/assets/products/porcelana-oval-13x18.jpg',
      gallery: [],
      featured: false,
      available: true,
      order: products.length + 1,
    });
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    setSavingProduct(true);
    try {
      const normalizedGallery = editingProduct.gallery.includes(
        editingProduct.imageUrl
      )
        ? editingProduct.gallery
        : [editingProduct.imageUrl, ...editingProduct.gallery].filter(Boolean);

      await saveProduct({
        ...editingProduct,
        availableDimensions:
          editingProduct.availableDimensions.length > 0
            ? editingProduct.availableDimensions
            : editingProduct.dimensions
              ? [editingProduct.dimensions]
              : [],
        gallery: normalizedGallery.slice(0, 8),
      });
      setEditingProduct(null);
      showNotice('Produto salvo com sucesso no catálogo.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleProductPhotoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    if (!editingProduct) return;
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setUploadingProductImage(true);
    try {
      const uploaded = await uploadPhotosToServer(files);
      const urls = uploaded.map((f) => f.relativePath);
      setEditingProduct((prev) => {
        if (!prev) return null;
        const nextGallery = Array.from(
          new Set([...prev.gallery, ...urls])
        ).slice(0, 8);
        return {
          ...prev,
          imageUrl: urls[0] || prev.imageUrl,
          gallery: nextGallery,
        };
      });
      showNotice('Fotografia adicionada ao produto.');
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Erro ao enviar fotografia.'
      );
    } finally {
      setUploadingProductImage(false);
    }
  };

  const handleNewCategory = () => {
    setEditingCategory({
      id: `categoria-${Date.now()}`,
      name: '',
      slug: '',
      description: '',
      imageUrl: '/assets/products/porcelana-oval-13x18.jpg',
      order: categories.length + 1,
      active: true,
    });
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory) return;
    setSavingCategory(true);
    try {
      const slug =
        editingCategory.slug.trim() ||
        editingCategory.name
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '');

      await saveCategory({
        ...editingCategory,
        id: editingCategory.id || slug,
        slug,
      });
      setEditingCategory(null);
      showNotice('Categoria salva com sucesso.');
    } finally {
      setSavingCategory(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await saveCompanySettings({
        ...companyForm,
        onlineHours: onlineHoursText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        inPersonHours: inPersonHoursText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      showNotice('Informações da empresa atualizadas.');
    } finally {
      setSavingSettings(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F8F1E6] flex items-center justify-center p-6">
        <Loader2 className="w-8 h-8 animate-spin text-[#94621D]" />
      </div>
    );
  }

  if (!user || !isAdminUser) {
    return (
      <div className="min-h-screen bg-[#F8F1E6] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#FFFCF7] rounded-3xl border border-[#38291F]/12 p-8 shadow-sm text-center">
          <img
            src="/assets/products/logo-bandeira.png"
            alt="Bandeira Porcelanas"
            className="h-12 w-auto mx-auto mb-5 object-contain"
          />
          <h1 className="font-serif text-3xl font-semibold text-[#38291F] mb-2">
            Painel Administrativo
          </h1>
          <p className="text-sm text-[#29231E]/75 mb-6 leading-relaxed">
            {!user
              ? 'Acesse com a conta Google autorizada para gerenciar produtos, preços, categorias, solicitações e horários da Bandeira Porcelanas.'
              : `A conta ${user.email} não possui permissão de administrador. Entre com a conta autorizada.`}
          </p>

          {authError && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-3 mb-4">
              {authError}
            </p>
          )}

          <div className="space-y-3">
            {!user ? (
              <button
                type="button"
                onClick={handleLogin}
                className="w-full py-3 px-6 rounded-full bg-[#94621D] hover:bg-[#38291F] text-[#FFFCF7] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Entrar com Google</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleLogout}
                className="w-full py-3 px-6 rounded-full bg-[#38291F] text-[#FFFCF7] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Trocar conta</span>
              </button>
            )}

            <button
              type="button"
              onClick={onExitAdmin}
              className="w-full py-2.5 px-6 rounded-full bg-[#F8F1E6] hover:bg-[#EFE2D0] text-[#38291F] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Voltar ao catálogo público</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const filteredAdminProducts = products.filter((p) => {
    if (productCategoryFilter !== 'all' && p.categoryId !== productCategoryFilter)
      return false;
    if (productSearch.trim()) {
      const q = productSearch.trim().toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.dimensions.toLowerCase().includes(q) ||
        p.subcategory.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const statusLabels: Record<QuoteStatus, string> = {
    novo: 'Novo',
    em_atendimento: 'Em atendimento',
    orcado: 'Orçado',
    concluido: 'Concluído',
  };

  return (
    <div className="min-h-screen bg-[#F8F1E6] text-[#29231E]">
      {/* Admin Top Header */}
      <header className="bg-[#FFFCF7] border-b border-[#38291F]/10 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onExitAdmin}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F8F1E6] hover:bg-[#EFE2D0] text-xs font-semibold text-[#38291F] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Catálogo</span>
            </button>
            <h1 className="font-serif text-xl sm:text-2xl font-semibold text-[#38291F] truncate">
              Administração · Bandeira Porcelanas
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden md:inline text-xs text-[#29231E]/65">
              {user.email}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#38291F]/15 hover:bg-[#EFE2D0] text-xs font-semibold text-[#38291F] transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sair</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Feedback Banner */}
        {feedback && (
          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm flex items-center justify-between">
            <span>{feedback}</span>
            <button
              type="button"
              onClick={() => setFeedback('')}
              className="p-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Sync Banner */}
        <div className="p-4 rounded-2xl bg-[#FFFCF7] border border-[#38291F]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs sm:text-sm text-[#29231E]/80">
            <strong className="font-semibold text-[#38291F]">
              Banco de dados Firestore:
            </strong>{' '}
            {productsFromFirestore
              ? `${products.length} produtos e ${categories.length} categorias ativos em tempo real.`
              : 'Sincronize o catálogo inicial para habilitar edições persistentes.'}
          </div>
          <button
            type="button"
            onClick={handleSeedDatabase}
            disabled={seeding}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#EFE2D0] hover:bg-[#B88632] hover:text-[#FFFCF7] text-xs font-semibold text-[#38291F] transition-colors cursor-pointer shrink-0 disabled:opacity-60"
          >
            {seeding ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Database className="w-3.5 h-3.5" />
            )}
            <span>Sincronizar catálogo padrão</span>
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('produtos')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === 'produtos'
                ? 'bg-[#38291F] text-[#FFFCF7]'
                : 'bg-[#FFFCF7] text-[#38291F] border border-[#38291F]/12 hover:bg-[#EFE2D0]'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>Produtos ({products.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('categorias')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === 'categorias'
                ? 'bg-[#38291F] text-[#FFFCF7]'
                : 'bg-[#FFFCF7] text-[#38291F] border border-[#38291F]/12 hover:bg-[#EFE2D0]'
            }`}
          >
            <FolderPlus className="w-4 h-4" />
            <span>Categorias ({categories.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('solicitacoes')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === 'solicitacoes'
                ? 'bg-[#38291F] text-[#FFFCF7]'
                : 'bg-[#FFFCF7] text-[#38291F] border border-[#38291F]/12 hover:bg-[#EFE2D0]'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Solicitações ({quotes.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('empresa')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === 'empresa'
                ? 'bg-[#38291F] text-[#FFFCF7]'
                : 'bg-[#FFFCF7] text-[#38291F] border border-[#38291F]/12 hover:bg-[#EFE2D0]'
            }`}
          >
            <Settings className="w-4 h-4" />
            <span>Empresa e Horários</span>
          </button>
        </div>

        {/* TAB 1: PRODUTOS */}
        {activeTab === 'produtos' && (
          <div className="space-y-4">
            <div className="bg-[#FFFCF7] rounded-2xl border border-[#38291F]/10 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
                <input
                  type="search"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Buscar produto..."
                  className="px-4 py-2 rounded-xl bg-[#F8F1E6] border border-[#38291F]/15 text-sm flex-1"
                />
                <select
                  value={productCategoryFilter}
                  onChange={(e) => setProductCategoryFilter(e.target.value)}
                  className="px-3.5 py-2 rounded-xl bg-[#F8F1E6] border border-[#38291F]/15 text-sm"
                >
                  <option value="all">Todas as categorias</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={handleNewProduct}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#94621D] hover:bg-[#38291F] text-[#FFFCF7] text-xs font-semibold transition-colors cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Cadastrar produto</span>
              </button>
            </div>

            <div className="bg-[#FFFCF7] rounded-2xl border border-[#38291F]/10 overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#38291F]/10 text-xs uppercase text-[#94621D]">
                    <th className="py-3.5 px-4">Produto</th>
                    <th className="py-3.5 px-4">Dimensão</th>
                    <th className="py-3.5 px-4">Preço</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#38291F]/8">
                  {filteredAdminProducts.map((product) => (
                    <tr key={product.id} className="hover:bg-[#F8F1E6]/50">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="w-12 h-10 rounded-lg object-contain bg-[#EFE2D0]/50 p-0.5 shrink-0"
                          />
                          <div>
                            <p className="font-semibold text-[#38291F]">
                              {product.name}
                            </p>
                            <p className="text-xs text-[#29231E]/60">
                              {categories.find((c) => c.id === product.categoryId)?.name ||
                                product.categoryId}{' '}
                              · {product.subcategory}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 tabular-nums text-xs">
                        {product.dimensions}
                      </td>
                      <td className="py-3 px-4 tabular-nums font-medium">
                        {product.price !== null && !product.requiresQuote
                          ? formatCurrencyBRL(product.price)
                          : 'Consultar orçamento'}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2 text-xs">
                          <button
                            type="button"
                            onClick={() =>
                              saveProduct({
                                ...product,
                                available: !product.available,
                              })
                            }
                            title="Alternar disponibilidade"
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border cursor-pointer ${
                              product.available
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                : 'bg-stone-100 border-stone-200 text-stone-600'
                            }`}
                          >
                            {product.available ? (
                              <Eye className="w-3 h-3" />
                            ) : (
                              <EyeOff className="w-3 h-3" />
                            )}
                            <span>
                              {product.available ? 'Disponível' : 'Indisponível'}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              saveProduct({
                                ...product,
                                featured: !product.featured,
                              })
                            }
                            title="Destacar na página inicial"
                            className={`p-1.5 rounded-lg border cursor-pointer ${
                              product.featured
                                ? 'bg-[#B88632]/15 border-[#B88632] text-[#94621D]'
                                : 'bg-[#F8F1E6] border-[#38291F]/10 text-[#29231E]/40'
                            }`}
                          >
                            <Star className="w-3.5 h-3.5 fill-current" />
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingProduct(product)}
                            className="p-2 rounded-lg bg-[#F8F1E6] hover:bg-[#EFE2D0] text-[#38291F] cursor-pointer"
                            title="Editar produto"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteProduct(product.id);
                              showNotice('Produto excluído.');
                            }}
                            className="p-2 rounded-lg bg-[#F8F1E6] hover:bg-red-100 text-red-700 cursor-pointer"
                            title="Excluir produto"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: CATEGORIAS */}
        {activeTab === 'categorias' && (
          <div className="space-y-4">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleNewCategory}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#94621D] hover:bg-[#38291F] text-[#FFFCF7] text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Nova categoria</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="bg-[#FFFCF7] rounded-2xl border border-[#38291F]/10 overflow-hidden flex flex-col"
                >
                  <img
                    src={cat.imageUrl}
                    alt={cat.name}
                    className="aspect-[4/3] w-full object-cover bg-[#EFE2D0]"
                  />
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#94621D] mb-1">
                        <span className="tabular-nums">Ordem: {cat.order}</span>
                        <span>{cat.active ? 'Ativa' : 'Oculta'}</span>
                      </div>
                      <h3 className="font-serif text-xl font-semibold text-[#38291F] mb-1">
                        {cat.name}
                      </h3>
                      <p className="text-xs text-[#29231E]/75">
                        {cat.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#38291F]/10">
                      <button
                        type="button"
                        onClick={() => setEditingCategory(cat)}
                        className="px-3.5 py-1.5 rounded-lg bg-[#F8F1E6] hover:bg-[#EFE2D0] text-xs font-semibold text-[#38291F] cursor-pointer"
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteCategory(cat.id);
                          showNotice('Categoria excluída.');
                        }}
                        className="px-3.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-xs font-semibold text-red-700 cursor-pointer"
                      >
                        Excluir
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: SOLICITAÇÕES DE ORÇAMENTO */}
        {activeTab === 'solicitacoes' && (
          <div className="space-y-4">
            {quotesLoading ? (
              <div className="p-12 text-center bg-[#FFFCF7] rounded-2xl">
                <Loader2 className="w-6 h-6 animate-spin text-[#94621D] mx-auto" />
              </div>
            ) : quotes.length === 0 ? (
              <div className="p-12 text-center bg-[#FFFCF7] rounded-2xl border border-[#38291F]/10">
                <p className="font-serif text-2xl text-[#38291F] mb-1">
                  Nenhuma solicitação registrada ainda
                </p>
                <p className="text-sm text-[#29231E]/70">
                  Os pedidos preparados pelos clientes no catálogo aparecerão aqui com todos os dados e fotografias enviadas.
                </p>
              </div>
            ) : (
              quotes.map((quote) => (
                <div
                  key={quote.id}
                  className="bg-[#FFFCF7] rounded-2xl border border-[#38291F]/10 p-6 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#38291F]/10">
                    <div>
                      <h3 className="font-serif text-xl font-semibold text-[#38291F]">
                        {quote.customerName}
                      </h3>
                      <p className="text-xs text-[#29231E]/75">
                        {quote.customerPhone} · {quote.city} / {quote.neighborhood} · Atendimento{' '}
                        {quote.serviceType === 'presencial' ? 'Presencial' : 'Online'}
                      </p>
                    </div>

                    <select
                      value={quote.status}
                      onChange={(e) =>
                        updateQuoteStatus(
                          quote.id,
                          e.target.value as QuoteStatus,
                          quote.generalNotes || ''
                        )
                      }
                      className="px-3.5 py-2 rounded-xl bg-[#F8F1E6] border border-[#38291F]/15 text-xs font-semibold text-[#38291F]"
                    >
                      {Object.entries(statusLabels).map(([val, label]) => (
                        <option key={val} value={val}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    {quote.items.map((item, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-[#F8F1E6]/70 text-xs space-y-1"
                      >
                        <p className="font-semibold text-[#38291F]">
                          {item.quantity}x {item.productName} ({item.dimension})
                        </p>
                        {item.names && <p>Nome(s): {item.names}</p>}
                        {item.dates && <p>Datas: {item.dates}</p>}
                        {item.message && <p>Mensagem: {item.message}</p>}
                        {item.notes && <p>Obs.: {item.notes}</p>}
                      </div>
                    ))}
                  </div>

                  {quote.uploadedPhotos && quote.uploadedPhotos.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-[#38291F] mb-2">
                        Fotografias anexadas pelo cliente:
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {quote.uploadedPhotos.map((url, idx) => (
                          <a
                            key={idx}
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block w-20 h-20 rounded-xl overflow-hidden border border-[#38291F]/15"
                          >
                            <img
                              src={url}
                              alt={`Foto cliente ${idx + 1}`}
                              className="w-full h-full object-cover"
                            />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {quote.generalNotes && (
                    <p className="text-xs text-[#29231E]/80">
                      <strong>Observações:</strong> {quote.generalNotes}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 4: INFORMAÇÕES DA EMPRESA */}
        {activeTab === 'empresa' && (
          <form
            onSubmit={handleSaveSettings}
            className="bg-[#FFFCF7] rounded-2xl border border-[#38291F]/10 p-6 sm:p-8 space-y-5 max-w-3xl"
          >
            <h2 className="font-serif text-2xl font-semibold text-[#38291F]">
              Informações Oficiais da Empresa
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#38291F] mb-1">
                  Nome da empresa
                </label>
                <input
                  type="text"
                  value={companyForm.name}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, name: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F1E6] border border-[#38291F]/15 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#38291F] mb-1">
                  Frase de destaque
                </label>
                <input
                  type="text"
                  value={companyForm.tagline}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, tagline: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F1E6] border border-[#38291F]/15 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#38291F] mb-1">
                  WhatsApp exibição
                </label>
                <input
                  type="text"
                  value={companyForm.whatsapp}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, whatsapp: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F1E6] border border-[#38291F]/15 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#38291F] mb-1">
                  WhatsApp somente números (com DDI 55)
                </label>
                <input
                  type="text"
                  value={companyForm.whatsappDigits}
                  onChange={(e) =>
                    setCompanyForm({
                      ...companyForm,
                      whatsappDigits: e.target.value,
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F1E6] border border-[#38291F]/15 text-sm tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#38291F] mb-1">
                  Instagram
                </label>
                <input
                  type="text"
                  value={companyForm.instagram}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, instagram: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F1E6] border border-[#38291F]/15 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#38291F] mb-1">
                  Facebook
                </label>
                <input
                  type="text"
                  value={companyForm.facebook}
                  onChange={(e) =>
                    setCompanyForm({ ...companyForm, facebook: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F1E6] border border-[#38291F]/15 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#38291F] mb-1">
                Endereço completo
              </label>
              <input
                type="text"
                value={companyForm.address}
                onChange={(e) =>
                  setCompanyForm({ ...companyForm, address: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F1E6] border border-[#38291F]/15 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#38291F] mb-1">
                  Horários atendimento online (1 por linha)
                </label>
                <textarea
                  rows={3}
                  value={onlineHoursText}
                  onChange={(e) => setOnlineHoursText(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F1E6] border border-[#38291F]/15 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#38291F] mb-1">
                  Horários atendimento presencial (1 por linha)
                </label>
                <textarea
                  rows={3}
                  value={inPersonHoursText}
                  onChange={(e) => setInPersonHoursText(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F1E6] border border-[#38291F]/15 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#94621D] hover:bg-[#38291F] text-[#FFFCF7] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {savingSettings ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>Salvar alterações</span>
            </button>
          </form>
        )}
      </main>

      {/* PRODUCT EDITOR MODAL */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 bg-[#29231E]/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFCF7] rounded-3xl border border-[#38291F]/15 w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl font-semibold text-[#38291F]">
                Editar Produto
              </h2>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="w-9 h-9 rounded-full bg-[#F8F1E6] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#38291F] mb-1">
                    Nome do modelo *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingProduct.name}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        name: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl bg-[#F8F1E6] border border-[#38291F]/15 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#38291F] mb-1">
                    Categoria
                  </label>
                  <select
                    value={editingProduct.categoryId}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        categoryId: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl bg-[#F8F1E6] border border-[#38291F]/15 text-sm"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#38291F] mb-1">
                    Subcategoria / Linha
                  </label>
                  <input
                    type="text"
                    value={editingProduct.subcategory}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        subcategory: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl bg-[#F8F1E6] border border-[#38291F]/15 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#38291F] mb-1">
                    Dimensão principal *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingProduct.dimensions}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        dimensions: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl bg-[#F8F1E6] border border-[#38291F]/15 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#38291F] mb-1">
                    Preço (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    disabled={editingProduct.requiresQuote}
                    value={editingProduct.price ?? ''}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        price: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    placeholder="Ex: 145.00"
                    className="w-full px-3.5 py-2 rounded-xl bg-[#F8F1E6] border border-[#38291F]/15 text-sm disabled:opacity-50"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#38291F] mb-1">
                    Tamanhos disponíveis (separados por vírgula)
                  </label>
                  <input
                    type="text"
                    value={editingProduct.availableDimensions.join(', ')}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        availableDimensions: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl bg-[#F8F1E6] border border-[#38291F]/15 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#38291F] mb-1">
                    Limite de caracteres (opcional)
                  </label>
                  <input
                    type="number"
                    value={editingProduct.maxCharacters ?? ''}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        maxCharacters: e.target.value
                          ? Number(e.target.value)
                          : null,
                      })
                    }
                    placeholder="Sem limite"
                    className="w-full px-3.5 py-2 rounded-xl bg-[#F8F1E6] border border-[#38291F]/15 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#38291F] mb-1">
                    Ordem de exibição
                  </label>
                  <input
                    type="number"
                    value={editingProduct.order}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        order: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl bg-[#F8F1E6] border border-[#38291F]/15 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#38291F] mb-1">
                  Descrição
                </label>
                <textarea
                  rows={3}
                  value={editingProduct.description}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      description: e.target.value,
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-[#F8F1E6] border border-[#38291F]/15 text-sm"
                />
              </div>

              {/* Photo Management */}
              <div className="p-4 rounded-2xl bg-[#F8F1E6] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#38291F]">
                    Fotografias do produto
                  </span>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFFCF7] border border-[#B88632] text-xs font-semibold text-[#94621D] cursor-pointer">
                    {uploadingProductImage ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <ImagePlus className="w-3.5 h-3.5" />
                    )}
                    <span>Enviar nova foto</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleProductPhotoUpload}
                      className="sr-only"
                    />
                  </label>
                </div>

                <input
                  type="text"
                  value={editingProduct.imageUrl}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      imageUrl: e.target.value,
                    })
                  }
                  placeholder="URL da foto principal"
                  className="w-full px-3 py-2 rounded-xl bg-[#FFFCF7] border border-[#38291F]/15 text-xs"
                />
              </div>

              <div className="flex flex-wrap gap-4 text-xs font-medium text-[#38291F]">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingProduct.requiresQuote}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        requiresQuote: e.target.checked,
                      })
                    }
                  />
                  <span>Orçamento personalizado (ocultar preço fixo)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingProduct.available}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        available: e.target.checked,
                      })
                    }
                  />
                  <span>Disponível no catálogo</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingProduct.featured}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        featured: e.target.checked,
                      })
                    }
                  />
                  <span>Produto em destaque</span>
                </label>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-5 py-2.5 rounded-full bg-[#F8F1E6] text-xs font-semibold text-[#38291F] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#94621D] hover:bg-[#38291F] text-[#FFFCF7] text-xs font-semibold cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>{savingProduct ? 'Salvando...' : 'Salvar produto'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CATEGORY EDITOR MODAL */}
      {editingCategory && (
        <div className="fixed inset-0 z-50 bg-[#29231E]/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#FFFCF7] rounded-3xl border border-[#38291F]/15 w-full max-w-lg p-6 sm:p-8 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl font-semibold text-[#38291F]">
                Editar Categoria
              </h2>
              <button
                type="button"
                onClick={() => setEditingCategory(null)}
                className="w-9 h-9 rounded-full bg-[#F8F1E6] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#38291F] mb-1">
                  Nome *
                </label>
                <input
                  type="text"
                  required
                  value={editingCategory.name}
                  onChange={(e) =>
                    setEditingCategory({
                      ...editingCategory,
                      name: e.target.value,
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-[#F8F1E6] border border-[#38291F]/15 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#38291F] mb-1">
                  Descrição
                </label>
                <textarea
                  rows={2}
                  value={editingCategory.description}
                  onChange={(e) =>
                    setEditingCategory({
                      ...editingCategory,
                      description: e.target.value,
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-[#F8F1E6] border border-[#38291F]/15 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#38291F] mb-1">
                    Ordem de exibição
                  </label>
                  <input
                    type="number"
                    value={editingCategory.order}
                    onChange={(e) =>
                      setEditingCategory({
                        ...editingCategory,
                        order: Number(e.target.value) || 1,
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl bg-[#F8F1E6] border border-[#38291F]/15 text-sm"
                  />
                </div>
                <div className="flex items-end pb-2">
                  <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingCategory.active}
                      onChange={(e) =>
                        setEditingCategory({
                          ...editingCategory,
                          active: e.target.checked,
                        })
                      }
                    />
                    <span>Categoria ativa</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#38291F] mb-1">
                  Imagem da categoria
                </label>
                <input
                  type="text"
                  value={editingCategory.imageUrl}
                  onChange={(e) =>
                    setEditingCategory({
                      ...editingCategory,
                      imageUrl: e.target.value,
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-[#F8F1E6] border border-[#38291F]/15 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingCategory(null)}
                  className="px-5 py-2.5 rounded-full bg-[#F8F1E6] text-xs font-semibold text-[#38291F] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingCategory}
                  className="px-6 py-2.5 rounded-full bg-[#94621D] hover:bg-[#38291F] text-[#FFFCF7] text-xs font-semibold cursor-pointer"
                >
                  {savingCategory ? 'Salvando...' : 'Salvar categoria'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
