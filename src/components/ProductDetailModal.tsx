import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Check, Minus, Plus, X, ZoomIn, ZoomOut } from 'lucide-react';
import { CartItem, CartItemCustomization, Category, Product } from '../types';
import { formatCurrencyBRL } from '../utils/whatsapp';

interface ProductDetailModalProps {
  product: Product | null;
  categories: Category[];
  editingCartItem?: CartItem | null;
  onClose: () => void;
  onSaveToCart: (
    product: Product,
    quantity: number,
    customization: CartItemCustomization,
    editingCartItemId?: string
  ) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  categories,
  editingCartItem,
  onClose,
  onSaveToCart,
}) => {
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [zoomed, setZoomed] = useState(false);

  const [dimension, setDimension] = useState('');
  const [format, setFormat] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [includeName, setIncludeName] = useState(true);
  const [names, setNames] = useState('');
  const [dates, setDates] = useState('');
  const [message, setMessage] = useState('');
  const [photoCount, setPhotoCount] = useState(1);
  const [photoStatus, setPhotoStatus] = useState<'possui' | 'orientacao' | 'sem_foto'>('possui');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!product) return;
    setActiveImageIdx(0);
    setZoomed(false);

    if (editingCartItem) {
      setDimension(editingCartItem.customization.dimension || product.dimensions);
      setFormat(editingCartItem.customization.format || product.formats[0] || '');
      setQuantity(editingCartItem.quantity || 1);
      setIncludeName(editingCartItem.customization.includeName ?? true);
      setNames(editingCartItem.customization.names || '');
      setDates(editingCartItem.customization.dates || '');
      setMessage(editingCartItem.customization.message || '');
      setPhotoCount(editingCartItem.customization.photoCount ?? product.photoSlots);
      setPhotoStatus(
        editingCartItem.customization.photoStatus ||
          (product.photoSlots > 0 ? 'possui' : 'sem_foto')
      );
      setNotes(editingCartItem.customization.notes || '');
    } else {
      setDimension(product.availableDimensions[0] || product.dimensions);
      setFormat(product.formats[0] || '');
      setQuantity(1);
      setIncludeName(product.categoryId !== 'fotos-em-porcelana');
      setNames('');
      setDates('');
      setMessage('');
      setPhotoCount(product.photoSlots);
      setPhotoStatus(product.photoSlots > 0 ? 'possui' : 'sem_foto');
      setNotes('');
    }
  }, [product, editingCartItem]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const images =
    product.gallery && product.gallery.length > 0
      ? product.gallery
      : [product.imageUrl];
  const currentImage = images[activeImageIdx] || product.imageUrl;
  const categoryName =
    categories.find((c) => c.id === product.categoryId)?.name || product.categoryId;

  const isPorcelain = product.categoryId === 'fotos-em-porcelana';
  const combinedCharCount =
    (names?.length || 0) + (dates?.length || 0) + (message?.length || 0);
  const maxChars = product.maxCharacters;
  const overLimit = maxChars !== null && combinedCharCount > maxChars;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveToCart(
      product,
      quantity,
      {
        dimension: dimension || product.dimensions,
        format: format || undefined,
        includeName,
        names: includeName || !isPorcelain ? names.trim() : undefined,
        dates: dates.trim() || undefined,
        message: message.trim() || undefined,
        photoCount: photoCount > 0 ? photoCount : undefined,
        photoStatus,
        notes: notes.trim() || undefined,
      },
      editingCartItem?.cartItemId
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-product-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#29231E]/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-[#FFFCF7] w-full max-w-5xl max-h-[92vh] rounded-3xl border border-[#38291F]/15 shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Top Modal Header */}
        <div className="px-5 sm:px-8 py-4 border-b border-[#38291F]/10 flex items-center justify-between gap-4 bg-[#FFFCF7]">
          <div className="flex items-center gap-2 text-xs text-[#94621D] font-medium truncate">
            <span>{categoryName}</span>
            <span aria-hidden="true">·</span>
            <span>{product.subcategory}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar detalhes do produto"
            className="w-9 h-9 rounded-full bg-[#F8F1E6] hover:bg-[#EFE2D0] text-[#38291F] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Split Body */}
        <div className="overflow-y-auto flex-1 p-5 sm:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left Gallery & Zoom Viewer */}
            <div className="lg:col-span-6 space-y-3">
              <div
                onClick={() => setZoomed((z) => !z)}
                className="relative aspect-[4/3] w-full rounded-2xl bg-[#EFE2D0]/50 border border-[#38291F]/10 overflow-hidden cursor-zoom-in group"
              >
                <img
                  src={currentImage}
                  alt={product.name}
                  referrerPolicy="no-referrer"
                  className={`w-full h-full transition-transform duration-300 ${
                    zoomed
                      ? 'object-contain scale-150 cursor-zoom-out'
                      : 'object-contain p-3'
                  }`}
                />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setZoomed((z) => !z);
                  }}
                  aria-label={zoomed ? 'Reduzir ampliação' : 'Ampliar fotografia'}
                  className="absolute bottom-3 right-3 px-3 py-1.5 rounded-full bg-[#FFFCF7]/95 border border-[#38291F]/15 text-xs font-medium text-[#38291F] flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  {zoomed ? (
                    <>
                      <ZoomOut className="w-3.5 h-3.5" />
                      <span>Reduzir</span>
                    </>
                  ) : (
                    <>
                      <ZoomIn className="w-3.5 h-3.5" />
                      <span>Ampliar foto</span>
                    </>
                  )}
                </button>
              </div>

              {images.length > 1 && (
                <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                  {images.map((imgUrl, idx) => (
                    <button
                      key={`${imgUrl}-${idx}`}
                      type="button"
                      onClick={() => {
                        setActiveImageIdx(idx);
                        setZoomed(false);
                      }}
                      className={`w-20 h-16 rounded-xl overflow-hidden border-2 transition-all cursor-pointer shrink-0 bg-[#EFE2D0]/40 ${
                        idx === activeImageIdx
                          ? 'border-[#B88632] shadow-sm'
                          : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={imgUrl}
                        alt={`${product.name} - visualização ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}

              <p className="text-xs text-[#29231E]/60 leading-relaxed">
                Clique na fotografia para ampliar e observar os detalhes da gravação ou do acabamento.
              </p>
            </div>

            {/* Right Customization Form */}
            <form onSubmit={handleSubmit} className="lg:col-span-6 space-y-5">
              <div>
                <h2
                  id="modal-product-title"
                  className="font-serif text-2xl sm:text-3xl font-semibold text-[#38291F] leading-tight mb-2"
                >
                  {product.name}
                </h2>

                <div className="flex flex-wrap items-baseline gap-3 mb-3">
                  <span className="text-xl font-bold text-[#38291F] tabular-nums">
                    {product.price !== null && !product.requiresQuote
                      ? formatCurrencyBRL(product.price)
                      : 'Consultar orçamento'}
                  </span>
                  {product.goldTrimNote && (
                    <span className="text-xs text-[#94621D] font-medium">
                      Peças com filete ouro têm acréscimo no valor
                    </span>
                  )}
                </div>

                <p className="text-sm text-[#29231E]/80 leading-relaxed">
                  {product.description}
                </p>
              </div>

              {/* Dimensions Selection */}
              <div>
                <label className="block text-xs font-semibold text-[#38291F] mb-2">
                  Tamanho / Dimensão desejada
                </label>
                {product.availableDimensions.length > 1 ? (
                  <div className="flex flex-wrap gap-2">
                    {product.availableDimensions.map((dim) => (
                      <button
                        key={dim}
                        type="button"
                        onClick={() => setDimension(dim)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                          dimension === dim
                            ? 'bg-[#38291F] text-[#FFFCF7] border-[#38291F]'
                            : 'bg-[#F8F1E6] text-[#38291F] border-[#38291F]/15 hover:bg-[#EFE2D0]'
                        }`}
                      >
                        {dim}
                      </button>
                    ))}
                  </div>
                ) : (
                  <input
                    type="text"
                    value={dimension}
                    onChange={(e) => setDimension(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F1E6] border border-[#38291F]/15 text-sm text-[#29231E]"
                  />
                )}
              </div>

              {/* Format Selection when available */}
              {product.formats.length > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-[#38291F] mb-2">
                    Formato / Acabamento
                  </label>
                  <select
                    value={format}
                    onChange={(e) => setFormat(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F1E6] border border-[#38291F]/15 text-sm text-[#29231E] focus:outline-none focus:border-[#B88632]"
                  >
                    {product.formats.map((fmt) => (
                      <option key={fmt} value={fmt}>
                        {fmt}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Photo slots and Quantity */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#38291F] mb-2">
                    Quantidade de peças
                  </label>
                  <div className="inline-flex items-center rounded-xl border border-[#38291F]/15 bg-[#F8F1E6] p-1">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      aria-label="Diminuir quantidade"
                      className="w-9 h-9 rounded-lg flex items-center justify-center text-[#38291F] hover:bg-[#EFE2D0] cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-10 text-center text-sm font-semibold tabular-nums">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(50, q + 1))}
                      aria-label="Aumentar quantidade"
                      className="w-9 h-9 rounded-lg flex items-center justify-center text-[#38291F] hover:bg-[#EFE2D0] cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#38291F] mb-2">
                    Quantidade de fotografias na peça
                  </label>
                  <select
                    value={photoCount}
                    onChange={(e) => setPhotoCount(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F1E6] border border-[#38291F]/15 text-sm text-[#29231E] focus:outline-none focus:border-[#B88632]"
                  >
                    <option value={0}>Sem fotografia</option>
                    <option value={1}>1 fotografia</option>
                    <option value={2}>2 fotografias</option>
                    <option value={3}>3 fotografias</option>
                    <option value={4}>4 fotografias</option>
                  </select>
                </div>
              </div>

              {/* Porcelain include-name toggle */}
              {isPorcelain && (
                <label className="flex items-center gap-2.5 text-sm text-[#38291F] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeName}
                    onChange={(e) => setIncludeName(e.target.checked)}
                    className="w-4 h-4 accent-[#94621D] rounded"
                  />
                  <span>Incluir nome ou identificação na porcelana</span>
                </label>
              )}

              {/* Names & Dates */}
              {(includeName || !isPorcelain) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#38291F] mb-1.5">
                      Nome(s) para gravação
                    </label>
                    <input
                      type="text"
                      value={names}
                      onChange={(e) => setNames(e.target.value)}
                      placeholder="Ex: Maria de Souza"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F1E6] border border-[#38291F]/15 text-sm text-[#29231E] placeholder:text-[#29231E]/40 focus:outline-none focus:border-[#B88632]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#38291F] mb-1.5">
                      Datas (Nascimento / Falecimento)
                    </label>
                    <input
                      type="text"
                      value={dates}
                      onChange={(e) => setDates(e.target.value)}
                      placeholder="Ex: ★ 10.05.1945  † 12.08.2024"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F1E6] border border-[#38291F]/15 text-sm text-[#29231E] placeholder:text-[#29231E]/40 focus:outline-none focus:border-[#B88632]"
                    />
                  </div>
                </div>
              )}

              {/* Custom Message / Tribute with Character Limit */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="text-xs font-semibold text-[#38291F]">
                    Mensagem ou homenagem (opcional)
                  </label>
                  {maxChars !== null && (
                    <span
                      className={`text-xs tabular-nums font-medium ${
                        overLimit ? 'text-red-700' : 'text-[#94621D]'
                      }`}
                    >
                      {combinedCharCount} / {maxChars} caracteres
                    </span>
                  )}
                </div>
                <textarea
                  rows={2}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Ex: Eternas saudades de seus familiares."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F1E6] border border-[#38291F]/15 text-sm text-[#29231E] placeholder:text-[#29231E]/40 focus:outline-none focus:border-[#B88632]"
                />
                {overLimit && (
                  <p className="text-xs text-red-700 mt-1">
                    O texto excede o limite recomendado de {maxChars} caracteres para este modelo. Nossa equipe confirmará o encaixe no atendimento.
                  </p>
                )}
              </div>

              {/* Original Photo Status */}
              {photoCount > 0 && (
                <div>
                  <label className="block text-xs font-semibold text-[#38291F] mb-1.5">
                    Sobre a fotografia original
                  </label>
                  <select
                    value={photoStatus}
                    onChange={(e) =>
                      setPhotoStatus(
                        e.target.value as 'possui' | 'orientacao' | 'sem_foto'
                      )
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F1E6] border border-[#38291F]/15 text-sm text-[#29231E] focus:outline-none focus:border-[#B88632]"
                  >
                    <option value="possui">Já possuo a fotografia original</option>
                    <option value="orientacao">
                      Preciso de orientação sobre o envio da fotografia
                    </option>
                    <option value="sem_foto">Ainda vou definir</option>
                  </select>
                </div>
              )}

              {/* Additional Notes */}
              <div>
                <label className="block text-xs font-semibold text-[#38291F] mb-1.5">
                  Observações adicionais
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex: Fundo azul suave, filete dourado, restauração de foto antiga..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F1E6] border border-[#38291F]/15 text-sm text-[#29231E] placeholder:text-[#29231E]/40 focus:outline-none focus:border-[#B88632]"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 px-6 rounded-full bg-[#94621D] hover:bg-[#38291F] text-[#FFFCF7] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm"
              >
                <Check className="w-4 h-4" />
                <span>
                  {editingCartItem
                    ? 'Salvar alterações no item'
                    : 'Adicionar ao carrinho'}
                </span>
              </button>
            </form>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
