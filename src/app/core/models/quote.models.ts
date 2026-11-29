import { IPageFilters } from './pagination.models';
import { ISalePaymentRequest } from './sale.models';

/** "Open": editable (en realidad solo cancelable/convertible, no editable). "Converted"/"Cancelled": cerrada */
export type QuoteStatus = 'Open' | 'Converted' | 'Cancelled';

/** Body de POST /api/Quotes */
export interface ICreateQuoteItemRequest {
  productId: number;
  quantity: number;
  discountAmount: number;
}

export interface ICreateQuoteRequest {
  branchId: number;
  customerId?: number | null;
  expiresAt?: string | null;
  notes?: string | null;
  items: ICreateQuoteItemRequest[];
  /** Solo admin de sistema: crea la cotización en otra empresa. Si se omite, usa la empresa del que llama */
  companyId?: number;
}

/** Body de POST /api/Quotes/{id}/convert-to-sale */
export interface IConvertQuoteToSaleRequest {
  warehouseId: number;
  cashSessionId?: number | null;
  payments: ISalePaymentRequest[];
}

export interface IQuoteLine {
  id: number;
  productId: number;
  productName: string;
  productSku: string | null;
  quantity: number;
  unitPrice: number;
  discountAmount: number;
  taxRateValue: number;
  taxAmount: number;
  subtotal: number;
  total: number;
}

/** Respuesta de GET/POST /api/Quotes/{id} y variantes de escritura */
export interface IQuote {
  id: number;
  folioNumber: number;
  branchId: number;
  branchName: string;
  customerId: number | null;
  customerName: string | null;
  userId: number;
  username: string;
  status: QuoteStatus;
  expiresAt: string | null;
  notes: string | null;
  /** Null hasta que se convierte — el id de la venta resultante */
  convertedSaleId: number | null;
  subtotal: number;
  discountTotal: number;
  taxTotal: number;
  total: number;
  items: IQuoteLine[];
  companyId: number;
  createdAt: string;
  createdBy: string;
  modifiedAt: string | null;
  modifiedBy: string | null;
}

/** Fila liviana del historial paginado — misma forma que IQuote, sin items */
export type IQuoteListItem = Omit<IQuote, 'items'>;

/** Query params opcionales de GET /api/Quotes */
export interface IQuoteFilters extends IPageFilters {
  customerId?: number;
  status?: QuoteStatus;
  from?: string;
  to?: string;
}
