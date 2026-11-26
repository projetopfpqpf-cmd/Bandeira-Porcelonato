import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  INITIAL_CATEGORIES,
  INITIAL_PRODUCTS,
  OFFICIAL_COMPANY_SETTINGS,
} from '../data/catalogSeed';
import {
  Category,
  CompanySettings,
  Product,
  QuoteRequest,
  QuoteStatus,
  UploadedPhotoFile,
} from '../types';

export function subscribeCategories(
  onData: (categories: Category[], fromFirestore: boolean) => void
) {
  const q = query(collection(db, 'categories'), orderBy('order', 'asc'));
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        onData(INITIAL_CATEGORIES, false);
        return;
      }
      const items: Category[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Category, 'id'>),
      }));
      onData(items, true);
    },
    (error) => {
      console.warn('Erro ao carregar categorias do Firestore:', error);
      onData(INITIAL_CATEGORIES, false);
    }
  );
}

export function subscribeProducts(
  onData: (products: Product[], fromFirestore: boolean) => void
) {
  const q = query(collection(db, 'products'), orderBy('order', 'asc'));
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        onData(INITIAL_PRODUCTS, false);
        return;
      }
      const items: Product[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Product, 'id'>),
      }));
      onData(items, true);
    },
    (error) => {
      console.warn('Erro ao carregar produtos do Firestore:', error);
      onData(INITIAL_PRODUCTS, false);
    }
  );
}

export function subscribeCompanySettings(
  onData: (settings: CompanySettings, fromFirestore: boolean) => void
) {
  return onSnapshot(
    doc(db, 'settings', 'company'),
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(OFFICIAL_COMPANY_SETTINGS, false);
        return;
      }
      onData(snapshot.data() as CompanySettings, true);
    },
    (error) => {
      console.warn('Erro ao carregar configurações da empresa:', error);
      onData(OFFICIAL_COMPANY_SETTINGS, false);
    }
  );
}

export function subscribeQuoteRequests(
  onData: (quotes: QuoteRequest[]) => void
) {
  const q = query(collection(db, 'quoteRequests'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: QuoteRequest[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<QuoteRequest, 'id'>),
      }));
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'quoteRequests');
    }
  );
}

export async function seedInitialDatabase(): Promise<void> {
  try {
    const batch = writeBatch(db);

    batch.set(doc(db, 'settings', 'company'), {
      ...OFFICIAL_COMPANY_SETTINGS,
      updatedAt: serverTimestamp(),
    });

    for (const cat of INITIAL_CATEGORIES) {
      const { id, ...rest } = cat;
      batch.set(doc(db, 'categories', id), {
        ...rest,
        updatedAt: serverTimestamp(),
      });
    }

    for (const prod of INITIAL_PRODUCTS) {
      const { id, ...rest } = prod;
      batch.set(doc(db, 'products', id), {
        ...rest,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seedInitialDatabase');
  }
}

export async function saveProduct(product: Product): Promise<void> {
  const safeId = product.id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120);
  try {
    await setDoc(doc(db, 'products', safeId), {
      name: product.name.slice(0, 140),
      categoryId: product.categoryId.slice(0, 80),
      subcategory: product.subcategory.slice(0, 80),
      description: product.description.slice(0, 1000),
      dimensions: product.dimensions.slice(0, 80),
      availableDimensions: product.availableDimensions.slice(0, 15),
      formats: product.formats.slice(0, 10),
      price: product.requiresQuote ? null : product.price,
      requiresQuote: product.requiresQuote,
      goldTrimNote: product.goldTrimNote,
      maxCharacters: product.maxCharacters ?? null,
      photoSlots: product.photoSlots,
      imageUrl: product.imageUrl.slice(0, 500),
      gallery: product.gallery.slice(0, 8),
      featured: product.featured,
      available: product.available,
      order: product.order,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `products/${safeId}`);
  }
}

export async function deleteProduct(productId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${productId}`);
  }
}

export async function saveCategory(category: Category): Promise<void> {
  const safeId = category.id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 80);
  const safeSlug = category.slug
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80);
  try {
    await setDoc(doc(db, 'categories', safeId), {
      name: category.name.slice(0, 80),
      slug: safeSlug,
      description: category.description.slice(0, 400),
      imageUrl: category.imageUrl.slice(0, 500),
      order: category.order,
      active: category.active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `categories/${safeId}`);
  }
}

export async function deleteCategory(categoryId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${categoryId}`);
  }
}

export async function saveCompanySettings(settings: CompanySettings): Promise<void> {
  try {
    const cleanDigits = settings.whatsappDigits.replace(/\D/g, '').slice(0, 20);
    await setDoc(doc(db, 'settings', 'company'), {
      name: settings.name.slice(0, 100),
      tagline: settings.tagline.slice(0, 200),
      segment: settings.segment.slice(0, 160),
      whatsapp: settings.whatsapp.slice(0, 40),
      whatsappDigits: cleanDigits,
      address: settings.address.slice(0, 240),
      instagram: settings.instagram.slice(0, 80),
      facebook: settings.facebook.slice(0, 80),
      onlineHours: settings.onlineHours.slice(0, 6),
      inPersonHours: settings.inPersonHours.slice(0, 6),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/company');
  }
}

export async function createQuoteRequest(
  payload: Omit<QuoteRequest, 'id' | 'status' | 'createdAt'>
): Promise<string> {
  try {
    const docRef = await addDoc(collection(db, 'quoteRequests'), {
      customerName: payload.customerName.trim().slice(0, 120),
      customerPhone: payload.customerPhone.trim().slice(0, 30),
      city: payload.city.trim().slice(0, 80),
      neighborhood: payload.neighborhood.trim().slice(0, 80),
      serviceType: payload.serviceType,
      hasOriginalPhoto: payload.hasOriginalPhoto.slice(0, 80),
      generalNotes: payload.generalNotes.trim().slice(0, 1000),
      items: payload.items.slice(0, 30),
      uploadedPhotos: payload.uploadedPhotos.slice(0, 10),
      totalItems: payload.totalItems,
      estimatedTotal: payload.estimatedTotal,
      hasUnpricedItems: payload.hasUnpricedItems,
      status: 'novo' as QuoteStatus,
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'quoteRequests');
  }
}

export async function updateQuoteStatus(
  quoteId: string,
  status: QuoteStatus,
  generalNotes: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'quoteRequests', quoteId), {
      status,
      generalNotes: generalNotes.slice(0, 1000),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `quoteRequests/${quoteId}`);
  }
}

export async function uploadPhotosToServer(files: File[]): Promise<UploadedPhotoFile[]> {
  const formData = new FormData();
  for (const file of files) {
    formData.append('photos', file);
  }

  const response = await fetch('/api/upload', {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || 'Não foi possível enviar as fotografias.');
  }

  const data = await response.json();
  return data.files as UploadedPhotoFile[];
}
