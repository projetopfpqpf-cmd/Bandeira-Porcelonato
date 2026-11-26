import { CartItem, CompanySettings, UploadedPhotoFile } from '../types';

export interface CustomerCheckoutInfo {
  customerName: string;
  customerPhone: string;
  city: string;
  neighborhood: string;
  serviceType: 'online' | 'presencial';
  hasOriginalPhoto: string;
  generalNotes: string;
}

export function formatCurrencyBRL(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function buildWhatsAppQuoteMessage(
  customer: CustomerCheckoutInfo,
  items: CartItem[],
  uploadedPhotos: UploadedPhotoFile[]
): string {
  const lines: string[] = [];

  lines.push('Olá! Gostaria de solicitar um orçamento com a Bandeira Porcelanas.');
  lines.push('');
  lines.push('*DADOS DO CLIENTE*');
  lines.push('');
  lines.push(`Nome: ${customer.customerName.trim()}`);
  lines.push(`Telefone: ${customer.customerPhone.trim()}`);
  lines.push(`Cidade: ${customer.city.trim()}`);
  lines.push(`Bairro: ${customer.neighborhood.trim()}`);
  lines.push(
    `Atendimento: ${customer.serviceType === 'presencial' ? 'Presencial (com agendamento)' : 'Online'}`
  );
  lines.push(`Fotografia original: ${customer.hasOriginalPhoto}`);
  lines.push('');
  lines.push('*PRODUTOS SOLICITADOS*');
  lines.push('');

  let totalItems = 0;
  let estimatedTotal = 0;
  let allPriced = true;

  items.forEach((item, index) => {
    totalItems += item.quantity;
    if (item.unitPrice !== null && !item.requiresQuote) {
      estimatedTotal += item.unitPrice * item.quantity;
    } else {
      allPriced = false;
    }

    lines.push(`Produto ${index + 1}: ${item.productName}`);
    lines.push(`Categoria: ${item.categoryName}`);
    lines.push(`Dimensões: ${item.customization.dimension}`);
    if (item.customization.format) {
      lines.push(`Formato / Opção: ${item.customization.format}`);
    }
    lines.push(`Quantidade: ${item.quantity}`);
    if (item.unitPrice !== null && !item.requiresQuote) {
      lines.push(
        `Valor unitário de referência: ${formatCurrencyBRL(item.unitPrice)}${
          item.goldTrimNote ? ' (filete ouro tem acréscimo)' : ''
        }`
      );
    } else {
      lines.push('Valor: Consultar orçamento');
    }

    if (item.customization.photoCount && item.customization.photoCount > 0) {
      lines.push(`Qtd. de fotografias na peça: ${item.customization.photoCount}`);
    }
    if (item.customization.names) {
      lines.push(`Nome(s): ${item.customization.names}`);
    }
    if (item.customization.dates) {
      lines.push(`Datas: ${item.customization.dates}`);
    }
    if (item.customization.message) {
      lines.push(`Mensagem / Homenagem: ${item.customization.message}`);
    }
    if (item.customization.photoStatus) {
      const statusLabel =
        item.customization.photoStatus === 'possui'
          ? 'Cliente possui a foto original'
          : item.customization.photoStatus === 'orientacao'
            ? 'Cliente precisa de orientação para envio'
            : 'Sem fotografia';
      lines.push(`Envio da foto: ${statusLabel}`);
    }
    if (item.customization.notes) {
      lines.push(`Observações do item: ${item.customization.notes}`);
    }
    lines.push('');
  });

  if (uploadedPhotos.length > 0) {
    lines.push('*FOTOGRAFIAS ENVIADAS PARA ANÁLISE*');
    lines.push('');
    uploadedPhotos.forEach((photo, idx) => {
      lines.push(`Foto ${idx + 1} (${photo.originalName}): ${photo.url}`);
    });
    lines.push('');
  }

  lines.push('*RESUMO*');
  lines.push('');
  lines.push(`Total de itens: ${totalItems}`);
  if (allPriced && estimatedTotal > 0) {
    lines.push(`Valor estimado: ${formatCurrencyBRL(estimatedTotal)} (sujeito a confirmação)`);
  } else if (estimatedTotal > 0) {
    lines.push(
      `Subtotal dos itens tabelados: ${formatCurrencyBRL(estimatedTotal)} + itens sob orçamento`
    );
  } else {
    lines.push('Valor estimado: Sob orçamento personalizado');
  }

  if (customer.generalNotes.trim()) {
    lines.push(`Observações gerais: ${customer.generalNotes.trim()}`);
  }

  lines.push('');
  lines.push('Gostaria de receber atendimento para confirmar os detalhes e o orçamento.');

  return lines.join('\n');
}

export function buildWhatsAppUrl(
  settings: CompanySettings,
  message: string
): string {
  const digits = (settings.whatsappDigits || '5585988989455').replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildDirectWhatsAppUrl(
  settings: CompanySettings,
  customMessage = 'Olá! Gostaria de solicitar um orçamento com a Bandeira Porcelanas.'
): string {
  return buildWhatsAppUrl(settings, customMessage);
}
