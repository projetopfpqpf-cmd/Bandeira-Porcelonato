import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  CheckCircle2,
  Edit3,
  ExternalLink,
  ImagePlus,
  Loader2,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { CartItem, CompanySettings, UploadedPhotoFile } from '../types';
import {
  buildWhatsAppQuoteMessage,
  buildWhatsAppUrl,
  formatCurrencyBRL,
} from '../utils/whatsapp';
import {
  createQuoteRequest,
  uploadPhotosToServer,
} from '../services/catalogService';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  settings: CompanySettings;
  onClose: () => void;
  onUpdateQuantity: (cartItemId: string, delta: number) => void;
  onRemoveItem: (cartItemId: string) => void;
  onEditItem: (item: CartItem) => void;
  onClearCart: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  items,
  settings,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onEditItem,
  onClearCart,
}) => {
  const [step, setStep] = useState<'cart' | 'checkout' | 'ready'>('cart');

  // Customer Checkout Form
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [city, setCity] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [serviceType, setServiceType] = useState<'online' | 'presencial'>('online');
  const [hasOriginalPhoto, setHasOriginalPhoto] = useState(
    'Sim, já possuo a fotografia original'
  );
  const [generalNotes, setGeneralNotes] = useState('');

  // Real Photo Upload State
  const [selectedFiles, setSelectedFiles] = useState<
    { file: File; previewUrl: string }[]
  >([]);
  const [uploadedPhotos, setUploadedPhotos] = useState<UploadedPhotoFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Final WhatsApp Prepared Payload
  const [whatsappUrl, setWhatsappUrl] = useState('');
  const [preparedMessage, setPreparedMessage] = useState('');

  if (!open) return null;

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const pricedTotal = items.reduce(
    (sum, item) =>
      item.unitPrice !== null && !item.requiresQuote
        ? sum + item.unitPrice * item.quantity
        : sum,
    0
  );
  const hasUnpricedItems = items.some(
    (item) => item.unitPrice === null || item.requiresQuote
  );

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const remainingSlots = 10 - (selectedFiles.length + uploadedPhotos.length);
    const accepted = files.slice(0, Math.max(0, remainingSlots));

    const newEntries = accepted.map((file) => ({
      file,
      previewUrl: URL.createObjectURL(file),
    }));

    setSelectedFiles((prev) => [...prev, ...newEntries]);
    setFormError('');
  };

  const handleRemovePendingFile = (idx: number) => {
    setSelectedFiles((prev) => {
      const target = prev[idx];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== idx);
    });
  };

  const handleRemoveUploadedPhoto = (filename: string) => {
    setUploadedPhotos((prev) => prev.filter((p) => p.filename !== filename));
  };

  const handleUploadPendingNow = async () => {
    if (selectedFiles.length === 0) return [];
    setUploading(true);
    setFormError('');
    try {
      const stored = await uploadPhotosToServer(selectedFiles.map((s) => s.file));
      selectedFiles.forEach((s) => URL.revokeObjectURL(s.previewUrl));
      setSelectedFiles([]);
      setUploadedPhotos((prev) => [...prev, ...stored]);
      return stored;
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Erro ao enviar imagens.';
      setFormError(msg);
      throw err;
    } finally {
      setUploading(false);
    }
  };

  const handleFinalizeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (customerName.trim().length < 2) {
      setFormError('Por favor, informe seu nome completo.');
      return;
    }
    if (customerPhone.replace(/\D/g, '').length < 8) {
      setFormError('Por favor, informe um telefone válido para contato.');
      return;
    }
    if (city.trim().length < 2 || neighborhood.trim().length < 2) {
      setFormError('Por favor, informe sua cidade e bairro.');
      return;
    }

    setSubmitting(true);
    try {
      let allUploaded = [...uploadedPhotos];
      if (selectedFiles.length > 0) {
        const newlyUploaded = await handleUploadPendingNow();
        allUploaded = [...allUploaded, ...newlyUploaded];
      }

      const customerInfo = {
        customerName,
        customerPhone,
        city,
        neighborhood,
        serviceType,
        hasOriginalPhoto,
        generalNotes,
      };

      const messageText = buildWhatsAppQuoteMessage(
        customerInfo,
        items,
        allUploaded
      );
      const url = buildWhatsAppUrl(settings, messageText);

      // Persist quote request in Firestore
      await createQuoteRequest({
        customerName,
        customerPhone,
        city,
        neighborhood,
        serviceType,
        hasOriginalPhoto,
        generalNotes,
        items: items.map((item) => ({
          productId: item.productId,
          productName: item.productName,
          categoryName: item.categoryName,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          requiresQuote: item.requiresQuote,
          dimension: item.customization.dimension,
          format: item.customization.format || '',
          names: item.customization.names || '',
          dates: item.customization.dates || '',
          message: item.customization.message || '',
          photoCount: item.customization.photoCount || 0,
          photoStatus: item.customization.photoStatus || '',
          notes: item.customization.notes || '',
        })),
        uploadedPhotos: allUploaded.map((p) => p.url),
        totalItems,
        estimatedTotal: !hasUnpricedItems && pricedTotal > 0 ? pricedTotal : null,
        hasUnpricedItems,
      });

      setPreparedMessage(messageText);
      setWhatsappUrl(url);
      setStep('ready');
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Não foi possível preparar a solicitação. Tente novamente.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setStep('cart');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Carrinho de orçamento"
      className="fixed inset-0 z-50 flex justify-end bg-[#29231E]/55 backdrop-blur-sm"
      onClick={resetAndClose}
    >
      <motion.aside
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-[#FFFCF7] h-full shadow-2xl border-l border-[#38291F]/10 flex flex-col"
      >
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-[#38291F]/10 flex items-center justify-between bg-[#FFFCF7]">
          <div className="flex items-center gap-2.5">
            {step === 'checkout' && (
              <button
                type="button"
                onClick={() => setStep('cart')}
                aria-label="Voltar ao carrinho"
                className="w-8 h-8 rounded-full bg-[#F8F1E6] hover:bg-[#EFE2D0] flex items-center justify-center text-[#38291F] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <ShoppingBag className="w-5 h-5 text-[#94621D]" />
            <h2 className="font-serif text-2xl font-semibold text-[#38291F]">
              {step === 'cart'
                ? 'Sua Solicitação'
                : step === 'checkout'
                  ? 'Seus Dados'
                  : 'Pronto para Enviar'}
            </h2>
          </div>

          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Fechar carrinho"
            className="w-9 h-9 rounded-full bg-[#F8F1E6] hover:bg-[#EFE2D0] text-[#38291F] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {items.length === 0 && step !== 'ready' ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-16 h-16 rounded-full bg-[#F8F1E6] flex items-center justify-center text-[#94621D] mb-4">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <p className="font-serif text-2xl text-[#38291F] mb-2">
                Seu carrinho está vazio
              </p>
              <p className="text-sm text-[#29231E]/70 max-w-xs mb-6">
                Explore as categorias do catálogo, selecione o modelo e adicione os itens para solicitar seu orçamento pelo WhatsApp.
              </p>
              <button
                type="button"
                onClick={resetAndClose}
                className="px-6 py-2.5 rounded-full bg-[#94621D] text-[#FFFCF7] text-sm font-semibold hover:bg-[#38291F] transition-colors cursor-pointer"
              >
                Explorar catálogo
              </button>
            </div>
          ) : step === 'cart' ? (
            <div className="space-y-4">
              {items.map((item) => (
                <div
                  key={item.cartItemId}
                  className="p-4 rounded-2xl bg-[#F8F1E6]/70 border border-[#38291F]/10 flex gap-3.5"
                >
                  <img
                    src={item.imageUrl}
                    alt={item.productName}
                    referrerPolicy="no-referrer"
                    className="w-20 h-20 rounded-xl object-contain bg-[#FFFCF7] border border-[#38291F]/8 shrink-0 p-1"
                  />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-serif text-lg font-semibold text-[#38291F] leading-snug">
                        {item.productName}
                      </h3>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.cartItemId)}
                        aria-label={`Remover ${item.productName}`}
                        className="text-[#29231E]/45 hover:text-red-700 p-1 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="text-xs text-[#94621D] font-medium mt-0.5 space-y-0.5">
                      <p>
                        {item.customization.dimension}
                        {item.customization.format ? ` · ${item.customization.format}` : ''}
                      </p>
                      {item.customization.names && (
                        <p className="text-[#29231E]/75 truncate">
                          Nome(s): {item.customization.names}
                        </p>
                      )}
                      {item.customization.dates && (
                        <p className="text-[#29231E]/75 truncate">
                          Datas: {item.customization.dates}
                        </p>
                      )}
                      {item.customization.message && (
                        <p className="text-[#29231E]/75 line-clamp-2">
                          Mensagem: {item.customization.message}
                        </p>
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="inline-flex items-center rounded-lg bg-[#FFFCF7] border border-[#38291F]/15">
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.cartItemId, -1)}
                            aria-label="Diminuir quantidade"
                            className="w-7 h-7 flex items-center justify-center text-[#38291F] hover:bg-[#EFE2D0] rounded-l-lg cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-7 text-center text-xs font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.cartItemId, 1)}
                            aria-label="Aumentar quantidade"
                            className="w-7 h-7 flex items-center justify-center text-[#38291F] hover:bg-[#EFE2D0] rounded-r-lg cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => onEditItem(item)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#94621D] hover:text-[#38291F] px-2 py-1 cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Editar</span>
                        </button>
                      </div>

                      <span className="text-sm font-semibold text-[#38291F] tabular-nums">
                        {item.unitPrice !== null && !item.requiresQuote
                          ? formatCurrencyBRL(item.unitPrice * item.quantity)
                          : 'Sob orçamento'}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : step === 'checkout' ? (
            <form id="checkout-form" onSubmit={handleFinalizeSubmit} className="space-y-4">
              <div className="p-3.5 rounded-xl bg-[#F8F1E6] border border-[#38291F]/10 text-xs text-[#29231E]/80">
                <strong className="font-semibold text-[#38291F]">
                  Resumo: {totalItems} {totalItems === 1 ? 'item' : 'itens'}
                </strong>{' '}
                —{' '}
                {!hasUnpricedItems && pricedTotal > 0
                  ? `Valor estimado de ${formatCurrencyBRL(pricedTotal)}`
                  : pricedTotal > 0
                    ? `Itens tabelados: ${formatCurrencyBRL(pricedTotal)} + itens sob orçamento`
                    : 'Orçamento personalizado'}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#38291F] mb-1">
                  Nome completo *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Seu nome completo"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F1E6] border border-[#38291F]/15 text-sm focus:outline-none focus:border-[#B88632]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#38291F] mb-1">
                  Telefone / WhatsApp *
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="(85) 99999-9999"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F1E6] border border-[#38291F]/15 text-sm focus:outline-none focus:border-[#B88632]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#38291F] mb-1">
                    Cidade *
                  </label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Ex: Fortaleza"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F1E6] border border-[#38291F]/15 text-sm focus:outline-none focus:border-[#B88632]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#38291F] mb-1">
                    Bairro *
                  </label>
                  <input
                    type="text"
                    required
                    value={neighborhood}
                    onChange={(e) => setNeighborhood(e.target.value)}
                    placeholder="Ex: Ellery"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F1E6] border border-[#38291F]/15 text-sm focus:outline-none focus:border-[#B88632]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#38291F] mb-1.5">
                  Tipo de atendimento
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setServiceType('online')}
                    className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      serviceType === 'online'
                        ? 'bg-[#38291F] text-[#FFFCF7] border-[#38291F]'
                        : 'bg-[#F8F1E6] text-[#38291F] border-[#38291F]/15'
                    }`}
                  >
                    Atendimento Online
                  </button>
                  <button
                    type="button"
                    onClick={() => setServiceType('presencial')}
                    className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      serviceType === 'presencial'
                        ? 'bg-[#38291F] text-[#FFFCF7] border-[#38291F]'
                        : 'bg-[#F8F1E6] text-[#38291F] border-[#38291F]/15'
                    }`}
                  >
                    Presencial (agendar)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#38291F] mb-1">
                  Fotografia para confecção
                </label>
                <select
                  value={hasOriginalPhoto}
                  onChange={(e) => setHasOriginalPhoto(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F1E6] border border-[#38291F]/15 text-sm focus:outline-none focus:border-[#B88632]"
                >
                  <option value="Sim, já possuo a fotografia original">
                    Sim, já possuo a fotografia original
                  </option>
                  <option value="Vou enviar as fotos pelo WhatsApp após iniciar o atendimento">
                    Vou enviar pelo WhatsApp durante o atendimento
                  </option>
                  <option value="Preciso de orientação sobre qual foto escolher">
                    Preciso de orientação sobre qual foto escolher
                  </option>
                  <option value="Modelo sem fotografia">
                    Modelo sem fotografia
                  </option>
                </select>
              </div>

              {/* Real File Upload Section */}
              <div className="p-4 rounded-2xl bg-[#F8F1E6]/80 border border-[#38291F]/12 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-[#38291F]">
                      Anexar fotografias agora (opcional)
                    </p>
                    <p className="text-[11px] text-[#29231E]/65">
                      As imagens serão armazenadas e enviadas como link direto para nossa equipe no WhatsApp.
                    </p>
                  </div>
                </div>

                <label className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#FFFCF7] border border-dashed border-[#B88632] text-xs font-semibold text-[#94621D] hover:bg-[#EFE2D0]/50 cursor-pointer transition-colors">
                  <ImagePlus className="w-4 h-4" />
                  <span>Selecionar imagens (JPG, PNG, WebP)</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={handleFileSelect}
                    className="sr-only"
                  />
                </label>

                {(selectedFiles.length > 0 || uploadedPhotos.length > 0) && (
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    {uploadedPhotos.map((photo) => (
                      <div
                        key={photo.filename}
                        className="relative aspect-square rounded-xl overflow-hidden border border-emerald-700/30 bg-[#FFFCF7]"
                      >
                        <img
                          src={photo.relativePath}
                          alt={photo.originalName}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-emerald-800 text-white text-[10px] font-medium">
                          Salva
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveUploadedPhoto(photo.filename)}
                          aria-label="Remover fotografia salva"
                          className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/65 text-white flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}

                    {selectedFiles.map((item, idx) => (
                      <div
                        key={`${item.file.name}-${idx}`}
                        className="relative aspect-square rounded-xl overflow-hidden border border-[#38291F]/15 bg-[#FFFCF7]"
                      >
                        <img
                          src={item.previewUrl}
                          alt={item.file.name}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemovePendingFile(idx)}
                          aria-label="Remover seleção"
                          className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/65 text-white flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {selectedFiles.length > 0 && (
                  <button
                    type="button"
                    onClick={handleUploadPendingNow}
                    disabled={uploading}
                    className="w-full py-2 rounded-xl bg-[#EFE2D0] hover:bg-[#B88632] hover:text-[#FFFCF7] text-xs font-semibold text-[#38291F] transition-colors cursor-pointer disabled:opacity-60 inline-flex items-center justify-center gap-2"
                  >
                    {uploading ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Armazenando fotografias...</span>
                      </>
                    ) : (
                      <span>
                        Enviar {selectedFiles.length}{' '}
                        {selectedFiles.length === 1 ? 'foto' : 'fotos'} agora
                      </span>
                    )}
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#38291F] mb-1">
                  Observações gerais
                </label>
                <textarea
                  rows={2}
                  value={generalNotes}
                  onChange={(e) => setGeneralNotes(e.target.value)}
                  placeholder="Prazo desejado, dúvidas sobre instalação, detalhes adicionais..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F1E6] border border-[#38291F]/15 text-sm focus:outline-none focus:border-[#B88632]"
                />
              </div>

              {formError && (
                <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
                  {formError}
                </p>
              )}
            </form>
          ) : (
            <div className="space-y-5">
              <div className="p-5 rounded-2xl bg-[#F8F1E6] border border-[#B88632]/35 text-center">
                <CheckCircle2 className="w-10 h-10 text-[#94621D] mx-auto mb-3" />
                <h3 className="font-serif text-2xl font-semibold text-[#38291F] mb-2">
                  Mensagem preparada para o WhatsApp
                </h3>
                <p className="text-sm text-[#29231E]/80 leading-relaxed">
                  Sua solicitação foi registrada. Clique no botão abaixo para abrir o WhatsApp com todos os dados preenchidos, revisar e confirmar o envio para a nossa equipe.
                </p>
              </div>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3.5 px-6 rounded-full bg-[#25D366] hover:bg-[#1EB956] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                <MessageCircle className="w-5 h-5" />
                <span>Abrir WhatsApp e enviar solicitação</span>
                <ExternalLink className="w-4 h-4" />
              </a>

              <div>
                <p className="text-xs font-semibold text-[#38291F] mb-2">
                  Prévia da mensagem gerada:
                </p>
                <pre className="whitespace-pre-wrap font-sans text-xs text-[#29231E]/80 bg-[#F8F1E6] border border-[#38291F]/10 rounded-2xl p-4 max-h-64 overflow-y-auto leading-relaxed">
                  {preparedMessage}
                </pre>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onClearCart();
                    setStep('cart');
                    onClose();
                  }}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-[#EFE2D0] hover:bg-[#38291F] hover:text-[#FFFCF7] text-xs font-semibold text-[#38291F] transition-colors cursor-pointer"
                >
                  Limpar carrinho e voltar ao catálogo
                </button>
                <button
                  type="button"
                  onClick={() => setStep('checkout')}
                  className="py-2.5 px-4 rounded-xl border border-[#38291F]/15 text-xs font-semibold text-[#38291F] hover:bg-[#F8F1E6] transition-colors cursor-pointer"
                >
                  Editar dados
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Drawer Footer */}
        {items.length > 0 && step !== 'ready' && (
          <div className="p-6 border-t border-[#38291F]/10 bg-[#FFFCF7] space-y-3">
            {step === 'cart' ? (
              <>
                <div className="flex items-baseline justify-between text-sm">
                  <span className="text-[#29231E]/75">
                    Total de itens ({totalItems})
                  </span>
                  <span className="font-semibold text-[#38291F] tabular-nums">
                    {!hasUnpricedItems && pricedTotal > 0
                      ? formatCurrencyBRL(pricedTotal)
                      : pricedTotal > 0
                        ? `${formatCurrencyBRL(pricedTotal)} + sob orçamento`
                        : 'Sob orçamento'}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setStep('checkout')}
                  className="w-full py-3.5 px-6 rounded-full bg-[#94621D] hover:bg-[#38291F] text-[#FFFCF7] text-sm font-semibold transition-colors cursor-pointer"
                >
                  Finalizar solicitação no WhatsApp
                </button>
                <button
                  type="button"
                  onClick={resetAndClose}
                  className="w-full py-2 text-xs font-medium text-[#29231E]/70 hover:text-[#38291F] cursor-pointer"
                >
                  Continuar escolhendo produtos
                </button>
              </>
            ) : (
              <button
                type="submit"
                form="checkout-form"
                disabled={submitting || uploading}
                className="w-full py-3.5 px-6 rounded-full bg-[#94621D] hover:bg-[#38291F] text-[#FFFCF7] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Preparando solicitação...</span>
                  </>
                ) : (
                  <>
                    <MessageCircle className="w-4 h-4" />
                    <span>Gerar orçamento para WhatsApp</span>
                  </>
                )}
              </button>
            )}
          </div>
        )}
      </motion.aside>
    </div>
  );
};
