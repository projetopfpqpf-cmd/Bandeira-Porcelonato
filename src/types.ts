export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  order: number;
  active: boolean;
  updatedAt?: unknown;
}

export interface Product {
  id: string;
  name: string;
  categoryId: string;
  subcategory: string;
  description: string;
  dimensions: string;
  availableDimensions: string[];
  formats: string[];
  price: number | null;
  requiresQuote: boolean;
  goldTrimNote: boolean;
  maxCharacters: number | null;
  photoSlots: number;
  imageUrl: string;
  gallery: string[];
  featured: boolean;
  available: boolean;
  order: number;
  updatedAt?: unknown;
}

export interface CompanySettings {
  name: string;
  tagline: string;
  segment: string;
  whatsapp: string;
  whatsappDigits: string;
  address: string;
  instagram: string;
  facebook: string;
  onlineHours: string[];
  inPersonHours: string[];
  updatedAt?: unknown;
}

export interface CartItemCustomization {
  dimension: string;
  format?: string;
  includeName?: boolean;
  names?: string;
  dates?: string;
  message?: string;
  photoCount?: number;
  photoStatus?: 'possui' | 'orientacao' | 'sem_foto';
  notes?: string;
}

export interface CartItem {
  cartItemId: string;
  productId: string;
  productName: string;
  categoryId: string;
  categoryName: string;
  imageUrl: string;
  unitPrice: number | null;
  requiresQuote: boolean;
  goldTrimNote: boolean;
  quantity: number;
  customization: CartItemCustomization;
}

export interface UploadedPhotoFile {
  filename: string;
  originalName: string;
  url: string;
  relativePath: string;
  size: number;
}

export type QuoteStatus = 'novo' | 'em_atendimento' | 'orcado' | 'concluido';

export interface QuoteRequest {
  id: string;
  customerName: string;
  customerPhone: string;
  city: string;
  neighborhood: string;
  serviceType: 'online' | 'presencial';
  hasOriginalPhoto: string;
  generalNotes: string;
  items: {
    productId: string;
    productName: string;
    categoryName: string;
    quantity: number;
    unitPrice: number | null;
    requiresQuote: boolean;
    dimension: string;
    format?: string;
    names?: string;
    dates?: string;
    message?: string;
    photoCount?: number;
    photoStatus?: string;
    notes?: string;
  }[];
  uploadedPhotos: string[];
  totalItems: number;
  estimatedTotal: number | null;
  hasUnpricedItems: boolean;
  status: QuoteStatus;
  createdAt?: unknown;
}
